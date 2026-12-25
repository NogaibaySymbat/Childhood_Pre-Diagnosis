import json
import sqlite3
from contextlib import asynccontextmanager
from datetime import date
from pathlib import Path
from sqlite3 import Connection
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.responses import FileResponse, JSONResponse

from . import assistant, checker, doctors, storage
from .models import (
    CheckRequest, Message, QuestionsRequest, Reading, SkinCheckRequest, VisitRequest,
)

Db = Annotated[Connection, Depends(storage.get_db)]
Session = Annotated[str, Depends(storage.get_session)]


@asynccontextmanager
async def lifespan(_: FastAPI):
    storage.create_tables()
    yield


app = FastAPI(title="PreDiagnose API", lifespan=lifespan)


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


# --- Health record. Data is stored only when the caregiver saves it. ---

def add_reading(db, session_id, temperature):
    db.execute("INSERT INTO reading (session_id, created_at, temperature_c) VALUES (?, ?, ?)",
               (session_id, storage.now().isoformat(), temperature))


def add_check(db, session_id, source, result, details, level):
    if result["conditions"]:
        top = result["conditions"][0]
        title = f"{top['name']}, {top['match'].replace('_', ' ')}"
        title += "" if top["match"] == "less_likely" else " match"
    else:
        title = "No matching condition"
    db.execute(
        "INSERT INTO saved_check (session_id, created_at, source, title, details, level) "
        "VALUES (?, ?, ?, ?, ?, ?)",
        (session_id, storage.now().isoformat(), source, title, details, level))


@app.get("/api/record")
async def get_record(db: Db, session_id: Session):
    def rows(query):
        return [dict(row) for row in db.execute(query, (session_id,))]

    visits = rows("SELECT id, doctor_id, day, time, format, child_name FROM visit "
                  "WHERE session_id = ? ORDER BY day, time")
    return {
        "child": storage.load_child(db, session_id),
        "checks": rows("SELECT id, created_at, source, title, details, level FROM saved_check "
                       "WHERE session_id = ? ORDER BY id DESC"),
        "readings": rows("SELECT id, created_at, temperature_c FROM reading "
                         "WHERE session_id = ? ORDER BY id"),
        "visits": [v | {"doctor_name": doctors.BY_ID[v["doctor_id"]]["name"]} for v in visits],
    }


@app.delete("/api/record", status_code=204)
async def delete_record(db: Db, session_id: Session):
    storage.delete_session_data(db, session_id)


@app.post("/api/record/checks", status_code=201)
async def save_check(request: CheckRequest, db: Db, session_id: Session):
    result = checker.run_check(request)
    storage.save_child(db, session_id, request.child)
    details = checker.sentence(", ".join(checker.SYMPTOMS[s]["text"] for s in request.symptoms))
    add_check(db, session_id, "check", result, details, result["urgency"]["level"])
    if request.child.temperature_c is not None:
        add_reading(db, session_id, request.child.temperature_c)
    return {"saved": True}


@app.post("/api/record/skin-checks", status_code=201)
async def save_skin_check(request: SkinCheckRequest, db: Db, session_id: Session):
    result = checker.run_skin_check(request)
    where = dict(checker.KNOWLEDGE["skin"]["features"][0]["options"])[request.where]
    add_check(db, session_id, "photo", result, f"Photo check, {where.lower()}", result["level"])
    return {"saved": True}


@app.post("/api/record/readings", status_code=201)
async def save_reading(reading: Reading, db: Db, session_id: Session):
    add_reading(db, session_id, reading.temperature_c)
    return {"saved": True}


# --- Doctors and visits ---

@app.get("/api/doctors")
def list_doctors(condition: str | None = None):
    return doctors.list_doctors(condition)


def require_doctor(doctor_id):
    if doctor_id not in doctors.BY_ID:
        raise HTTPException(404, "Doctor not found.")


@app.get("/api/doctors/{doctor_id}/times")
async def doctor_times(doctor_id: str, day: date, db: Db):
    require_doctor(doctor_id)
    return {"all": doctors.TIMES, "free": doctors.free_times(db, doctor_id, day)}


