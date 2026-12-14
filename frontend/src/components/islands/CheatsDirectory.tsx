import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Check, Copy, Lock, Search, Smartphone, X } from "lucide-react";

import {
  formatMessage,
  getTranslations,
  pickLocalized,
  type Locale,
} from "@/i18n/utils";
import {
  buildCheatRouteIndex,
  getCheatKeycapStyle,
  normalizeCheatTokens,
} from "@/lib/cheatRoutes";
import { cn } from "@/lib/utils";
import type { Cheat, CheatCategory } from "@/types/data";

interface CheatsDirectoryProps {
  cheats: Cheat[];
  locale: Locale;
}

type ConsolePlatform = "ps5" | "xbox";

const CATEGORIES: readonly ("all" | CheatCategory)[] = [
  "all",
  "Character & Money",
  "Weapons & Combat",
  "Time & Weather",
  "Vehicles",
  "Screen Filters",
];

const PLATFORMS: readonly ConsolePlatform[] = ["ps5", "xbox"];

export default function CheatsDirectory({ cheats, locale }: CheatsDirectoryProps) {
  const t = getTranslations(locale);
  const ui = t.modules.cheats.ui;
  const cols = t.modules.cheats.columns;
  const cheatRouteIndex = useMemo(() => buildCheatRouteIndex(cheats), [cheats]);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<"all" | CheatCategory>("all");
  const [platform, setPlatform] = useState<ConsolePlatform>("ps5");
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const paramCategory = new URLSearchParams(window.location.search).get("category");
    if (
      paramCategory &&
      paramCategory !== "all" &&
      CATEGORIES.includes(paramCategory as CheatCategory)
    ) {
      setCategory(paramCategory as CheatCategory);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const filteredCheats = useMemo(() => {
    const query = search.trim().toLowerCase();
    return cheats.filter((cheat) => {
      if (category !== "all" && cheat.category !== category) {
        return false;
      }
      if (!query) {
        return true;
      }
      const name = pickLocalized(locale, cheat.name_en, cheat.name_pl).toLowerCase();
      const effect = pickLocalized(locale, cheat.effect_en, cheat.effect_pl).toLowerCase();
      const unlockReq = (
        pickLocalized(locale, cheat.unlock_requirement_en, cheat.unlock_requirement_pl) ?? ""
      ).toLowerCase();
      return (
        name.includes(query) ||
        cheat.name_en.toLowerCase().includes(query) ||
        cheat.name_pl.toLowerCase().includes(query) ||
        effect.includes(query) ||
        cheat.effect_en.toLowerCase().includes(query) ||
        cheat.effect_pl.toLowerCase().includes(query) ||
        unlockReq.includes(query)
      );
    });
  }, [cheats, search, category, locale]);

  async function handleCopy(cheatId: number, tokens: string[]) {
    if (tokens.length === 0) {
      return;
    }
    const copyValue = tokens.join(" ");
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(copyValue);
      } catch {
        return;
      }
    }

    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    setCopiedId(cheatId);
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedId(null);
      copyTimerRef.current = null;
    }, 1800);
  }

  function resetFilters() {
    setSearch("");
    setCategory("all");
  }

  return (
    <div className="space-y-4">
      {/* 4-Step Activation Instruction & Warning Banner */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7 editorial-panel p-4 space-y-2">
          <div className="flex items-center gap-2 font-mono-num text-xs font-black uppercase tracking-wider text-[#18181B]">
            <Smartphone className="h-4 w-4 text-[#FF3B7F]" />
            <h2>{ui.activationTitle}</h2>
          </div>
          <p className="font-mono-num text-xs sm:text-sm font-bold leading-relaxed text-[#18181B] bg-[#EBE8E0] border border-[#18181B] p-3">
            {ui.activationSteps}
          </p>
        </div>

        <div className="lg:col-span-5 border-[1.5px] border-[#18181B] bg-[#F59E0B]/20 p-4 space-y-1.5">
          <div className="flex items-center gap-2 font-mono-num text-xs font-black uppercase tracking-wider text-[#18181B]">
            <AlertTriangle className="h-4 w-4 text-[#F59E0B]" />
            <h2>{ui.warningTitle}</h2>
          </div>
          <p className="text-xs leading-relaxed text-[#18181B]">{ui.warningBody}</p>
        </div>
      </div>

      {/* Filters & Console Switcher */}
      <div className="editorial-panel p-4 space-y-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 min-w-0">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#52525B]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={ui.searchPlaceholder}
              aria-label={ui.searchPlaceholder}
              className="w-full border-[1.5px] border-[#18181B] bg-[#F5F3EE] py-2 pl-9 pr-3 text-sm text-[#18181B] placeholder:text-[#52525B] focus:bg-[#FFFFFF] focus:outline-none"
            />
          </div>

          <div
            role="group"
            aria-label={ui.platformLabel}
            className="flex flex-wrap items-center border-[1.5px] border-[#18181B] bg-[#F5F3EE] shrink-0"
          >
            {PLATFORMS.map((plat) => {
              const active = platform === plat;
              return (
                <button
                  key={plat}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setPlatform(plat)}
                  className={cn(
                    "font-mono-num px-3 py-2 text-xs font-bold uppercase transition-colors border-r border-[#18181B] last:border-r-0",
                    active
                      ? "bg-[#FF3B7F] text-[#FFFFFF]"
                      : "text-[#18181B] hover:bg-[#EBE8E0]",
                  )}
                >
                  {ui.platforms[plat]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={cols.category}>
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={cn(
                  "border border-[#18181B] px-2.5 py-1 font-mono-num text-[11px] font-bold uppercase transition-colors",
                  active
                    ? "bg-[#18181B] text-[#F5F3EE]"
                    : "bg-[#F5F3EE] text-[#18181B] hover:bg-[#EBE8E0]",
                )}
              >
                {ui.categories[cat]}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-[#18181B]/20 pt-2 font-mono-num text-[11px] uppercase text-[#52525B]">
          <span>
            {formatMessage(ui.showingCount, {
              shown: filteredCheats.length,
              total: cheats.length,
            })}
          </span>
          {(search || category !== "all") && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 font-bold text-[#FF3B7F] hover:underline"
            >
              <X className="h-3 w-3" />
              <span>{ui.clearFilters}</span>
            </button>
          )}
        </div>
      </div>

      {/* Cheat List */}
      <div className="editorial-panel overflow-hidden">
        {filteredCheats.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-[#52525B]">{ui.emptyState}</p>
            <button
              type="button"
              onClick={resetFilters}
              className="border-[1.5px] border-[#18181B] bg-[#18181B] px-3 py-1.5 font-mono-num text-xs font-bold uppercase text-[#F5F3EE] hover:bg-[#FF3B7F] transition-colors"
            >
              {ui.clearFilters}
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#18181B]/25">
            {filteredCheats.map((cheat) => {
              const tokens = normalizeCheatTokens(cheat.dpad_sequence);
              const isCopied = copiedId === cheat.id;
              const unlockRequirement = pickLocalized(
                locale,
                cheat.unlock_requirement_en,
                cheat.unlock_requirement_pl,
              );
              const statusBadgeClass =
                cheat.verification_status === "verified"
                  ? "bg-[#14B8A6] text-[#18181B]"
                  : cheat.verification_status === "single_source"
                    ? "bg-[#F59E0B] text-[#18181B]"
                    : "bg-[#EBE8E0] text-[#52525B]";

              return (
                <div
                  key={cheat.slug}
                  className="p-4 bg-[#FFFFFF] hover:bg-[#F5F3EE] transition-colors space-y-3"
                >
                  <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="border border-[#18181B] bg-[#EBE8E0] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase">
                          {ui.categories[cheat.category]}
                        </span>
                        <span
                          className={cn(
                            "border border-[#18181B] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase",
                            statusBadgeClass,
                          )}
                        >
                          {ui.verification[cheat.verification_status]}
                        </span>
                      </div>

                      <h3 className="text-base font-black text-[#18181B]">
                        {pickLocalized(locale, cheat.name_en, cheat.name_pl)}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#52525B]">
                        {pickLocalized(locale, cheat.effect_en, cheat.effect_pl)}
                      </p>

                      {unlockRequirement && (
                        <div className="inline-flex items-center gap-1.5 border border-[#18181B] bg-[#F5F3EE] px-2 py-1 text-[11px] text-[#18181B]">
                          <Lock className="h-3 w-3 shrink-0 text-[#FF3B7F]" />
                          <span className="font-mono-num font-bold uppercase text-[#52525B]">
                            {ui.unlockRequirementLabel}:
                          </span>
                          <span className="font-semibold">{unlockRequirement}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <a
                        href={cheatRouteIndex.getDetailHref(cheat.id, locale)}
                        className="inline-flex items-center justify-center border-[1.5px] border-[#18181B] bg-[#F5F3EE] px-2.5 py-1.5 font-mono-num text-xs font-bold uppercase text-[#18181B] hover:bg-[#18181B] hover:text-[#F5F3EE] transition-colors"
                      >
                        {ui.detailsLink}
                      </a>

                      <button
                        type="button"
                        disabled={tokens.length === 0}
                        onClick={() => handleCopy(cheat.id, tokens)}
                        className={cn(
                          "inline-flex items-center justify-center gap-1.5 border-[1.5px] border-[#18181B] px-3 py-1.5 font-mono-num text-xs font-bold uppercase transition-colors",
                          tokens.length === 0
                            ? "bg-[#EBE8E0] text-[#52525B] cursor-not-allowed"
                            : isCopied
                              ? "bg-[#14B8A6] text-[#18181B]"
                              : "bg-[#18181B] text-[#F5F3EE] hover:bg-[#FF3B7F]",
                        )}
                      >
                        {isCopied ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            <span>{ui.copied}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>{ui.copy}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="border border-[#18181B] bg-[#F5F3EE] p-2.5 flex flex-wrap items-center gap-2.5">
                    <div className="flex items-center gap-1.5 shrink-0">
                      <kbd className="inline-flex h-8 min-w-[2.25rem] items-center justify-center border-[1.5px] border-[#18181B] bg-[#18181B] px-2 font-mono-num text-xs font-black uppercase text-[#F5F3EE]">
                        {platform === "ps5" ? "L1" : "LB"}
                      </kbd>
                      <span className="font-mono-num text-xs font-black text-[#18181B]" aria-hidden="true">
                        +
                      </span>
                      <kbd className="inline-flex h-8 min-w-[2.25rem] items-center justify-center border-[1.5px] border-[#18181B] bg-[#18181B] px-2 font-mono-num text-xs font-black uppercase text-[#F5F3EE]">
                        {platform === "ps5" ? "R1" : "RB"}
                      </kbd>
                      <span
                        className="inline-flex h-8 items-center justify-center border-[1.5px] border-[#18181B] bg-[#FF3B7F] px-2 font-mono-num text-sm font-black text-[#FFFFFF]"
                        aria-hidden="true"
                      >
                        →
                      </span>
                    </div>

                    {tokens.length === 0 ? (
                      <span className="font-mono-num text-xs font-semibold text-[#52525B]">
                        {ui.tbaSequence}
                      </span>
                    ) : (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {tokens.map((symbol, idx) => (
                          <kbd
                            key={`${cheat.slug}-${idx}-${symbol}`}
                            className={cn(
                              "inline-flex h-8 min-w-[2rem] items-center justify-center border-[1.5px] border-[#18181B] px-2 font-mono-num text-sm font-black",
                              getCheatKeycapStyle(symbol),
                            )}
                          >
                            {symbol}
                          </kbd>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
