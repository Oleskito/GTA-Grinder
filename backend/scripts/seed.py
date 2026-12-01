import csv
import re
from pathlib import Path
from typing import Any

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.db import get_session_factory
from app.models import (
    Attachment,
    Business,
    Cheat,
    ProgressItem,
    Vehicle,
    Weapon,
    WeaponAttachment,
)
from scripts.translations import (
    CHEAT_EFFECT_EN,
    CHEAT_NAME_PL,
    CHEAT_UNLOCK_EN,
    COLLECTIBLE_NOTES_EN,
    SIDE_QUEST_NOTES_EN,
    STORY_NOTES_EN,
    TROPHY_NOTES_EN,
)

DATA_DIR = Path(__file__).resolve().parents[1] / "data"

TOKEN_SYMBOL_MAP: dict[str, str] = {
    "G": "↑",
    "U": "↑",
    "UP": "↑",
    "D": "↓",
    "DOWN": "↓",
    "L": "←",
    "LEFT": "←",
    "P": "→",
    "R": "→",
    "RIGHT": "→",
    "TRIANGLE": "△",
    "CIRCLE": "○",
    "SQUARE": "□",
    "CROSS": "✕",
    "X": "✕",
}


def slugify(text: str, prefix: str = "") -> str:
    """Create a deterministic URL-safe ASCII slug."""
    normalized = text.lower().strip()
    normalized = re.sub(r"[^a-z0-9]+", "-", normalized).strip("-")
    base = f"{prefix}-{normalized}" if prefix else normalized
    return base[:150]


def format_dpad_sequence(raw_sequence: str | None) -> str | None:
    """Convert raw directional/face button tokens into visual symbol strings."""
    if not raw_sequence:
        return None
    cleaned = raw_sequence.strip()
    if not cleaned or cleaned.upper() == "TBA":
        return None

    symbols: list[str] = []
    for raw_token in cleaned.split(","):
        token = raw_token.strip().upper()
        if not token:
            continue
        symbols.append(TOKEN_SYMBOL_MAP.get(token, token))
    return ", ".join(symbols) if symbols else None


def _read_csv(data_dir: Path, filename: str) -> list[dict[str, str]]:
    """Read a UTF-8 CSV file into a list of stripped row dictionaries."""
    csv_path = data_dir / filename
    with csv_path.open(encoding="utf-8-sig", newline="") as handle:
        return list(csv.DictReader(handle))


def _null_if_empty(value: str | None) -> str | None:
    """Return None for blank CSV cells."""
    if value is None:
        return None
    stripped = value.strip()
    return stripped if stripped else None


def load_cheats_from_csv(data_dir: Path = DATA_DIR) -> list[dict[str, Any]]:
    """Load and translate all 61 real cheats from 06_cheat_codes_61.csv."""
    rows = _read_csv(data_dir, "06_cheat_codes_61.csv")
    cheats: list[dict[str, Any]] = []

    for row in rows:
        cheat_id = int(row["cheat_id"])
        name_en = row["name_en"].strip()
        effect_pl = row["effect_pl"].strip()
        unlock_pl = _null_if_empty(row["unlock_requirement_pl"])
        unlock_en = CHEAT_UNLOCK_EN.get(unlock_pl, unlock_pl) if unlock_pl else None

        cheats.append(
            {
                "id": cheat_id,
                "slug": slugify(f"{cheat_id}-{name_en}", prefix="cheat"),
                "category": row["category"].strip(),
                "name_en": name_en,
                "name_pl": CHEAT_NAME_PL.get(cheat_id, name_en),
                "effect_en": CHEAT_EFFECT_EN[cheat_id],
                "effect_pl": effect_pl,
                "unlock_requirement_en": unlock_en,
                "unlock_requirement_pl": unlock_pl,
                "dpad_sequence": format_dpad_sequence(row["dpad_sequence_en"]),
                "verification_status": row["verification_status"].strip().lower(),
                "disables_trophies": True,
                "disables_saving": True,
            }
        )
    return cheats


