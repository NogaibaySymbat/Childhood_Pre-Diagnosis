"""Rule-based symptom check. Urgency and condition ranking are calculated separately."""

import json
from pathlib import Path

from .models import Child, CheckRequest, SkinCheckRequest

KNOWLEDGE = json.loads(
    (Path(__file__).parent / "data" / "knowledge.json").read_text(encoding="utf-8")
)
DANGER_SIGNS = {sign["id"]: sign["text"] for sign in KNOWLEDGE["danger_signs"]}
SYMPTOMS = {s["id"]: s for group in KNOWLEDGE["symptom_groups"] for s in group["symptoms"]}
LEVELS = ("home", "soon", "today", "emergency")
FEVER_FROM = 38.0
# A few answers should not look certain, so scores are measured against at least this much evidence.
MIN_EVIDENCE = 8
MAX_SCORE = 0.95
MIN_SCORE = 0.15

URGENCY_TEXT = {
    "home": ("You can care for {name} at home for now", "No danger signs were reported."),
    "soon": ("See a pediatrician in the next day or two", "No danger signs were reported."),
    "today": ("See a doctor today", "Do not wait for the symptoms to pass on their own."),
    "emergency": ("Call an ambulance now", "Call 103 or 112. Do not wait."),
}
PRONOUNS = {
    "girl": ("she", "her", "her"),
    "boy": ("he", "him", "his"),
    "unspecified": ("they", "them", "their"),
}


class InvalidCheck(ValueError):
    def __init__(self, errors):
        super().__init__("Invalid check")
        self.errors = errors


def join(items):
    return items[0] if len(items) == 1 else f"{', '.join(items[:-1])} and {items[-1]}"


def sentence(text):
    return text[:1].upper() + text[1:]


def check_symptoms(symptoms):
    unknown = sorted(set(symptoms) - SYMPTOMS.keys())
    if unknown:
        raise InvalidCheck({"symptoms": f"Unknown symptoms: {', '.join(unknown)}."})


def questions_for(child: Child, symptoms):
    check_symptoms(symptoms)
    _, obj, _ = PRONOUNS[child.sex]
    present = present_symptoms(child, symptoms)
    questions = []
    for q in KNOWLEDGE["questions"]:
        if q["any_symptom"] and not present & set(q["any_symptom"]):
            continue
        if q["max_age_months"] is not None and child.age_months >= q["max_age_months"]:
            continue
        if q["id"] == "breathing_fast_infant" and "wheezing" in present:
            continue  # The same question is already asked because of the wheezing.
        text = q["text"].replace("{name}", child.name).replace("{object}", obj)
        questions.append({k: q[k] for k in ("id", "help", "options")} | {"text": text})
    return questions


def present_symptoms(child, symptoms):
    has_fever = child.temperature_c is not None and child.temperature_c >= FEVER_FROM
    return set(symptoms) | ({"fever"} if has_fever else set())


def facts_for(child, symptoms, answers):
    return (
        present_symptoms(child, symptoms)
        | {f"{k}={v}" for k, v in answers.items()}
        | {f"condition:{c}" for c in child.conditions}
        | {f"duration={child.duration}"}
    )


def holds(condition, child, facts):
    if condition.startswith("age<"):
        return child.age_months < int(condition[4:])
    if condition.startswith("temp>="):
        return child.temperature_c is not None and child.temperature_c >= float(condition[6:])
    if condition.startswith("temp<"):
        return child.temperature_c is not None and child.temperature_c < float(condition[5:])
    return condition in facts


def assess_urgency(child, facts, danger_signs=()):
    if danger_signs:
        return "emergency", [DANGER_SIGNS[sign] for sign in danger_signs]
    matched = [
        rule for rule in KNOWLEDGE["urgency_rules"]
        if all(holds(condition, child, facts) for condition in rule["when"])
    ]
    level = max((rule["level"] for rule in matched), key=LEVELS.index, default="home")
    return level, [rule["reason"] for rule in matched if rule["level"] == level]


def match_label(score):
    return "strong" if score >= 0.7 else "possible" if score >= 0.4 else "less_likely"


def fact_text(fact):
    if fact in SYMPTOMS:
        return SYMPTOMS[fact]["text"]
    return KNOWLEDGE["answer_texts"].get(fact)


def rank_conditions(child, facts):
    ranked = []
    for c in KNOWLEDGE["conditions"]:
        if not c["min_age_months"] <= child.age_months < c["max_age_months"]:
            continue
        if not facts & set(c["requires_any"]):
            continue
        supporting = [f for f in c["weights"] if f in facts]
        against = [c["against"][f] for f in c["against"] if f in facts]
        evidence = sum(c["weights"][f] for f in supporting) - sum(weight for weight, _ in against)
        # Alternatives such as infant and general questions make the full total unreachable.
        possible = max(MIN_EVIDENCE, 0.8 * sum(c["weights"].values()))
        score = min(MAX_SCORE, evidence / possible)
        if score < MIN_SCORE:
            continue
        ranked.append({
            "id": c["id"],
            "name": c["name"],
            "icd10": c["icd10"],
            "score": round(score, 2),
            "match": match_label(score),
            "supporting": [t for t in map(fact_text, supporting) if t],
            "against": [text for _, text in against],
        })
    ranked.sort(key=lambda c: (-c["score"], c["id"]))
    top = ranked[:3]
    for position, condition in enumerate(top):
        condition["explanation"] = explain(condition, position == 0)
    return top


