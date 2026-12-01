from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

CheatCategory = Literal[
    "Character & Money",
    "Weapons & Combat",
    "Time & Weather",
    "Vehicles",
    "Screen Filters",
]

VerificationStatus = Literal["verified", "single_source", "tba"]


class CheatExportSchema(BaseModel):
    """Exported GTA VI console cheat code entry."""

    model_config = ConfigDict(from_attributes=True)

    id: int = Field(ge=1)
    slug: str
    category: CheatCategory
    name_en: str
    name_pl: str
    effect_en: str
    effect_pl: str
    unlock_requirement_en: str | None = None
    unlock_requirement_pl: str | None = None
    dpad_sequence: str | None = None
    verification_status: VerificationStatus = "verified"
    disables_trophies: bool = True
    disables_saving: bool = True
