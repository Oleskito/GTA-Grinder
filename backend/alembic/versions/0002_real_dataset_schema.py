"""Update cheats and progress_items schemas for real GTA VI datasets.

Revision ID: 0002_real_dataset_schema
Revises: 0001_initial_schema
Create Date: 2026-12-01 23:35:00
"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0002_real_dataset_schema"
down_revision: str | Sequence[str] | None = "0001_initial_schema"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Migrate cheats and progress_items tables to support real CSV datasets."""
    # Remove any prior synthetic placeholder rows before tightening constraints.
    op.execute("DELETE FROM weapon_attachments")
    op.execute("DELETE FROM weapons")
    op.execute("DELETE FROM attachments")
    op.execute("DELETE FROM vehicles")
    op.execute("DELETE FROM businesses")
    op.execute("DELETE FROM cheats")
    op.execute("DELETE FROM progress_items")

    # Update cheats table
    op.drop_constraint(op.f("ck_cheats_category"), "cheats", type_="check")
    op.drop_column("cheats", "code_ps5")
    op.drop_column("cheats", "code_xbox")
    op.drop_column("cheats", "code_pc")
    op.drop_column("cheats", "phone_number")

    op.alter_column("cheats", "category", type_=sa.String(length=64), existing_nullable=False)
    op.alter_column("cheats", "effect_en", type_=sa.String(length=255), existing_nullable=False)
    op.alter_column("cheats", "effect_pl", type_=sa.String(length=255), existing_nullable=False)

    op.add_column("cheats", sa.Column("name_en", sa.String(length=160), nullable=False))
    op.add_column("cheats", sa.Column("name_pl", sa.String(length=160), nullable=False))
    op.add_column(
        "cheats",
        sa.Column("unlock_requirement_en", sa.String(length=255), nullable=True),
    )
    op.add_column(
        "cheats",
        sa.Column("unlock_requirement_pl", sa.String(length=255), nullable=True),
    )
    op.add_column("cheats", sa.Column("dpad_sequence", sa.String(length=120), nullable=True))
    op.add_column(
        "cheats",
        sa.Column(
            "verification_status",
            sa.String(length=32),
            server_default=sa.text("'verified'"),
            nullable=False,
        ),
    )
    op.add_column(
        "cheats",
        sa.Column(
            "disables_saving",
            sa.Boolean(),
            server_default=sa.text("true"),
            nullable=False,
        ),
    )

    op.create_check_constraint(
        op.f("ck_cheats_category"),
        "cheats",
        "category IN ('Character & Money', 'Weapons & Combat', "
        "'Time & Weather', 'Vehicles', 'Screen Filters')",
    )
    op.create_check_constraint(
        op.f("ck_cheats_verification_status"),
        "cheats",
        "verification_status IN ('verified', 'single_source', 'tba')",
    )

    # Update progress_items table
    op.drop_constraint(op.f("ck_progress_items_category"), "progress_items", type_="check")
    op.alter_column(
        "progress_items",
        "slug",
        type_=sa.String(length=160),
        existing_nullable=False,
    )
    op.alter_column(
        "progress_items",
        "title_en",
        type_=sa.String(length=220),
        existing_nullable=False,
    )
    op.alter_column(
        "progress_items",
        "title_pl",
        type_=sa.String(length=220),
        existing_nullable=False,
    )
    op.alter_column(
        "progress_items",
        "region",
        type_=sa.String(length=160),
        existing_nullable=True,
    )

    op.add_column("progress_items", sa.Column("subcategory", sa.String(length=120), nullable=True))
    op.add_column(
        "progress_items",
        sa.Column(
            "required_for_platinum",
            sa.Boolean(),
            server_default=sa.text("false"),
            nullable=False,
        ),
    )
    op.add_column("progress_items", sa.Column("trophy_grade", sa.String(length=32), nullable=True))
    op.add_column(
        "progress_items",
        sa.Column("trophy_visibility", sa.String(length=32), nullable=True),
    )
    op.add_column(
        "progress_items",
        sa.Column("required_for_platinum_note", sa.String(length=160), nullable=True),
    )
    op.add_column(
        "progress_items",
        sa.Column("required_for_100_note", sa.String(length=160), nullable=True),
    )
    op.add_column(
        "progress_items",
        sa.Column("weight_100_percent", sa.String(length=64), nullable=True),
    )
    op.add_column("progress_items", sa.Column("chapter_number", sa.Integer(), nullable=True))
    op.add_column(
        "progress_items",
        sa.Column("chapter_name_en", sa.String(length=160), nullable=True),
    )
    op.add_column(
        "progress_items",
        sa.Column("chapter_name_pl", sa.String(length=160), nullable=True),
    )
    op.add_column(
        "progress_items",
        sa.Column("playable_character", sa.String(length=64), nullable=True),
    )
    op.add_column("progress_items", sa.Column("is_mandatory_91", sa.Boolean(), nullable=True))
    op.add_column("progress_items", sa.Column("quest_giver", sa.String(length=120), nullable=True))
    op.add_column(
        "progress_items",
        sa.Column("time_sensitive_note", sa.String(length=120), nullable=True),
    )
    op.add_column("progress_items", sa.Column("district", sa.String(length=120), nullable=True))
    op.add_column("progress_items", sa.Column("county", sa.String(length=120), nullable=True))
    op.add_column(
        "progress_items",
        sa.Column("unlock_mission", sa.String(length=160), nullable=True),
    )
    op.add_column(
        "progress_items",
        sa.Column("required_targets", sa.String(length=160), nullable=True),
    )
    op.add_column(
        "progress_items",
        sa.Column("estimated_payout_usd", sa.String(length=64), nullable=True),
    )
    op.add_column("progress_items", sa.Column("items_count", sa.Integer(), nullable=True))

    op.create_check_constraint(
        op.f("ck_progress_items_category"),
        "progress_items",
        "category IN ('trophies_checklist', 'story_missions', "
        "'side_quests', 'banks', 'collectibles')",
    )


