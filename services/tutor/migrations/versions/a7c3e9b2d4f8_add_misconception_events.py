"""add misconception_events

Each run of the misconception finder on a wrong answer: which catalogue misconception it
found (or none), with the AI's short evidence for the teacher.

Revision ID: a7c3e9b2d4f8
Revises: f5a2c8d3e6b1
Create Date: 2027-01-01 21:00:00

"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "a7c3e9b2d4f8"
down_revision: Union[str, None] = "f5a2c8d3e6b1"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "misconception_events",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("student_id", sa.String(length=100), nullable=False),
        sa.Column("question_code", sa.String(length=50), nullable=True),
        sa.Column("flagged_question_id", sa.Integer(), nullable=True),
        sa.Column("submitted_answer", sa.Text(), nullable=False),
        sa.Column("misconception_id", sa.String(length=20), nullable=True),
        sa.Column("evidence", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(
            ["flagged_question_id"], ["support.flagged_questions.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id"),
        schema="support",
    )
    op.create_index(
        "ix_support_misconception_events_student_id",
        "misconception_events",
        ["student_id"],
        schema="support",
    )
    op.create_index(
        "ix_support_misconception_events_flagged_question_id",
        "misconception_events",
        ["flagged_question_id"],
        schema="support",
    )


def downgrade() -> None:
    op.drop_index(
        "ix_support_misconception_events_flagged_question_id",
        table_name="misconception_events",
        schema="support",
    )
    op.drop_index(
        "ix_support_misconception_events_student_id", table_name="misconception_events", schema="support"
    )
    op.drop_table("misconception_events", schema="support")
