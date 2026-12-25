from datetime import date
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator, model_validator

from . import storage

MAX_AGE_MONTHS = 215
Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=40)]
Conditions = list[Literal["asthma", "allergy", "diabetes", "heart", "born_early", "immunity"]]


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Child(Strict):
    name: Name
    age_months: int = Field(ge=0, le=MAX_AGE_MONTHS)
    weight_kg: float = Field(gt=0.5, le=150)
    temperature_c: float | None = Field(default=None, ge=30, le=43)
    sex: Literal["girl", "boy", "unspecified"] = "unspecified"
    duration: Literal["today", "2_3", "4_plus"]
    conditions: Conditions = []


class QuestionsRequest(Strict):
    child: Child
    symptoms: list[str] = Field(min_length=1, max_length=20)


class CheckRequest(QuestionsRequest):
    answers: dict[str, str]
    danger_signs: list[str] = []


class SkinCheckRequest(Strict):
    fades: Literal["yes", "no", "unsure"]
    where: str
    color: str
    surface: str
    edges: str
    itch: str
    child_name: Name = "Your child"


class ChildProfile(Strict):
    name: Name
    birth_date: date
    weight_kg: float = Field(gt=0.5, le=150)
    sex: Literal["girl", "boy", "unspecified"] = "unspecified"
    conditions: Conditions = []

    @field_validator("birth_date")
    @classmethod
    def supported_age(cls, value):
        if value > storage.now().date() or storage.age_in_months(value) > MAX_AGE_MONTHS:
            raise ValueError("The child must be from 0 to 17 years old.")
        return value


class SaveSkinCheck(SkinCheckRequest):
    child_id: int


class Credentials(Strict):
    email: Annotated[str, StringConstraints(strip_whitespace=True, to_lower=True, max_length=254,
                                            pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$")]
    password: str = Field(max_length=200)


class Registration(Credentials):
    name: Name
    password: str = Field(min_length=8, max_length=200)


class AccountDeletion(Strict):
    password: str = Field(max_length=200)


class Reading(Strict):
    temperature_c: float = Field(ge=30, le=43)


class VisitRequest(Strict):
    doctor_id: str
    day: date
    time: str
    format: Literal["video", "clinic", "home"]
    child_name: Name
    child_id: int | None = None
    check: CheckRequest | None = None


class Message(Strict):
    text: Annotated[str, StringConstraints(strip_whitespace=True, max_length=1000)] = ""
    has_photo: bool = False

    @model_validator(mode="after")
    def not_empty(self):
        if not self.text and not self.has_photo:
            raise ValueError("Write a message or add a photo.")
        return self