def explain(condition, is_first):
    text = sentence(join(condition["supporting"]))
    verb = "fits" if len(condition["supporting"]) == 1 else "fit"
    if condition["against"]:
        return f"{text} {verb}, but {join(condition['against'])}."
    return f"{text} {verb}{' best' if is_first else ''}."


def care_advice(child, facts, level):
    subject, obj, _ = PRONOUNS[child.sex]
    they = subject == "they"
    home = ["Offer drinks little and often", f"Let {obj} rest and stay at home"]
    if "fever" in facts:
        home.append("Check the temperature through the day")
    if facts & {"rash", "itching", "dry_patches"}:
        home.append("Keep nails short, so scratching does less harm")
    home.append("Ask a doctor or pharmacist before giving medicine")

    sooner = [] if level == "today" else ["Fever lasts 5 days or more"]
    sooner.append(f"{sentence(subject)} {'drink or pee' if they else 'drinks or pees'} much less")
    if "ear_pain" not in facts:
        sooner.append("Ear pain appears")
    if "rash" not in facts:
        sooner.append("A rash appears")
    sooner.append(f"{sentence(subject)} {'get' if they else 'gets'} worse instead of better")
    return home, sooner


def validate_answers(questions, answers):
    errors = {}
    known = {q["id"]: {o["value"] for o in q["options"]} for q in questions}
    for field, options in known.items():
        if field not in answers:
            errors[field] = "Answer this question."
        elif answers[field] not in options:
            errors[field] = "Choose one of the answers."
    for field in answers.keys() - known.keys():
        errors[field] = "This question does not apply."
    if errors:
        raise InvalidCheck(errors)


def run_check(request: CheckRequest):
    child = request.child
    validate_answers(questions_for(child, request.symptoms), request.answers)
    if set(request.danger_signs) - DANGER_SIGNS.keys():
        raise InvalidCheck({"danger_signs": "Choose signs from the list."})
    facts = facts_for(child, request.symptoms, request.answers)
    level, reasons = assess_urgency(child, facts, request.danger_signs)
    subject, _, possessive = PRONOUNS[child.sex]
    title, text = URGENCY_TEXT[level]
    if level != "emergency":
        verb = "are" if subject == "they" else "is"
        text += f" If breathing gets hard or {subject} {verb} difficult to wake, call 103."
    conditions = rank_conditions(child, facts)
    home, sooner = care_advice(child, facts, level)
    lowers = [
        label for fact, label in (
            ("drinking=yes", "drinking as usual"),
            ("rash_fades=yes", "the rash fades when pressed"),
            ("breathing_fast=no", "breathing at a normal speed"),
            ("breathing_fast_infant=no", "breathing at a normal speed"),
        ) if fact in facts
    ] + ["no danger signs reported"]
    return {
        "title": f"This looks most like {article(conditions[0]['name'])}" if conditions
                 else "No supported condition matches these answers",
        "summary": f"Preliminary result for {child.name}, based on {possessive} age, symptoms and "
                   "your answers. It is not a diagnosis: only a doctor can confirm the cause.",
        "conditions": conditions,
        "urgency": {
            "level": level,
            "title": title.replace("{name}", child.name),
            "text": text,
            "reasons": reasons,
        },
        "lowers_risk": [] if level == "emergency" else lowers,
        "home_advice": home,
        "see_doctor_if": sooner,
    }


def article(name):
    lowered = name[0].lower() + name[1:]
    return f"a {lowered}" if name in ("Common cold", "Middle ear infection") else lowered


def run_skin_check(request: SkinCheckRequest):
    skin = KNOWLEDGE["skin"]
    chosen = request.model_dump(exclude={"fades", "child_name"})
    errors = {
        f["id"]: "Choose one of the answers." for f in skin["features"]
        if chosen[f["id"]] not in {value for value, _ in f["options"]}
    }
    if errors:
        raise InvalidCheck(errors)
    if request.fades == "no":
        return {"level": "emergency", "title": "Call an ambulance now", "conditions": [],
                "home_advice": [], "see_doctor_if": []}

    facts = {f"{k}={v}" for k, v in chosen.items()}
    ranked = []
    for c in skin["conditions"]:
        score = min(MAX_SCORE, sum(w for f, w in c["weights"].items() if f in facts)
                    / (0.95 * sum(c["weights"].values())))
        if score >= MIN_SCORE:
            ranked.append({k: c[k] for k in ("id", "name", "icd10")}
                          | {"score": round(score, 2), "match": match_label(score)})
    ranked.sort(key=lambda c: (-c["score"], c["id"]))
    needs_doctor = request.fades == "unsure" or (
        ranked and ranked[0]["id"] in ("impetigo", "chickenpox")
    )
    return {
        "level": "today" if needs_doctor else "home",
        "title": f"This looks most like {article(ranked[0]['name'])}" if ranked
                 else "No supported skin condition matches",
        "conditions": ranked[:3],
        "home_advice": ["Fragrance-free moisturizer, often", "Soft cotton sleeves",
                        "Short nails, so scratching does less harm"],
        "see_doctor_if": ["The patch spreads, weeps or crusts", "It becomes hot, swollen or painful",
                          f"{request.child_name} gets a fever or cannot sleep"],
    }
