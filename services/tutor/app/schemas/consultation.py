from typing import Annotated, Literal

from pydantic import BaseModel, Field, StringConstraints

from app.schemas.tutor import ChatTurn
from app.services.consultation.chat import ConsultStatus

MAX_MESSAGE_LENGTH = 1000
# How much of the earlier talk a reply is written with. A talk needs more than a Chemistry question.
MAX_TALK_HISTORY = 6


class ConsultRequest(BaseModel):
    message: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=MAX_MESSAGE_LENGTH)
    ]
    language: Literal["en", "si"] = "en"
    # The turns before this message, oldest first. The server keeps no talk of its own.
    history: Annotated[list[ChatTurn], Field(max_length=MAX_TALK_HISTORY)] = Field(default_factory=list)


class ConsultResponse(BaseModel):
    status: ConsultStatus
    answer: str
    language: Literal["en", "si"]
    short_answers: list[str]


class WeakTopicResponse(BaseModel):
    question_code: str
    unit: str
    topic_id: str
    reason: str
    prerequisite_names: list[str]


class ConsultationResponse(BaseModel):
    has_data: bool
    weak_topics: list[WeakTopicResponse]
    revision_plan: str
    wellness_tips: list[str]
