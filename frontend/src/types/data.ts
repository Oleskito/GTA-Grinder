export type WeaponCategory =
  | "pistol"
  | "smg"
  | "rifle"
  | "shotgun"
  | "sniper"
  | "heavy"
  | "melee"
  | "throwable";

export type AttachmentSlot =
  | "muzzle"
  | "optic"
  | "magazine"
  | "grip"
  | "flashlight"
  | "finish";

export interface WeaponAttachment {
  id: number;
  slug: string;
  name_en: string;
  name_pl: string;
  slot: AttachmentSlot;
  default_price: number;
  price_override: number | null;
  effective_price: number;
  damage_delta: number;
  accuracy_delta: number;
  range_delta: number;
  mag_size_delta: number;
}

export interface Weapon {
  id: number;
  slug: string;
  name_en: string;
  name_pl: string;
  category: WeaponCategory;
  ammo_type: string | null;
  mag_size: number | null;
  base_price: number;
  dps: number | null;
  damage: number;
  fire_rate: number;
  accuracy: number;
  range_stat: number;
  reload_time_sec: number | null;
  unlock_requirement_en: string | null;
  unlock_requirement_pl: string | null;
  attachments: WeaponAttachment[];
}

export type VehicleClass =
  | "super"
  | "sports"
  | "muscle"
  | "suv"
  | "sedan"
  | "motorcycle"
  | "offroad"
  | "boat"
  | "aircraft"
  | "utility";

export type Drivetrain = "RWD" | "AWD" | "FWD";

export interface Vehicle {
  id: number;
  slug: string;
  manufacturer: string;
  model_name: string;
  vehicle_class: VehicleClass;
  dealership: string;
  base_price: number | null;
  top_speed_mph: number;
  lap_time_sec: number | null;
  drivetrain: Drivetrain | null;
  seats: number;
  is_stealable: boolean;
}

export type ProgressCategory =
  | "trophies_checklist"
  | "story_missions"
  | "side_quests"
  | "banks"
  | "collectibles";

export interface ProgressItem {
  id: number;
  slug: string;
  category: ProgressCategory;
  subcategory: string | null;
  title_en: string;
  title_pl: string;
  description_en: string | null;
  description_pl: string | null;
  region: string | null;
  required_for_100: boolean;
  required_for_platinum: boolean;
  is_missable: boolean;
  sort_order: number;
  trophy_grade: string | null;
  trophy_visibility: string | null;
  required_for_platinum_note: string | null;
  required_for_100_note: string | null;
  weight_100_percent: string | null;
  chapter_number: number | null;
  chapter_name_en: string | null;
  chapter_name_pl: string | null;
  playable_character: string | null;
  is_mandatory_91: boolean | null;
  quest_giver: string | null;
  time_sensitive_note: string | null;
  district: string | null;
  county: string | null;
  unlock_mission: string | null;
  required_targets: string | null;
  estimated_payout_usd: string | null;
  items_count: number | null;
  is_summary_row: boolean;
  parent_100_id: number | null;
  chapter_trophy_id: number | null;
}

export type CheatCategory =
  | "Character & Money"
  | "Weapons & Combat"
  | "Time & Weather"
  | "Vehicles"
  | "Screen Filters";

export type CheatVerificationStatus = "verified" | "single_source" | "tba";

export interface Cheat {
  id: number;
  slug: string;
  category: CheatCategory;
  name_en: string;
  name_pl: string;
  effect_en: string;
  effect_pl: string;
  unlock_requirement_en: string | null;
  unlock_requirement_pl: string | null;
  dpad_sequence: string | null;
  verification_status: CheatVerificationStatus;
  disables_trophies: boolean;
  disables_saving: boolean;
}

export type BusinessCategory =
  | "passive"
  | "active"
  | "heist"
  | "side_activity";

export interface Business {
  id: number;
  slug: string;
  name_en: string;
  name_pl: string;
  category: BusinessCategory;
  base_setup_cost: number;
  upgrades_cost: number;
  hourly_income: number;
  is_passive: boolean;
  is_solo_friendly: boolean;
  notes_en: string | null;
  notes_pl: string | null;
}