def load_progress_items_from_csvs(data_dir: Path = DATA_DIR) -> list[dict[str, Any]]:
    """Load all 299 tracker items across CSV files 01-05 with stable IDs 1..299."""
    items: list[dict[str, Any]] = []
    next_id = 1

    # File 01: Trophies & 100% Checklist (72 items -> IDs 1..72)
    for row in _read_csv(data_dir, "01_trophies_and_100_checklist.csv"):
        csv_id = int(row["id"])
        record_type = row["record_type"].strip()
        trophy_grade = row["trophy_grade"].strip()
        visibility = row["visibility"].strip()
        req_100_note = row["required_for_100_percent"].strip()
        req_plat_note = row["required_for_platinum"].strip()
        desc_pl = _null_if_empty(row["description_and_notes_pl"])

        is_trophy = trophy_grade != "None"
        is_100_req = record_type in ("Trophy + 100% Requirement", "100% Requirement Only") or (
            csv_id == 3
        )

        items.append(
            {
                "id": next_id,
                "slug": slugify(f"{next_id}-{row['name_en']}", prefix="trophy"),
                "category": "trophies_checklist",
                "subcategory": record_type,
                "title_en": row["name_en"].strip(),
                "title_pl": row["name_pl"].strip(),
                "description_en": TROPHY_NOTES_EN.get(csv_id, desc_pl),
                "description_pl": desc_pl,
                "region": None,
                "required_for_100": is_100_req,
                "required_for_platinum": is_trophy,
                "is_missable": False,
                "sort_order": next_id,
                "trophy_grade": None if trophy_grade == "None" else trophy_grade,
                "trophy_visibility": None if visibility == "N/A" else visibility,
                "required_for_platinum_note": None if req_plat_note == "N/A" else req_plat_note,
                "required_for_100_note": None if req_100_note == "N/A" else req_100_note,
                "weight_100_percent": (
                    None
                    if row["weight_100_percent"].strip() == "N/A"
                    else row["weight_100_percent"].strip()
                ),
            }
        )
        next_id += 1

    # File 02: Story Missions (93 items -> IDs 73..165)
    missable_story_missions = {20, 24, 91}
    for row in _read_csv(data_dir, "02_story_missions.csv"):
        mission_num = int(row["mission_number"])
        chapter_num = int(row["chapter_number"])
        is_mandatory = row["is_mandatory_91"].strip().lower() == "true"
        desc_pl = _null_if_empty(row["unlocks_or_trophy_notes_pl"])

        items.append(
            {
                "id": next_id,
                "slug": slugify(f"{mission_num}-{row['mission_name_en']}", prefix="mission"),
                "category": "story_missions",
                "subcategory": f"Chapter {chapter_num}: {row['chapter_name_en'].strip()}",
                "title_en": row["mission_name_en"].strip(),
                "title_pl": row["mission_name_pl"].strip(),
                "description_en": STORY_NOTES_EN.get(mission_num, desc_pl),
                "description_pl": desc_pl,
                "region": None,
                "required_for_100": is_mandatory,
                "required_for_platinum": False,
                "is_missable": mission_num in missable_story_missions,
                "sort_order": next_id,
                "chapter_number": chapter_num,
                "chapter_name_en": row["chapter_name_en"].strip(),
                "chapter_name_pl": row["chapter_name_pl"].strip(),
                "playable_character": row["playable_character"].strip(),
                "is_mandatory_91": is_mandatory,
            }
        )
        next_id += 1

    # File 03: Side Quests & Activities (64 items -> IDs 166..229)
    for row in _read_csv(data_dir, "03_side_quests_and_activities.csv"):
        csv_id = int(row["id"])
        counts_for_sf = row["counts_for_sf_trophy"].strip().lower() == "true"
        time_note_raw = row["time_sensitive_or_missable"].strip()
        time_note = None if time_note_raw == "No" else time_note_raw
        desc_pl = _null_if_empty(row["reward_and_notes_pl"])

        items.append(
            {
                "id": next_id,
                "slug": slugify(
                    f"{csv_id}-{row['quest_giver_or_group']}-{row['task_name_en']}",
                    prefix="quest",
                ),
                "category": "side_quests",
                "subcategory": row["category"].strip(),
                "title_en": row["task_name_en"].strip(),
                "title_pl": row["task_name_pl"].strip(),
                "description_en": SIDE_QUEST_NOTES_EN.get(csv_id, desc_pl),
                "description_pl": desc_pl,
                "region": None,
                "required_for_100": counts_for_sf,
                "required_for_platinum": False,
                "is_missable": time_note_raw in ("Time-Sensitive!", "Night Only", "Solo Only"),
                "sort_order": next_id,
                "chapter_number": int(row["unlock_chapter"]),
                "playable_character": row["character_restriction"].strip(),
                "quest_giver": row["quest_giver_or_group"].strip(),
                "time_sensitive_note": time_note,
            }
        )
        next_id += 1

    # File 04: Banks (22 items -> IDs 230..251)
    for row in _read_csv(data_dir, "04_banks_22.csv"):
        bank_id = int(row["bank_id"])
        bank_type = row["bank_type"].strip()
        bank_name = row["bank_name"].strip()
        district = row["district_or_town"].strip()
        county = row["county"].strip()
        unlock_ch = int(row["unlock_chapter"])
        unlock_mission = row["unlock_mission"].strip()
        targets = row["required_targets"].strip()
        payout = row["estimated_payout_usd"].strip()

        district_en = "Location TBD" if district == "To verify on map" else district
        district_pl = "Lokalizacja do weryfikacji" if district == "To verify on map" else district
        county_en = "County TBD" if county == "To verify" else county
        county_pl = "Hrabstwo do weryfikacji" if county == "To verify" else county
        bank_type_pl = "Mały bank" if bank_type == "Small Bank" else "Skarbiec dużego banku"
        targets_pl = (
            "Skarbiec + Kasetka + Sejf"
            if targets == "Vault + Cash Drawer + Safe"
            else "Kasetka + Sejf"
        )

        items.append(
            {
                "id": next_id,
                "slug": slugify(f"{bank_id}-{bank_name}-{district}", prefix="bank"),
                "category": "banks",
                "subcategory": bank_type,
                "title_en": f"{bank_name} — {district_en}",
                "title_pl": f"{bank_name} — {district_pl}",
                "description_en": (
                    f"{bank_type} · Targets: {targets} · Est. payout: ${payout} · "
                    f"Unlocks after {unlock_mission} (Ch. {unlock_ch})"
                ),
                "description_pl": (
                    f"{bank_type_pl} ({county_pl}) · Cele: {targets_pl} · Szac. łup: ${payout} · "
                    f"Odblokowanie po misji {unlock_mission} (Rozdz. {unlock_ch})"
                ),
                "region": f"{district_en}, {county_en}",
                "required_for_100": True,
                "required_for_platinum": False,
                "is_missable": False,
                "sort_order": next_id,
                "chapter_number": unlock_ch,
                "district": district_en,
                "county": county_en,
                "unlock_mission": unlock_mission,
                "required_targets": targets,
                "estimated_payout_usd": payout,
            }
        )
        next_id += 1

    # File 05: Collectibles & Compendium (48 items -> IDs 252..299)
    for row in _read_csv(data_dir, "05_collectibles_and_compendium.csv"):
        csv_id = int(row["id"])
        req_plat_note = row["required_for_platinum"].strip()
        req_100_note = row["required_for_100_percent"].strip()
        desc_pl = _null_if_empty(row["region_or_location_notes_pl"])

        items.append(
            {
                "id": next_id,
                "slug": slugify(f"{csv_id}-{row['name_en']}", prefix="collectible"),
                "category": "collectibles",
                "subcategory": row["subcategory"].strip(),
                "title_en": row["name_en"].strip(),
                "title_pl": row["name_pl"].strip(),
                "description_en": COLLECTIBLE_NOTES_EN.get(csv_id, desc_pl),
                "description_pl": desc_pl,
                "region": None,
                "required_for_100": not req_100_note.startswith("0"),
                "required_for_platinum": False,
                "is_missable": False,
                "sort_order": next_id,
                "required_for_platinum_note": req_plat_note,
                "required_for_100_note": req_100_note,
                "items_count": int(row["items_count"]),
            }
        )
        next_id += 1

    return items


