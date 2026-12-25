from typing import Annotated

from fastapi import Depends, Request, Response
from psycopg import Connection

from . import storage

# "function" commits before the answer is sent, so the next request sees the change.
Db = Annotated[Connection, Depends(storage.get_db, scope="function")]


def get_owner(request: Request, response: Response, db: Db):
    """Return who owns the data in this request: the signed-in account or the guest browser."""
    account = storage.find_account(db, request)
    if account:
        return storage.account_owner(account["id"])
    token = storage.guest_token(request)
    storage.set_cookie(request, response, token)
    return token


Owner = Annotated[str, Depends(get_owner)]
