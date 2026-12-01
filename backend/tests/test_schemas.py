import pytest
from pydantic import ValidationError

from app.models import Attachment, Weapon, WeaponAttachment
from app.schemas import (
    BusinessExportSchema,
    CheatExportSchema,
    ProgressItemExportSchema,
    VehicleExportSchema,
    WeaponAttachmentExportSchema,
    WeaponExportSchema,
)
from scripts.seed import format_dpad_sequence


def test_attachment_effective_price_uses_default_when_override_is_none() -> None:
    """effective_price falls back to default_price when price_override is None."""
    attachment = Attachment(
        id=1,
        slug="compact-suppressor",
        name_en="Compact Suppressor",
        name_pl="Kompaktowy tłumik",
        slot="muzzle",
        default_price=1800,
        damage_delta=-2,
        accuracy_delta=4,
        range_delta=-3,
        mag_size_delta=0,
    )
    association = WeaponAttachment(
        weapon_id=1,
        attachment_id=1,
        price_override=None,
        attachment=attachment,
    )

    schema = WeaponAttachmentExportSchema.from_association(association)
    assert schema.price_override is None
    assert schema.effective_price == 1800


def test_attachment_effective_price_uses_override_including_zero() -> None:
    """effective_price uses price_override whenever set, including 0."""
    attachment = Attachment(
        id=2,
        slug="tactical-weapon-light",
        name_en="Tactical Weapon Light",
        name_pl="Taktyczna latarka podlufowa",
        slot="flashlight",
        default_price=950,
        damage_delta=0,
        accuracy_delta=2,
        range_delta=2,
        mag_size_delta=0,
    )
    discounted = WeaponAttachment(
        weapon_id=1,
        attachment_id=2,
        price_override=450,
        attachment=attachment,
    )
    free_override = WeaponAttachment(
        weapon_id=1,
        attachment_id=2,
        price_override=0,
        attachment=attachment,
    )

    assert WeaponAttachmentExportSchema.from_association(discounted).effective_price == 450
    assert WeaponAttachmentExportSchema.from_association(free_override).effective_price == 0


def test_attachment_schema_rejects_mismatched_effective_price() -> None:
    """WeaponAttachmentExportSchema rejects an inconsistent effective_price."""
    with pytest.raises(ValidationError):
        WeaponAttachmentExportSchema(
            id=1,
            slug="compact-suppressor",
            name_en="Compact Suppressor",
            name_pl="Kompaktowy tłumik",
            slot="muzzle",
            default_price=1800,
            price_override=1200,
            effective_price=1800,
        )


def test_weapon_export_schema_orders_attachments_and_validates_bounds() -> None:
    """WeaponExportSchema resolves nested attachments and enforces 0-100 stat bounds."""
    attachment_optic = Attachment(
        id=2,
        slug="micro-reflex-optic",
        name_en="Micro Reflex Sight",
        name_pl="Celownik kolimatorowy Micro",
        slot="optic",
        default_price=1400,
        damage_delta=0,
        accuracy_delta=7,
        range_delta=5,
        mag_size_delta=0,
    )
    attachment_muzzle = Attachment(
        id=1,
        slug="compact-suppressor",
        name_en="Compact Suppressor",
        name_pl="Kompaktowy tłumik",
        slot="muzzle",
        default_price=1800,
        damage_delta=-2,
        accuracy_delta=4,
        range_delta=-3,
        mag_size_delta=0,
    )
    weapon = Weapon(
        id=1,
        slug="vice-9mm-pistol",
        name_en="Vice 9mm Service Pistol",
        name_pl="Pistolet służbowy Vice 9mm",
        category="pistol",
        ammo_type="9mm",
        mag_size=15,
        base_price=450,
        dps=148.5,
        damage=38,
        fire_rate=52,
        accuracy=72,
        range_stat=40,
        reload_time_sec=1.4,
        unlock_requirement_en=None,
        unlock_requirement_pl=None,
        weapon_attachments=[
            WeaponAttachment(
                weapon_id=1,
                attachment_id=2,
                price_override=None,
                attachment=attachment_optic,
            ),
            WeaponAttachment(
                weapon_id=1,
                attachment_id=1,
                price_override=1200,
                attachment=attachment_muzzle,
            ),
        ],
    )

    exported = WeaponExportSchema.from_orm_weapon(weapon)
    assert [att.slug for att in exported.attachments] == [
        "compact-suppressor",
        "micro-reflex-optic",
    ]
    assert exported.attachments[0].effective_price == 1200
    assert exported.attachments[1].effective_price == 1400

    with pytest.raises(ValidationError):
        WeaponExportSchema(
            id=99,
            slug="bad-weapon",
            name_en="Bad",
            name_pl="Zła",
            category="pistol",
            base_price=100,
            damage=101,
            fire_rate=50,
            accuracy=50,
            range_stat=50,
        )


def test_format_dpad_sequence_normalizes_symbols_and_tba() -> None:
    """format_dpad_sequence maps directional and face buttons to visual symbols."""
    assert format_dpad_sequence("U, R, D, L, Triangle, Circle, Square, X") == (
        "↑, →, ↓, ←, △, ○, □, ✕"
    )
    assert format_dpad_sequence("G, P, D, L") == "↑, →, ↓, ←"
    assert format_dpad_sequence("TBA") is None
    assert format_dpad_sequence("") is None


def test_real_entity_export_schemas_validate_constraints() -> None:
    """Vehicle, ProgressItem, Cheat, and Business schemas validate real and invalid inputs."""
    vehicle = VehicleExportSchema(
        id=1,
        slug="pegassi-zenith-rs",
        manufacturer="Pegassi",
        model_name="Zenith RS",
        vehicle_class="super",
        dealership="Legendary Motorsport",
        base_price=2150000,
        top_speed_mph=134.8,
        lap_time_sec=58.42,
        drivetrain="AWD",
        seats=2,
        is_stealable=False,
    )
    assert vehicle.drivetrain == "AWD"

    progress_item = ProgressItemExportSchema(
        id=1,
        slug="trophy-1-vice-got-a-price",
        category="trophies_checklist",
        subcategory="Trophy",
        title_en="Vice Got a Price!",
        title_pl="Vice ma swoją cenę!",
        required_for_100=False,
        required_for_platinum=True,
        trophy_grade="Platinum",
        sort_order=1,
    )
    assert progress_item.required_for_platinum is True

    cheat = CheatExportSchema(
        id=1,
        slug="cheat-1-250-000",
        category="Character & Money",
        name_en="$250,000",
        name_pl="250 000 $",
        effect_en="Adds $250,000 to your cash balance.",
        effect_pl="Dodaje 250 000 $",
        unlock_requirement_en="Complete the main story",
        unlock_requirement_pl="Ukończ główny wątek fabularny",
        dpad_sequence="↑, →, ↓, ←, ↑, ←, ↓, →",
        verification_status="verified",
    )
    assert cheat.disables_trophies is True
    assert cheat.disables_saving is True

    business = BusinessExportSchema(
        id=1,
        slug="ocean-beach-nightclub",
        name_en="Ocean Beach Nightclub",
        name_pl="Klub nocny Ocean Beach",
        category="passive",
        base_setup_cost=1450000,
        upgrades_cost=980000,
        hourly_income=115000,
        is_passive=True,
        is_solo_friendly=True,
    )
    assert business.hourly_income == 115000

    with pytest.raises(ValidationError):
        CheatExportSchema(
            id=99,
            slug="bad-cheat",
            category="Invalid Category",  # type: ignore[arg-type]
            name_en="Bad",
            name_pl="Zły",
            effect_en="Bad",
            effect_pl="Zły",
        )
