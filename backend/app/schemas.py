from datetime import date
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

Role = Literal["admin", "redacteur"]
BlockStatus = Literal["to_review", "validated"]


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ---------- Auth / utilisateurs ----------
class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserCreate(BaseModel):
    email: str = Field(min_length=3, max_length=255)
    full_name: str = Field(default="", max_length=255)
    password: str = Field(min_length=6, max_length=72)
    role: Role = "redacteur"


class UserUpdate(BaseModel):
    full_name: str | None = Field(default=None, max_length=255)
    password: str | None = Field(default=None, min_length=6, max_length=72)
    role: Role | None = None
    is_active: bool | None = None


class UserOut(ORMModel):
    id: int
    email: str
    full_name: str
    role: Role
    is_active: bool


# ---------- Réunions ----------
class ParticipantCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    role: str = Field(default="", max_length=255)


class ParticipantOut(ORMModel):
    id: int
    name: str
    role: str


class MeetingCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    meeting_date: date
    agenda: str = ""


class MeetingUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    meeting_date: date | None = None
    agenda: str | None = None


class MeetingOut(ORMModel):
    id: int
    title: str
    meeting_date: date
    agenda: str
    video_filename: str | None
    has_video: bool


class MeetingDetail(MeetingOut):
    participants: list[ParticipantOut] = []


# ---------- Thèmes et blocs ----------
class ThemeCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)


class ThemeOut(ORMModel):
    id: int
    name: str


class BlockCreate(BaseModel):
    start_time: float = Field(ge=0)
    end_time: float = Field(ge=0)
    text: str = ""
    participant_id: int | None = None
    theme_id: int | None = None
    status: BlockStatus = "to_review"

    @model_validator(mode="after")
    def check_times(self):
        if self.start_time >= self.end_time:
            raise ValueError("start_time doit être strictement inférieur à end_time")
        return self


class BlockUpdate(BaseModel):
    start_time: float | None = Field(default=None, ge=0)
    end_time: float | None = Field(default=None, ge=0)
    text: str | None = None
    participant_id: int | None = None
    theme_id: int | None = None
    status: BlockStatus | None = None


class BlockOut(ORMModel):
    id: int
    meeting_id: int
    start_time: float
    end_time: float
    text: str
    status: BlockStatus
    participant: ParticipantOut | None
    theme: ThemeOut | None
