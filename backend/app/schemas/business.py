from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

BusinessCategory = Literal[
    "passive",
    "active",
    "heist",
    "side_activity",
]


class BusinessExportSchema(BaseModel):
    """Exported business or activity record for ROI calculations."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    name_en: str
    name_pl: str
    category: BusinessCategory
    base_setup_cost: int = Field(ge=0)
    upgrades_cost: int = Field(default=0, ge=0)
    hourly_income: int = Field(ge=0)
    is_passive: bool = False
    is_solo_friendly: bool = True
    notes_en: str | None = None
    notes_pl: str | None = None
