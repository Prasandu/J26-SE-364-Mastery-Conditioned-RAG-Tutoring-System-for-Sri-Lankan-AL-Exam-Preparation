from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, Field, StringConstraints

from app.services.teaching.actions import ValidatedTeaching
from app.services.tutoring.chat_reply import AnswerStatus

# A genuine Chemistry question fits comfortably in a few hundred characters;
# this bounds prompt-injection padding and per-call LLM cost, not legitimate use.
MAX_QUESTION_LENGTH = 1000
# How many earlier questions and answers a follow-up is read with.
MAX_HISTORY = 3


class AskRawRequest(BaseModel):
    question: str = Field(max_length=MAX_QUESTION_LENGTH)


class AskRawResponse(BaseModel):
    answer: str


def _cut(text: str) -> str:
    return text[:500]


class ChatTurn(BaseModel):
    """An earlier question and its answer, cut to what a follow-up needs."""

    question: Annotated[str, AfterValidator(_cut)]
    answer: Annotated[str, AfterValidator(_cut)]


class AskRequest(BaseModel):
    question: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=MAX_QUESTION_LENGTH)
    ]
    language: Literal["en", "si"] = "en"
    # True for voice-chat questions: shorter, spoken-style answer — faster
    # to generate and shorter to listen to. False (default) for text chat.
    concise: bool = False
    # TUT-014: also return a validated structured whiteboard (ignored for voice/concise answers).
    whiteboard: bool = False
    # From the student's planner (C3); only changes how deep the explanation goes.
    learner_level: Literal["weak", "developing", "strong"] | None = None
    # The turns before this question, oldest first. The server keeps no chat of its own.
    history: Annotated[list[ChatTurn], Field(max_length=MAX_HISTORY)] = Field(default_factory=list)


class Citation(BaseModel):
    document_title: str
    unit: str | None
    section: str | None
    page_number: int | None


class BookQuoteOut(BaseModel):
    """The sentence that states the answer. The server found it on this page."""

    text: str
    page: Citation


class PrerequisiteRecapOut(BaseModel):
    concept_id: str
    name: str
    unit: str
    # Estimated chance the student knows it (Bayesian Knowledge Tracing), 0 to 1.
    mastery: float


class AskResponse(BaseModel):
    answer: str
    status: AnswerStatus
    citations: list[Citation]  # the pages the answer used
    grounded: bool  # True when the answer comes from the books: status "exact" or "closest"
    # Only for "exact", and only when the server found the sentence on the page.
    book_quote: BookQuoteOut | None = None
    # Present when requested: status "rejected" means the plain answer above is shown instead.
    whiteboard: ValidatedTeaching | None = None
    ai_generated: bool = True  # an explanation, never a mark
    # Weak prerequisites recapped in this answer (mastery-conditioned retrieval); often empty.
    prerequisite_recaps: list[PrerequisiteRecapOut] = Field(default_factory=list)
