import { localizePath, type Locale } from "@/i18n/utils";
import { getMainCategoryForWeapon } from "@/lib/weaponsFilter";
import type { Weapon } from "@/types/data";

/** Generate a clean URL slug from a weapon name (e.g. "Bae-Lux's W-10" -> "bae-luxs-w-10"). */
export function slugifyWeaponName(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export interface WeaponRouteEntry {
  weapon: Weapon;
  slug: string;
}

export interface WeaponRouteIndex {
  entries: readonly WeaponRouteEntry[];
  slugById: ReadonlyMap<string, string>;
  weaponBySlug: ReadonlyMap<string, Weapon>;
  getDetailHref: (weaponId: string, locale: Locale) => string;
  getBaseWeapon: (weapon: Weapon) => Weapon | null;
  getUniqueVariants: (weapon: Weapon) => Weapon[];
  getRelatedWeapons: (weapon: Weapon, limit?: number) => Weapon[];
}

/** Build a collision-free slug map and internal-link relationship index for all weapons. */
export function buildWeaponRouteIndex(weapons: readonly Weapon[]): WeaponRouteIndex {
  const usedSlugs = new Set<string>();
  const slugById = new Map<string, string>();
  const weaponBySlug = new Map<string, Weapon>();
  const standardByLowerName = new Map<string, Weapon>();
  const variantsByLowerBase = new Map<string, Weapon[]>();
  const entries: WeaponRouteEntry[] = [];

  for (const weapon of weapons) {
    const baseSlug = slugifyWeaponName(weapon.name) || weapon.id.toLowerCase();
    let candidate = baseSlug;
    let suffix = 2;
    while (usedSlugs.has(candidate)) {
      candidate = `${baseSlug}-${suffix}`;
      suffix += 1;
    }
    usedSlugs.add(candidate);
    slugById.set(weapon.id, candidate);
    weaponBySlug.set(candidate, weapon);
    entries.push({ weapon, slug: candidate });

    if (!weapon.is_unique) {
      standardByLowerName.set(weapon.name.toLowerCase(), weapon);
    } else if (weapon.base_weapon) {
      const key = weapon.base_weapon.toLowerCase();
      const list = variantsByLowerBase.get(key) ?? [];
      list.push(weapon);
      variantsByLowerBase.set(key, list);
    }
  }

  function getDetailHref(weaponId: string, locale: Locale): string {
    const slug = slugById.get(weaponId);
    if (!slug) {
      return localizePath("/weapons", locale);
    }
    return localizePath(`/weapons/${slug}`, locale);
  }

  function getBaseWeapon(weapon: Weapon): Weapon | null {
    if (!weapon.is_unique || !weapon.base_weapon) {
      return null;
    }
    const match = standardByLowerName.get(weapon.base_weapon.toLowerCase());
    if (!match || match.id === weapon.id) {
      return null;
    }
    return match;
  }

  function getUniqueVariants(weapon: Weapon): Weapon[] {
    if (weapon.is_unique) {
      return [];
    }
    const list = variantsByLowerBase.get(weapon.name.toLowerCase()) ?? [];
    return [...list].sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
  }

  function getRelatedWeapons(weapon: Weapon, limit = 4): Weapon[] {
    const excludeIds = new Set<string>([weapon.id]);
    const baseWeapon = getBaseWeapon(weapon);
    if (baseWeapon) {
      excludeIds.add(baseWeapon.id);
    }
    for (const variant of getUniqueVariants(weapon)) {
      excludeIds.add(variant.id);
    }

    const sortCandidates = (list: Weapon[]) =>
      list.sort((a, b) => {
        if (a.stats_verified !== b.stats_verified) {
          return a.stats_verified ? -1 : 1;
        }
        if (a.is_unique !== b.is_unique) {
          return a.is_unique ? 1 : -1;
        }
        return a.name.localeCompare(b.name, "en", { sensitivity: "base" });
      });

    const sameCategory = sortCandidates(
      weapons.filter(
        (candidate) => candidate.category_en === weapon.category_en && !excludeIds.has(candidate.id),
      ),
    );

    if (sameCategory.length >= limit) {
      return sameCategory.slice(0, limit);
    }

    const pickedIds = new Set<string>(sameCategory.map((item) => item.id));
    const targetMainCategory = getMainCategoryForWeapon(weapon.category_en);
    const sameGroupFallback = sortCandidates(
      weapons.filter(
        (candidate) =>
          !excludeIds.has(candidate.id) &&
          !pickedIds.has(candidate.id) &&
          getMainCategoryForWeapon(candidate.category_en) === targetMainCategory,
      ),
    );

    return [...sameCategory, ...sameGroupFallback].slice(0, limit);
  }

  return {
    entries,
    slugById,
    weaponBySlug,
    getDetailHref,
    getBaseWeapon,
    getUniqueVariants,
    getRelatedWeapons,
  };
}
