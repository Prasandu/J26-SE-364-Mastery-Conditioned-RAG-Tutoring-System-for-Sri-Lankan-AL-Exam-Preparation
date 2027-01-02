from pydantic import BaseModel, Field

from app.services.practice.misconception_catalog import Misconception
from app.services.practice.misconceptions import student_note

# student_id is a short application-generated identifier, never free text a
# student types; submitted_answer is a numeric/short-expression answer, not
# an essay. Both bounded generously to block abusive/malformed payloads.
MAX_STUDENT_ID_LENGTH = 100
MAX_SUBMITTED_ANSWER_LENGTH = 200


class QuestionSummary(BaseModel):
    question_code: str
    topic_id: str
    unit: str
    question_text: str
    difficulty: str


# Attempts and hints are counted by the server (practice_counts.py); old client fields are ignored.
class HintRequest(BaseModel):
    student_id: str = Field(max_length=MAX_STUDENT_ID_LENGTH)
    requested_full_solution: bool = False


class MisconceptionOut(BaseModel):
    """A catalogue misconception found in the student's wrong answer (never free AI text)."""

    misconception_id: str
    note: str  # the gentle "It looks like you may have ..." line
    tip: str  # what the next hint focuses on

    @classmethod
    def of(cls, misconception: Misconception | None) -> "MisconceptionOut | None":
        if misconception is None:
            return None
        return cls(
            misconception_id=misconception.misconception_id,
            note=student_note(misconception),
            tip=misconception.tip,
        )


class HintResponse(BaseModel):
    level: int
    level_name: str
    content: str
    # The misconception found in the last wrong answer, which this hint should help with.
    misconception: MisconceptionOut | None = None


class AnswerCheckRequest(BaseModel):
    student_id: str = Field(max_length=MAX_STUDENT_ID_LENGTH)
    submitted_answer: str = Field(max_length=MAX_SUBMITTED_ANSWER_LENGTH)
    time_seconds: float | None = Field(default=None, ge=0)


class AnswerCheckResponse(BaseModel):
    correct: bool
    independent_success: bool
    # Set when a wrong answer shows a catalogue misconception.
    misconception: MisconceptionOut | None = None
