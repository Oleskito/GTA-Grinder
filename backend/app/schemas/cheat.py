from typing import Literal

from pydantic import BaseModel, ConfigDict

CheatCategory = Literal[
    "player",
    "weapons",
    "vehicles",
    "world",
    "weather",
]


class CheatExportSchema(BaseModel):
    """Exported cheat code entry."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    category: CheatCategory
    effect_en: str
    effect_pl: str
    code_ps5: str | None = None
    code_xbox: str | None = None
    code_pc: str | None = None
    phone_number: str | None = None
    disables_trophies: bool = True
