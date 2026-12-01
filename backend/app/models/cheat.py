from sqlalchemy import Boolean, CheckConstraint, Integer, String, text
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class Cheat(Base):
    """Cheat code entry across console and PC platforms."""

    __tablename__ = "cheats"
    __table_args__ = (
        CheckConstraint(
            "category IN ('player', 'weapons', 'vehicles', 'world', 'weather')",
            name="category",
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)
    category: Mapped[str] = mapped_column(String(32), nullable=False)
    effect_en: Mapped[str] = mapped_column(String(200), nullable=False)
    effect_pl: Mapped[str] = mapped_column(String(200), nullable=False)
    code_ps5: Mapped[str | None] = mapped_column(String(120), nullable=True)
    code_xbox: Mapped[str | None] = mapped_column(String(120), nullable=True)
    code_pc: Mapped[str | None] = mapped_column(String(120), nullable=True)
    phone_number: Mapped[str | None] = mapped_column(String(32), nullable=True)
    disables_trophies: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=True,
        server_default=text("true"),
    )
