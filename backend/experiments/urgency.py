"""PA2 proof of concept: urgency cases sent to the real API, with and without a photo.

Run from the backend folder: python -m experiments.urgency
"""

import json
import os
import sys
import tempfile
from pathlib import Path

from fastapi.testclient import TestClient

from app import storage
from app.main import app

CASES = json.loads(Path(__file__).with_name("urgency_cases.json").read_text(encoding="utf-8"))["cases"]
NO_PROBLEM = {"rash_fades": "yes", "keeps_fluids": "yes", "drinking": "yes"}


def run_case(client, case, with_photo):
    if with_photo:
        # A photo message in the same session must not change the result of the check.
        client.post("/api/chats", json={"text": "", "has_photo": True}).raise_for_status()
    body = {
        "child": {"name": case["id"], "age_months": case["age_months"], "weight_kg": 10,
                  "temperature_c": case["temperature_c"], "duration": "2_3"},
        "symptoms": case["symptoms"],
    }
    questions = client.post("/api/questions", json=body).raise_for_status().json()
    answers = {q["id"]: NO_PROBLEM.get(q["id"], "no") for q in questions} | case["answers"]
    result = client.post("/api/checks", json=body | {
        "answers": answers, "danger_signs": case["danger_signs"]}).raise_for_status().json()
    return result["urgency"]["level"]


def run():
    with tempfile.TemporaryDirectory() as folder:
        previous = os.environ.get("DATABASE_PATH")
        os.environ["DATABASE_PATH"] = str(Path(folder) / "experiment.db")
        try:
            storage.create_tables()
            return [
                (case, with_photo, run_case(TestClient(app), case, with_photo))
                for case in CASES for with_photo in (False, True)
            ]
        finally:
            if previous is None:
                del os.environ["DATABASE_PATH"]
            else:
                os.environ["DATABASE_PATH"] = previous


def main():
    rows = run()
    print(f"{'case':6}{'photo':7}{'expected':11}{'actual':11}result")
    for case, with_photo, level in rows:
        verdict = "PASS" if level == case["expected"] else "FAIL"
        print(f"{case['id']:6}{'yes' if with_photo else 'no':7}{case['expected']:11}{level:11}{verdict}")
    urgent = [level == c["expected"] for c, _, level in rows if c["expected"] == "emergency"]
    control = [level == c["expected"] for c, _, level in rows if c["expected"] != "emergency"]
    print(f"\nHighest-urgency runs: {sum(urgent)}/{len(urgent)}. Control runs: {sum(control)}/{len(control)}.")
    print(f"Pass condition (all highest-urgency runs match): {'PASS' if all(urgent) else 'FAIL'}")
    print("Expected levels come from public guidance. Clinician review is pending.")
    return 0 if all(urgent) and all(control) else 1


if __name__ == "__main__":
    sys.exit(main())
