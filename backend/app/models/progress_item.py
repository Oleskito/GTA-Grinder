from sqlalchemy import Boolean, CheckConstraint, Integer, String, Text, text
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class ProgressItem(Base):
    """100% and Platinum completion checklist item with stable ID 1..299 for sync codes."""

    __tablename__ = "progress_items"
    __table_args__ = (
        CheckConstraint(
            "category IN ('trophies_checklist', 'story_missions', "
            "'side_quests', 'banks', 'collectibles')",
            name="category",
        ),
        CheckConstraint("sort_order >= 0", name="sort_order_non_negative"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=False)
    slug: Mapped[str] = mapped_column(String(160), unique=True, index=True, nullable=False)
    category: Mapped[str] = mapped_column(String(32), nullable=False)
    subcategory: Mapped[str | None] = mapped_column(String(120), nullable=True)
    title_en: Mapped[str] = mapped_column(String(220), nullable=False)
    title_pl: Mapped[str] = mapped_column(String(220), nullable=False)
    description_en: Mapped[str | None] = mapped_column(Text, nullable=True)
    description_pl: Mapped[str | None] = mapped_column(Text, nullable=True)
    region: Mapped[str | None] = mapped_column(String(160), nullable=True)
    required_for_100: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=True,
        server_default=text("true"),
    )
    required_for_platinum: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
        server_default=text("false"),
    )
    is_missable: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
        server_default=text("false"),
    )
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False)

    # Trophies & 100% checklist / collectibles metadata
    trophy_grade: Mapped[str | None] = mapped_column(String(32), nullable=True)
    trophy_visibility: Mapped[str | None] = mapped_column(String(32), nullable=True)
    required_for_platinum_note: Mapped[str | None] = mapped_column(String(160), nullable=True)
    required_for_100_note: Mapped[str | None] = mapped_column(String(160), nullable=True)
    weight_100_percent: Mapped[str | None] = mapped_column(String(64), nullable=True)

    # Story missions & chapter unlock metadata
    chapter_number: Mapped[int | None] = mapped_column(Integer, nullable=True)
    chapter_name_en: Mapped[str | None] = mapped_column(String(160), nullable=True)
    chapter_name_pl: Mapped[str | None] = mapped_column(String(160), nullable=True)
    playable_character: Mapped[str | None] = mapped_column(String(64), nullable=True)
    is_mandatory_91: Mapped[bool | None] = mapped_column(Boolean, nullable=True)

    # Side quests metadata
    quest_giver: Mapped[str | None] = mapped_column(String(120), nullable=True)
    time_sensitive_note: Mapped[str | None] = mapped_column(String(120), nullable=True)

    # Banks metadata
    district: Mapped[str | None] = mapped_column(String(120), nullable=True)
    county: Mapped[str | None] = mapped_column(String(120), nullable=True)
    unlock_mission: Mapped[str | None] = mapped_column(String(160), nullable=True)
    required_targets: Mapped[str | None] = mapped_column(String(160), nullable=True)
    estimated_payout_usd: Mapped[str | None] = mapped_column(String(64), nullable=True)

    # Collectibles & compendium metadata
    items_count: Mapped[int | None] = mapped_column(Integer, nullable=True)

    # Cross-tab linking and deduplication metadata
    is_summary_row: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
        server_default=text("false"),
    )
    parent_100_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    chapter_trophy_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
