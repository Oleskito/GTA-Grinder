from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

VehicleClass = Literal[
    "super",
    "sports",
    "muscle",
    "suv",
    "sedan",
    "motorcycle",
    "offroad",
    "boat",
    "aircraft",
    "utility",
]

Drivetrain = Literal["RWD", "AWD", "FWD"]


class VehicleExportSchema(BaseModel):
    """Exported vehicle directory record."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    manufacturer: str
    model_name: str
    vehicle_class: VehicleClass
    dealership: str
    base_price: int | None = Field(default=None, ge=0)
    top_speed_mph: float = Field(gt=0)
    lap_time_sec: float | None = Field(default=None, gt=0)
    drivetrain: Drivetrain | None = None
    seats: int = Field(ge=1)
    is_stealable: bool = False
