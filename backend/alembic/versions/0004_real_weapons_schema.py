"""Update weapons table schema for merged GTA VI weapons and modifications CSVs.

Revision ID: 0004_real_weapons_schema
Revises: 0003_tracker_linking_metadata
Create Date: 2026-12-08 12:20:00
"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0004_real_weapons_schema"
down_revision: str | Sequence[str] | None = "0003_tracker_linking_metadata"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Replace prototype weapon columns with merged CSV weapon + modification fields."""
    op.execute("DELETE FROM weapon_attachments")
    op.execute("DELETE FROM weapons")

    op.drop_constraint(op.f("ck_weapons_category"), "weapons", type_="check")
    op.drop_constraint(op.f("ck_weapons_base_price_non_negative"), "weapons", type_="check")
    op.drop_constraint(op.f("ck_weapons_damage_range"), "weapons", type_="check")
    op.drop_constraint(op.f("ck_weapons_fire_rate_range"), "weapons", type_="check")
    op.drop_constraint(op.f("ck_weapons_accuracy_range"), "weapons", type_="check")
    op.drop_constraint(op.f("ck_weapons_range_stat_range"), "weapons", type_="check")

    for col in (
        "name_en",
        "name_pl",
        "category",
        "ammo_type",
        "base_price",
        "dps",
        "fire_rate",
        "range_stat",
        "reload_time_sec",
        "unlock_requirement_en",
        "unlock_requirement_pl",
    ):
        op.drop_column("weapons", col)

    op.alter_column("weapons", "slug", type_=sa.String(length=160), existing_nullable=False)
    op.alter_column(
        "weapons",
        "damage",
        type_=sa.Float(),
        existing_type=sa.Integer(),
        nullable=True,
    )
    op.alter_column(
        "weapons",
        "accuracy",
        type_=sa.Float(),
        existing_type=sa.Integer(),
        nullable=True,
    )

    op.add_column("weapons", sa.Column("weapon_code", sa.String(length=32), nullable=False))
    op.add_column("weapons", sa.Column("name", sa.String(length=160), nullable=False))
    op.add_column("weapons", sa.Column("category_en", sa.String(length=64), nullable=False))
    op.add_column("weapons", sa.Column("category_pl", sa.String(length=64), nullable=False))
    op.add_column(
        "weapons",
        sa.Column("is_unique", sa.Boolean(), server_default=sa.text("false"), nullable=False),
    )
    op.add_column("weapons", sa.Column("base_weapon", sa.String(length=160), nullable=False))
    op.add_column(
        "weapons",
        sa.Column("moddable", sa.Boolean(), server_default=sa.text("false"), nullable=False),
    )
    op.add_column("weapons", sa.Column("base_price_usd", sa.Integer(), nullable=True))
    op.add_column("weapons", sa.Column("handling", sa.Float(), nullable=True))
    op.add_column("weapons", sa.Column("weapon_range", sa.Float(), nullable=True))
    op.add_column("weapons", sa.Column("how_to_get", sa.String(length=255), nullable=False))
    op.add_column(
        "weapons",
        sa.Column("stats_verified", sa.Boolean(), server_default=sa.text("false"), nullable=False),
    )
    op.add_column("weapons", sa.Column("slot_status", sa.String(length=32), nullable=False))
    op.add_column("weapons", sa.Column("total_slots", sa.Integer(), nullable=True))
    op.add_column(
        "weapons",
        sa.Column("slots_verified", sa.Boolean(), server_default=sa.text("false"), nullable=False),
    )
    op.add_column("weapons", sa.Column("summary_en", sa.String(length=255), nullable=False))
    op.add_column("weapons", sa.Column("summary_pl", sa.String(length=255), nullable=False))
    op.add_column("weapons", sa.Column("modifications_slots", sa.JSON(), nullable=False))

    op.create_index(op.f("ix_weapons_weapon_code"), "weapons", ["weapon_code"], unique=True)
    op.create_check_constraint(
        op.f("ck_weapons_category_en"),
        "weapons",
        "category_en IN ('Pistols', 'Revolvers', 'Submachine Guns', 'Shotguns', "
        "'Assault Rifles', 'Tactical Rifles', 'Machine Guns', 'Sniper Rifles', "
        "'Launchers', 'Explosives', 'Melee')",
    )
    op.create_check_constraint(
        op.f("ck_weapons_slot_status"),
        "weapons",
        "slot_status IN ('modifiable', 'unique_preset', 'not_moddable')",
    )
    op.create_check_constraint(
        op.f("ck_weapons_base_price_non_negative"),
        "weapons",
        "base_price_usd IS NULL OR base_price_usd >= 0",
    )
    op.create_check_constraint(
        op.f("ck_weapons_damage_range"),
        "weapons",
        "damage IS NULL OR (damage >= 0 AND damage <= 10)",
    )
    op.create_check_constraint(
        op.f("ck_weapons_accuracy_range"),
        "weapons",
        "accuracy IS NULL OR (accuracy >= 0 AND accuracy <= 10)",
    )
    op.create_check_constraint(
        op.f("ck_weapons_handling_range"),
        "weapons",
        "handling IS NULL OR (handling >= 0 AND handling <= 10)",
    )
    op.create_check_constraint(
        op.f("ck_weapons_range_stat_range"),
        "weapons",
        "weapon_range IS NULL OR (weapon_range >= 0 AND weapon_range <= 10)",
    )


