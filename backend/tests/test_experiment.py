import pytest

from experiments.urgency import run
from tests.test_checker import ALINA, client


def test_every_experiment_run_matches():
    rows = run()
    assert len(rows) == 20
    assert [(c["id"], level) for c, _, level in rows] == [(c["id"], c["expected"]) for c, _, _ in rows]


@pytest.mark.parametrize("sign", ["breathing", "skin_color", "rash_stays", "seizure", "hard_to_wake", "stiff_neck"])
def test_each_danger_sign_alone_is_an_emergency(sign):
    body = {"child": ALINA | {"temperature_c": 37}, "symptoms": ["headache"],
            "answers": {"drinking": "yes"}, "danger_signs": [sign]}
    assert client.post("/api/checks", json=body).json()["urgency"]["level"] == "emergency"


def test_unknown_danger_sign_is_rejected():
    body = {"child": ALINA | {"temperature_c": 37}, "symptoms": ["headache"],
            "answers": {"drinking": "yes"}, "danger_signs": ["other"]}
    assert client.post("/api/checks", json=body).status_code == 422
