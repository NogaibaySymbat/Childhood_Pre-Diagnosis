from contextlib import asynccontextmanager
from datetime import date
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse, JSONResponse
from psycopg.errors import UniqueViolation
from psycopg.types.json import Jsonb

from . import accounts, assistant, checker, children, doctors, storage
from .deps import Db, Owner
from .models import CheckRequest, Message, QuestionsRequest, SkinCheckRequest, VisitRequest


@asynccontextmanager
async def lifespan(_: FastAPI):
    storage.create_tables()
    yield


app = FastAPI(title="PreDiagnose API", lifespan=lifespan)
app.include_router(accounts.router)
app.include_router(children.router)


@app.exception_handler(checker.InvalidCheck)
async def invalid_check(_: Request, error: checker.InvalidCheck):
    return JSONResponse({"errors": error.errors}, status_code=422)


# --- Symptom check. Nothing is stored. ---

@app.get("/api/catalog")
def catalog():
    return {
        "symptom_groups": checker.KNOWLEDGE["symptom_groups"],
        "danger_signs": checker.KNOWLEDGE["danger_signs"],
        "skin_features": checker.KNOWLEDGE["skin"]["features"],
    }


@app.post("/api/questions")
def questions(request: QuestionsRequest):
    return checker.questions_for(request.child, request.symptoms)


@app.post("/api/checks")
def run_check(request: CheckRequest):
    return checker.run_check(request)


@app.post("/api/skin-checks")
def run_skin_check(request: SkinCheckRequest):
    """The photo stays in the browser. Only the caregiver's description is sent."""
    return checker.run_skin_check(request)


# --- Doctors and visits ---

@app.get("/api/doctors")
def list_doctors(condition: str | None = None):
    return doctors.list_doctors(condition)


def require_doctor(doctor_id):
    if doctor_id not in doctors.BY_ID:
        raise HTTPException(404, "Doctor not found.")


@app.get("/api/doctors/{doctor_id}/times")
def doctor_times(doctor_id: str, day: date, db: Db):
    require_doctor(doctor_id)
    return {"all": doctors.TIMES, "free": doctors.free_times(db, doctor_id, day)}


@app.post("/api/visits", status_code=201)
def book_visit(request: VisitRequest, db: Db, owner_id: Owner):
    require_doctor(request.doctor_id)
    if request.check:
        checker.run_check(request.check)  # Reject a booking with invalid answers.
    if request.time not in doctors.free_times(db, request.doctor_id, request.day):
        raise HTTPException(409, "This time is no longer free. Choose another one.")
    if request.child_id is not None:
        children.require_child(db, owner_id, request.child_id)
    child_id = request.child_id
    if child_id is None and request.check:
        child_id = storage.child_for_check(db, owner_id, request.check.child)
    try:
        visit_id = storage.insert(
            db, "INSERT INTO visit "
            "(owner_id, child_id, doctor_id, day, time, format, child_name, check_data) "
            "VALUES (%s, %s, %s, %s, %s, %s, %s, %s)",
            (owner_id, child_id, request.doctor_id, request.day, request.time,
             request.format, request.child_name,
             Jsonb(request.check.model_dump()) if request.check else None))
    except UniqueViolation:
        raise HTTPException(409, "This time is no longer free. Choose another one.") from None
    return {
        "id": visit_id,
        "doctor_name": doctors.BY_ID[request.doctor_id]["name"],
        "has_check": request.check is not None,
    } | request.model_dump(mode="json", include={"day", "time", "format", "child_name"})


@app.delete("/api/visits/{visit_id}", status_code=204)
def cancel_visit(visit_id: int, db: Db, owner_id: Owner):
    deleted = db.execute("DELETE FROM visit WHERE id = %s AND owner_id = %s",
                         (visit_id, owner_id)).rowcount
    if not deleted:
        raise HTTPException(404, "Visit not found.")


# --- Assistant chat ---

