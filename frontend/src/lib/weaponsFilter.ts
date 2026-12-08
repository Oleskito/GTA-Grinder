import { compareNullableNumbers, type Locale } from "@/i18n/utils";
import type { Weapon, WeaponCategory, WeaponModSlotKey } from "@/types/data";

export type WeaponMainCategory = "all" | "sidearms" | "longarms" | "equipment";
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

export const WEAPON_MAIN_CATEGORY_ORDER: readonly WeaponMainCategory[] = [
  "all",
  "sidearms",
  "longarms",
  "equipment",
];

export const WEAPON_SUBCATEGORIES_BY_MAIN: Readonly<
  Record<Exclude<WeaponMainCategory, "all">, readonly WeaponCategory[]>
> = {
  sidearms: ["Pistols", "Revolvers"],
  longarms: [
    "Submachine Guns",
    "Shotguns",
    "Assault Rifles",
    "Tactical Rifles",
    "Sniper Rifles",
    "Machine Guns",
    "Launchers",
  ],
  equipment: ["Melee", "Explosives"],
};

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

const HOW_TO_GET_PL: Readonly<Record<string, string>> = {
  "Ammu-Nation": "Ammu-Nation",
  "Ammu-Nation (After Bret Vogel hunting quest #9)":
    "Ammu-Nation (po 9. zleceniu łowieckim Breta Vogela)",
  "Ammu-Nation (Big Shots)": "Ammu-Nation (Big Shots)",
  "Ammu-Nation (Chuck's Tackle & Shot)": "Ammu-Nation (Chuck's Tackle & Shot)",
  "Ammu-Nation (Expanded stores — story progression unlock)":
    "Ammu-Nation (rozszerzone sklepy — odblokowanie w fabule)",
  "Ammu-Nation (Expanded stores)": "Ammu-Nation (rozszerzone sklepy)",
  "Ammu-Nation (Hunting inventory only — e.g. Guns Aplenty! / Rusty Willis Jr. Hunting Supplies)":
    "Ammu-Nation (tylko asortyment myśliwski — np. Guns Aplenty! / Rusty Willis Jr. Hunting Supplies)",
  "Ammu-Nation (Iron & Oak)": "Ammu-Nation (Iron & Oak)",
  "Ammu-Nation (Martez Empeños)": "Ammu-Nation (Martez Empeños)",
  "Ammu-Nation (Prestige Firearms)": "Ammu-Nation (Prestige Firearms)",
  "Ammu-Nation / Police": "Ammu-Nation / Policja",
  "Ammu-Nation / World pickup": "Ammu-Nation / Do znalezienia w świecie gry",
  "Black Eagle warehouse, Balsero (Lucia only)": "Magazyn Black Eagle, Balsero (tylko Lucia)",
  "Brainwashing puzzle in President Russo's bunker (Tola Bay)":
    "Zagadka z praniem mózgu w bunkrze prezydenta Russo (Tola Bay)",
  "Brian's garage in Hamlet (post-story)": "Garaż Briana w Hamlet (po ukończeniu fabuły)",
  "Bunker, Big Pine (Illegal Operation)": "Bunkier, Big Pine (nielegalna operacja)",
  "Casa Guardia (Illegal Operation)": "Casa Guardia (nielegalna operacja)",
  "Collapsed tunnel beneath Escaped Prisoners barn near Leonida State Prison":
    "Zawalony tunel pod stodołą zbiegłych więźniów obok więzienia stanowego Leonidy",
  "Fireplace of Outlaw's Cabin in Moreau": "Kominek w chacie banity (Outlaw's Cabin) w Moreau",
  "Gift from dumpster man": "Prezent od mężczyzny ze śmietnika",
  "Gil's practice safe during Cartel Heist mission Safe Word (Missable)":
    "Ćwiczebny sejf Gila podczas misji „Skok na kartel: Hasło” (Pomijalne)",
  "Janjak's Garage (Illegal Operation)": "Garaż Janjaka (nielegalna operacja)",
  "Leonida Carrier Warehouse (Illegal Operation)":
    "Magazyn Leonida Carrier (nielegalna operacja)",
  "Mobile home couch on south bank of Moreau River":
    "Kanapa w przyczepie na południowym brzegu rzeki Moreau",
  "Mobile home floor on south bank of Moreau River":
    "Podłoga w przyczepie na południowym brzegu rzeki Moreau",
  "Next to EJ's body by railroad tracks in Manifest Canyon":
    "Obok ciała EJ-a przy torach kolejowych w Manifest Canyon",
  "Nova Auto Junkyard (Illegal Operation)": "Złomowisko Nova Auto (nielegalna operacja)",
  "Office safe at Black Eagle warehouse in Balsero":
    "Sejf biurowy w magazynie Black Eagle w Balsero",
  "Palmer Fishing Warehouse (Illegal Operation)":
    "Magazyn rybacki Palmera (nielegalna operacja)",
  "Photo room floor during Chapter 3 mission The Missing Link (Missable)":
    "Podłoga w studiu fotograficznym podczas misji Rozdziału 3 „Brakujące ogniwo” (Pomijalne)",
  "President Russo's hidden bunker on Sharktooth Island":
    "Ukryty bunkier prezydenta Russo na wyspie Sharktooth Island",
  "Rooftop AC units of payday loan store in Little Cuba":
    "Klimatyzatory na dachu punktu pożyczkowego w Little Cuba",
  "Room 115 nightstand at Big Day Motel north of Ambrosia":
    "Szafka nocna w pokoju 115 w Big Day Motel na północ od Ambrosii",
  "Shipwreck floor hatch in southeast Permit Keys near Mile Zero Air Station":
    "Klapa w podłodze wraku w płd.-wsch. Permit Keys obok bazy Mile Zero Air Station",
  "Sold at Big Shots (ES9 Burza Piaskowa)": "W sprzedaży w Big Shots (ES9 Burza Piaskowa)",
  "Sold at Big Shots in Hamlet (Srebrny 1922)": "W sprzedaży w Big Shots w Hamlet (Srebrny 1922)",
  "Sold at Black Eagle (AZ1200 Nocne Uderzenie)":
    "W sprzedaży w Black Eagle (AZ1200 Nocne Uderzenie)",
  "Sold at Black Eagle in Balsero": "W sprzedaży w Black Eagle w Balsero",
  "Sold at Chuck's Tackle & Shot in Key Lento after Gear Up":
    "W sprzedaży w Chuck's Tackle & Shot w Key Lento po misji „Gear Up”",
  "Sold at Iron & Oak (DW-9 Oszałamiający)": "W sprzedaży w Iron & Oak (DW-9 Oszałamiający)",
  "Sold at Iron & Oak (WCR1 Iron & Oak)": "W sprzedaży w Iron & Oak (WCR1 Iron & Oak)",
  "Sold at Martez Empeños, Little Cuba": "W sprzedaży w Martez Empeños, Little Cuba",
  "Sold at Phil's Ammu-Nation (Mustang .357 Honky Tonk)":
    "W sprzedaży w Phil's Ammu-Nation (Mustang .357 Honky Tonk)",
  "Sold at Phil's Ammu-Nation, Southside (Amerykański 556)":
    "W sprzedaży w Phil's Ammu-Nation, Southside (Amerykański 556)",
  "Sold at Prestige Firearms (Ammu-Nation), Ocean Beach":
    "W sprzedaży w Prestige Firearms (Ammu-Nation), Ocean Beach",
  "Sold at Tactical Outlet Guns (Moreland 850 Obserwator Pro)":
    "W sprzedaży w Tactical Outlet Guns (Moreland 850 Obserwator Pro)",
  "Stash House (Illegal Operation)": "Dziupla / Stash House (nielegalna operacja)",
  "Sunrise Motel garage, Tequesta (Illegal Operation)":
    "Garaż Sunrise Motel, Tequesta (nielegalna operacja)",
  "Taken from DWNPLY": "Zdobyta podczas starcia z DWNPLY",
  "Ultimate Edition exclusive (Jason locker in Chapter 1)":
    "Zawartość Ultimate Edition (szafka Jasona w Rozdziale 1)",
  "Ultimate Edition exclusive (Lucia locker in Chapter 2)":
    "Zawartość Ultimate Edition (szafka Lucii w Rozdziale 2)",
  "Ultimate Edition reward (unlocked in Chapter 2 after Breakfast Run; customizable)":
    "Nagroda Ultimate Edition (odblokowana w Rozdziale 2 po misji „Wypad na śniadanie”; modyfikowalna)",
  "Underwater beneath sunken ship off north coast of Riquezas Keys":
    "Pod wodą pod zatopionym statkiem u północnego wybrzeża Riquezas Keys",
  "Unique melee variant": "Unikalny wariant broni białej",
  "Unique variant": "Wariant unikalny",
  "Unique variant (H&L .38 Wolna Jazda)": "Wariant unikalny (H&L .38 Wolna Jazda)",
  "Vespucci Mansion (Illegal Operation)": "Posiadłość Vespucci (nielegalna operacja)",
  "Watson Bay Safehouse (Illegal Operation)": "Kryjówka w Watson Bay (nielegalna operacja)",
  "World pickup / Gang bases & hideouts (not sold in Ammu-Nation)":
    "Do znalezienia w świecie gry / bazy i kryjówki gangów (niedostępne w Ammu-Nation)",
  "World pickup / Tactical & police loot (not sold in Ammu-Nation)":
    "Do znalezienia w świecie gry / łup taktyczny i policyjny (niedostępne w Ammu-Nation)",
};

