from sqlalchemy import Boolean, CheckConstraint, Float, Integer, String, text
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class Vehicle(Base):
    """Drivable or pilotable vehicle in the directory."""

    __tablename__ = "vehicles"
    __table_args__ = (
        CheckConstraint(
            "vehicle_class IN ('super', 'sports', 'muscle', 'suv', 'sedan', "
            "'motorcycle', 'offroad', 'boat', 'aircraft', 'utility')",
            name="vehicle_class",
        ),
        CheckConstraint(
            "drivetrain IS NULL OR drivetrain IN ('RWD', 'AWD', 'FWD')",
            name="drivetrain",
        ),
        CheckConstraint(
            "base_price IS NULL OR base_price >= 0",
            name="base_price_non_negative",
        ),
        CheckConstraint("seats >= 1", name="seats_positive"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)
    manufacturer: Mapped[str] = mapped_column(String(80), nullable=False)
    model_name: Mapped[str] = mapped_column(String(120), nullable=False)
    vehicle_class: Mapped[str] = mapped_column(String(32), nullable=False)
    dealership: Mapped[str] = mapped_column(String(120), nullable=False)
    base_price: Mapped[int | None] = mapped_column(Integer, nullable=True)
    top_speed_mph: Mapped[float] = mapped_column(Float, nullable=False)
    lap_time_sec: Mapped[float | None] = mapped_column(Float, nullable=True)
    drivetrain: Mapped[str | None] = mapped_column(String(16), nullable=True)
    seats: Mapped[int] = mapped_column(Integer, nullable=False)
    is_stealable: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
        server_default=text("false"),
    )
