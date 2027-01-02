"""How far a student has got on one question, from the server's own records.

Counts wrong attempts and hints since the student's last correct answer to that
question, so a fresh try after solving it starts from zero. Numbers sent by the
browser are never used: they decide the hint level and whether a success counts as
independent, so a client could otherwise claim "no hints" for an assisted answer.
"""

from dataclasses import dataclass
from datetime import datetime

from sqlalchemy import Select, func, select
from sqlalchemy.orm import InstrumentedAttribute, Session

from app.models.flagged_practice import FlaggedAttempt, FlaggedHintEvent
from app.models.hint_event import HintEvent
from app.models.student_attempt import StudentAttempt


@dataclass(frozen=True)
class PracticeCounts:
    attempts: int  # wrong attempts since the last correct one
    hints_used: int  # hints shown since the last correct attempt


def verified_question_counts(db: Session, student_id: str, question_code: str) -> PracticeCounts:
    attempt_filter = (StudentAttempt.student_id == student_id, StudentAttempt.question_code == question_code)
    since = db.scalar(
        select(func.max(StudentAttempt.created_at)).where(*attempt_filter, StudentAttempt.correct.is_(True))
    )
    wrong = (
        select(func.count())
        .select_from(StudentAttempt)
        .where(*attempt_filter, StudentAttempt.correct.is_(False))
    )
    hints = (
        select(func.count())
        .select_from(HintEvent)
        .where(HintEvent.student_id == student_id, HintEvent.question_code == question_code)
    )
    return PracticeCounts(
        attempts=_count_after(db, wrong, StudentAttempt.created_at, since),
        hints_used=_count_after(db, hints, HintEvent.created_at, since),
    )


def flagged_question_counts(db: Session, flagged_question_id: int) -> PracticeCounts:
    since = db.scalar(
        select(func.max(FlaggedAttempt.created_at)).where(
            FlaggedAttempt.flagged_question_id == flagged_question_id, FlaggedAttempt.correct.is_(True)
        )
    )
    wrong = (
        select(func.count())
        .select_from(FlaggedAttempt)
        .where(FlaggedAttempt.flagged_question_id == flagged_question_id, FlaggedAttempt.correct.is_(False))
    )
    hints = (
        select(func.count())
        .select_from(FlaggedHintEvent)
        .where(FlaggedHintEvent.flagged_question_id == flagged_question_id)
    )
    return PracticeCounts(
        attempts=_count_after(db, wrong, FlaggedAttempt.created_at, since),
        hints_used=_count_after(db, hints, FlaggedHintEvent.created_at, since),
    )


def _count_after(
    db: Session, stmt: Select, created_at: InstrumentedAttribute[datetime], since: datetime | None
) -> int:
    if since is not None:
        stmt = stmt.where(created_at > since)
    return db.scalar(stmt) or 0
