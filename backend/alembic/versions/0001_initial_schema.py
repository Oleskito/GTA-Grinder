"""Initial schema for all GTAGrinder MVP tables.

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-12-01 10:15:00
"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0001_initial_schema"
down_revision: str | Sequence[str] | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Create initial PostgreSQL tables, constraints, and indexes."""
    op.create_table(
        "attachments",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("slug", sa.String(length=120), nullable=False),
        sa.Column("name_en", sa.String(length=120), nullable=False),
        sa.Column("name_pl", sa.String(length=120), nullable=False),
        sa.Column("slot", sa.String(length=32), nullable=False),
        sa.Column("default_price", sa.Integer(), nullable=False),
        sa.Column("damage_delta", sa.Integer(), server_default=sa.text("0"), nullable=False),
        sa.Column("accuracy_delta", sa.Integer(), server_default=sa.text("0"), nullable=False),
        sa.Column("range_delta", sa.Integer(), server_default=sa.text("0"), nullable=False),
        sa.Column("mag_size_delta", sa.Integer(), server_default=sa.text("0"), nullable=False),
        sa.CheckConstraint(
            "slot IN ('muzzle', 'optic', 'magazine', 'grip', 'flashlight', 'finish')",
            name=op.f("ck_attachments_slot"),
        ),
        sa.CheckConstraint(
            "default_price >= 0",
            name=op.f("ck_attachments_default_price_non_negative"),
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_attachments")),
    )
    op.create_index(op.f("ix_attachments_slug"), "attachments", ["slug"], unique=True)

    op.create_table(
        "businesses",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("slug", sa.String(length=120), nullable=False),
        sa.Column("name_en", sa.String(length=160), nullable=False),
        sa.Column("name_pl", sa.String(length=160), nullable=False),
        sa.Column("category", sa.String(length=32), nullable=False),
        sa.Column("base_setup_cost", sa.Integer(), nullable=False),
        sa.Column("upgrades_cost", sa.Integer(), server_default=sa.text("0"), nullable=False),
        sa.Column("hourly_income", sa.Integer(), nullable=False),
        sa.Column("is_passive", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("is_solo_friendly", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.Column("notes_en", sa.Text(), nullable=True),
        sa.Column("notes_pl", sa.Text(), nullable=True),
        sa.CheckConstraint(
            "category IN ('passive', 'active', 'heist', 'side_activity')",
            name=op.f("ck_businesses_category"),
        ),
        sa.CheckConstraint(
            "base_setup_cost >= 0",
            name=op.f("ck_businesses_base_setup_cost_non_negative"),
        ),
        sa.CheckConstraint(
            "upgrades_cost >= 0",
            name=op.f("ck_businesses_upgrades_cost_non_negative"),
        ),
        sa.CheckConstraint(
            "hourly_income >= 0",
            name=op.f("ck_businesses_hourly_income_non_negative"),
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_businesses")),
    )
    op.create_index(op.f("ix_businesses_slug"), "businesses", ["slug"], unique=True)

    op.create_table(
        "cheats",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("slug", sa.String(length=120), nullable=False),
        sa.Column("category", sa.String(length=32), nullable=False),
        sa.Column("effect_en", sa.String(length=200), nullable=False),
        sa.Column("effect_pl", sa.String(length=200), nullable=False),
        sa.Column("code_ps5", sa.String(length=120), nullable=True),
        sa.Column("code_xbox", sa.String(length=120), nullable=True),
        sa.Column("code_pc", sa.String(length=120), nullable=True),
        sa.Column("phone_number", sa.String(length=32), nullable=True),
        sa.Column(
            "disables_trophies",
            sa.Boolean(),
            server_default=sa.text("true"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "category IN ('player', 'weapons', 'vehicles', 'world', 'weather')",
            name=op.f("ck_cheats_category"),
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_cheats")),
    )
    op.create_index(op.f("ix_cheats_slug"), "cheats", ["slug"], unique=True)

    op.create_table(
        "progress_items",
        sa.Column("id", sa.Integer(), autoincrement=False, nullable=False),
        sa.Column("slug", sa.String(length=120), nullable=False),
        sa.Column("category", sa.String(length=32), nullable=False),
        sa.Column("title_en", sa.String(length=200), nullable=False),
        sa.Column("title_pl", sa.String(length=200), nullable=False),
        sa.Column("description_en", sa.Text(), nullable=True),
        sa.Column("description_pl", sa.Text(), nullable=True),
        sa.Column("region", sa.String(length=120), nullable=True),
        sa.Column("required_for_100", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.Column("is_missable", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("sort_order", sa.Integer(), nullable=False),
        sa.CheckConstraint(
            "category IN ('story_mission', 'strangers_freaks', 'collectible', "
            "'stunt_jump', 'random_event', 'trophy')",
            name=op.f("ck_progress_items_category"),
        ),
        sa.CheckConstraint(
            "sort_order >= 0",
            name=op.f("ck_progress_items_sort_order_non_negative"),
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_progress_items")),
    )
    op.create_index(op.f("ix_progress_items_slug"), "progress_items", ["slug"], unique=True)

    op.create_table(
        "vehicles",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("slug", sa.String(length=120), nullable=False),
        sa.Column("manufacturer", sa.String(length=80), nullable=False),
        sa.Column("model_name", sa.String(length=120), nullable=False),
        sa.Column("vehicle_class", sa.String(length=32), nullable=False),
        sa.Column("dealership", sa.String(length=120), nullable=False),
        sa.Column("base_price", sa.Integer(), nullable=True),
        sa.Column("top_speed_mph", sa.Float(), nullable=False),
        sa.Column("lap_time_sec", sa.Float(), nullable=True),
        sa.Column("drivetrain", sa.String(length=16), nullable=True),
        sa.Column("seats", sa.Integer(), nullable=False),
        sa.Column("is_stealable", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.CheckConstraint(
            "vehicle_class IN ('super', 'sports', 'muscle', 'suv', 'sedan', "
            "'motorcycle', 'offroad', 'boat', 'aircraft', 'utility')",
            name=op.f("ck_vehicles_vehicle_class"),
        ),
        sa.CheckConstraint(
            "drivetrain IS NULL OR drivetrain IN ('RWD', 'AWD', 'FWD')",
            name=op.f("ck_vehicles_drivetrain"),
        ),
        sa.CheckConstraint(
            "base_price IS NULL OR base_price >= 0",
            name=op.f("ck_vehicles_base_price_non_negative"),
        ),
        sa.CheckConstraint("seats >= 1", name=op.f("ck_vehicles_seats_positive")),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_vehicles")),
    )
    op.create_index(op.f("ix_vehicles_slug"), "vehicles", ["slug"], unique=True)

    op.create_table(
        "weapons",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("slug", sa.String(length=120), nullable=False),
        sa.Column("name_en", sa.String(length=120), nullable=False),
        sa.Column("name_pl", sa.String(length=120), nullable=False),
        sa.Column("category", sa.String(length=32), nullable=False),
        sa.Column("ammo_type", sa.String(length=64), nullable=True),
        sa.Column("mag_size", sa.Integer(), nullable=True),
        sa.Column("base_price", sa.Integer(), nullable=False),
        sa.Column("dps", sa.Float(), nullable=True),
        sa.Column("damage", sa.Integer(), nullable=False),
        sa.Column("fire_rate", sa.Integer(), nullable=False),
        sa.Column("accuracy", sa.Integer(), nullable=False),
        sa.Column("range_stat", sa.Integer(), nullable=False),
        sa.Column("reload_time_sec", sa.Float(), nullable=True),
        sa.Column("unlock_requirement_en", sa.String(length=255), nullable=True),
        sa.Column("unlock_requirement_pl", sa.String(length=255), nullable=True),
        sa.CheckConstraint(
            "category IN ('pistol', 'smg', 'rifle', 'shotgun', 'sniper', "
            "'heavy', 'melee', 'throwable')",
            name=op.f("ck_weapons_category"),
        ),
        sa.CheckConstraint(
            "base_price >= 0",
            name=op.f("ck_weapons_base_price_non_negative"),
        ),
        sa.CheckConstraint(
            "damage >= 0 AND damage <= 100",
            name=op.f("ck_weapons_damage_range"),
        ),
        sa.CheckConstraint(
            "fire_rate >= 0 AND fire_rate <= 100",
            name=op.f("ck_weapons_fire_rate_range"),
        ),
        sa.CheckConstraint(
            "accuracy >= 0 AND accuracy <= 100",
            name=op.f("ck_weapons_accuracy_range"),
        ),
        sa.CheckConstraint(
            "range_stat >= 0 AND range_stat <= 100",
            name=op.f("ck_weapons_range_stat_range"),
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_weapons")),
    )
    op.create_index(op.f("ix_weapons_slug"), "weapons", ["slug"], unique=True)

    op.create_table(
        "weapon_attachments",
        sa.Column("weapon_id", sa.Integer(), nullable=False),
        sa.Column("attachment_id", sa.Integer(), nullable=False),
        sa.Column("price_override", sa.Integer(), nullable=True),
        sa.CheckConstraint(
            "price_override IS NULL OR price_override >= 0",
            name=op.f("ck_weapon_attachments_price_override_non_negative"),
        ),
        sa.ForeignKeyConstraint(
            ["attachment_id"],
            ["attachments.id"],
            name=op.f("fk_weapon_attachments_attachment_id_attachments"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["weapon_id"],
            ["weapons.id"],
            name=op.f("fk_weapon_attachments_weapon_id_weapons"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint(
            "weapon_id",
            "attachment_id",
            name=op.f("pk_weapon_attachments"),
        ),
    )


def downgrade() -> None:
    """Drop all initial PostgreSQL tables and indexes."""
    op.drop_table("weapon_attachments")
    op.drop_index(op.f("ix_weapons_slug"), table_name="weapons")
    op.drop_table("weapons")
    op.drop_index(op.f("ix_vehicles_slug"), table_name="vehicles")
    op.drop_table("vehicles")
    op.drop_index(op.f("ix_progress_items_slug"), table_name="progress_items")
    op.drop_table("progress_items")
    op.drop_index(op.f("ix_cheats_slug"), table_name="cheats")
    op.drop_table("cheats")
    op.drop_index(op.f("ix_businesses_slug"), table_name="businesses")
    op.drop_table("businesses")
    op.drop_index(op.f("ix_attachments_slug"), table_name="attachments")
    op.drop_table("attachments")
