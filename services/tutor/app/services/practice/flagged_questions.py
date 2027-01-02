import re
from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.flagged_practice import FlaggedAttempt, FlaggedHintEvent
from app.models.flagged_question import FlaggedQuestion
from app.services.practice.written_answer import PointCheck, check_written_answer, marking_points

# FlaggedQuestion.source for a question read from a marked paper.
PAPER_MCQ = "marked_paper_mcq"
PAPER_WRITTEN = "marked_paper_written"

# An option is the last thing on the page: its own line, "(3) text".
_OPTION_LINE_RE = re.compile(r"^\(([1-9A-E])\) ?(.*)$")
# A paper that was added from its answer key has no option texts, only these five numbers.
_USUAL_LABELS = ("1", "2", "3", "4", "5")


@dataclass(frozen=True)
class AnswerOption:
    label: str
    text: str


@dataclass
class NewFlaggedQuestion:
    student_id: str
    source: str
    question_text: str
    topic: str
    submitted_answer: str
    sub_topic: str | None = None
    unit: str | None = None
    concept_id: str | None = None
    correct_answer: str | None = None


def create_flagged_question(db: Session, data: NewFlaggedQuestion) -> FlaggedQuestion:
    """The single entry point for recording a wrong answer from another
    component (e.g. the model-paper processing component). Used by both the
    real ingestion endpoint (POST /practice/flagged-questions) and the
    seed script that stands in for that component until it's integrated —
    so seeded data and real future data go through identical logic.
    """
    flagged = FlaggedQuestion(
        student_id=data.student_id,
        source=data.source,
        question_text=data.question_text,
        topic=data.topic,
        sub_topic=data.sub_topic,
        unit=data.unit,
        concept_id=data.concept_id,
        submitted_answer=data.submitted_answer,
        correct_answer=data.correct_answer,
        status="pending",
    )
    db.add(flagged)
    db.commit()
    db.refresh(flagged)
    return flagged


def list_wrong_answers(db: Session, student_id: str) -> list[FlaggedQuestion]:
    """All of a student's wrong answers: still to do first, then done, newest first in each."""
    stmt = (
        select(FlaggedQuestion)
        .where(FlaggedQuestion.student_id == student_id)
        .order_by(
            FlaggedQuestion.status != "pending", FlaggedQuestion.created_at.desc(), FlaggedQuestion.id.desc()
        )
    )
    return list(db.execute(stmt).scalars().all())


def split_options(flagged: FlaggedQuestion) -> tuple[str, list[AnswerOption]]:
    """The question without its options, and the options. None for a written question."""
    if flagged.source != PAPER_MCQ:
        return flagged.question_text, []
    lines = flagged.question_text.splitlines()
    options: list[AnswerOption] = []
    while lines and (match := _OPTION_LINE_RE.match(lines[-1])):
        options.insert(0, AnswerOption(match[1], match[2]))
        lines.pop()
    return "\n".join(lines), options or [AnswerOption(label, "") for label in _USUAL_LABELS]


def get_flagged_question(db: Session, flagged_question_id: int) -> FlaggedQuestion | None:
    return db.get(FlaggedQuestion, flagged_question_id)


def mark_reviewed(db: Session, flagged: FlaggedQuestion) -> None:
    flagged.status = "reviewed"
    db.commit()


def record_flagged_hint(db: Session, flagged: FlaggedQuestion, level: int, guard: str) -> FlaggedHintEvent:
    event = FlaggedHintEvent(flagged_question_id=flagged.id, level=level, guard=guard)
    db.add(event)
    db.commit()
    return event


def record_flagged_attempt(
    db: Session, flagged: FlaggedQuestion, submitted_answer: str, correct: bool | None
) -> FlaggedAttempt:
    attempt = FlaggedAttempt(
        flagged_question_id=flagged.id, submitted_answer=submitted_answer, correct=correct
    )
    db.add(attempt)
    db.commit()
    return attempt


def _normalize(text: str) -> str:
    return "".join(ch.lower() for ch in text if ch.isalnum())


def accepted_options(correct_answer: str | None) -> set[str]:
    """The right options of an MCQ. Some papers accept two: "4/5"."""
    return {option.strip() for option in (correct_answer or "").split("/") if option.strip()}


@dataclass(frozen=True)
class AnswerCheck:
    # None when the answer could not be checked.
    correct: bool | None
    # For a written question: how many of the missed marking points the new answer makes.
    points: PointCheck | None = None


def check_answer(flagged: FlaggedQuestion, submitted_answer: str) -> AnswerCheck:
    """A written paper question is checked by the AI, point by point. Any other answer is
    compared with the right one: same letters and numbers, whatever the case and the spaces.
    """
    if not flagged.correct_answer:
        return AnswerCheck(None)
    if flagged.source == PAPER_WRITTEN:
        points = check_written_answer(
            flagged.question_text, marking_points(flagged.correct_answer), submitted_answer
        )
        return AnswerCheck(points.correct if points else None, points)
    if flagged.source == PAPER_MCQ:
        return AnswerCheck(submitted_answer.strip() in accepted_options(flagged.correct_answer))
    return AnswerCheck(_normalize(submitted_answer) == _normalize(flagged.correct_answer))
