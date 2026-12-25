from datetime import timedelta

from .storage import now

DOCTORS = [
    {"id": "aigerim", "name": "Dr. Aigerim Sadykova", "role": "Pediatrician", "years": 12},
    {"id": "daniyar", "name": "Dr. Daniyar Omarov", "role": "Children’s ENT", "years": 18},
    {"id": "elena", "name": "Dr. Elena Voronina", "role": "Children’s pulmonologist", "years": 24},
]
BY_ID = {d["id"]: d for d in DOCTORS}
TIMES = ("09:30", "10:15", "11:00", "14:30", "16:00", "17:45")
BOOKING_DAYS = 30
SPECIALISTS = {
    "otitis": "daniyar", "strep": "daniyar",
    "viral_wheeze": "elena", "bronchiolitis": "elena", "pneumonia": "elena",
}


def list_doctors(condition=None):
    recommended = SPECIALISTS.get(condition, "aigerim")
    return [d | {"recommended": d["id"] == recommended} for d in DOCTORS]


def free_times(db, doctor_id, day):
    current = now()
    if not current.date() <= day <= current.date() + timedelta(days=BOOKING_DAYS):
        return []
    taken = {row["time"] for row in db.execute(
        "SELECT time FROM visit WHERE doctor_id = ? AND day = ?", (doctor_id, day.isoformat()))}
    is_today = day == current.date()
    return [t for t in TIMES
            if t not in taken and not (is_today and t <= current.strftime("%H:%M"))]
