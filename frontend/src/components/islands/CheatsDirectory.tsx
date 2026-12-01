import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Check, Copy, Search, ShieldCheck, X } from "lucide-react";

import {
  formatMessage,
  getTranslations,
  pickLocalized,
  type Locale,
} from "@/i18n/utils";
import { cn } from "@/lib/utils";
import type { Cheat, CheatCategory } from "@/types/data";

interface CheatsDirectoryProps {
  cheats: Cheat[];
  locale: Locale;
}

type CheatPlatform = "ps5" | "xbox" | "pc" | "phone";

const CATEGORIES: readonly ("all" | CheatCategory)[] = [
  "all",
  "player",
  "weapons",
  "vehicles",
  "world",
  "weather",
];

const PLATFORMS: readonly CheatPlatform[] = ["ps5", "xbox", "pc", "phone"];

const DIRECTION_SYMBOLS: Record<string, string> = {
  LEFT: "← LEFT",
  RIGHT: "→ RIGHT",
  UP: "↑ UP",
  DOWN: "↓ DOWN",
};

function getPlatformValue(cheat: Cheat, platform: CheatPlatform): string | null {
  switch (platform) {
    case "ps5":
      return cheat.code_ps5;
    case "xbox":
      return cheat.code_xbox;
    case "pc":
      return cheat.code_pc;
    case "phone":
      return cheat.phone_number;
  }
}

function getButtonBadgeClass(token: string, platform: CheatPlatform): string {
  if (platform === "ps5") {
    if (token === "TRIANGLE") return "bg-[#14B8A6] text-[#18181B]";
    if (token === "CIRCLE") return "bg-[#FF3B7F] text-[#FFFFFF]";
    if (token === "SQUARE") return "bg-[#F59E0B] text-[#18181B]";
    if (token === "X") return "bg-[#18181B] text-[#F5F3EE]";
  }
  if (platform === "xbox") {
    if (token === "A") return "bg-[#14B8A6] text-[#18181B]";
    if (token === "B") return "bg-[#FF3B7F] text-[#FFFFFF]";
    if (token === "Y") return "bg-[#F59E0B] text-[#18181B]";
    if (token === "X") return "bg-[#18181B] text-[#F5F3EE]";
  }
  if (token in DIRECTION_SYMBOLS) {
    return "bg-[#FFFFFF] text-[#18181B]";
  }
  return "bg-[#EBE8E0] text-[#18181B]";
}

function formatButtonToken(token: string): string {
  return DIRECTION_SYMBOLS[token] ?? token;
}

export default function CheatsDirectory({ cheats, locale }: CheatsDirectoryProps) {
  const t = getTranslations(locale);
  const ui = t.modules.cheats.ui;
  const cols = t.modules.cheats.columns;

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<"all" | CheatCategory>("all");
  const [platform, setPlatform] = useState<CheatPlatform>("ps5");
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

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
      const effect = pickLocalized(locale, cheat.effect_en, cheat.effect_pl).toLowerCase();
      return (
        effect.includes(query) ||
        cheat.effect_en.toLowerCase().includes(query) ||
        cheat.effect_pl.toLowerCase().includes(query) ||
        (cheat.code_pc ?? "").toLowerCase().includes(query) ||
        (cheat.phone_number ?? "").toLowerCase().includes(query)
      );
    });
  }, [cheats, search, category, locale]);

  async function handleCopy(cheatId: number, value: string | null) {
    if (!value) {
      return;
    }
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = value;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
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
              const inputValue = getPlatformValue(cheat, platform);
              const isButtonSequence = platform === "ps5" || platform === "xbox";
              const tokens =
                isButtonSequence && inputValue
                  ? inputValue.split(",").map((part) => part.trim())
                  : [];
              const isCopied = copiedId === cheat.id;

              return (
                <div
                  key={cheat.slug}
                  className="p-4 bg-[#FFFFFF] hover:bg-[#F5F3EE] transition-colors space-y-3"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="border border-[#18181B] bg-[#EBE8E0] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase">
                          {ui.categories[cheat.category]}
                        </span>

                        {cheat.disables_trophies ? (
                          <span className="inline-flex items-center gap-1 border border-[#18181B] bg-[#F59E0B] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase text-[#18181B]">
                            <AlertTriangle className="h-3 w-3" />
                            <span>{ui.disablesTrophiesBadge}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 border border-[#18181B] bg-[#14B8A6] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase text-[#18181B]">
                            <ShieldCheck className="h-3 w-3" />
                            <span>{ui.safeTrophiesBadge}</span>
                          </span>
                        )}
                      </div>

                      <h3 className="text-base font-black text-[#18181B]">
                        {pickLocalized(locale, cheat.effect_en, cheat.effect_pl)}
                      </h3>
                    </div>

                    <button
                      type="button"
                      disabled={!inputValue}
                      onClick={() => handleCopy(cheat.id, inputValue)}
                      className={cn(
                        "inline-flex items-center justify-center gap-1.5 border-[1.5px] border-[#18181B] px-3 py-1.5 font-mono-num text-xs font-bold uppercase transition-colors shrink-0",
                        !inputValue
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

                  <div className="border border-[#18181B] bg-[#F5F3EE] p-2.5">
                    {!inputValue ? (
                      <span className="font-mono-num text-xs text-[#52525B]">
                        {ui.notAvailable}
                      </span>
                    ) : isButtonSequence ? (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {tokens.map((token, idx) => (
                          <kbd
                            key={`${cheat.slug}-${idx}-${token}`}
                            className={cn(
                              "border border-[#18181B] px-2 py-0.5 font-mono-num text-[11px] font-bold uppercase",
                              getButtonBadgeClass(token, platform),
                            )}
                          >
                            {formatButtonToken(token)}
                          </kbd>
                        ))}
                      </div>
                    ) : (
                      <code className="font-mono-num text-sm font-black tracking-wider text-[#18181B] break-all">
                        {inputValue}
                      </code>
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
