# PreDiagnose

A web app that helps caregivers describe a child's symptoms. It suggests up to three possible conditions and shows how soon to see a doctor.

This is a student demo. The results are preliminary and do not replace a doctor. In an emergency in Kazakhstan, call 103 or 112.

## Run the site

You need Python 3.12 and Node.js 24.

Install and build once:

```bash
cd frontend && npm ci && npm run build && cd ..
python3 -m venv backend/.venv
backend/.venv/bin/pip install -r backend/requirements-dev.txt
```

Start the site and open <http://127.0.0.1:8000>:

```bash
backend/.venv/bin/uvicorn app.main:app --app-dir backend
```

## Develop

Run the API and the frontend in two terminals. Vite opens the site at <http://localhost:5173> and reloads it after each change.

```bash
backend/.venv/bin/uvicorn app.main:app --app-dir backend --reload
```

```bash
npm --prefix frontend run dev
```

Run the tests:

```bash
cd backend && .venv/bin/pytest
```

Run the PA2 urgency experiment:

```bash
cd backend && .venv/bin/python -m experiments.urgency
```

## PA2 documentation

See the [PA2 design-review package](docs/pa2/README.md).

## How it works

| Part | Technology | Location |
|---|---|---|
| Site | React, TypeScript, Vite | `frontend/src` |
| API | Python, FastAPI | `backend/app/main.py` |
| Medical rules | JSON data | `backend/app/data/knowledge.json` |
| Rule engine | Python | `backend/app/checker.py` |
| Storage | SQLite | `backend/app/storage.py` |

The API documentation is at `/docs` while the server runs.

- **Urgency and conditions are separate.** Urgency rules never depend on the condition ranking.
- **A check is not stored** until the caregiver saves it or books a visit with it.
- **Photos stay on the device.** The browser checks light and sharpness. The caregiver's description gives the result.
- **The assistant uses keyword rules** in English and Russian. It does not call an AI service.
- **There are no accounts.** A cookie links the saved data to one browser. The health record page can delete it all.

## Limits

- Students wrote the medical rules from public guidance. No clinician has reviewed them.
- Doctors, names and free times are fictional. No message is sent to a clinic.
- SQLite and cookie sessions suit a demo. A public release needs accounts, encryption and a legal review.