def require_chat(db, owner_id, chat_id):
    chat = db.execute("SELECT id, title, updated_at FROM chat WHERE id = %s AND owner_id = %s",
                      (chat_id, owner_id)).fetchone()
    if not chat:
        raise HTTPException(404, "Chat not found.")
    return chat


def add_message(db, chat_id, role, kind, data):
    message_id = storage.insert(
        db, "INSERT INTO message (chat_id, role, kind, data) VALUES (%s, %s, %s, %s)",
        (chat_id, role, kind, Jsonb(data)))
    return {"id": message_id, "role": role, "kind": kind, "data": data}


def add_exchange(db, chat_id, message: Message):
    """Store a message and its reply. A photo is not uploaded, so only its caption is stored."""
    kind = "photo" if message.has_photo else "text"
    added = [add_message(db, chat_id, "user", kind, {"text": message.text})]
    reply = assistant.reply_to(message.text) if message.text else None
    # A photo is followed by the description form, unless the caption names a danger sign.
    if reply and (not message.has_photo or reply["action"] == "emergency"):
        added.append(add_message(db, chat_id, "assistant", "reply", reply))
    db.execute("UPDATE chat SET updated_at = %s WHERE id = %s", (storage.now(), chat_id))
    return added


@app.get("/api/chats")
def list_chats(db: Db, owner_id: Owner):
    return db.execute("SELECT id, title, updated_at FROM chat WHERE owner_id = %s "
                      "ORDER BY updated_at DESC, id DESC", (owner_id,)).fetchall()


@app.post("/api/chats", status_code=201)
def start_chat(message: Message, db: Db, owner_id: Owner):
    title = assistant.title_for(message.text) if message.text else "Skin photo"
    updated_at = storage.now()
    chat_id = storage.insert(
        db, "INSERT INTO chat (owner_id, title, updated_at) VALUES (%s, %s, %s)",
        (owner_id, title, updated_at))
    return {"id": chat_id, "title": title, "updated_at": updated_at,
            "messages": add_exchange(db, chat_id, message)}


@app.get("/api/chats/{chat_id}")
def get_chat(chat_id: int, db: Db, owner_id: Owner):
    chat = require_chat(db, owner_id, chat_id)
    messages = db.execute("SELECT id, role, kind, data FROM message WHERE chat_id = %s ORDER BY id",
                          (chat_id,))
    return chat | {"messages": messages.fetchall()}


@app.post("/api/chats/{chat_id}/messages", status_code=201)
def send_message(chat_id: int, message: Message, db: Db, owner_id: Owner):
    require_chat(db, owner_id, chat_id)
    return add_exchange(db, chat_id, message)


@app.post("/api/chats/{chat_id}/skin-checks", status_code=201)
def add_skin_check(chat_id: int, request: SkinCheckRequest, db: Db, owner_id: Owner):
    require_chat(db, owner_id, chat_id)
    result = checker.run_skin_check(request)
    answer = {"yes": "Yes, it fades", "no": "No, it stays", "unsure": "I’m not sure"}
    return [
        add_message(db, chat_id, "user", "text", {"text": answer[request.fades]}),
        add_message(db, chat_id, "assistant", "skin_result",
                    result | {"request": request.model_dump()}),
    ]


@app.delete("/api/chats/{chat_id}", status_code=204)
def delete_chat(chat_id: int, db: Db, owner_id: Owner):
    require_chat(db, owner_id, chat_id)
    db.execute("DELETE FROM chat WHERE id = %s", (chat_id,))


# --- Built frontend. In development, Vite serves it instead. ---

DIST = Path(__file__).parents[2] / "frontend" / "dist"


@app.get("/{path:path}", include_in_schema=False)
def frontend(path: str):
    if path.startswith("api/"):
        raise HTTPException(404, "Not found.")
    file = (DIST / path).resolve()
    if path and file.is_relative_to(DIST) and file.is_file():
        return FileResponse(file)
    if not (DIST / "index.html").is_file():
        raise HTTPException(404, "The frontend is not built. Run `npm run build` in `frontend`.")
    return FileResponse(DIST / "index.html")
