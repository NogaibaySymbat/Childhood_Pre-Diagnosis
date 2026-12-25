import os
from datetime import datetime

import psycopg
import pytest
from fastapi.testclient import TestClient

from app import accounts, storage
from app.main import app

NOON = datetime(2027, 1, 11, 12, 0, tzinfo=storage.KAZAKHSTAN)
PROFILE = {"name": "Dias", "birth_date": "2024-06-15", "weight_kg": 12, "sex": "boy",
           "conditions": ["asthma"]}


TABLES = "account, login, child_profile, saved_check, reading, visit, chat, message"


@pytest.fixture(scope="session", autouse=True)
def test_database():
    """Use a separate database. The tests erase it, so the site's own database is never used."""
    url = os.environ.get("TEST_DATABASE_URL", "postgresql://localhost:5432/prediagnose_test")
    if not psycopg.conninfo.conninfo_to_dict(url)["dbname"].endswith("_test"):
        pytest.exit("The name of the test database must end in _test.")
    os.environ["DATABASE_URL"] = url
    storage.create_tables()


@pytest.fixture
def make_client(monkeypatch):
    with storage.connect() as db:
        db.execute(f"TRUNCATE {TABLES} RESTART IDENTITY")
    accounts.failures.clear()
    monkeypatch.setattr(storage, "now", lambda: NOON)
    monkeypatch.setattr("app.doctors.now", lambda: NOON)
    return lambda: TestClient(app)


@pytest.fixture
def client(make_client):
    return make_client()
