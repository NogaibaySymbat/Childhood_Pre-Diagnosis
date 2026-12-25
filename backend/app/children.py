"""Child profiles and each child's health record."""

from fastapi import APIRouter, HTTPException
from psycopg.types.json import Jsonb

from . import checker, doctors, storage
from .deps import Db, Owner
from .models import CheckRequest, ChildProfile, Reading, SaveSkinCheck

router = APIRouter(prefix="/api")

CHECK_FIELDS = "id, created_at, source, title, details, level"
VISIT_FIELDS = "id, doctor_id, day, time, format, child_name"


def require_child(db, owner_id, child_id):
    child = storage.get_child(db, owner_id, child_id)
    if not child:
        raise HTTPException(404, "Child not found.")
    return child


def rows(db, query, *values):
    return db.execute(query, values).fetchall()


def with_doctor(visit):
    return visit | {"doctor_name": doctors.BY_ID[visit["doctor_id"]]["name"]}


def add_reading(db, owner_id, child_id, temperature):
    db.execute("INSERT INTO reading (owner_id, child_id, created_at, temperature_c) VALUES (%s, %s, %s, %s)",
               (owner_id, child_id, storage.now(), temperature))


def add_check(db, owner_id, child_id, source, result, details, level):
    if result["conditions"]:
        top = result["conditions"][0]
        title = f"{top['name']}, {top['match'].replace('_', ' ')}"
        title += "" if top["match"] == "less_likely" else " match"
    else:
        title = "No matching condition"
    db.execute(
        "INSERT INTO saved_check (owner_id, child_id, created_at, source, title, details, level) "
        "VALUES (%s, %s, %s, %s, %s, %s, %s)",
        (owner_id, child_id, storage.now(), source, title, details, level))


@router.get("/children")
def list_children(db: Db, owner_id: Owner):
    """Return every child with the latest check, temperature and next visit."""
    today = storage.now().date()
    children = []
    for child in storage.list_children(db, owner_id):
        checks = rows(db, f"SELECT {CHECK_FIELDS} FROM saved_check WHERE child_id = %s "
                          "ORDER BY id DESC LIMIT 1", child["id"])
        readings = rows(db, "SELECT id, created_at, temperature_c FROM reading WHERE child_id = %s "
                            "ORDER BY id DESC LIMIT 1", child["id"])
        visits = rows(db, f"SELECT {VISIT_FIELDS} FROM visit WHERE child_id = %s AND day >= %s "
                          "ORDER BY day, time LIMIT 1", child["id"], today)
        children.append(child | {
            "last_check": checks[0] if checks else None,
            "last_reading": readings[0] if readings else None,
            "next_visit": with_doctor(visits[0]) if visits else None,
        })
    other = rows(db, f"SELECT {VISIT_FIELDS} FROM visit WHERE owner_id = %s AND child_id IS NULL "
                     "AND day >= %s ORDER BY day, time", owner_id, today)
    return {"children": children, "other_visits": [with_doctor(v) for v in other]}


@router.post("/children", status_code=201)
def add_child(profile: ChildProfile, db: Db, owner_id: Owner):
    if storage.find_child_by_name(db, owner_id, profile.name):
        raise HTTPException(409, "You already have a child with this name.")
    child_id = storage.insert_child(db, owner_id, **profile.model_dump())
    return storage.get_child(db, owner_id, child_id)


@router.get("/children/{child_id}")
def get_child(child_id: int, db: Db, owner_id: Owner):
    return {
        "child": require_child(db, owner_id, child_id),
        "checks": rows(db, f"SELECT {CHECK_FIELDS} FROM saved_check WHERE child_id = %s "
                           "ORDER BY id DESC", child_id),
        "readings": rows(db, "SELECT id, created_at, temperature_c FROM reading WHERE child_id = %s "
                             "ORDER BY id", child_id),
        "visits": [with_doctor(v) for v in rows(
            db, f"SELECT {VISIT_FIELDS} FROM visit WHERE child_id = %s ORDER BY day, time", child_id)],
    }


@router.put("/children/{child_id}")
def update_child(child_id: int, profile: ChildProfile, db: Db, owner_id: Owner):
    require_child(db, owner_id, child_id)
    same = storage.find_child_by_name(db, owner_id, profile.name)
    if same and same["id"] != child_id:
        raise HTTPException(409, "You already have a child with this name.")
    db.execute(
        "UPDATE child_profile SET name = %s, birth_date = %s, weight_kg = %s, sex = %s, conditions = %s "
        "WHERE id = %s",
        (profile.name, profile.birth_date, profile.weight_kg, profile.sex,
         Jsonb(profile.conditions), child_id))
    return storage.get_child(db, owner_id, child_id)


@router.delete("/children/{child_id}", status_code=204)
def delete_child(child_id: int, db: Db, owner_id: Owner):
    require_child(db, owner_id, child_id)
    db.execute("DELETE FROM child_profile WHERE id = %s", (child_id,))


@router.post("/children/{child_id}/readings", status_code=201)
def save_reading(child_id: int, reading: Reading, db: Db, owner_id: Owner):
    require_child(db, owner_id, child_id)
    add_reading(db, owner_id, child_id, reading.temperature_c)
    return {"saved": True}


@router.post("/record/checks", status_code=201)
def save_check(request: CheckRequest, db: Db, owner_id: Owner):
    result = checker.run_check(request)
    child_id = storage.child_for_check(db, owner_id, request.child)
    details = checker.sentence(", ".join(checker.SYMPTOMS[s]["text"] for s in request.symptoms))
    add_check(db, owner_id, child_id, "check", result, details, result["urgency"]["level"])
    if request.child.temperature_c is not None:
        add_reading(db, owner_id, child_id, request.child.temperature_c)
    return {"child_id": child_id}


@router.post("/record/skin-checks", status_code=201)
def save_skin_check(request: SaveSkinCheck, db: Db, owner_id: Owner):
    require_child(db, owner_id, request.child_id)
    result = checker.run_skin_check(request)
    where = dict(checker.KNOWLEDGE["skin"]["features"][0]["options"])[request.where]
    add_check(db, owner_id, request.child_id, "photo", result,
              f"Photo check, {where.lower()}", result["level"])
    return {"child_id": request.child_id}


@router.delete("/record", status_code=204)
def delete_record(db: Db, owner_id: Owner):
    storage.delete_data(db, owner_id)
