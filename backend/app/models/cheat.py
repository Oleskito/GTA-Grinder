from sqlalchemy import Boolean, CheckConstraint, Integer, String, text
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class Cheat(Base):
    """Console cheat code entry (PS5 and Xbox Series X|S D-Pad sequences)."""

    __tablename__ = "cheats"
    __table_args__ = (
        CheckConstraint(
            "category IN ('Character & Money', 'Weapons & Combat', "
            "'Time & Weather', 'Vehicles', 'Screen Filters')",
            name="category",
        ),
        CheckConstraint(
            "verification_status IN ('verified', 'single_source', 'tba')",
            name="verification_status",
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=False)
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)
    category: Mapped[str] = mapped_column(String(64), nullable=False)
    name_en: Mapped[str] = mapped_column(String(160), nullable=False)
    name_pl: Mapped[str] = mapped_column(String(160), nullable=False)
    effect_en: Mapped[str] = mapped_column(String(255), nullable=False)
    effect_pl: Mapped[str] = mapped_column(String(255), nullable=False)
    unlock_requirement_en: Mapped[str | None] = mapped_column(String(255), nullable=True)
    unlock_requirement_pl: Mapped[str | None] = mapped_column(String(255), nullable=True)
    dpad_sequence: Mapped[str | None] = mapped_column(String(120), nullable=True)
    verification_status: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        default="verified",
        server_default=text("'verified'"),
    )
    disables_trophies: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=True,
        server_default=text("true"),
    )
    disables_saving: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=True,
        server_default=text("true"),
    )
