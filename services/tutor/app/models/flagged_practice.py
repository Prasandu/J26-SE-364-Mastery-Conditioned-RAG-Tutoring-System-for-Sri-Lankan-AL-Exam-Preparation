"""What a student did on a Review Mistakes question: each hint shown and each re-attempt.

The server counts hints and attempts from these rows, never from numbers the browser
sends, so "solved without help" cannot be claimed by editing a request.
"""

from datetime import UTC, datetime

from sqlalchemy import Boolean, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class FlaggedHintEvent(Base):
    __tablename__ = "flagged_hint_events"

    id: Mapped[int] = mapped_column(primary_key=True)
    flagged_question_id: Mapped[int] = mapped_column(
        ForeignKey("flagged_questions.id", ondelete="CASCADE"), index=True
    )
    level: Mapped[int] = mapped_column(Integer)
    # What the answer-leak check did: passed, rewritten, fallback or full_solution
    # (app.services.practice.hints.HintStatus). "unchecked" for rows saved before the check.
    guard: Mapped[str] = mapped_column(String(20), server_default="unchecked")
    created_at: Mapped[datetime] = mapped_column(default=lambda: datetime.now(UTC))


class FlaggedAttempt(Base):
    __tablename__ = "flagged_attempts"

    id: Mapped[int] = mapped_column(primary_key=True)
    flagged_question_id: Mapped[int] = mapped_column(
        ForeignKey("flagged_questions.id", ondelete="CASCADE"), index=True
    )
    submitted_answer: Mapped[str] = mapped_column(Text)
    # None when the reporting component gave no reference answer to check against.
    correct: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    created_at: Mapped[datetime] = mapped_column(default=lambda: datetime.now(UTC))
