import json
from collections.abc import Generator
from pathlib import Path

import pytest
from sqlalchemy import create_engine, event, func, select
from sqlalchemy.orm import Session, sessionmaker

from app.db import Base
from app.models import Business, Cheat, ProgressItem, Vehicle, Weapon
from app.schemas import CheatExportSchema, ProgressItemExportSchema, WeaponExportSchema
from scripts.export_static import export_all
from scripts.seed import seed_database


@pytest.fixture()
def db_session() -> Generator[Session, None, None]:
    """Create an isolated in-memory SQLite database with schema tables."""
    engine = create_engine("sqlite:///:memory:")

    @event.listens_for(engine, "connect")
    def _enable_sqlite_foreign_keys(dbapi_connection: object, _record: object) -> None:
        cursor = dbapi_connection.cursor()  # type: ignore[attr-defined]
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    Base.metadata.create_all(engine)
    testing_session_local = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    session = testing_session_local()
    try:
        yield session
    finally:
        session.close()
        engine.dispose()


def test_seed_is_idempotent_with_real_csv_datasets(db_session: Session) -> None:
    """Running seed_database twice populates 141 weapons, 61 cheats, and 291 tracker items."""
    first_counts = seed_database(db_session)
    second_counts = seed_database(db_session)

    assert first_counts == second_counts
    assert first_counts == {
        "weapons": 141,
        "attachments": 0,
        "weapon_attachments": 0,
        "vehicles": 0,
        "progress_items": 291,
        "cheats": 61,
        "businesses": 0,
    }

    assert db_session.scalar(select(func.count()).select_from(Weapon)) == 141
    assert db_session.scalar(select(func.count()).select_from(Vehicle)) == 0
    assert db_session.scalar(select(func.count()).select_from(Business)) == 0
    assert db_session.scalar(select(func.count()).select_from(ProgressItem)) == 291
    assert db_session.scalar(select(func.count()).select_from(Cheat)) == 61

    actual_ids = list(db_session.scalars(select(ProgressItem.id).order_by(ProgressItem.id)).all())
    assert actual_ids == list(range(1, 292))


def test_export_static_writes_real_utf8_json_datasets(
    db_session: Session,
    tmp_path: Path,
) -> None:
    """export_all writes empty arrays for unverified modules and validated real tracker/cheats."""
    seed_database(db_session)

    written_paths = export_all(db_session, output_dir=tmp_path)
    expected_files = {
        "weapons": "weapons.json",
        "vehicles": "vehicles.json",
        "tracker": "tracker.json",
        "cheats": "cheats.json",
        "roi": "roi.json",
    }
    assert set(written_paths.keys()) == set(expected_files.keys())

    for empty_name in ("vehicles.json", "roi.json"):
        assert json.loads((tmp_path / empty_name).read_text(encoding="utf-8")) == []

    weapons_raw = (tmp_path / "weapons.json").read_text(encoding="utf-8")
    weapons_data = json.loads(weapons_raw)
    validated_weapons = [WeaponExportSchema.model_validate(item) for item in weapons_data]
    assert len(validated_weapons) == 141
    assert validated_weapons[0].id == "WPN_001"
    assert validated_weapons[0].modifications.slot_status == "modifiable"
    assert validated_weapons[-1].id == "UNQ_075"
    assert validated_weapons[-1].is_unique is True
    assert validated_weapons[-1].base_price_usd is None

    tracker_raw = (tmp_path / "tracker.json").read_text(encoding="utf-8")
    tracker_data = json.loads(tracker_raw)
    validated_tracker = [ProgressItemExportSchema.model_validate(item) for item in tracker_data]
    assert len(validated_tracker) == 291
    assert [item.id for item in validated_tracker] == list(range(1, 292))

    category_counts: dict[str, int] = {}
    for item in validated_tracker:
        category_counts[item.category] = category_counts.get(item.category, 0) + 1
        assert item.description_en and item.description_en.strip()
        assert item.description_pl and item.description_pl.strip()
    assert category_counts == {
        "trophies_checklist": 72,
        "story_missions": 93,
        "side_quests": 64,
        "banks": 22,
        "collectibles": 40,
    }
    trophies_count = sum(
        1
        for item in validated_tracker
        if item.category == "trophies_checklist" and item.required_for_platinum
    )
    req100_count = sum(
        1
        for item in validated_tracker
        if item.category == "trophies_checklist" and item.required_for_100
    )
    actionable_count = sum(1 for item in validated_tracker if not item.is_summary_row)
    mandatory_91_count = sum(1 for item in validated_tracker if item.parent_100_id == 56)
    banks_linked_count = sum(1 for item in validated_tracker if item.parent_100_id == 58)
    large_vaults_count = sum(1 for item in validated_tracker if item.chapter_trophy_id == 9)
    assert trophies_count == 55
    assert req100_count == 35
    assert actionable_count == 272
    assert mandatory_91_count == 91
    assert banks_linked_count == 22
    assert large_vaults_count == 8

    items_by_id = {item.id: item for item in validated_tracker}
    # Missions #24 (Ambulance Chaser, id=96) and #93 (Honest Abe, id=165) are optional.
    assert items_by_id[96].category == "story_missions"
    assert items_by_id[96].is_mandatory_91 is False
    assert items_by_id[96].required_for_100 is False
    assert items_by_id[96].required_for_platinum is False
    assert items_by_id[96].time_sensitive_note == "Missable"
    assert items_by_id[92].time_sensitive_note == "Story Lock"
    assert items_by_id[163].time_sensitive_note == "Story Lock"
    assert items_by_id[165].category == "story_missions"
    assert items_by_id[165].is_mandatory_91 is False
    assert items_by_id[165].required_for_100 is False
    assert items_by_id[165].required_for_platinum is False

    cheats_raw = (tmp_path / "cheats.json").read_text(encoding="utf-8")
    assert "Dodaje 250 000 $" in cheats_raw
    cheats_data = json.loads(cheats_raw)
    validated_cheats = [CheatExportSchema.model_validate(item) for item in cheats_data]
    assert len(validated_cheats) == 61

    first_cheat = validated_cheats[0]
    assert first_cheat.dpad_sequence == "↑, →, ↓, ←, ↑, ←, ↓, →"
    assert first_cheat.unlock_requirement_en == "Complete the main story"
    tba_cheat = next(c for c in validated_cheats if c.verification_status == "tba")
    assert tba_cheat.dpad_sequence is None
