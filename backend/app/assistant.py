"""Keyword replies for the chat. No external AI service is used."""

import re

from .checker import SYMPTOMS

# Each entry holds word stems in English and Russian.
DANGER = {
    "trouble breathing": (r"can.?t breathe", r"cannot breathe", r"struggling to breathe", r"not breathing",
                          r"trouble breathing", r"задыха", r"не дышит", r"трудно дышать"),
    "blue or grey skin or lips": (r"blue lips", r"lips are blue", r"blue skin", r"grey skin", r"посинел", r"синие губы"),
    "a seizure": (r"seizure", r"convulsion", r"судорог"),
    "being hard to wake": (r"unconscious", r"won.?t wake", r"hard to wake", r"not waking",
                           r"без сознания", r"не просыпается"),
    "a stiff neck": (r"stiff neck", r"не наклоняет голову"),
    "a rash that does not fade": (r"rash (does not|doesn.?t|won.?t) fade", r"сыпь не бледнеет"),
}
SYMPTOM_WORDS = {
    "fever": (r"fever", r"temperature", r"температур", r"жар\b"),
    "cough": (r"cough", r"кашел", r"кашля"),
    "runny_nose": (r"runny nose", r"stuffy nose", r"насморк", r"сопли"),
    "sore_throat": (r"sore throat", r"throat hurts", r"болит горло", r"горло болит"),
    "ear_pain": (r"ear ?ache", r"ear pain", r"ear hurts", r"болит ухо", r"ухо болит"),
    "hoarse_voice": (r"hoarse", r"хрип(лый|нет)", r"осип"),
    "wheezing": (r"wheez", r"свист"),
    "headache": (r"headache", r"head hurts", r"болит голова", r"голова болит"),
    "tired": (r"\btired", r"sleepy", r"вял(ый|ая)", r"устал"),
    "tummy_pain": (r"tummy", r"stomach", r"belly", r"болит живот", r"живот болит"),
    "vomiting": (r"vomit", r"throwing up", r"рвот", r"рвет", r"рвёт"),
    "diarrhoea": (r"diarrh", r"loose stool", r"понос", r"диаре"),
    "constipation": (r"constipat", r"запор"),
}
SKIN = (r"rash", r"\bspots?\b", r"itch", r"\bskin\b", r"patch", r"swelling", r"сыпь", r"пятн", r"зуд", r"чеш")
DOCTOR = (r"doctor", r"appointment", r"\bbook", r"\bvisit", r"врач", r"запис", r"доктор")
NEGATION = re.compile(r"(\bno|\bnot|\bwithout|n['’]t have|\bнет|\bбез)\s+(a\s+|any\s+)?$")


def mentioned(text, patterns):
    return any(
        not NEGATION.search(text[:match.start()])
        for pattern in patterns for match in re.finditer(pattern, text)
    )


def reply_to(text):
    """Return one structured reply. Danger signs always come first."""
    text = text.lower()
    signs = [name for name, patterns in DANGER.items() if mentioned(text, patterns)]
    if signs:
        return {"action": "emergency",
                "text": f"You mentioned {', '.join(signs)}. Call 103 or 112 now. "
                        "Do not wait for an online answer."}
    symptoms = [s for s, patterns in SYMPTOM_WORDS.items() if mentioned(text, patterns)]
    if symptoms:
        names = ", ".join(SYMPTOMS[s]["text"] for s in symptoms)
        return {"action": "check", "symptoms": symptoms,
                "text": f"I noted: {names}. A short symptom check will show what this may be "
                        "and how urgent it is."}
    if mentioned(text, SKIN):
        return {"action": "photo",
                "text": "For a skin problem, add a photo and describe what you see. "
                        "I will ask one safety question first."}
    if mentioned(text, DOCTOR):
        return {"action": "doctor", "text": "You can choose a doctor and a time that suits you."}
    return {"action": "help",
            "text": "I did not recognize a symptom in this message. Name what you see, for example "
                    "“fever and cough”, or start a symptom check."}


def title_for(text):
    text = " ".join(text.split())
    return text if len(text) <= 32 else text[:31].rstrip() + "…"
