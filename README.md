# PreDiagnose

A web app that helps caregivers describe a child's symptoms. It suggests up to three possible conditions and shows how soon to see a doctor.

This is a student demo. The results are preliminary and do not replace a doctor. In an emergency in Kazakhstan, call 103 or 112.

## Pedira design prototype

[Open the Pedira prototype in Figma](https://www.figma.com/design/c1WszBy6fnStNSavGIX0n4/Pedira-%E2%80%93-Childhood-Pre-Diagnosis-Platform--Demo-Prototype-?node-id=0-1).

The prototype shows the child details, symptoms, follow-up questions and results screens. It also illustrates an emergency state, simulated booking, a sample health record and the assistant photo flow. The interface uses the name **PreDiagnose**.

## Run the site

You need Python 3.12, Node.js 24 and a running PostgreSQL 16 or later.

Install and build once:

```bash
cd frontend && npm ci && npm run build && cd ..
python3 -m venv backend/.venv
backend/.venv/bin/pip install -r backend/requirements-dev.txt
```

Create the site's database and a separate one for the tests:

```bash
createdb prediagnose
createdb prediagnose_test
cp backend/.env.example backend/.env
```

Set your PostgreSQL user, password and port in `backend/.env`. Git ignores this file. The site creates its tables when it starts.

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

Run the tests. They erase the `prediagnose_test` database each time:

```bash
cd backend && .venv/bin/pytest
```

Run the PA2 urgency experiment:

```bash
cd backend && .venv/bin/python -m experiments.urgency
```

## PA2 documentation

The [PA2 design-review package](docs/pa2/README.md) contains the requirements, backlog, architecture, design decisions, risks, sprint plan and traceability.

The [proof-of-concept report](docs/pa2/F-proof-of-concept.md) records 20 matching API runs on synthetic cases and 60 passing backend tests. The [repository index](docs/pa2/README.md) explains where the current demo differs from the PA2 scope.

## How it works

| Part | Technology | Location |
|---|---|---|
| Site | React, TypeScript, Vite | `frontend/src` |
| API | Python, FastAPI | `backend/app/main.py` |
| Medical rules | JSON data | `backend/app/data/knowledge.json` |
| Rule engine | Python | `backend/app/checker.py` |
| Accounts and children | Python, FastAPI | `backend/app/accounts.py`, `backend/app/children.py` |
| Storage | PostgreSQL | `backend/app/storage.py` |

The API documentation is at `/docs` while the server runs.

- **Urgency and conditions are separate.** Urgency rules never depend on the condition ranking.
- **A check is not stored** until the caregiver saves it or books a visit with it.
- **Photos stay on the device.** The browser checks light and sharpness. The caregiver's description gives the result.
- **The assistant uses keyword rules** in English and Russian. It does not call an AI service.
- **A parent account holds several children.** Each child has a profile and a health record. The age comes from the birth date.
- **Guests can use the site too.** A cookie links their data to one browser. The data moves to the account when they sign up or sign in.
- **Passwords are stored as salted scrypt hashes.** Five wrong attempts block an email for 15 minutes.

## Limits

- Students wrote the medical rules from public guidance. No clinician has reviewed them.
- Doctors, names and free times are fictional. No message is sent to a clinic.
- The site sends no email, so a forgotten password cannot be reset.
- A public release needs HTTPS, encrypted storage, email confirmation and a legal review.
