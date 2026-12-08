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
    COLLECTIBLE_NOTES_PL,
    SIDE_QUEST_NOTES_EN,
    SIDE_QUEST_NOTES_PL,
    STORY_NOTES_EN,
    STORY_NOTES_PL,
    TROPHY_NOTES_EN,
    TROPHY_NOTES_PL,
)

_CHARACTER_INST_PL: dict[str, str] = {
    "Lucia": "Lucią",
    "Jason": "Jasonem",
    "Jason & Lucia": "Jasonem i Lucią",
    "Lucia & Jason": "Lucią i Jasonem",
    "Jason Only": "wyłącznie Jasonem",
    "Lucia Only": "wyłącznie Lucią",
    "Jason / Lucia": "Jasonem lub Lucią",
    "Solo Only": "wyłącznie w pojedynkę",
}

_CHAPTER_TROPHY_MAP: dict[int, int] = {
    1: 30,  # Paradise Lost
    2: 31,  # T**s Ass Drug Money
    3: 32,  # Vice City, Baby!
    4: 33,  # Top Of The World, Ma
    5: 3,  # You Gotta Know When to Get Off
}

_COLLECTIBLE_PARENT_100_MAP: dict[int, int] = {
    **{i: 7 for i in range(1, 19)},  # Collectible Card Sets -> Don't Touch My Deck
    **{i: 15 for i in range(19, 29)},  # Meditation Spots -> Positive Mental Attitude
    **{i: 41 for i in range(29, 36)},  # Kenton's Treasure Sets -> This Was No Boat Accident
    **{i: 4 for i in range(36, 40)},  # Stunts -> Cunning Stunts
    40: 8,  # WAiNK Locations -> You WAiNKer!
    41: 64,  # Cocaine Flamingos -> Cocaine Flamingos
    42: 63,  # Magazines, Books & Comics -> Magazines, Books & Comics
    43: 66,  # Discovered Styles -> Discovered Styles
    44: 70,  # Basketball Hoops -> Basketball Hoops
    46: 72,  # Animals Studied -> Animals Studied
    47: 19,  # Base Model Vehicles Scanned -> Whip It Good
    48: 71,  # Standard Issue Weapons -> Standard Issue Weapons
}

_SIDE_QUEST_TROPHY_GIVERS: dict[str, int] = {
    "Randy": 43,  # Supply & Demand
    "Tyrone": 44,  # Spin On This!
    "Billy": 42,  # The Lone Rider
    "Andy (Cellerica)": 40,  # Road to Rehabilitation
}

_CHARACTER_NOM_PL: dict[str, str] = {
    "Jason Only": "tylko Jason",
    "Lucia Only": "tylko Lucia",
    "Jason / Lucia": "Jason lub Lucia",
    "Solo Only": "solo bez partnera",
}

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


def _is_missing_cell(value: str | None) -> bool:
    """Return True if a CSV cell is blank or a placeholder missing token."""
    if value is None:
        return True
    cleaned = value.strip().lower()
    return cleaned in ("", "nan", "null", "n/a", "na", "none")


def _parse_bool(value: str | None) -> bool:
    """Parse strict boolean CSV cells ('True'/'False')."""
    return (value or "").strip().lower() == "true"


def _parse_optional_bool(value: str | None) -> bool | None:
    """Parse nullable boolean CSV cells, returning None when empty or NaN."""
    if _is_missing_cell(value):
        return None
    return _parse_bool(value)


def _parse_optional_float(value: str | None) -> float | None:
    """Parse nullable numeric float CSV cells, returning None when missing."""
    if _is_missing_cell(value):
        return None
    return float(value.strip())  # type: ignore[union-attr]


def _parse_optional_int(value: str | None) -> int | None:
    """Parse nullable integer CSV cells, returning None when missing."""
    if _is_missing_cell(value):
        return None
    return int(float(value.strip()))  # type: ignore[union-attr]


