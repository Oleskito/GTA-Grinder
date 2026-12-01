from __future__ import annotations

from typing import TYPE_CHECKING, Literal, Self

from pydantic import BaseModel, ConfigDict, Field, model_validator

if TYPE_CHECKING:
    from app.models.attachment import WeaponAttachment
    from app.models.weapon import Weapon

WeaponCategory = Literal[
    "pistol",
    "smg",
    "rifle",
    "shotgun",
    "sniper",
    "heavy",
    "melee",
    "throwable",
]

AttachmentSlot = Literal[
    "muzzle",
    "optic",
    "magazine",
    "grip",
    "flashlight",
    "finish",
]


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


class WeaponExportSchema(BaseModel):
    """Exported weapon record including nested compatible attachments."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    name_en: str
    name_pl: str
    category: WeaponCategory
    ammo_type: str | None = None
    mag_size: int | None = Field(default=None, ge=0)
    base_price: int = Field(ge=0)
    dps: float | None = Field(default=None, ge=0)
    damage: int = Field(ge=0, le=100)
    fire_rate: int = Field(ge=0, le=100)
    accuracy: int = Field(ge=0, le=100)
    range_stat: int = Field(ge=0, le=100)
    reload_time_sec: float | None = Field(default=None, ge=0)
    unlock_requirement_en: str | None = None
    unlock_requirement_pl: str | None = None
    attachments: list[WeaponAttachmentExportSchema] = Field(default_factory=list)

    @classmethod
    def from_orm_weapon(cls, weapon: Weapon) -> Self:
        """Validate a Weapon ORM instance and resolve nested compatible attachments."""
        sorted_associations = sorted(
            weapon.weapon_attachments,
            key=lambda assoc: (assoc.attachment.slot, assoc.attachment.slug),
        )
        return cls(
            id=weapon.id,
            slug=weapon.slug,
            name_en=weapon.name_en,
            name_pl=weapon.name_pl,
            category=weapon.category,  # type: ignore[arg-type]
            ammo_type=weapon.ammo_type,
            mag_size=weapon.mag_size,
            base_price=weapon.base_price,
            dps=weapon.dps,
            damage=weapon.damage,
            fire_rate=weapon.fire_rate,
            accuracy=weapon.accuracy,
            range_stat=weapon.range_stat,
            reload_time_sec=weapon.reload_time_sec,
            unlock_requirement_en=weapon.unlock_requirement_en,
            unlock_requirement_pl=weapon.unlock_requirement_pl,
            attachments=[
                WeaponAttachmentExportSchema.from_association(assoc)
                for assoc in sorted_associations
            ],
        )
