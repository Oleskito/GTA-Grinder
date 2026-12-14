import { localizePath, type Locale } from "@/i18n/utils";
import type { Cheat } from "@/types/data";

const SYMBOL_NORMALIZER: Readonly<Record<string, string>> = {
  G: "↑",
  U: "↑",
  UP: "↑",
  "↑": "↑",
  D: "↓",
  DOWN: "↓",
  "↓": "↓",
  L: "←",
  LEFT: "←",
  "←": "←",
  P: "→",
  R: "→",
  RIGHT: "→",
  "→": "→",
  TRIANGLE: "△",
  "△": "△",
  CIRCLE: "○",
  "○": "○",
  SQUARE: "□",
  "□": "□",
  CROSS: "✕",
  X: "✕",
  "✕": "✕",
};

/** Generate a clean URL slug from an English cheat title (e.g. "Lower Wanted Level" -> "lower-wanted-level"). */
export function slugifyCheatName(nameEn: string): string {
  return nameEn
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Normalize raw D-Pad sequence CSV strings into controller arrow/button symbols. */
export function normalizeCheatTokens(sequence: string | null): string[] {
  if (!sequence) {
    return [];
  }
  return sequence
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((token) => SYMBOL_NORMALIZER[token.toUpperCase()] ?? token);
}

/** Return Vice Editorial keycap styling classes for normalized button symbols. */
export function getCheatKeycapStyle(symbol: string): string {
  switch (symbol) {
    case "↑":
    case "↓":
    case "←":
    case "→":
      return "bg-[#FFFFFF] text-[#18181B]";
    case "△":
      return "bg-[#14B8A6] text-[#18181B]";
    case "○":
      return "bg-[#FF3B7F] text-[#FFFFFF]";
    case "□":
      return "bg-[#F59E0B] text-[#18181B]";
    case "✕":
      return "bg-[#18181B] text-[#F5F3EE]";
    default:
      return "bg-[#EBE8E0] text-[#18181B]";
  }
}

export interface CheatRouteEntry {
  cheat: Cheat;
  slug: string;
}

export interface CheatRouteIndex {
  entries: readonly CheatRouteEntry[];
  slugById: ReadonlyMap<number, string>;
  cheatBySlug: ReadonlyMap<string, Cheat>;
  getDetailHref: (cheatId: number, locale: Locale) => string;
  getRelatedCheats: (cheat: Cheat, limit?: number) => Cheat[];
}

/** Build a collision-free slug index and related-cheat lookup for all cheat codes. */
export function buildCheatRouteIndex(cheats: readonly Cheat[]): CheatRouteIndex {
  const usedSlugs = new Set<string>();
  const slugById = new Map<number, string>();
  const cheatBySlug = new Map<string, Cheat>();
  const entries: CheatRouteEntry[] = [];

  for (const cheat of cheats) {
    const baseSlug = slugifyCheatName(cheat.name_en) || `cheat-${cheat.id}`;
    let candidate = baseSlug;
    let suffix = 2;
    while (usedSlugs.has(candidate)) {
      candidate = `${baseSlug}-${suffix}`;
      suffix += 1;
    }
    usedSlugs.add(candidate);
    slugById.set(cheat.id, candidate);
    cheatBySlug.set(candidate, cheat);
    entries.push({ cheat, slug: candidate });
  }

  function getDetailHref(cheatId: number, locale: Locale): string {
    const slug = slugById.get(cheatId);
    if (!slug) {
      return localizePath("/cheats", locale);
    }
    return localizePath(`/cheats/${slug}`, locale);
  }

  function getRelatedCheats(cheat: Cheat, limit = 4): Cheat[] {
    const statusRank: Record<Cheat["verification_status"], number> = {
      verified: 0,
      single_source: 1,
      tba: 2,
    };

    const sortCandidates = (list: Cheat[]) =>
      list.sort((a, b) => {
        const rankDiff = statusRank[a.verification_status] - statusRank[b.verification_status];
        if (rankDiff !== 0) {
          return rankDiff;
        }
        const hasSeqA = a.dpad_sequence ? 0 : 1;
        const hasSeqB = b.dpad_sequence ? 0 : 1;
        if (hasSeqA !== hasSeqB) {
          return hasSeqA - hasSeqB;
        }
        return a.name_en.localeCompare(b.name_en, "en", { sensitivity: "base" });
      });

    const sameCategory = sortCandidates(
      cheats.filter(
        (candidate) => candidate.category === cheat.category && candidate.id !== cheat.id,
      ),
    );

    if (sameCategory.length >= limit) {
      return sameCategory.slice(0, limit);
    }

    const pickedIds = new Set<number>(sameCategory.map((item) => item.id));
    const fallback = sortCandidates(
      cheats.filter((candidate) => candidate.id !== cheat.id && !pickedIds.has(candidate.id)),
    );

    return [...sameCategory, ...fallback].slice(0, limit);
  }

  return {
    entries,
    slugById,
    cheatBySlug,
    getDetailHref,
    getRelatedCheats,
  };
}
