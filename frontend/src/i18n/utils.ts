import en from "./en.json";
import pl from "./pl.json";

export type Locale = "en" | "pl";

export const SUPPORTED_LOCALES: readonly Locale[] = ["en", "pl"] as const;
export const DEFAULT_LOCALE: Locale = "en";

export type Dictionary = typeof en;

const DICTIONARIES: Record<Locale, Dictionary> = {
  en,
  pl,
};

export type ModuleKey = "weapons" | "vehicles" | "tracker" | "cheats" | "roi";

/** Return the translation dictionary for the given locale. */
export function getTranslations(locale: Locale): Dictionary {
  return DICTIONARIES[locale] ?? DICTIONARIES[DEFAULT_LOCALE];
}

/** Detect locale from a URL pathname. */
export function getLocaleFromPath(pathname: string): Locale {
  if (pathname === "/pl" || pathname.startsWith("/pl/")) {
    return "pl";
  }
  return "en";
}

/** Strip any leading locale prefix and normalize to a canonical route path starting with '/'. */
export function stripLocalePrefix(pathname: string): string {
  const clean = pathname.trim() || "/";
  if (clean === "/pl" || clean === "/pl/") {
    return "/";
  }
  const withoutPl = clean.startsWith("/pl/") ? clean.slice(3) : clean;
  if (withoutPl === "/") {
    return "/";
  }
  return withoutPl.endsWith("/") ? withoutPl.slice(0, -1) : withoutPl;
}

/** Convert a canonical route (e.g. '/weapons' or '/') into a localized path. */
export function localizePath(path: string, locale: Locale): string {
  const basePath = stripLocalePrefix(path);
  if (locale === "pl") {
    return basePath === "/" ? "/pl/" : `/pl${basePath}`;
  }
  return basePath;
}

/** Return the opposite locale for the language switcher. */
export function getAlternateLocale(locale: Locale): Locale {
  return locale === "en" ? "pl" : "en";
}

/** Select a localized field from bilingual database records. */
export function pickLocalized<T>(locale: Locale, enValue: T, plValue: T): T {
  return locale === "pl" ? plValue : enValue;
}

/** Format an integer dollar amount with consistent US-style grouping for tabular display. */
export function formatCurrency(amount: number | null | undefined, fallback = "—"): string {
  if (amount === null || amount === undefined) {
    return fallback;
  }
  return `$${amount.toLocaleString("en-US")}`;
}

/** Interpolate `{key}` placeholders in localized UI strings. */
export function formatMessage(
  template: string,
  values: Record<string, string | number>,
): string {
  return Object.entries(values).reduce(
    (acc, [key, value]) => acc.replaceAll(`{${key}}`, String(value)),
    template,
  );
}

/** Compare two nullable numbers, always placing null values at the end regardless of direction. */
export function compareNullableNumbers(
  a: number | null,
  b: number | null,
  direction: "asc" | "desc",
): number {
  if (a === null && b === null) {
    return 0;
  }
  if (a === null) {
    return 1;
  }
  if (b === null) {
    return -1;
  }
  return direction === "asc" ? a - b : b - a;
}
