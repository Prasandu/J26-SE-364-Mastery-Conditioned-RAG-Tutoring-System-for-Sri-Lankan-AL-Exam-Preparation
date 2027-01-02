from datetime import datetime

from pydantic import BaseModel, Field

from app.schemas.practice import AnswerOptionOut
from app.services.teaching.solution import Solution


class ReportItem(BaseModel):
    """One question the student got wrong, with the right answer and how to get it."""

    # The Review mistakes question, or None for one of the practice questions.
    flagged_question_id: int | None
    paper: str | None
    topic: str
    sub_topic: str | None = None
    question_text: str
    options: list[AnswerOptionOut] = Field(default_factory=list)
    your_answers: list[str]
    right_answer: str | None
    # How to get it: solved by the AI and saved, or None until the student asks for it.
    solution: Solution | None = None
    # How to get it, as a teacher wrote it. Practice questions only.
    written_steps: str | None = None
    done: bool  # answered right since


class TopicCount(BaseModel):
    topic: str
    wrong: int
    done: int


class MisconceptionSummaryResponse(BaseModel):
    misconception_id: str
    note: str  # "It looks like you may have ..."
    tip: str
    times: int  # how many wrong answers showed it


class WivaranaReportResponse(BaseModel):
    generated_at: datetime
    # Still to do first.
    items: list[ReportItem]
    # The topic with the most left to do first.
    topics: list[TopicCount]
    # Empty unless they are turned on for students (settings.misconceptions_for_students).
    misconceptions: list[MisconceptionSummaryResponse] = Field(default_factory=list)