def _upsert_cheats(session: Session, rows: list[dict[str, Any]]) -> int:
    """Replace stale cheats and upsert all real 61 cheat rows by stable ID."""
    valid_ids = {row["id"] for row in rows}
    session.execute(delete(Cheat).where(Cheat.id.notin_(valid_ids)))
    session.flush()

    for row in rows:
        instance = session.get(Cheat, row["id"])
        if instance is None:
            instance = session.scalar(select(Cheat).where(Cheat.slug == row["slug"]))
        if instance is None:
            session.add(Cheat(**row))
        else:
            for field, value in row.items():
                setattr(instance, field, value)
    session.flush()
    return len(rows)


def _upsert_progress_items(session: Session, rows: list[dict[str, Any]]) -> int:
    """Replace stale tracker items and upsert all 299 real rows by stable ID."""
    valid_ids = {row["id"] for row in rows}
    session.execute(delete(ProgressItem).where(ProgressItem.id.notin_(valid_ids)))
    session.flush()

    # Clear all optional metadata attributes before applying row dict so re-seeds stay exact.
    optional_fields = (
        "subcategory",
        "description_en",
        "description_pl",
        "region",
        "trophy_grade",
        "trophy_visibility",
        "required_for_platinum_note",
        "required_for_100_note",
        "weight_100_percent",
        "chapter_number",
        "chapter_name_en",
        "chapter_name_pl",
        "playable_character",
        "is_mandatory_91",
        "quest_giver",
        "time_sensitive_note",
        "district",
        "county",
        "unlock_mission",
        "required_targets",
        "estimated_payout_usd",
        "items_count",
    )

    for row in rows:
        instance = session.get(ProgressItem, row["id"])
        if instance is None:
            instance = session.scalar(select(ProgressItem).where(ProgressItem.slug == row["slug"]))
        if instance is None:
            session.add(ProgressItem(**row))
        else:
            for opt_field in optional_fields:
                setattr(instance, opt_field, None)
            for field, value in row.items():
                if field == "id":
                    continue
                setattr(instance, field, value)
    session.flush()
    return len(rows)


def seed_database(session: Session, data_dir: Path = DATA_DIR) -> dict[str, int]:
    """Clear placeholder mock records and idempotently seed all real CSV datasets."""
    # Weapons, vehicles, and businesses remain empty until real in-game stats are verified.
    session.execute(delete(WeaponAttachment))
    session.execute(delete(Weapon))
    session.execute(delete(Attachment))
    session.execute(delete(Vehicle))
    session.execute(delete(Business))
    session.flush()

    cheat_rows = load_cheats_from_csv(data_dir)
    progress_rows = load_progress_items_from_csvs(data_dir)

    cheats_count = _upsert_cheats(session, cheat_rows)
    progress_count = _upsert_progress_items(session, progress_rows)

    session.commit()

    return {
        "weapons": 0,
        "attachments": 0,
        "weapon_attachments": 0,
        "vehicles": 0,
        "progress_items": progress_count,
        "cheats": cheats_count,
        "businesses": 0,
    }


def main() -> None:
    """CLI entrypoint for seeding the configured database."""
    session_factory = get_session_factory()
    with session_factory() as session:
        counts = seed_database(session)
    print("Seeded database:", counts)


if __name__ == "__main__":
    main()
