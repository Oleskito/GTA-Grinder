from sqlalchemy import Boolean, CheckConstraint, Integer, String, Text, text
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class Business(Base):
    """In-game business or income activity for ROI payback calculations."""

    __tablename__ = "businesses"
    __table_args__ = (
        CheckConstraint(
            "category IN ('passive', 'active', 'heist', 'side_activity')",
            name="category",
        ),
        CheckConstraint("base_setup_cost >= 0", name="base_setup_cost_non_negative"),
        CheckConstraint("upgrades_cost >= 0", name="upgrades_cost_non_negative"),
        CheckConstraint("hourly_income >= 0", name="hourly_income_non_negative"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)
    name_en: Mapped[str] = mapped_column(String(160), nullable=False)
    name_pl: Mapped[str] = mapped_column(String(160), nullable=False)
    category: Mapped[str] = mapped_column(String(32), nullable=False)
    base_setup_cost: Mapped[int] = mapped_column(Integer, nullable=False)
    upgrades_cost: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
        server_default=text("0"),
    )
    hourly_income: Mapped[int] = mapped_column(Integer, nullable=False)
    is_passive: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
        server_default=text("false"),
    )
    is_solo_friendly: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=True,
        server_default=text("true"),
    )
    notes_en: Mapped[str | None] = mapped_column(Text, nullable=True)
    notes_pl: Mapped[str | None] = mapped_column(Text, nullable=True)
