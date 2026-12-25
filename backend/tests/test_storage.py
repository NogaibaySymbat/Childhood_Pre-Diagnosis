from datetime import datetime, timedelta

import pytest
from fastapi.testclient import TestClient

from app import storage
from app.main import app

NOON = datetime(2027, 1, 11, 12, 0, tzinfo=storage.KAZAKHSTAN)
CHECK = {
    "child": {"name": "Alina", "age_months": 62, "weight_kg": 18, "temperature_c": 38.6,
              "sex": "girl", "duration": "2_3", "conditions": []},
    "symptoms": ["cough", "fever"],
    "answers": {"sudden_onset": "no", "drinking": "yes", "contact": "no"},
}
SKIN = {"where": "elbow_knee", "color": "pink", "surface": "dry", "edges": "soft",
        "itch": "yes", "fades": "yes"}


@pytest.fixture
def make_client(tmp_path, monkeypatch):
    monkeypatch.setenv("DATABASE_PATH", str(tmp_path / "test.db"))
    monkeypatch.setattr(storage, "now", lambda: NOON)
    monkeypatch.setattr("app.doctors.now", lambda: NOON)
    storage.create_tables()
    return lambda: TestClient(app)


@pytest.fixture
def client(make_client):
    return make_client()


def visit(days=1, **changes):
    day = (NOON.date() + timedelta(days=days)).isoformat()
    return {"doctor_id": "aigerim", "day": day, "time": "10:15", "format": "clinic",
            "child_name": "Alina"} | changes


def test_running_a_check_stores_nothing(client):
    assert client.post("/api/checks", json=CHECK).status_code == 200
    assert client.get("/api/record").json() == {
        "child": None, "checks": [], "readings": [], "visits": []}


def test_saved_data_appears_in_the_record_and_can_be_deleted(client):
    assert client.post("/api/record/checks", json=CHECK).status_code == 201
    assert client.post("/api/record/skin-checks", json=SKIN).status_code == 201
    assert client.post("/api/record/readings", json={"temperature_c": 37.4}).status_code == 201
    record = client.get("/api/record").json()
    assert record["child"]["name"] == "Alina"
    assert [c["source"] for c in record["checks"]] == ["photo", "check"]
    assert [r["temperature_c"] for r in record["readings"]] == [38.6, 37.4]
    client.post("/api/chats", json={"text": "cough"})
    assert client.delete("/api/record").status_code == 204
    assert client.get("/api/record").json()["checks"] == []
    assert client.get("/api/chats").json() == []


def test_sessions_cannot_see_each_other(make_client):
    first, second = make_client(), make_client()
    first.post("/api/record/checks", json=CHECK)
    chat = first.post("/api/chats", json={"text": "cough"}).json()
    booked = first.post("/api/visits", json=visit()).json()
    assert second.get("/api/record").json()["checks"] == []
    assert second.get(f"/api/chats/{chat['id']}").status_code == 404
    assert second.delete(f"/api/visits/{booked['id']}").status_code == 404


def test_a_time_can_be_booked_once_and_freed(make_client):
    first, second = make_client(), make_client()
    booked = first.post("/api/visits", json=visit(check=CHECK))
    assert booked.status_code == 201
    assert second.post("/api/visits", json=visit()).status_code == 409
    url = f"/api/doctors/aigerim/times?day={visit()['day']}"
    assert "10:15" not in second.get(url).json()["free"]
    assert first.delete(f"/api/visits/{booked.json()['id']}").status_code == 204
    assert "10:15" in second.get(url).json()["free"]


@pytest.mark.parametrize("changes,status", [
    ({"days": 0, "time": "11:00"}, 409), ({"days": 0, "time": "14:30"}, 201),
    ({"days": -1}, 409), ({"days": 31}, 409), ({"time": "03:00"}, 409),
    ({"doctor_id": "nobody"}, 404),
])
def test_booking_limits(client, changes, status):
    assert client.post("/api/visits", json=visit(**changes)).status_code == status


def test_specialist_recommendation(client):
    def recommended(condition):
        doctors = client.get("/api/doctors", params={"condition": condition}).json()
        return [d["id"] for d in doctors if d["recommended"]]
    assert recommended("cold") == ["aigerim"]
    assert recommended("otitis") == ["daniyar"]
    assert recommended("pneumonia") == ["elena"]


@pytest.mark.parametrize("text,action", [
    ("She has a fever and a cough", "check"), ("У ребёнка температура и кашель", "check"),
    ("He had a seizure and has a cough", "emergency"), ("Он задыхается", "emergency"),
    ("Красная сыпь на руке", "photo"), ("I want to book a doctor", "doctor"),
    ("No fever, just a rash", "photo"), ("Hello", "help"),
])
def test_assistant_replies(client, text, action):
    messages = client.post("/api/chats", json={"text": text}).json()["messages"]
    assert messages[1]["data"]["action"] == action


def test_photo_chat(client):
    chat = client.post("/api/chats", json={"text": "It itches", "has_photo": True}).json()
    assert [m["kind"] for m in chat["messages"]] == ["photo"]
    client.post(f"/api/chats/{chat['id']}/skin-checks", json=SKIN)
    kinds = [m["kind"] for m in client.get(f"/api/chats/{chat['id']}").json()["messages"]]
    assert kinds == ["photo", "text", "skin_result"]
    urgent = client.post("/api/chats", json={"text": "blue lips", "has_photo": True}).json()
    assert urgent["messages"][1]["data"]["action"] == "emergency"
    assert client.post("/api/chats", json={"text": "  "}).status_code == 422
