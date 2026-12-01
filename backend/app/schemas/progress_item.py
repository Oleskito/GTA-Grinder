from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

ProgressCategory = Literal[
    "story_mission",
    "strangers_freaks",
    "collectible",
    "stunt_jump",
    "random_event",
    "trophy",
]


class ProgressItemExportSchema(BaseModel):
    """Exported 100% completion tracker checklist item."""

    model_config = ConfigDict(from_attributes=True)

    id: int = Field(ge=1)
    slug: str
    category: ProgressCategory
    title_en: str
    title_pl: str
    description_en: str | None = None
    description_pl: str | None = None
    region: str | None = None
    required_for_100: bool = True
    is_missable: bool = False
    sort_order: int = Field(ge=0)
