from datetime import date

import pytest

from app import storage
from tests.conftest import PROFILE
from tests.test_storage import CHECK, visit

MOTHER = {"name": "Aigul", "email": "Mama@Example.com", "password": "long enough"}
LOGIN = {"email": "mama@example.com", "password": "long enough"}


def names(client):
    return [c["name"] for c in client.get("/api/children").json()["children"]]


def test_register_sign_out_and_sign_in_from_another_browser(make_client):
    home, phone = make_client(), make_client()
    assert home.post("/api/account", json=MOTHER).json()["account"]["email"] == "mama@example.com"
    home.post("/api/children", json=PROFILE)
    assert phone.post("/api/login", json=LOGIN).status_code == 200
    assert names(phone) == ["Dias"]
    assert phone.post("/api/logout").status_code == 204
    assert phone.get("/api/account").json() == {"account": None}
    assert names(phone) == []
    assert names(home) == ["Dias"]


def test_guest_data_moves_to_the_account(make_client):
    guest, other = make_client(), make_client()
    guest.post("/api/record/checks", json=CHECK)
    guest.post("/api/chats", json={"text": "cough"})
    guest.post("/api/account", json=MOTHER)
    assert names(guest) == ["Alina"]
    assert len(guest.get("/api/chats").json()) == 1
    # The same child saved in another browser joins the existing profile.
    other.post("/api/record/checks", json=CHECK)
    other.post("/api/login", json=LOGIN)
    child = other.get("/api/children").json()["children"]
    assert [c["name"] for c in child] == ["Alina"]
    assert len(other.get(f"/api/children/{child[0]['id']}").json()["checks"]) == 2


def test_parent_sees_the_state_of_each_child(client):
    client.post("/api/account", json=MOTHER)
    dias = client.post("/api/children", json=PROFILE).json()
    assert (dias["age_months"], dias["conditions"]) == (30, ["asthma"])
    client.post("/api/record/checks", json=CHECK)
    client.post("/api/visits", json=visit(child_id=dias["id"], child_name="Dias"))
    first, second = client.get("/api/children").json()["children"]
    assert (first["last_check"], first["next_visit"]["time"]) == (None, "10:15")
    assert second["last_check"]["level"] == "soon"
    assert second["last_reading"]["temperature_c"] == 38.6


def test_edit_and_delete_a_child(client):
    child = client.post("/api/children", json=PROFILE).json()
    url = f"/api/children/{child['id']}"
    client.post(f"{url}/readings", json={"temperature_c": 37})
    assert client.post("/api/children", json=PROFILE | {"name": "dias"}).status_code == 409
    assert client.put(url, json=PROFILE | {"weight_kg": 13}).json()["weight_kg"] == 13
    assert client.delete(url).status_code == 204
    assert client.get(url).status_code == 404


@pytest.mark.parametrize("birth,status", [
    ("2027-01-11", 201), ("2027-01-12", 422), ("2009-01-12", 201), ("2009-01-11", 422),
])
def test_birth_date_limits(client, birth, status):
    assert client.post("/api/children", json=PROFILE | {"birth_date": birth}).status_code == status


@pytest.mark.parametrize("changes", [
    {"email": "not an email"}, {"password": "short"}, {"name": " "},
])
def test_registration_rejects_invalid_fields(client, changes):
    assert client.post("/api/account", json=MOTHER | changes).status_code == 422


def test_wrong_passwords_are_refused_and_then_blocked(make_client):
    make_client().post("/api/account", json=MOTHER)
    client = make_client()
    unknown = client.post("/api/login", json=LOGIN | {"email": "other@example.com"})
    wrong = client.post("/api/login", json=LOGIN | {"password": "wrong password"})
    assert (unknown.status_code, unknown.json()) == (wrong.status_code, wrong.json())
    assert wrong.status_code == 401
    for _ in range(4):
        client.post("/api/login", json=LOGIN | {"password": "wrong password"})
    assert client.post("/api/login", json=LOGIN).status_code == 429


def test_email_is_used_once(make_client):
    make_client().post("/api/account", json=MOTHER)
    assert make_client().post("/api/account", json=MOTHER).status_code == 409


def test_a_forged_cookie_does_not_open_an_account(make_client):
    make_client().post("/api/account", json=MOTHER)
    thief = make_client()
    for cookie in ("account:1", "account:1" + " " * 40, "account:1" + "x" * 40):
        thief.cookies.set("session", cookie)
        assert thief.get("/api/account").json() == {"account": None}
        assert names(thief) == []


def test_password_is_not_stored_and_account_can_be_deleted(client):
    client.post("/api/account", json=MOTHER)
    client.post("/api/children", json=PROFILE)
    with storage.connect() as db:
        assert MOTHER["password"] not in str(db.execute("SELECT * FROM account").fetchall())
    assert client.post("/api/account/delete", json={"password": "wrong one"}).status_code == 401
    assert client.post("/api/account/delete", json={"password": "long enough"}).status_code == 204
    with storage.connect() as db:
        for table in ("account", "login", "child_profile"):
            assert db.execute(f"SELECT * FROM {table}").fetchall() == []


def test_age_from_birth_date(make_client):
    assert storage.age_in_months(date(2024, 1, 11)) == 36
    assert storage.age_in_months(date(2024, 1, 12)) == 35
    assert storage.birth_date_for(11) == date(2026, 2, 11)
    assert storage.shift_months(date(2027, 3, 31), -1) == date(2027, 2, 28)
    assert all(storage.age_in_months(storage.birth_date_for(m)) == m for m in range(216))
