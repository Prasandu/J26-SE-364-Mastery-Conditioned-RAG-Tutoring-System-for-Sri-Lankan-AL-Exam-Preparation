"""One run of the misconception finder on a wrong answer, and what it found.

Rows with no misconception_id are kept too ("none found"), so the finder can be measured
and later checked against a teacher's labels.
"""

from datetime import UTC, datetime

from sqlalchemy import ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class MisconceptionEvent(Base):
    __tablename__ = "misconception_events"

    id: Mapped[int] = mapped_column(primary_key=True)
    student_id: Mapped[str] = mapped_column(String(100), index=True)
    # Exactly one of these: a Practice (verified) question or a Review Mistakes question.
    question_code: Mapped[str | None] = mapped_column(String(50), nullable=True)
    flagged_question_id: Mapped[int | None] = mapped_column(
        ForeignKey("flagged_questions.id", ondelete="CASCADE"), nullable=True, index=True
    )
    submitted_answer: Mapped[str] = mapped_column(Text)
    # An id from app/services/practice/misconception_catalog.py, or None when none was found.
    misconception_id: Mapped[str | None] = mapped_column(String(20), nullable=True)
    # The AI's short reason, for the teacher; never shown to the student.
    evidence: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(default=lambda: datetime.now(UTC))
