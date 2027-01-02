"""add knowledge_chunks.extraction

Whether a chunk's text came from the PDF's text layer ("text") or from OCR of a
scanned page ("ocr"), so answers built on OCR text can be spotted and checked.

Revision ID: e3b8f5c1a9d4
Revises: d9e1a4b7c2f6
Create Date: 2027-01-01 14:00:00

"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "e3b8f5c1a9d4"
down_revision: Union[str, None] = "d9e1a4b7c2f6"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "knowledge_chunks",
        sa.Column("extraction", sa.String(length=10), server_default="text", nullable=False),
        schema="support",
    )


def downgrade() -> None:
    op.drop_column("knowledge_chunks", "extraction", schema="support")