def load_weapons_from_csvs(data_dir: Path = DATA_DIR) -> list[dict[str, Any]]:
    """Merge 07_weapons_database.csv and 08_weapons_modifications.csv by weapon ID."""
    mods_by_id: dict[str, dict[str, str]] = {}
    for mod_row in _read_csv(data_dir, "08_weapons_modifications.csv"):
        weapon_id = mod_row["weapon_id"].strip()
        mods_by_id[weapon_id] = mod_row

    slot_keys = ("barrel", "grip", "tactical", "magazine", "muzzle", "optics", "stock")
    weapons: list[dict[str, Any]] = []

    for idx, row in enumerate(_read_csv(data_dir, "07_weapons_database.csv"), start=1):
        weapon_code = row["id"].strip()
        mod_row = mods_by_id.get(weapon_code)
        if mod_row is None:
            raise ValueError(f"Missing modification row for weapon_id={weapon_code}")

        name = row["name"].strip()
        modifications_slots = {
            slot: {
                "available": _parse_optional_bool(mod_row[slot]),
                "options": [],
            }
            for slot in slot_keys
        }

        weapons.append(
            {
                "id": idx,
                "weapon_code": weapon_code,
                "slug": slugify(f"{weapon_code}-{name}"),
                "name": name,
                "category_en": row["category_en"].strip(),
                "category_pl": row["category_pl"].strip(),
                "is_unique": _parse_bool(row["is_unique"]),
                "base_weapon": row["base_weapon"].strip() or name,
                "moddable": _parse_bool(row["moddable"]),
                "base_price_usd": _parse_optional_int(row["base_price_usd"]),
                "damage": _parse_optional_float(row["damage"]),
                "accuracy": _parse_optional_float(row["accuracy"]),
                "handling": _parse_optional_float(row["handling"]),
                "weapon_range": _parse_optional_float(row["range"]),
                "mag_size": _parse_optional_int(row["mag_size"]),
                "how_to_get": row["how_to_get"].strip(),
                "stats_verified": _parse_bool(row["stats_verified"]),
                "slot_status": mod_row["slot_status"].strip(),
                "total_slots": _parse_optional_int(mod_row["total_slots"]),
                "slots_verified": _parse_bool(mod_row["slots_verified"]),
                "summary_en": mod_row["summary_en"].strip(),
                "summary_pl": mod_row["summary_pl"].strip(),
                "modifications_slots": modifications_slots,
            }
        )

    return weapons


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
    """Load all 291 tracker items across CSV files 01-05 with stable IDs 1..291."""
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
        is_100_req = record_type in ("Trophy + 100% Requirement", "100% Requirement Only")
        is_summary = (csv_id in (1, 2)) or (record_type == "100% Requirement Only")
        title_en = "All Bank Robberies (22)" if csv_id == 58 else row["name_en"].strip()
        title_pl = "Napady na wszystkie banki (22)" if csv_id == 58 else row["name_pl"].strip()
        resolved_desc_pl = TROPHY_NOTES_PL.get(csv_id, desc_pl)

        items.append(
            {
                "id": next_id,
                "slug": slugify(f"{next_id}-{row['name_en']}", prefix="trophy"),
                "category": "trophies_checklist",
                "subcategory": record_type,
                "title_en": title_en,
                "title_pl": title_pl,
                "description_en": TROPHY_NOTES_EN.get(csv_id, resolved_desc_pl),
                "description_pl": resolved_desc_pl,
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
                "is_summary_row": is_summary,
                "parent_100_id": None,
                "chapter_trophy_id": None,
            }
        )
        next_id += 1

    # File 02: Story Missions (93 items -> IDs 73..165)
    # Note: Mission #24 (Ambulance Chaser) is missable/optional alongside #93 (Honest Abe),
    # leaving strictly 91 mandatory missions (22 Ch.1 + 11 Ch.2 + 26 Ch.3 + 25 Ch.4 + 7 Ch.5).
    missable_story_missions = {20, 24, 91}
    for row in _read_csv(data_dir, "02_story_missions.csv"):
        mission_num = int(row["mission_number"])
        chapter_num = int(row["chapter_number"])
        chapter_en = row["chapter_name_en"].strip()
        chapter_pl = row["chapter_name_pl"].strip()
        playable_char = row["playable_character"].strip()
        is_mandatory = row["is_mandatory_91"].strip().lower() == "true" and mission_num != 24

        raw_note_pl = _null_if_empty(row["unlocks_or_trophy_notes_pl"])
        default_desc_en = (
            f"{'Mandatory' if is_mandatory else 'Optional'} Chapter {chapter_num} "
            f"({chapter_en}) story mission played as {playable_char}."
        )
        default_desc_pl = (
            f"{'Obowiązkowa' if is_mandatory else 'Opcjonalna'} misja fabularna "
            f"Rozdziału {chapter_num} ({chapter_pl}) rozgrywana "
            f"{_CHARACTER_INST_PL.get(playable_char, playable_char)}."
        )
        desc_pl = STORY_NOTES_PL.get(mission_num, raw_note_pl or default_desc_pl)
        desc_en = STORY_NOTES_EN.get(mission_num, raw_note_pl or default_desc_en)

        items.append(
            {
                "id": next_id,
                "slug": slugify(f"{mission_num}-{row['mission_name_en']}", prefix="mission"),
                "category": "story_missions",
                "subcategory": f"Chapter {chapter_num}: {chapter_en}",
                "title_en": row["mission_name_en"].strip(),
                "title_pl": row["mission_name_pl"].strip(),
                "description_en": desc_en,
                "description_pl": desc_pl,
                "region": None,
                "required_for_100": is_mandatory,
                "required_for_platinum": False,
                "is_missable": mission_num in missable_story_missions,
                "sort_order": next_id,
                "chapter_number": chapter_num,
                "chapter_name_en": chapter_en,
                "chapter_name_pl": chapter_pl,
                "playable_character": playable_char,
                "is_mandatory_91": is_mandatory,
                "time_sensitive_note": (
                    "Missable"
                    if mission_num == 24
                    else "Story Lock"
                    if mission_num in missable_story_missions
                    else None
                ),
                "is_summary_row": False,
                "parent_100_id": 56 if is_mandatory else None,
                "chapter_trophy_id": _CHAPTER_TROPHY_MAP.get(chapter_num) if is_mandatory else None,
            }
        )
        next_id += 1

    # File 03: Side Quests & Activities (64 items -> IDs 166..229)
    for row in _read_csv(data_dir, "03_side_quests_and_activities.csv"):
        csv_id = int(row["id"])
        counts_for_sf = row["counts_for_sf_trophy"].strip().lower() == "true"
        time_note_raw = row["time_sensitive_or_missable"].strip()
        if time_note_raw == "No":
            time_note = None
        elif time_note_raw == "Optional":
            time_note = "Side Gig"
        else:
            time_note = time_note_raw
        unlock_ch = int(row["unlock_chapter"])
        quest_cat = row["category"].strip()
        quest_giver = row["quest_giver_or_group"].strip()
        char_req = row["character_restriction"].strip()
        char_req_pl = _CHARACTER_NOM_PL.get(char_req, char_req)

        raw_note_pl = _null_if_empty(row["reward_and_notes_pl"])
        if quest_cat == "Strangers & Freaks":
            sf_suffix_en = (
                "counts toward the Strangers & Freaks trophy"
                if counts_for_sf
                else "optional side task"
            )
            sf_suffix_pl = "zalicza się do trofeum" if counts_for_sf else "cel opcjonalny"
            default_desc_en = (
                f"Chapter {unlock_ch} Strangers & Freaks task for {quest_giver} ({char_req}) "
                f"— {sf_suffix_en}."
            )
            default_desc_pl = (
                f"Zadanie Nieznajomi i dziwacy od {quest_giver} dostępne od Rozdziału {unlock_ch} "
                f"({char_req_pl}) — {sf_suffix_pl}."
            )
        else:
            default_desc_en = (
                f"Chapter {unlock_ch} optional questline task from {quest_giver} ({char_req}) "
                f"— part of the 100 optional tasks pool."
            )
            default_desc_pl = (
                f"Opcjonalny wątek poboczny od {quest_giver} dostępny od Rozdziału {unlock_ch} "
                f"({char_req_pl}) — część puli 100 zadań opcjonalnych."
            )

        desc_pl = SIDE_QUEST_NOTES_PL.get(csv_id, raw_note_pl or default_desc_pl)
        desc_en = SIDE_QUEST_NOTES_EN.get(csv_id, raw_note_pl or default_desc_en)

        items.append(
            {
                "id": next_id,
                "slug": slugify(
                    f"{csv_id}-{quest_giver}-{row['task_name_en']}",
                    prefix="quest",
                ),
                "category": "side_quests",
                "subcategory": quest_cat,
                "title_en": row["task_name_en"].strip(),
                "title_pl": row["task_name_pl"].strip(),
                "description_en": desc_en,
                "description_pl": desc_pl,
                "region": None,
                "required_for_100": counts_for_sf,
                "required_for_platinum": False,
                "is_missable": time_note_raw in ("Time-Sensitive!", "Night Only", "Solo Only"),
                "sort_order": next_id,
                "chapter_number": unlock_ch,
                "playable_character": char_req,
                "quest_giver": quest_giver,
                "time_sensitive_note": time_note,
                "is_summary_row": False,
                "parent_100_id": 45 if csv_id == 12 else None,
                "chapter_trophy_id": _SIDE_QUEST_TROPHY_GIVERS.get(
                    quest_giver,
                    6 if counts_for_sf else None,
                ),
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
        targets_pl = (
            "Skarbiec + Kasetka + Sejf"
            if targets == "Vault + Cash Drawer + Safe"
            else "Kasetka + Sejf"
        )

        if bank_type == "Small Bank":
            bank_scope_en = (
                "Small Bank (1 of 14 small branches; 22 banks total with 8 large vaults)"
            )
            bank_scope_pl = (
                f"Mały bank (1 z 14 małych oddziałów; 22 banki łącznie z 8 skarbcami · {county_pl})"
            )
        else:
            bank_scope_en = (
                "Large Bank Vault (1 of 8 large vaults; 22 banks total with 14 small branches)"
            )
            bank_scope_pl = (
                f"Skarbiec dużego banku (1 z 8 dużych skarbców; 22 banki łącznie z 14 małymi "
                f"oddziałami · {county_pl})"
            )

        unlock_mission_pl = {
            "Credit Check": "„Zdolności kredytowe”",
            "That's Where The Money Is...": "„Tam gdzie są pieniądze…”",
        }.get(unlock_mission, f"„{unlock_mission}”")

        items.append(
            {
                "id": next_id,
                "slug": slugify(f"{bank_id}-{bank_name}-{district}", prefix="bank"),
                "category": "banks",
                "subcategory": bank_type,
                "title_en": f"{bank_name} — {district_en}",
                "title_pl": f"{bank_name} — {district_pl}",
                "description_en": (
                    f"{bank_scope_en} · Targets: {targets} · Est. payout: ${payout} · "
                    f"Available after mission '{unlock_mission}' (Ch. {unlock_ch})."
                ),
                "description_pl": (
                    f"{bank_scope_pl} · Cele: {targets_pl} · Szac. łup: ${payout} · "
                    f"Dostępne po misji {unlock_mission_pl} (Rozdz. {unlock_ch})."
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
                "is_summary_row": False,
                "parent_100_id": 58,
                "chapter_trophy_id": 9 if bank_type == "Large Bank Vault" else None,
            }
        )
        next_id += 1

    # File 05: Collectibles & Sub-Groups (40 items -> IDs 252..291)
    for row in _read_csv(data_dir, "05_collectibles_and_compendium.csv"):
        csv_id = int(row["id"])
        req_plat_note = row["required_for_platinum"].strip()
        req_100_note = row["required_for_100_percent"].strip()
        name_en = row["name_en"].strip()
        name_pl = row["name_pl"].strip()
        items_count = int(row["items_count"])
        raw_note_pl = _null_if_empty(row["region_or_location_notes_pl"])

        default_desc_en = (
            f"Collect all {items_count} trading cards in the '{name_en}' set across Leonida "
            f"(counts toward collectible card sets for 100% and Platinum)."
        )
        default_desc_pl = (
            f"Zbierz wszystkie {items_count} kart kolekcjonerskich z zestawu „{name_pl}” w całej "
            f"Leonidzie (zalicza się do wymogów zestawów kart)."
        )
        desc_pl = COLLECTIBLE_NOTES_PL.get(csv_id, raw_note_pl or default_desc_pl)
        desc_en = COLLECTIBLE_NOTES_EN.get(csv_id, raw_note_pl or default_desc_en)

        items.append(
            {
                "id": next_id,
                "slug": slugify(f"{csv_id}-{name_en}", prefix="collectible"),
                "category": "collectibles",
                "subcategory": row["subcategory"].strip(),
                "title_en": name_en,
                "title_pl": name_pl,
                "description_en": desc_en,
                "description_pl": desc_pl,
                "region": None,
                "required_for_100": not req_100_note.startswith("0"),
                "required_for_platinum": False,
                "is_missable": False,
                "sort_order": next_id,
                "required_for_platinum_note": req_plat_note,
                "required_for_100_note": req_100_note,
                "items_count": items_count,
                "is_summary_row": False,
                "parent_100_id": _COLLECTIBLE_PARENT_100_MAP.get(csv_id),
                "chapter_trophy_id": None,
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
    """Replace stale tracker items and upsert all 291 real rows by stable ID."""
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
        "parent_100_id",
        "chapter_trophy_id",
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


def _upsert_weapons(session: Session, rows: list[dict[str, Any]]) -> int:
    """Replace stale weapons and upsert all merged real weapon rows."""
    valid_ids = {row["id"] for row in rows}
    session.execute(delete(Weapon).where(Weapon.id.notin_(valid_ids)))
    session.flush()

    for row in rows:
        instance = session.get(Weapon, row["id"])
        if instance is None:
            instance = session.scalar(
                select(Weapon).where(Weapon.weapon_code == row["weapon_code"])
            )
        if instance is None:
            session.add(Weapon(**row))
        else:
            for field, value in row.items():
                if field == "id":
                    continue
                setattr(instance, field, value)
    session.flush()
    return len(rows)


def seed_database(session: Session, data_dir: Path = DATA_DIR) -> dict[str, int]:
    """Clear placeholder mock records and idempotently seed all real CSV datasets."""
    # Vehicles and businesses remain empty until real in-game stats are verified.
    session.execute(delete(WeaponAttachment))
    session.execute(delete(Attachment))
    session.execute(delete(Vehicle))
    session.execute(delete(Business))
    session.flush()

    weapon_rows = load_weapons_from_csvs(data_dir)
    cheat_rows = load_cheats_from_csv(data_dir)
    progress_rows = load_progress_items_from_csvs(data_dir)

    weapons_count = _upsert_weapons(session, weapon_rows)
    cheats_count = _upsert_cheats(session, cheat_rows)
    progress_count = _upsert_progress_items(session, progress_rows)

    session.commit()

    return {
        "weapons": weapons_count,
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
