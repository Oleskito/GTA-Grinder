import argparse
import json
import os
from pathlib import Path

from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.db import get_session_factory
from app.models import (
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


def resolve_output_dir(output_dir: Path | None = None) -> Path:
    """Resolve the target directory for exported static JSON files."""
    if output_dir is not None:
        return output_dir
    env_dir = os.getenv("EXPORT_OUTPUT_DIR")
    if env_dir:
        return Path(env_dir)
    return Path(__file__).resolve().parents[2] / "frontend" / "src" / "data"


def _write_json_file(target_path: Path, items: list[BaseModel]) -> None:
    """Serialize validated Pydantic models to formatted UTF-8 JSON with LF newlines."""
    payload = [item.model_dump(mode="json") for item in items]
    content = json.dumps(payload, indent=2, ensure_ascii=False) + "\n"
    with target_path.open("w", encoding="utf-8", newline="\n") as handle:
        handle.write(content)


def export_all(session: Session, output_dir: Path | None = None) -> dict[str, Path]:
    """Query all tables, validate with Pydantic v2, and export JSON datasets."""
    target_dir = resolve_output_dir(output_dir)
    target_dir.mkdir(parents=True, exist_ok=True)

    weapons = session.scalars(
        select(Weapon)
        .options(joinedload(Weapon.weapon_attachments).joinedload(WeaponAttachment.attachment))
        .order_by(Weapon.id)
    ).unique()
    weapon_schemas = [WeaponExportSchema.from_orm_weapon(weapon) for weapon in weapons]

    vehicles = session.scalars(select(Vehicle).order_by(Vehicle.id)).all()
    vehicle_schemas = [VehicleExportSchema.model_validate(vehicle) for vehicle in vehicles]

    progress_items = session.scalars(
        select(ProgressItem).order_by(ProgressItem.sort_order, ProgressItem.id)
    ).all()
    tracker_schemas = [ProgressItemExportSchema.model_validate(item) for item in progress_items]

    cheats = session.scalars(select(Cheat).order_by(Cheat.id)).all()
    cheat_schemas = [CheatExportSchema.model_validate(cheat) for cheat in cheats]

    businesses = session.scalars(select(Business).order_by(Business.id)).all()
    roi_schemas = [BusinessExportSchema.model_validate(business) for business in businesses]

    outputs: dict[str, tuple[str, list[BaseModel]]] = {
        "weapons": ("weapons.json", list(weapon_schemas)),
        "vehicles": ("vehicles.json", list(vehicle_schemas)),
        "tracker": ("tracker.json", list(tracker_schemas)),
        "cheats": ("cheats.json", list(cheat_schemas)),
        "roi": ("roi.json", list(roi_schemas)),
    }

    written_paths: dict[str, Path] = {}
    for key, (filename, schemas) in outputs.items():
        path = target_dir / filename
        _write_json_file(path, schemas)
        written_paths[key] = path

    return written_paths


def main() -> None:
    """CLI entrypoint for exporting PostgreSQL data to static JSON."""
    parser = argparse.ArgumentParser(description="Export PostgreSQL data to static JSON files.")
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=None,
        help="Optional directory to write JSON files into.",
    )
    args = parser.parse_args()

    session_factory = get_session_factory()
    with session_factory() as session:
        written = export_all(session, output_dir=args.output_dir)

    for key, path in written.items():
        print(f"Exported {key}: {path}")


if __name__ == "__main__":
    main()