def downgrade() -> None:
    """Revert cheats and progress_items schema changes."""
    op.execute("DELETE FROM cheats")
    op.execute("DELETE FROM progress_items")

    op.drop_constraint(op.f("ck_progress_items_category"), "progress_items", type_="check")
    for col_name in (
        "items_count",
        "estimated_payout_usd",
        "required_targets",
        "unlock_mission",
        "county",
        "district",
        "time_sensitive_note",
        "quest_giver",
        "is_mandatory_91",
        "playable_character",
        "chapter_name_pl",
        "chapter_name_en",
        "chapter_number",
        "weight_100_percent",
        "required_for_100_note",
        "required_for_platinum_note",
        "trophy_visibility",
        "trophy_grade",
        "required_for_platinum",
        "subcategory",
    ):
        op.drop_column("progress_items", col_name)

    op.create_check_constraint(
        op.f("ck_progress_items_category"),
        "progress_items",
        "category IN ('story_mission', 'strangers_freaks', 'collectible', "
        "'stunt_jump', 'random_event', 'trophy')",
    )

    op.drop_constraint(op.f("ck_cheats_verification_status"), "cheats", type_="check")
    op.drop_constraint(op.f("ck_cheats_category"), "cheats", type_="check")
    for col_name in (
        "disables_saving",
        "verification_status",
        "dpad_sequence",
        "unlock_requirement_pl",
        "unlock_requirement_en",
        "name_pl",
        "name_en",
    ):
        op.drop_column("cheats", col_name)

    op.add_column("cheats", sa.Column("code_ps5", sa.String(length=120), nullable=True))
    op.add_column("cheats", sa.Column("code_xbox", sa.String(length=120), nullable=True))
    op.add_column("cheats", sa.Column("code_pc", sa.String(length=120), nullable=True))
    op.add_column("cheats", sa.Column("phone_number", sa.String(length=32), nullable=True))
    op.create_check_constraint(
        op.f("ck_cheats_category"),
        "cheats",
        "category IN ('player', 'weapons', 'vehicles', 'world', 'weather')",
    )
