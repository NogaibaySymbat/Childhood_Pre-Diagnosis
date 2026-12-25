import pytest
from fastapi.testclient import TestClient

from app.checker import KNOWLEDGE, SYMPTOMS, questions_for
from app.main import app
from app.models import Child

client = TestClient(app)
ALINA = {"name": "Alina", "age_months": 62, "weight_kg": 18, "temperature_c": 38.6,
         "sex": "girl", "duration": "2_3", "conditions": []}
COLD = ["cough", "runny_nose", "sore_throat", "fever", "tired"]
SAFE = {"rash_fades": "yes", "keeps_fluids": "yes", "drinking": "yes"}


def check(symptoms, answers=None, **child):
    child = ALINA | child
    asked = client.post("/api/questions", json={"child": child, "symptoms": symptoms}).json()
    given = {q["id"]: SAFE.get(q["id"], "no") for q in asked} | (answers or {})
    response = client.post(
        "/api/checks", json={"child": child, "symptoms": symptoms, "answers": given})
    assert response.status_code == 200, response.text
    return response.json()


def level(*args, **kwargs):
    return check(*args, **kwargs)["urgency"]["level"]


def test_design_example():
    asked = questions_for(Child(**ALINA), COLD)
    assert [q["id"] for q in asked] == ["sudden_onset", "swallowing", "drinking", "contact"]
    result = check(COLD, {"swallowing": "a_little"})
    assert [(c["id"], c["match"]) for c in result["conditions"]] == [
        ("cold", "strong"), ("influenza", "possible"), ("strep", "less_likely")]
    assert result["urgency"]["title"] == "See a pediatrician in the next day or two"


@pytest.mark.parametrize("age,temperature,expected", [
    (2, 38.0, "emergency"), (2, 37.9, "today"), (3, 38.0, "soon"), (5, 39.0, "today"),
    (6, 39.0, "soon"), (62, 35.9, "emergency"), (62, 36.0, "home"), (62, 37.9, "home"),
])
def test_age_and_temperature_boundaries(age, temperature, expected):
    assert level(["runny_nose"], age_months=age, temperature_c=temperature) == expected


@pytest.mark.parametrize("symptoms,answers,expected", [
    (["rash"], {"rash_fades": "no"}, "emergency"),
    (["rash"], {"rash_fades": "unsure"}, "today"),
    (["vomiting"], {"keeps_fluids": "no"}, "today"),
    (["cough"], {"drinking": "hardly"}, "today"),
    (["wheezing"], {}, "today"),
])
def test_answers_raise_urgency(symptoms, answers, expected):
    assert level(symptoms, answers, temperature_c=37) == expected


@pytest.mark.parametrize("symptom,question,age", [
    ("rash", "rash_fades", 62), ("wheezing", "breathing_fast", 62),
    ("cough", "breathing_fast_infant", 14), ("vomiting", "keeps_fluids", 62),
    ("diarrhoea", "blood_in_stool", 62), ("tummy_pain", "severe_pain", 62),
])
def test_unsure_about_a_safety_question_means_a_doctor_today(symptom, question, age):
    assert level([symptom], {question: "unsure"}, age_months=age, temperature_c=37) == "today"


def test_a_measured_fever_counts_even_when_it_is_not_selected():
    assert level(["cough"], temperature_c=39) == "soon"


def test_missing_wrong_and_extra_answers_are_named():
    body = {"child": ALINA, "symptoms": ["cough"],
            "answers": {"drinking": "maybe", "ear_discharge": "no"}}
    response = client.post("/api/checks", json=body)
    assert response.status_code == 422
    assert set(response.json()["errors"]) == {"drinking", "contact", "ear_discharge", "sudden_onset"}


def test_unknown_symptom_and_invalid_age_are_rejected():
    assert client.post("/api/questions",
                       json={"child": ALINA, "symptoms": ["magic"]}).status_code == 422
    assert client.post("/api/questions", json={
        "child": ALINA | {"age_months": 216}, "symptoms": ["cough"]}).status_code == 422


def test_unmatched_symptoms_still_get_an_urgency():
    result = check(["headache"], temperature_c=37)
    assert result["conditions"] == []
    assert result["urgency"]["level"] == "home"


def test_every_symptom_and_age_gives_a_valid_result():
    for age in (0, 5, 23, 24, 62, 215):
        for symptom in SYMPTOMS:
            result = check([symptom], age_months=age)
            scores = [c["score"] for c in result["conditions"]]
            assert len(scores) <= 3 and scores == sorted(scores, reverse=True)
            assert all(c["supporting"] for c in result["conditions"])


def test_knowledge_refers_only_to_known_facts():
    answers = {f"{q['id']}={o['value']}" for q in KNOWLEDGE["questions"] for o in q["options"]}
    special = {"duration=4_plus"} | {f"condition:{c}" for c in ("asthma", "immunity", "heart")}
    known = SYMPTOMS.keys() | answers | special
    for c in KNOWLEDGE["conditions"]:
        assert (c["weights"].keys() | c["against"].keys() | set(c["requires_any"])) <= known
    for rule in KNOWLEDGE["urgency_rules"]:
        assert {w for w in rule["when"] if not w.startswith(("age", "temp"))} <= known


SKIN = {"where": "elbow_knee", "color": "pink", "surface": "dry", "edges": "soft", "itch": "yes"}


def test_skin_check():
    result = client.post("/api/skin-checks", json=SKIN | {"fades": "yes"}).json()
    assert (result["conditions"][0]["id"], result["conditions"][0]["match"]) == ("eczema", "strong")
    urgent = client.post("/api/skin-checks", json=SKIN | {"fades": "no"}).json()
    assert (urgent["level"], urgent["conditions"]) == ("emergency", [])
    unsure = client.post("/api/skin-checks", json=SKIN | {"fades": "unsure"}).json()
    assert unsure["level"] == "today"
    assert client.post("/api/skin-checks",
                       json=SKIN | {"fades": "yes", "where": "moon"}).status_code == 422
