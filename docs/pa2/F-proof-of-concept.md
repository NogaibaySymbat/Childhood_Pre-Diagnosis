# Component F. Proof of concept

## Technical question

Can the current FastAPI urgency endpoint reproduce the reference urgency labels on the
student fixtures, including when the same browser session records a simulated photo event?

## Method and pass condition

Run [experiments.urgency](../../backend/experiments/urgency.py) from `backend/` after
installing [requirements-dev.txt](../../backend/requirements-dev.txt).
The experiment uses [ten synthetic fixtures](../../backend/experiments/urgency_cases.json)
and a temporary SQLite database. Five highest-urgency cases and five controls each run
twice. The paired run adds a chat event with the flag `has_photo: true`. The experiment
requires all twenty API responses to match their fixed labels. The automated regression
test also checks that exactly twenty results are produced.

```sh
cd backend
python -m experiments.urgency
python -m pytest -q
```

## Observed result

Verified against repository revision `7ad0f08` using Python 3.13.1 on macOS.

| Check | Result |
| --- | --- |
| Highest-urgency runs | 10/10 matched |
| Control runs | 10/10 matched |
| Backend pytest suite | 60 passed, one dependency deprecation warning |

## Design effect and remaining verification

The paired results support keeping the symptom-check flow separate from photo metadata.
They do not test photo processing, lab report upload, browser behavior, or clinical
accuracy. There are five distinct highest-urgency fixtures. NFR-2 still requires at least
ten independent clinician-reviewed highest-urgency scenarios and reporting on the full
evaluation set. Rule and case review is pending.
