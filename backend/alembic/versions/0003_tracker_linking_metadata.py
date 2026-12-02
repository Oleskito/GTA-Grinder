"""Add cross-tab linking and deduplication metadata to progress_items.

Revision ID: 0003_tracker_linking_metadata
Revises: 0002_real_dataset_schema
Create Date: 2026-12-02 00:50:00
"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0003_tracker_linking_metadata"
down_revision: str | Sequence[str] | None = "0002_real_dataset_schema"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Add is_summary_row, parent_100_id, and chapter_trophy_id columns."""
    op.add_column(
        "progress_items",
        sa.Column(
            "is_summary_row",
            sa.Boolean(),
            server_default=sa.text("false"),
            nullable=False,
        ),
    )
    op.add_column("progress_items", sa.Column("parent_100_id", sa.Integer(), nullable=True))
    op.add_column("progress_items", sa.Column("chapter_trophy_id", sa.Integer(), nullable=True))


def downgrade() -> None:
    """Drop cross-tab linking columns."""
    op.drop_column("progress_items", "chapter_trophy_id")
    op.drop_column("progress_items", "parent_100_id")
    op.drop_column("progress_items", "is_summary_row")
