# PreDiagnose

**Development of an Intelligent Platform for Preliminary Diagnosis of Childhood Diseases**

Capstone project, group SE-2402.

> This is a student project. The results are preliminary and do not replace a doctor. In an emergency in Kazakhstan, call 103 or 112.

## About the project

When a child gets sick, parents often cannot tell how serious the symptoms are. PreDiagnose helps them describe the symptoms, shows how soon the child needs a doctor and suggests up to three possible conditions.

The platform is for parents and caregivers of children under 18.

## Features

- **Symptom check.** The caregiver enters the child's age, weight, temperature and symptoms, then answers follow-up questions.
- **Urgency level.** The result is one of four levels: emergency, see a doctor today, see a doctor soon, or care at home.
- **Possible conditions.** The platform compares the answers with 14 common childhood conditions, such as influenza, croup, pneumonia and chickenpox.
- **Skin check.** The caregiver adds a photo and describes the rash. The description gives the result, not the photo.
- **Family account.** One parent account holds several children, each with a profile and a health record.
- **Doctor booking.** The caregiver can choose a doctor and a time. Doctors in this demo are fictional.
- **Assistant.** A chat answers common questions in English and Russian.

## How it works

1. The caregiver describes the child and the symptoms.
2. The platform looks for danger signs, such as trouble breathing.
3. Urgency rules decide how soon the child needs a doctor.
4. A separate step ranks the possible conditions.
5. The caregiver sees the result with reasons and care advice.

The platform uses a rule-based engine, not a trained AI model, so each urgency level can be explained. The urgency level never depends on the condition ranking.

## Technologies

| Part | Technology | Location |
|---|---|---|
| Frontend | React, TypeScript, Vite | `frontend/src` |
| Backend | Python, FastAPI | `backend/app` |
| Database | PostgreSQL | `backend/app/storage.py` |
| Rule engine | Python | `backend/app/checker.py` |
| Medical rules | JSON | `backend/app/data/knowledge.json` |
| Tests | pytest, GitHub Actions | `backend/tests` |

## Run the project

You need Python 3.12, Node.js 24 and a running PostgreSQL 16 or later.

Install and build:

```bash
cd frontend && npm ci && npm run build && cd ..
python3 -m venv backend/.venv
backend/.venv/bin/pip install -r backend/requirements-dev.txt
```

Create the databases and the settings file:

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

The API documentation is at <http://127.0.0.1:8000/docs>.

## Develop and test

Add `--reload` to the command above to restart the API after each change. Run the frontend in a second terminal and open <http://localhost:5173>:

```bash
npm --prefix frontend run dev
```

Run the tests. They erase the `prediagnose_test` database each time:

```bash
cd backend && .venv/bin/pytest
```

Run the urgency experiment:

```bash
cd backend && .venv/bin/python -m experiments.urgency
```

## Privacy

- Photos stay on the caregiver's device.
- A check is saved only when the caregiver saves it or books a visit with it.
- Passwords are stored as salted hashes. Five wrong attempts block an email for 15 minutes.

## Limits

- Students wrote the medical rules from public guidance. No clinician has reviewed them.
- Doctors, names and free times are fictional. No message is sent to a clinic.
- A forgotten password cannot be reset, because the site sends no email.
- A public release needs HTTPS, encrypted storage, email confirmation and a legal review.

## Team

- Aruzhan Sabyr
- Symbat Nogaibay
- Zhanat Sagynbayeva
