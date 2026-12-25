"""Parent accounts: registration, signing in and out, and deletion."""

import hashlib
import hmac
import secrets
import time
from datetime import timedelta

from fastapi import APIRouter, HTTPException, Request, Response
from psycopg.errors import UniqueViolation

from . import storage
from .deps import Db
from .models import AccountDeletion, Credentials, Registration

router = APIRouter(prefix="/api")

SCRYPT = {"n": 2**14, "r": 8, "p": 1}
MAX_FAILURES = 5
FAILURE_WINDOW = 15 * 60
# Recent failed attempts by email. A restart clears them, which is enough for one local server.
failures: dict[str, list[float]] = {}


def hash_password(password, salt=None):
    salt = salt or secrets.token_bytes(16)
    return f"{salt.hex()}${hashlib.scrypt(password.encode(), salt=salt, **SCRYPT).hex()}"


NO_ACCOUNT_HASH = hash_password(secrets.token_hex(16))


def password_matches(password, stored):
    return hmac.compare_digest(hash_password(password, bytes.fromhex(stored.split("$")[0])), stored)


def check_password(email, password, stored):
    recent = [t for t in failures.get(email, []) if time.monotonic() - t < FAILURE_WINDOW]
    if len(recent) >= MAX_FAILURES:
        raise HTTPException(429, "Too many attempts. Try again in 15 minutes.")
    # Hashing also runs for an unknown email, so the answer time does not reveal accounts.
    if password_matches(password, stored or NO_ACCOUNT_HASH) and stored:
        failures.pop(email, None)
        return
    failures[email] = [*recent, time.monotonic()]
    raise HTTPException(401, "The email or password is not correct.")


def public(account):
    return {"name": account["name"], "email": account["email"]}


def sign_in(db, request, response, account_id):
    """Start a login with a new token and move this browser's guest data to the account."""
    if not storage.find_account(db, request):
        storage.move_data(db, storage.guest_token(request), storage.account_owner(account_id))
    token = secrets.token_urlsafe(32)
    expires = storage.now() + timedelta(seconds=storage.COOKIE_AGE)
    old_token = storage.hash_token(request.cookies.get(storage.COOKIE, ""))
    db.execute("DELETE FROM login WHERE token_hash = %s OR expires_at <= %s",
               (old_token, storage.now()))
    db.execute("INSERT INTO login VALUES (%s, %s, %s)",
               (storage.hash_token(token), account_id, expires))
    storage.set_cookie(request, response, token)


@router.get("/account")
def get_account(db: Db, request: Request):
    account = storage.find_account(db, request)
    return {"account": public(account) if account else None}


@router.post("/account", status_code=201)
def register(form: Registration, db: Db, request: Request, response: Response):
    if storage.find_account(db, request):
        raise HTTPException(409, "Sign out before you create another account.")
    try:
        account_id = storage.insert(
            db, "INSERT INTO account (email, name, password_hash, created_at) VALUES (%s, %s, %s, %s)",
            (form.email, form.name, hash_password(form.password),
             storage.now()))
    except UniqueViolation:
        raise HTTPException(409, "This email already has an account. Sign in instead.") from None
    sign_in(db, request, response, account_id)
    return {"account": {"name": form.name, "email": form.email}}


@router.post("/login")
def log_in(form: Credentials, db: Db, request: Request, response: Response):
    account = db.execute("SELECT * FROM account WHERE email = %s", (form.email,)).fetchone()
    check_password(form.email, form.password, account["password_hash"] if account else None)
    sign_in(db, request, response, account["id"])
    return {"account": public(account)}


@router.post("/logout", status_code=204)
def log_out(db: Db, request: Request, response: Response):
    db.execute("DELETE FROM login WHERE token_hash = %s",
               (storage.hash_token(request.cookies.get(storage.COOKIE, "")),))
    storage.set_cookie(request, response, secrets.token_urlsafe(32))


@router.post("/account/delete", status_code=204)
def delete_account(form: AccountDeletion, db: Db, request: Request, response: Response):
    account = storage.find_account(db, request)
    if not account:
        raise HTTPException(401, "Sign in first.")
    check_password(account["email"], form.password, account["password_hash"])
    storage.delete_data(db, storage.account_owner(account["id"]))
    db.execute("DELETE FROM account WHERE id = %s", (account["id"],))
    storage.set_cookie(request, response, secrets.token_urlsafe(32))