/** Return localized acquisition instructions, translating English CSV notes for Polish UI. */
export function localizeWeaponHowToGet(howToGet: string, locale: Locale): string {
  if (locale !== "pl") {
    return howToGet;
  }
  const exact = HOW_TO_GET_PL[howToGet];
  if (exact) {
    return exact;
  }
  return howToGet
    .replace(/^Unique melee variant/i, "Unikalny wariant broni białej")
    .replace(/^Unique variant/i, "Wariant unikalny")
    .replace(/^Sold at /i, "W sprzedaży w ")
    .replace(/\(Illegal Operation\)/gi, "(nielegalna operacja)")
    .replace(/World pickup/gi, "Do znalezienia w świecie gry")
    .replace(/\bPolice\b/g, "Policja");
}

/** Return the parent Main Category matching a given concrete WeaponCategory. */
export function getMainCategoryForWeapon(
  category: WeaponCategory,
): Exclude<WeaponMainCategory, "all"> {
  if (WEAPON_SUBCATEGORIES_BY_MAIN.sidearms.includes(category)) {
    return "sidearms";
  }
  if (WEAPON_SUBCATEGORIES_BY_MAIN.longarms.includes(category)) {
    return "longarms";
  }
  return "equipment";
}

/** Filter weapons by search, two-level category hierarchy, and variant toggle, pushing nulls last. */
export function filterAndSortWeapons(
  weapons: readonly Weapon[],
  options: {
    search: string;
    mainCategory: WeaponMainCategory;
    subcategory: WeaponCategoryFilter;
    variant: WeaponVariantFilter;
    sortBy: WeaponSortField;
    sortDir: "asc" | "desc";
    locale?: Locale;
  },
): Weapon[] {
  const query = options.search.trim().toLowerCase();

  return weapons
    .filter((weapon) => {
      if (options.mainCategory !== "all") {
        if (options.subcategory !== "all") {
          if (weapon.category_en !== options.subcategory) {
            return false;
          }
        } else {
          const allowed = WEAPON_SUBCATEGORIES_BY_MAIN[options.mainCategory];
          if (!allowed.includes(weapon.category_en)) {
            return false;
          }
        }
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
      const localizedHowToGet = localizeWeaponHowToGet(
        weapon.how_to_get,
        options.locale ?? "en",
      ).toLowerCase();
      return (
        weapon.name.toLowerCase().includes(query) ||
        weapon.base_weapon.toLowerCase().includes(query) ||
        weapon.how_to_get.toLowerCase().includes(query) ||
        localizedHowToGet.includes(query)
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

/** Toggle a weapon ID inside the comparison list while enforcing a hard MAX_COMPARE_WEAPONS cap. */
export function toggleCompareWeaponId(currentIds: readonly string[], weaponId: string): string[] {
  if (currentIds.includes(weaponId)) {
    return currentIds.filter((id) => id !== weaponId);
  }
  if (currentIds.length >= MAX_COMPARE_WEAPONS) {
    return [...currentIds];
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
