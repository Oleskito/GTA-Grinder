from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, Float, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base

if TYPE_CHECKING:
    from app.models.attachment import WeaponAttachment


class Weapon(Base):
    """Firearm, melee, or throwable weapon available in the arsenal."""

    __tablename__ = "weapons"
    __table_args__ = (
        CheckConstraint(
            "category IN ('pistol', 'smg', 'rifle', 'shotgun', 'sniper', "
            "'heavy', 'melee', 'throwable')",
            name="category",
        ),
        CheckConstraint("base_price >= 0", name="base_price_non_negative"),
        CheckConstraint("damage >= 0 AND damage <= 100", name="damage_range"),
        CheckConstraint("fire_rate >= 0 AND fire_rate <= 100", name="fire_rate_range"),
        CheckConstraint("accuracy >= 0 AND accuracy <= 100", name="accuracy_range"),
        CheckConstraint("range_stat >= 0 AND range_stat <= 100", name="range_stat_range"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)
    name_en: Mapped[str] = mapped_column(String(120), nullable=False)
    name_pl: Mapped[str] = mapped_column(String(120), nullable=False)
    category: Mapped[str] = mapped_column(String(32), nullable=False)
    ammo_type: Mapped[str | None] = mapped_column(String(64), nullable=True)
    mag_size: Mapped[int | None] = mapped_column(Integer, nullable=True)
    base_price: Mapped[int] = mapped_column(Integer, nullable=False)
    dps: Mapped[float | None] = mapped_column(Float, nullable=True)
    damage: Mapped[int] = mapped_column(Integer, nullable=False)
    fire_rate: Mapped[int] = mapped_column(Integer, nullable=False)
    accuracy: Mapped[int] = mapped_column(Integer, nullable=False)
    range_stat: Mapped[int] = mapped_column(Integer, nullable=False)
    reload_time_sec: Mapped[float | None] = mapped_column(Float, nullable=True)
    unlock_requirement_en: Mapped[str | None] = mapped_column(String(255), nullable=True)
    unlock_requirement_pl: Mapped[str | None] = mapped_column(String(255), nullable=True)

    weapon_attachments: Mapped[list[WeaponAttachment]] = relationship(
        back_populates="weapon",
        cascade="all, delete-orphan",
    )
