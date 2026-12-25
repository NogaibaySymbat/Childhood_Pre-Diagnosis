from datetime import timedelta

import pytest

from tests.conftest import NOON, PROFILE

CHECK = {
    "child": {"name": "Alina", "age_months": 62, "weight_kg": 18, "temperature_c": 38.6,
              "sex": "girl", "duration": "2_3", "conditions": []},
    "symptoms": ["cough", "fever"],
    "answers": {"sudden_onset": "no", "drinking": "yes", "contact": "no"},
}
SKIN = {"where": "elbow_knee", "color": "pink", "surface": "dry", "edges": "soft",
        "itch": "yes", "fades": "yes"}


def visit(days=1, **changes):
    day = (NOON.date() + timedelta(days=days)).isoformat()
    return {"doctor_id": "aigerim", "day": day, "time": "10:15", "format": "clinic",
            "child_name": "Alina"} | changes


def test_running_a_check_stores_nothing(client):
    assert client.post("/api/checks", json=CHECK).status_code == 200
    assert client.get("/api/children").json() == {"children": [], "other_visits": []}


def test_saved_data_appears_in_the_record_and_can_be_deleted(client):
    child_id = client.post("/api/record/checks", json=CHECK).json()["child_id"]
    skin = client.post("/api/record/skin-checks", json=SKIN | {"child_id": child_id})
    assert skin.status_code == 201
    client.post(f"/api/children/{child_id}/readings", json={"temperature_c": 37.4})
    record = client.get(f"/api/children/{child_id}").json()
    assert (record["child"]["name"], record["child"]["age_months"]) == ("Alina", 62)
    assert [c["source"] for c in record["checks"]] == ["photo", "check"]
    assert [r["temperature_c"] for r in record["readings"]] == [38.6, 37.4]
    client.post("/api/chats", json={"text": "cough"})
    assert client.delete("/api/record").status_code == 204
    assert client.get("/api/children").json()["children"] == []
    assert client.get("/api/chats").json() == []


def test_sessions_cannot_see_each_other(make_client):
    first, second = make_client(), make_client()
    child_id = first.post("/api/record/checks", json=CHECK).json()["child_id"]
    chat = first.post("/api/chats", json={"text": "cough"}).json()
    booked = first.post("/api/visits", json=visit()).json()
    url = f"/api/children/{child_id}"
    assert second.get("/api/children").json()["children"] == []
    assert second.get(url).status_code == 404
    assert second.put(url, json=PROFILE).status_code == 404
    assert second.delete(url).status_code == 404
    assert second.post(f"{url}/readings", json={"temperature_c": 37}).status_code == 404
    assert second.post("/api/record/skin-checks", json=SKIN | {"child_id": child_id}).status_code == 404
    assert second.post("/api/visits", json=visit(time="11:00", child_id=child_id)).status_code == 404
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
