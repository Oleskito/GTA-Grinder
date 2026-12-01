from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, ForeignKey, Integer, String, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base

if TYPE_CHECKING:
    from app.models.weapon import Weapon


class Attachment(Base):
    """Modular weapon attachment with stat deltas and default pricing."""

    __tablename__ = "attachments"
    __table_args__ = (
        CheckConstraint(
            "slot IN ('muzzle', 'optic', 'magazine', 'grip', 'flashlight', 'finish')",
            name="slot",
        ),
        CheckConstraint("default_price >= 0", name="default_price_non_negative"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)
    name_en: Mapped[str] = mapped_column(String(120), nullable=False)
    name_pl: Mapped[str] = mapped_column(String(120), nullable=False)
    slot: Mapped[str] = mapped_column(String(32), nullable=False)
    default_price: Mapped[int] = mapped_column(Integer, nullable=False)
    damage_delta: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
        server_default=text("0"),
    )
    accuracy_delta: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
        server_default=text("0"),
    )
    range_delta: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
        server_default=text("0"),
    )
    mag_size_delta: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
        server_default=text("0"),
    )

    weapon_attachments: Mapped[list[WeaponAttachment]] = relationship(
        back_populates="attachment",
        cascade="all, delete-orphan",
    )


class WeaponAttachment(Base):
    """Association between a weapon and a compatible attachment with optional price override."""

    __tablename__ = "weapon_attachments"
    __table_args__ = (
        CheckConstraint(
            "price_override IS NULL OR price_override >= 0",
            name="price_override_non_negative",
        ),
    )

    weapon_id: Mapped[int] = mapped_column(
        ForeignKey("weapons.id", ondelete="CASCADE"),
        primary_key=True,
    )
    attachment_id: Mapped[int] = mapped_column(
        ForeignKey("attachments.id", ondelete="CASCADE"),
        primary_key=True,
    )
    price_override: Mapped[int | None] = mapped_column(Integer, nullable=True)

    weapon: Mapped[Weapon] = relationship(back_populates="weapon_attachments")
    attachment: Mapped[Attachment] = relationship(back_populates="weapon_attachments")

    @property
    def effective_price(self) -> int:
        """Return price_override when set, otherwise the attachment default_price."""
        if self.price_override is not None:
            return self.price_override
        return self.attachment.default_price
