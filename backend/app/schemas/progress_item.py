from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

ProgressCategory = Literal[
    "trophies_checklist",
    "story_missions",
    "side_quests",
    "banks",
    "collectibles",
]


class ProgressItemExportSchema(BaseModel):
    """Exported 100% and Platinum completion checklist item."""

    model_config = ConfigDict(from_attributes=True)

    id: int = Field(ge=1)
    slug: str
    category: ProgressCategory
    subcategory: str | None = None
    title_en: str
    title_pl: str
    description_en: str | None = None
    description_pl: str | None = None
    region: str | None = None
    required_for_100: bool = True
    required_for_platinum: bool = False
    is_missable: bool = False
    sort_order: int = Field(ge=0)
    trophy_grade: str | None = None
    trophy_visibility: str | None = None
    required_for_platinum_note: str | None = None
    required_for_100_note: str | None = None
    weight_100_percent: str | None = None
    chapter_number: int | None = None
    chapter_name_en: str | None = None
    chapter_name_pl: str | None = None
    playable_character: str | None = None
    is_mandatory_91: bool | None = None
    quest_giver: str | None = None
    time_sensitive_note: str | None = None
    district: str | None = None
    county: str | None = None
    unlock_mission: str | None = None
    required_targets: str | None = None
    estimated_payout_usd: str | None = None
    items_count: int | None = None
    is_summary_row: bool = False
    parent_100_id: int | None = None
    chapter_trophy_id: int | None = None
