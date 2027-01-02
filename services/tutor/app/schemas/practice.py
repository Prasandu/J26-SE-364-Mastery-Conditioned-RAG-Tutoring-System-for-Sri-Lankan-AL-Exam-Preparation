from datetime import datetime

from pydantic import BaseModel, Field

from app.schemas.questions import MisconceptionOut
from app.services.teaching.solution import Solution

# Bounds on free-text fields from other components, consistent with the
# other POST endpoints' input validation (see tutor.py, questions.py).
MAX_QUESTION_TEXT_LENGTH = 4000
MAX_ANSWER_LENGTH = 500
# Room for a whole written answer.
MAX_NEW_ANSWER_LENGTH = 3000
MAX_TOPIC_LENGTH = 200
MAX_STUDENT_ID_LENGTH = 100


class FlagQuestionRequest(BaseModel):
    student_id: str = Field(max_length=MAX_STUDENT_ID_LENGTH)
    # Which upstream component/paper this came from, e.g. "model_paper".
    source: str = Field(max_length=50)
    question_text: str = Field(max_length=MAX_QUESTION_TEXT_LENGTH)
    topic: str = Field(max_length=MAX_TOPIC_LENGTH)
    sub_topic: str | None = Field(default=None, max_length=MAX_TOPIC_LENGTH)
    unit: str | None = Field(default=None, max_length=20)
    # Optional link into the GraphRAG concept graph, e.g. "U02-ELECTRONEGATIVITY".
    concept_id: str | None = Field(default=None, max_length=50)
    submitted_answer: str = Field(max_length=MAX_ANSWER_LENGTH)
    correct_answer: str | None = Field(default=None, max_length=MAX_ANSWER_LENGTH)


class FlaggedQuestionResponse(BaseModel):
    id: int
    student_id: str
    source: str
    question_text: str
    topic: str
    sub_topic: str | None
    unit: str | None
    concept_id: str | None
    submitted_answer: str
    correct_answer: str | None
    status: str
    created_at: datetime


class AnswerOptionOut(BaseModel):
    label: str
    text: str  # empty when the paper has no text for its options


class WrongAnswerOut(BaseModel):
    """One wrong answer, for the student's own list."""

    id: int
    paper: str | None
    topic: str
    sub_topic: str | None
    question_text: str
    options: list[AnswerOptionOut]
    written: bool  # answered in sentences, so the AI checks a new answer
    submitted_answer: str
    # Only once it is done, so that the list does not give the answer away.
    correct_answer: str | None
    status: str


class ImportResponse(BaseModel):
    added: int
    # Wrong answers from papers that are only a PDF, or answers that are only a drawing.
    cannot_show: int
    # Wrong answers whose paper could not be read this time.
    not_read: int


class ExplainResponse(BaseModel):
    solution: Solution
    # Also when it could not be solved, so the student is never left without the right answer.
    correct_answer: str | None
    # The same question after this: done, when there is nothing to check an answer against.
    question: WrongAnswerOut


class CheckFlaggedAnswerRequest(BaseModel):
    submitted_answer: str = Field(min_length=1, max_length=MAX_NEW_ANSWER_LENGTH)


class CheckFlaggedAnswerResponse(BaseModel):
    # None when it could not be checked: no right answer is known, or the AI service failed.
    correct: bool | None
    # For a written question: how many of the marking points missed before are there now.
    points_found: int | None = None
    points_total: int | None = None
    # The same question after this answer.
    question: WrongAnswerOut
    # Set when a wrong answer shows a catalogue misconception.
    misconception: MisconceptionOut | None = None


class FlaggedHintResponse(BaseModel):
    level: int
    level_name: str
    content: str
    # False: this was the last one, and only the full solution is left.
    more: bool
    # app.services.practice.hints.HintStatus; "no_context" and "unavailable" mean no hint
    # was given, so it was not counted and content is a message to show instead.
    status: str
    # The misconception this hint focuses on, if one was found.
    misconception: MisconceptionOut | None = None
