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
  | "story_mission"
  | "strangers_freaks"
  | "collectible"
  | "stunt_jump"
  | "random_event"
  | "trophy";

export interface ProgressItem {
  id: number;
  slug: string;
  category: ProgressCategory;
  title_en: string;
  title_pl: string;
  description_en: string | null;
  description_pl: string | null;
  region: string | null;
  required_for_100: boolean;
  is_missable: boolean;
  sort_order: number;
}

export type CheatCategory =
  | "player"
  | "weapons"
  | "vehicles"
  | "world"
  | "weather";

export interface Cheat {
  id: number;
  slug: string;
  category: CheatCategory;
  effect_en: string;
  effect_pl: string;
  code_ps5: string | null;
  code_xbox: string | null;
  code_pc: string | null;
  phone_number: string | null;
  disables_trophies: boolean;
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
