"""add source_ref, source_attempt_id and source_title to flagged_questions

Wrong answers are now read from the student's marked papers. source_ref names the question,
so reading the same paper again never makes a second row, even from two open tabs.

Revision ID: b9d4f1e6a2c5
Revises: a7c3e9b2d4f8
Create Date: 2027-01-02 18:00:00

"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "b9d4f1e6a2c5"
down_revision: Union[str, None] = "a7c3e9b2d4f8"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

TABLE = "flagged_questions"
UNIQUE = "uq_flagged_questions_student_source_ref"


def upgrade() -> None:
    op.add_column(TABLE, sa.Column("source_ref", sa.String(length=80), nullable=True), schema="support")
    op.add_column(
        TABLE, sa.Column("source_attempt_id", sa.String(length=40), nullable=True), schema="support"
    )
    op.add_column(TABLE, sa.Column("source_title", sa.String(length=300), nullable=True), schema="support")
    op.create_unique_constraint(UNIQUE, TABLE, ["student_id", "source_ref"], schema="support")


def downgrade() -> None:
    op.drop_constraint(UNIQUE, TABLE, schema="support", type_="unique")
    op.drop_column(TABLE, "source_title", schema="support")
    op.drop_column(TABLE, "source_attempt_id", schema="support")
    op.drop_column(TABLE, "source_ref", schema="support")
