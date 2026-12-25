"""SQLite storage. Every row belongs to one anonymous browser session."""

import json
import os
import secrets
import sqlite3
from datetime import datetime, timedelta, timezone
from pathlib import Path

from fastapi import Request, Response

KAZAKHSTAN = timezone(timedelta(hours=5))
COOKIE = "session"
COOKIE_AGE = 60 * 60 * 24 * 180

SCHEMA = """
CREATE TABLE IF NOT EXISTS child (
    session_id TEXT PRIMARY KEY,
    data TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS saved_check (
    id INTEGER PRIMARY KEY,
    session_id TEXT NOT NULL,
    created_at TEXT NOT NULL,
    source TEXT NOT NULL CHECK (source IN ('check', 'photo')),
    title TEXT NOT NULL,
    details TEXT NOT NULL,
    level TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS reading (
    id INTEGER PRIMARY KEY,
    session_id TEXT NOT NULL,
    created_at TEXT NOT NULL,
    temperature_c REAL NOT NULL
);
CREATE TABLE IF NOT EXISTS visit (
    id INTEGER PRIMARY KEY,
    session_id TEXT NOT NULL,
    doctor_id TEXT NOT NULL,
    day TEXT NOT NULL,
    time TEXT NOT NULL,
    format TEXT NOT NULL,
    child_name TEXT NOT NULL,
    check_data TEXT,
    UNIQUE (doctor_id, day, time)
);
CREATE TABLE IF NOT EXISTS chat (
    id INTEGER PRIMARY KEY,
    session_id TEXT NOT NULL,
    title TEXT NOT NULL,
    updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS message (
    id INTEGER PRIMARY KEY,
    chat_id INTEGER NOT NULL REFERENCES chat(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
    kind TEXT NOT NULL,
    data TEXT NOT NULL
);
"""
SESSION_TABLES = ("child", "saved_check", "reading", "visit", "chat")


def now():
    return datetime.now(KAZAKHSTAN)


def database_path():
    return os.environ.get("DATABASE_PATH", str(Path(__file__).parents[1] / "prediagnose.db"))


def create_tables():
    with sqlite3.connect(database_path()) as connection:
        connection.executescript(SCHEMA)
    connection.close()


async def get_db():
    connection = sqlite3.connect(database_path())
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    try:
        with connection:
            yield connection
    finally:
        connection.close()


async def get_session(request: Request, response: Response):
    session_id = request.cookies.get(COOKIE) or secrets.token_urlsafe(32)
    response.set_cookie(
        COOKIE, session_id, max_age=COOKIE_AGE, httponly=True, samesite="lax",
        secure=request.url.scheme == "https",
    )
    return session_id


def save_child(db, session_id, child):
    db.execute("INSERT OR REPLACE INTO child VALUES (?, ?)",
               (session_id, child.model_dump_json()))


def load_child(db, session_id):
    row = db.execute("SELECT data FROM child WHERE session_id = ?", (session_id,)).fetchone()
    return json.loads(row["data"]) if row else None


def delete_session_data(db, session_id):
    for table in SESSION_TABLES:
        db.execute(f"DELETE FROM {table} WHERE session_id = ?", (session_id,))
