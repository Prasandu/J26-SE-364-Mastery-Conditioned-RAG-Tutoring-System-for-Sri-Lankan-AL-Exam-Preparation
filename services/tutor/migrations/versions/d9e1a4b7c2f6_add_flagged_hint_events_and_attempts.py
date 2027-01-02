"""add flagged_hint_events and flagged_attempts

Each hint shown and each re-attempt on a Review Mistakes question, so the server
counts them itself (app/models/flagged_practice.py).

Revision ID: d9e1a4b7c2f6
Revises: c4d8e2f1a7b3
Create Date: 2027-01-01 12:00:00

"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "d9e1a4b7c2f6"
down_revision: Union[str, None] = "c4d8e2f1a7b3"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "flagged_hint_events",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("flagged_question_id", sa.Integer(), nullable=False),
        sa.Column("level", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(
            ["flagged_question_id"], ["support.flagged_questions.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id"),
        schema="support",
    )
    op.create_index(
        op.f("ix_support_flagged_hint_events_flagged_question_id"),
        "flagged_hint_events",
        ["flagged_question_id"],
        unique=False,
        schema="support",
    )
    op.create_table(
        "flagged_attempts",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("flagged_question_id", sa.Integer(), nullable=False),
        sa.Column("submitted_answer", sa.Text(), nullable=False),
        sa.Column("correct", sa.Boolean(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(
            ["flagged_question_id"], ["support.flagged_questions.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id"),
        schema="support",
    )
    op.create_index(
        op.f("ix_support_flagged_attempts_flagged_question_id"),
        "flagged_attempts",
        ["flagged_question_id"],
        unique=False,
        schema="support",
    )


def downgrade() -> None:
    op.drop_index(
        op.f("ix_support_flagged_attempts_flagged_question_id"),
        table_name="flagged_attempts",
        schema="support",
    )
    op.drop_table("flagged_attempts", schema="support")
    op.drop_index(
        op.f("ix_support_flagged_hint_events_flagged_question_id"),
        table_name="flagged_hint_events",
        schema="support",
    )
    op.drop_table("flagged_hint_events", schema="support")
