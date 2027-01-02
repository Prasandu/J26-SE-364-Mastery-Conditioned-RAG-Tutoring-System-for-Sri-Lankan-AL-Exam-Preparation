from datetime import UTC, datetime

from sqlalchemy import String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class FlaggedQuestion(Base):
    """A question a student got wrong. Most rows are read from the student's marked papers
    (app/services/practice/paper_import.py). Another component can also report one with
    POST /api/v1/practice/flagged-questions.
    """

    __tablename__ = "flagged_questions"
    __table_args__ = (
        UniqueConstraint("student_id", "source_ref", name="uq_flagged_questions_student_source_ref"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    student_id: Mapped[str] = mapped_column(String(100), index=True)
    # Where it came from: PAPER_MCQ or PAPER_WRITTEN (app/services/practice/flagged_questions.py)
    # for a marked paper, or the name another component gave, e.g. "model_paper".
    source: Mapped[str] = mapped_column(String(50))
    # For a marked paper: which question, in which attempt, and the paper's title.
    source_ref: Mapped[str | None] = mapped_column(String(80), nullable=True)
    source_attempt_id: Mapped[str | None] = mapped_column(String(40), nullable=True)
    source_title: Mapped[str | None] = mapped_column(String(300), nullable=True)
    question_text: Mapped[str] = mapped_column(Text)
    topic: Mapped[str] = mapped_column(String(200))
    sub_topic: Mapped[str | None] = mapped_column(String(200), nullable=True)
    unit: Mapped[str | None] = mapped_column(String(20), nullable=True)
    # Optional link into the GraphRAG concept graph (app.models.Concept),
    # not a foreign key since the upstream component won't know our
    # internal concept_id convention — set manually/later if useful.
    concept_id: Mapped[str | None] = mapped_column(String(50), nullable=True)
    submitted_answer: Mapped[str] = mapped_column(Text)
    # An option such as "3" or "4/5", a short answer, or for a written paper question the
    # marking points the student missed, one "- ..." line each.
    correct_answer: Mapped[str | None] = mapped_column(Text, nullable=True)
    # "pending" until the student answers it right, then "reviewed". A question that cannot be
    # checked is "reviewed" once its solution was shown.
    status: Mapped[str] = mapped_column(String(20), default="pending")
    # The solved question as JSON (app.services.teaching.solution.Solution), saved the first
    # time it is shown. Older rows hold plain text, which is not used any more.
    explanation_text: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(default=lambda: datetime.now(UTC))
