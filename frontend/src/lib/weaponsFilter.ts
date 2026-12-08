import { compareNullableNumbers } from "@/i18n/utils";
import type { Weapon, WeaponCategory, WeaponModSlotKey } from "@/types/data";

export type WeaponCategoryFilter = "all" | WeaponCategory;
export type WeaponVariantFilter = "all" | "standard" | "unique";
export type WeaponSortField =
  | "name"
  | "damage"
  | "accuracy"
  | "handling"
  | "range"
  | "mag_size"
  | "base_price_usd";

export const WEAPON_CATEGORY_ORDER: readonly WeaponCategoryFilter[] = [
  "all",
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
];

export const WEAPON_MOD_SLOT_ORDER: readonly WeaponModSlotKey[] = [
  "barrel",
  "grip",
  "tactical",
  "magazine",
  "muzzle",
  "optics",
  "stock",
];

export const WEAPON_SORT_FIELDS: readonly WeaponSortField[] = [
  "name",
  "damage",
  "accuracy",
  "handling",
  "range",
  "mag_size",
  "base_price_usd",
];

export const MAX_COMPARE_WEAPONS = 4;

/** Filter weapons by search, category, and unique variant toggle, pushing nulls last on sort. */
export function filterAndSortWeapons(
  weapons: readonly Weapon[],
  options: {
    search: string;
    category: WeaponCategoryFilter;
    variant: WeaponVariantFilter;
    sortBy: WeaponSortField;
    sortDir: "asc" | "desc";
  },
): Weapon[] {
  const query = options.search.trim().toLowerCase();

  return weapons
    .filter((weapon) => {
      if (options.category !== "all" && weapon.category_en !== options.category) {
        return false;
      }
      if (options.variant === "standard" && weapon.is_unique) {
        return false;
      }
      if (options.variant === "unique" && !weapon.is_unique) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        weapon.name.toLowerCase().includes(query) ||
        weapon.base_weapon.toLowerCase().includes(query) ||
        weapon.how_to_get.toLowerCase().includes(query)
      );
    })
    .sort((a, b) => {
      if (options.sortBy === "name") {
        const cmp = a.name.localeCompare(b.name, "en", { sensitivity: "base" });
        return options.sortDir === "asc" ? cmp : -cmp;
      }
      const primary = compareNullableNumbers(a[options.sortBy], b[options.sortBy], options.sortDir);
      if (primary !== 0) {
        return primary;
      }
      return a.name.localeCompare(b.name, "en", { sensitivity: "base" });
    });
}

/** Toggle a weapon ID inside the comparison list while enforcing MAX_COMPARE_WEAPONS. */
export function toggleCompareWeaponId(currentIds: readonly string[], weaponId: string): string[] {
  if (currentIds.includes(weaponId)) {
    return currentIds.filter((id) => id !== weaponId);
  }
  if (currentIds.length >= MAX_COMPARE_WEAPONS) {
    return [...currentIds.slice(1), weaponId];
  }
  return [...currentIds, weaponId];
}

/** Format a decimal weapon stat cleanly or return fallback em-dash when null. */
export function formatWeaponStat(value: number | null, decimals = 1, fallback = "—"): string {
  if (value === null || Number.isNaN(value)) {
    return fallback;
  }
  return decimals === 0 ? String(Math.round(value)) : value.toFixed(decimals);
}