def downgrade() -> None:
    """Revert weapons table to initial prototype schema."""
    op.execute("DELETE FROM weapons")
    op.drop_constraint(op.f("ck_weapons_range_stat_range"), "weapons", type_="check")
    op.drop_constraint(op.f("ck_weapons_handling_range"), "weapons", type_="check")
    op.drop_constraint(op.f("ck_weapons_accuracy_range"), "weapons", type_="check")
    op.drop_constraint(op.f("ck_weapons_damage_range"), "weapons", type_="check")
    op.drop_constraint(op.f("ck_weapons_base_price_non_negative"), "weapons", type_="check")
    op.drop_constraint(op.f("ck_weapons_slot_status"), "weapons", type_="check")
    op.drop_constraint(op.f("ck_weapons_category_en"), "weapons", type_="check")
    op.drop_index(op.f("ix_weapons_weapon_code"), table_name="weapons")

    for col in (
        "weapon_code",
        "name",
        "category_en",
        "category_pl",
        "is_unique",
        "base_weapon",
        "moddable",
        "base_price_usd",
        "handling",
        "weapon_range",
        "how_to_get",
        "stats_verified",
        "slot_status",
        "total_slots",
        "slots_verified",
        "summary_en",
        "summary_pl",
        "modifications_slots",
    ):
        op.drop_column("weapons", col)

    op.alter_column(
        "weapons", "damage", type_=sa.Integer(), existing_type=sa.Float(), nullable=False
    )
    op.alter_column(
        "weapons", "accuracy", type_=sa.Integer(), existing_type=sa.Float(), nullable=False
    )
    op.alter_column("weapons", "slug", type_=sa.String(length=120), existing_nullable=False)

    op.add_column("weapons", sa.Column("name_en", sa.String(length=120), nullable=False))
    op.add_column("weapons", sa.Column("name_pl", sa.String(length=120), nullable=False))
    op.add_column("weapons", sa.Column("category", sa.String(length=32), nullable=False))
    op.add_column("weapons", sa.Column("ammo_type", sa.String(length=64), nullable=True))
    op.add_column("weapons", sa.Column("base_price", sa.Integer(), nullable=False))
    op.add_column("weapons", sa.Column("dps", sa.Float(), nullable=True))
    op.add_column("weapons", sa.Column("fire_rate", sa.Integer(), nullable=False))
    op.add_column("weapons", sa.Column("range_stat", sa.Integer(), nullable=False))
    op.add_column("weapons", sa.Column("reload_time_sec", sa.Float(), nullable=True))
    op.add_column(
        "weapons", sa.Column("unlock_requirement_en", sa.String(length=255), nullable=True)
    )
    op.add_column(
        "weapons", sa.Column("unlock_requirement_pl", sa.String(length=255), nullable=True)
    )
