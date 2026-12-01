import json
from collections.abc import Generator
from pathlib import Path

import pytest
from sqlalchemy import create_engine, event, func, select
from sqlalchemy.orm import Session, sessionmaker

from app.db import Base
from app.models import (
    Attachment,
    Business,
    Cheat,
    ProgressItem,
    Vehicle,
    Weapon,
    WeaponAttachment,
)
from app.schemas import (
    BusinessExportSchema,
    CheatExportSchema,
    ProgressItemExportSchema,
    VehicleExportSchema,
    WeaponExportSchema,
)
from scripts.export_static import export_all
from scripts.seed import PROGRESS_ITEMS_DATA, seed_database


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


def test_seed_is_idempotent_and_preserves_progress_ids(db_session: Session) -> None:
    """Running seed_database twice populates 10-15 rows per table with zero duplicates."""
    first_counts = seed_database(db_session)
    second_counts = seed_database(db_session)

    assert first_counts == second_counts

    for table_name in (
        "weapons",
        "attachments",
        "vehicles",
        "progress_items",
        "cheats",
        "businesses",
    ):
        assert 10 <= first_counts[table_name] <= 15

    assert db_session.scalar(select(func.count()).select_from(Weapon)) == first_counts["weapons"]
    assert (
        db_session.scalar(select(func.count()).select_from(Attachment))
        == first_counts["attachments"]
    )
    assert (
        db_session.scalar(select(func.count()).select_from(WeaponAttachment))
        == first_counts["weapon_attachments"]
    )
    assert db_session.scalar(select(func.count()).select_from(Vehicle)) == first_counts["vehicles"]
    assert (
        db_session.scalar(select(func.count()).select_from(ProgressItem))
        == first_counts["progress_items"]
    )
    assert db_session.scalar(select(func.count()).select_from(Cheat)) == first_counts["cheats"]
    assert (
        db_session.scalar(select(func.count()).select_from(Business)) == first_counts["businesses"]
    )

    expected_ids = [item["id"] for item in PROGRESS_ITEMS_DATA]
    actual_ids = list(db_session.scalars(select(ProgressItem.id).order_by(ProgressItem.id)).all())
    assert actual_ids == sorted(expected_ids)


def test_export_static_writes_validated_utf8_json_files(
    db_session: Session,
    tmp_path: Path,
) -> None:
    """export_all writes all five validated UTF-8 JSON datasets with resolved prices."""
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

    for key, filename in expected_files.items():
        path = written_paths[key]
        assert path == tmp_path / filename
        assert path.is_file()

    weapons_raw = (tmp_path / "weapons.json").read_text(encoding="utf-8")
    assert "Pistolet służbowy Vice 9mm" in weapons_raw
    weapons_data = json.loads(weapons_raw)
    validated_weapons = [WeaponExportSchema.model_validate(item) for item in weapons_data]
    assert len(validated_weapons) == 12

    pistol = next(w for w in validated_weapons if w.slug == "vice-9mm-pistol")
    attachments_by_slug = {att.slug: att for att in pistol.attachments}
    assert attachments_by_slug["compact-suppressor"].effective_price == 1200
    assert attachments_by_slug["micro-reflex-optic"].effective_price == 1400
    assert attachments_by_slug["tactical-weapon-light"].effective_price == 0

    vehicles_data = json.loads((tmp_path / "vehicles.json").read_text(encoding="utf-8"))
    validated_vehicles = [VehicleExportSchema.model_validate(item) for item in vehicles_data]
    assert len(validated_vehicles) == 12

    tracker_data = json.loads((tmp_path / "tracker.json").read_text(encoding="utf-8"))
    validated_tracker = [ProgressItemExportSchema.model_validate(item) for item in tracker_data]
    assert len(validated_tracker) == 12
    assert [item.id for item in validated_tracker] == list(range(1, 13))

    cheats_data = json.loads((tmp_path / "cheats.json").read_text(encoding="utf-8"))
    validated_cheats = [CheatExportSchema.model_validate(item) for item in cheats_data]
    assert len(validated_cheats) == 12

    roi_data = json.loads((tmp_path / "roi.json").read_text(encoding="utf-8"))
    validated_roi = [BusinessExportSchema.model_validate(item) for item in roi_data]
    assert len(validated_roi) == 12
