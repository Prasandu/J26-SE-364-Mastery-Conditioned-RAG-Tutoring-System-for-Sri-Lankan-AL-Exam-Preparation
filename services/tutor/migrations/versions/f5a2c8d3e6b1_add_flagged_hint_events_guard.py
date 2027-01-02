"""add flagged_hint_events.guard

What the answer-leak check did for each AI hint (passed, rewritten, fallback or
full_solution), so the hint guard can be measured. Older rows get "unchecked".

Revision ID: f5a2c8d3e6b1
Revises: e3b8f5c1a9d4
Create Date: 2027-01-01 18:00:00

"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "f5a2c8d3e6b1"
down_revision: Union[str, None] = "e3b8f5c1a9d4"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "flagged_hint_events",
        sa.Column("guard", sa.String(length=20), server_default="unchecked", nullable=False),
        schema="support",
    )


def downgrade() -> None:
    op.drop_column("flagged_hint_events", "guard", schema="support")