@app.post("/api/visits", status_code=201)
async def book_visit(request: VisitRequest, db: Db, session_id: Session):
    require_doctor(request.doctor_id)
    if request.check:
        checker.run_check(request.check)  # Reject a booking with invalid answers.
    if request.time not in doctors.free_times(db, request.doctor_id, request.day):
        raise HTTPException(409, "This time is no longer free. Choose another one.")
    try:
        cursor = db.execute(
            "INSERT INTO visit (session_id, doctor_id, day, time, format, child_name, check_data) "
            "VALUES (?, ?, ?, ?, ?, ?, ?)",
            (session_id, request.doctor_id, request.day.isoformat(), request.time, request.format,
             request.child_name, request.check.model_dump_json() if request.check else None))
    except sqlite3.IntegrityError:
        raise HTTPException(409, "This time is no longer free. Choose another one.") from None
    if request.check:
        storage.save_child(db, session_id, request.check.child)
    return {
        "id": cursor.lastrowid,
        "doctor_name": doctors.BY_ID[request.doctor_id]["name"],
        "has_check": request.check is not None,
    } | request.model_dump(mode="json", include={"day", "time", "format", "child_name"})


@app.delete("/api/visits/{visit_id}", status_code=204)
async def cancel_visit(visit_id: int, db: Db, session_id: Session):
    deleted = db.execute("DELETE FROM visit WHERE id = ? AND session_id = ?",
                         (visit_id, session_id)).rowcount
    if not deleted:
        raise HTTPException(404, "Visit not found.")


# --- Assistant chat ---

def require_chat(db, session_id, chat_id):
    chat = db.execute("SELECT id, title, updated_at FROM chat WHERE id = ? AND session_id = ?",
                      (chat_id, session_id)).fetchone()
    if not chat:
        raise HTTPException(404, "Chat not found.")
    return dict(chat)


def add_message(db, chat_id, role, kind, data):
    cursor = db.execute("INSERT INTO message (chat_id, role, kind, data) VALUES (?, ?, ?, ?)",
                        (chat_id, role, kind, json.dumps(data, ensure_ascii=False)))
    return {"id": cursor.lastrowid, "role": role, "kind": kind, "data": data}


def add_exchange(db, chat_id, message: Message):
    """Store a message and its reply. A photo is not uploaded, so only its caption is stored."""
    kind = "photo" if message.has_photo else "text"
    added = [add_message(db, chat_id, "user", kind, {"text": message.text})]
    reply = assistant.reply_to(message.text) if message.text else None
    # A photo is followed by the description form, unless the caption names a danger sign.
    if reply and (not message.has_photo or reply["action"] == "emergency"):
        added.append(add_message(db, chat_id, "assistant", "reply", reply))
    db.execute("UPDATE chat SET updated_at = ? WHERE id = ?", (storage.now().isoformat(), chat_id))
    return added


@app.get("/api/chats")
async def list_chats(db: Db, session_id: Session):
    return [dict(row) for row in db.execute(
        "SELECT id, title, updated_at FROM chat WHERE session_id = ? "
        "ORDER BY updated_at DESC, id DESC", (session_id,))]


@app.post("/api/chats", status_code=201)
async def start_chat(message: Message, db: Db, session_id: Session):
    title = assistant.title_for(message.text) if message.text else "Skin photo"
    updated_at = storage.now().isoformat()
    chat_id = db.execute("INSERT INTO chat (session_id, title, updated_at) VALUES (?, ?, ?)",
                         (session_id, title, updated_at)).lastrowid
    return {"id": chat_id, "title": title, "updated_at": updated_at,
            "messages": add_exchange(db, chat_id, message)}


@app.get("/api/chats/{chat_id}")
async def get_chat(chat_id: int, db: Db, session_id: Session):
    chat = require_chat(db, session_id, chat_id)
    messages = db.execute("SELECT id, role, kind, data FROM message WHERE chat_id = ? ORDER BY id",
                          (chat_id,))
    return chat | {"messages": [dict(m) | {"data": json.loads(m["data"])} for m in messages]}


@app.post("/api/chats/{chat_id}/messages", status_code=201)
async def send_message(chat_id: int, message: Message, db: Db, session_id: Session):
    require_chat(db, session_id, chat_id)
    return add_exchange(db, chat_id, message)


@app.post("/api/chats/{chat_id}/skin-checks", status_code=201)
async def add_skin_check(chat_id: int, request: SkinCheckRequest, db: Db, session_id: Session):
    require_chat(db, session_id, chat_id)
    result = checker.run_skin_check(request)
    answer = {"yes": "Yes, it fades", "no": "No, it stays", "unsure": "I’m not sure"}
    return [
        add_message(db, chat_id, "user", "text", {"text": answer[request.fades]}),
        add_message(db, chat_id, "assistant", "skin_result",
                    result | {"request": request.model_dump()}),
    ]


@app.delete("/api/chats/{chat_id}", status_code=204)
async def delete_chat(chat_id: int, db: Db, session_id: Session):
    require_chat(db, session_id, chat_id)
    db.execute("DELETE FROM chat WHERE id = ?", (chat_id,))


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
