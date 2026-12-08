from __future__ import annotations

from typing import TYPE_CHECKING, Any

from sqlalchemy import JSON, Boolean, CheckConstraint, Float, Integer, String, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base

if TYPE_CHECKING:
    from app.models.attachment import WeaponAttachment


class Weapon(Base):
    """Merged weapon record covering verified stats, variants, and slot configurations."""

    __tablename__ = "weapons"
    __table_args__ = (
        CheckConstraint(
            "category_en IN ('Pistols', 'Revolvers', 'Submachine Guns', 'Shotguns', "
            "'Assault Rifles', 'Tactical Rifles', 'Machine Guns', 'Sniper Rifles', "
            "'Launchers', 'Explosives', 'Melee')",
            name="category_en",
        ),
        CheckConstraint(
            "slot_status IN ('modifiable', 'unique_preset', 'not_moddable')",
            name="slot_status",
        ),
        CheckConstraint(
            "base_price_usd IS NULL OR base_price_usd >= 0",
            name="base_price_non_negative",
        ),
        CheckConstraint(
            "damage IS NULL OR (damage >= 0 AND damage <= 10)",
            name="damage_range",
        ),
        CheckConstraint(
            "accuracy IS NULL OR (accuracy >= 0 AND accuracy <= 10)",
            name="accuracy_range",
        ),
        CheckConstraint(
            "handling IS NULL OR (handling >= 0 AND handling <= 10)",
            name="handling_range",
        ),
        CheckConstraint(
            "weapon_range IS NULL OR (weapon_range >= 0 AND weapon_range <= 10)",
            name="range_stat_range",
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    weapon_code: Mapped[str] = mapped_column(String(32), unique=True, index=True, nullable=False)
    slug: Mapped[str] = mapped_column(String(160), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    category_en: Mapped[str] = mapped_column(String(64), nullable=False)
    category_pl: Mapped[str] = mapped_column(String(64), nullable=False)
    is_unique: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
        server_default=text("false"),
    )
    base_weapon: Mapped[str] = mapped_column(String(160), nullable=False)
    moddable: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
        server_default=text("false"),
    )
    base_price_usd: Mapped[int | None] = mapped_column(Integer, nullable=True)
    damage: Mapped[float | None] = mapped_column(Float, nullable=True)
    accuracy: Mapped[float | None] = mapped_column(Float, nullable=True)
    handling: Mapped[float | None] = mapped_column(Float, nullable=True)
    weapon_range: Mapped[float | None] = mapped_column(Float, nullable=True)
    mag_size: Mapped[int | None] = mapped_column(Integer, nullable=True)
    how_to_get: Mapped[str] = mapped_column(String(255), nullable=False)
    stats_verified: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
        server_default=text("false"),
    )
    slot_status: Mapped[str] = mapped_column(String(32), nullable=False)
    total_slots: Mapped[int | None] = mapped_column(Integer, nullable=True)
    slots_verified: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
        server_default=text("false"),
    )
    summary_en: Mapped[str] = mapped_column(String(255), nullable=False)
    summary_pl: Mapped[str] = mapped_column(String(255), nullable=False)
    modifications_slots: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False)

    weapon_attachments: Mapped[list[WeaponAttachment]] = relationship(
        back_populates="weapon",
        cascade="all, delete-orphan",
    )
