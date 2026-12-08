from __future__ import annotations

from typing import TYPE_CHECKING, Literal, Self

from pydantic import BaseModel, ConfigDict, Field, model_validator

if TYPE_CHECKING:
    from app.models.attachment import WeaponAttachment
    from app.models.weapon import Weapon

WeaponCategory = Literal[
    "Pistols",
    "Revolvers",
    "Submachine Guns",
    "Shotguns",
    "Assault Rifles",
    "Tactical Rifles",
    "Machine Guns",
    "Sniper Rifles",
    "Launchers",
    "Explosives",
    "Melee",
]

AttachmentSlot = Literal[
    "muzzle",
    "optic",
    "magazine",
    "grip",
    "flashlight",
    "finish",
]

WeaponModSlotKey = Literal[
    "barrel",
    "grip",
    "tactical",
    "magazine",
    "muzzle",
    "optics",
    "stock",
]

SlotStatus = Literal["modifiable", "unique_preset", "not_moddable"]


class AttachmentSchema(BaseModel):
    """Validated standalone attachment schema."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    name_en: str
    name_pl: str
    slot: AttachmentSlot
    default_price: int = Field(ge=0)
    damage_delta: int = 0
    accuracy_delta: int = 0
    range_delta: int = 0
    mag_size_delta: int = 0


class WeaponAttachmentExportSchema(BaseModel):
    """Compatible weapon attachment with resolved effective price."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    name_en: str
    name_pl: str
    slot: AttachmentSlot
    default_price: int = Field(ge=0)
    price_override: int | None = Field(default=None, ge=0)
    effective_price: int = Field(ge=0)
    damage_delta: int = 0
    accuracy_delta: int = 0
    range_delta: int = 0
    mag_size_delta: int = 0

    @model_validator(mode="after")
    def verify_effective_price(self) -> Self:
        """Ensure effective_price matches price_override when set, else default_price."""
        expected = self.price_override if self.price_override is not None else self.default_price
        if self.effective_price != expected:
            raise ValueError(
                f"effective_price ({self.effective_price}) must equal expected price ({expected})"
            )
        return self

    @classmethod
    def from_association(cls, association: WeaponAttachment) -> Self:
        """Build a validated schema from a WeaponAttachment ORM association."""
        attachment = association.attachment
        return cls(
            id=attachment.id,
            slug=attachment.slug,
            name_en=attachment.name_en,
            name_pl=attachment.name_pl,
            slot=attachment.slot,  # type: ignore[arg-type]
            default_price=attachment.default_price,
            price_override=association.price_override,
            effective_price=association.effective_price,
            damage_delta=attachment.damage_delta,
            accuracy_delta=attachment.accuracy_delta,
            range_delta=attachment.range_delta,
            mag_size_delta=attachment.mag_size_delta,
        )


class WeaponAttachmentOptionSchema(BaseModel):
    """Future per-slot attachment option with dollar price and stat deltas."""

    id: str
    name_en: str
    name_pl: str
    price_usd: int = Field(ge=0)
    damage_delta: float = 0.0
    accuracy_delta: float = 0.0
    handling_delta: float = 0.0
    range_delta: float = 0.0
    mag_size_delta: int = 0


class WeaponSlotConfigSchema(BaseModel):
    """Availability and extensible attachment options for a single weapon mod slot."""

    available: bool | None = None
    options: list[WeaponAttachmentOptionSchema] = Field(default_factory=list)


class WeaponModificationsSchema(BaseModel):
    """Structured modification metadata and per-slot capability matrix."""

    slot_status: SlotStatus
    total_slots: int | None = Field(default=None, ge=0, le=7)
    slots_verified: bool
    summary_en: str
    summary_pl: str
    slots: dict[WeaponModSlotKey, WeaponSlotConfigSchema]

    @model_validator(mode="after")
    def verify_all_seven_slots_present(self) -> Self:
        """Ensure all seven canonical modification slot keys are always present."""
        expected: set[WeaponModSlotKey] = {
            "barrel",
            "grip",
            "tactical",
            "magazine",
            "muzzle",
            "optics",
            "stock",
        }
        if set(self.slots.keys()) != expected:
            raise ValueError(f"slots must contain exact keys {sorted(expected)}")
        return self


class WeaponExportSchema(BaseModel):
    """Exported merged weapon record covering stats, verification, and mod slots."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    slug: str
    name: str
    category_en: WeaponCategory
    category_pl: str
    is_unique: bool
    base_weapon: str
    moddable: bool
    base_price_usd: int | None = Field(default=None, ge=0)
    damage: float | None = Field(default=None, ge=0, le=10)
    accuracy: float | None = Field(default=None, ge=0, le=10)
    handling: float | None = Field(default=None, ge=0, le=10)
    range: float | None = Field(default=None, ge=0, le=10)
    mag_size: int | None = Field(default=None, ge=0)
    how_to_get: str
    stats_verified: bool
    modifications: WeaponModificationsSchema

    @classmethod
    def from_orm_weapon(cls, weapon: Weapon) -> Self:
        """Validate a Weapon ORM instance and shape its nested modifications object."""
        raw_slots = weapon.modifications_slots or {}
        validated_slots = {
            slot_key: WeaponSlotConfigSchema.model_validate(raw_slots.get(slot_key, {}))
            for slot_key in (
                "barrel",
                "grip",
                "tactical",
                "magazine",
                "muzzle",
                "optics",
                "stock",
            )
        }
        return cls(
            id=weapon.weapon_code,
            slug=weapon.slug,
            name=weapon.name,
            category_en=weapon.category_en,  # type: ignore[arg-type]
            category_pl=weapon.category_pl,
            is_unique=weapon.is_unique,
            base_weapon=weapon.base_weapon,
            moddable=weapon.moddable,
            base_price_usd=weapon.base_price_usd,
            damage=weapon.damage,
            accuracy=weapon.accuracy,
            handling=weapon.handling,
            range=weapon.weapon_range,
            mag_size=weapon.mag_size,
            how_to_get=weapon.how_to_get,
            stats_verified=weapon.stats_verified,
            modifications=WeaponModificationsSchema(
                slot_status=weapon.slot_status,  # type: ignore[arg-type]
                total_slots=weapon.total_slots,
                slots_verified=weapon.slots_verified,
                summary_en=weapon.summary_en,
                summary_pl=weapon.summary_pl,
                slots=validated_slots,
            ),
        )
