from datetime import date
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=40)]


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Child(Strict):
    name: Name
    age_months: int = Field(ge=0, le=215)
    weight_kg: float = Field(gt=0.5, le=150)
    temperature_c: float | None = Field(default=None, ge=30, le=43)
    sex: Literal["girl", "boy", "unspecified"] = "unspecified"
    duration: Literal["today", "2_3", "4_plus"]
    conditions: list[Literal["asthma", "allergy", "diabetes", "heart", "born_early", "immunity"]] = []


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


class Reading(Strict):
    temperature_c: float = Field(ge=30, le=43)


class VisitRequest(Strict):
    doctor_id: str
    day: date
    time: str
    format: Literal["video", "clinic", "home"]
    child_name: Name
    check: CheckRequest | None = None


class Message(Strict):
    text: Annotated[str, StringConstraints(strip_whitespace=True, max_length=1000)] = ""
    has_photo: bool = False

    @model_validator(mode="after")
    def not_empty(self):
        if not self.text and not self.has_photo:
            raise ValueError("Write a message or add a photo.")
        return self
