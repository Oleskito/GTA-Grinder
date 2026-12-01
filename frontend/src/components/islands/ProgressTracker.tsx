import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Award,
  Check,
  Copy,
  Download,
  RotateCcw,
  Search,
  Share2,
  X,
} from "lucide-react";

import { formatMessage, getTranslations, pickLocalized, type Locale } from "@/i18n/utils";
import {
  decodeSyncCode,
  encodeSyncCode,
  loadCompletedIds,
  saveCompletedIds,
} from "@/lib/trackerSync";
import { cn } from "@/lib/utils";
import type { ProgressCategory, ProgressItem } from "@/types/data";

interface ProgressTrackerProps {
  items: ProgressItem[];
  locale: Locale;
}

type StatusFilter = "all" | "completed" | "remaining";

const CATEGORY_ORDER: readonly ("all" | ProgressCategory)[] = [
  "all",
  "trophies_checklist",
  "story_missions",
  "side_quests",
  "banks",
  "collectibles",
];

const STATUS_OPTIONS: readonly StatusFilter[] = ["all", "completed", "remaining"];

function getTrophyGradeStyle(grade: string): string {
  switch (grade) {
    case "Platinum":
      return "bg-[#14B8A6] text-[#18181B]";
    case "Gold":
      return "bg-[#F59E0B] text-[#18181B]";
    case "Silver":
      return "bg-[#EBE8E0] text-[#18181B]";
    default:
      return "bg-[#FFFFFF] text-[#18181B]";
  }
}

export default function ProgressTracker({ items, locale }: ProgressTrackerProps) {
  const t = getTranslations(locale);
  const ui = t.modules.tracker.ui;

  const validIds = useMemo(() => new Set(items.map((item) => item.id)), [items]);

  const [hydrated, setHydrated] = useState(false);
  const [completedIds, setCompletedIds] = useState<number[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<"all" | ProgressCategory>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [missableOnly, setMissableOnly] = useState(false);

  const [importInput, setImportInput] = useState("");
  const [syncAlert, setSyncAlert] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setCompletedIds(loadCompletedIds(validIds));
    setHydrated(true);
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, [validIds]);

  const completedSet = useMemo(() => new Set(completedIds), [completedIds]);

  const categoryCounts = useMemo(() => {
    const counts: Record<ProgressCategory, number> = {
      trophies_checklist: 0,
      story_missions: 0,
      side_quests: 0,
      banks: 0,
      collectibles: 0,
    };
    for (const item of items) {
      counts[item.category] += 1;
    }
    return counts;
  }, [items]);

  const progressStats = useMemo(() => {
    const req100Items = items.filter((item) => item.required_for_100);
    const req100Done = req100Items.filter((item) => completedSet.has(item.id)).length;
    const req100Total = req100Items.length;
    const req100Pct = req100Total > 0 ? Math.round((req100Done / req100Total) * 100) : 0;

    const platItems = items.filter((item) => item.required_for_platinum);
    const platDone = platItems.filter((item) => completedSet.has(item.id)).length;
    const platTotal = platItems.length;
    const platPct = platTotal > 0 ? Math.round((platDone / platTotal) * 100) : 0;

    const allTotal = items.length;
    const allDone = completedIds.length;
    const allPct = allTotal > 0 ? Math.round((allDone / allTotal) * 100) : 0;

    return {
      req100Done,
      req100Total,
      req100Pct,
      platDone,
      platTotal,
      platPct,
      allDone,
      allTotal,
      allPct,
    };
  }, [items, completedSet, completedIds.length]);

  const syncCode = useMemo(() => {
    if (!hydrated) {
      return "";
    }
    return encodeSyncCode(completedIds);
  }, [hydrated, completedIds]);

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return [...items]
      .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)
      .filter((item) => {
        if (category !== "all" && item.category !== category) {
          return false;
        }
        const isDone = completedSet.has(item.id);
        if (statusFilter === "completed" && !isDone) {
          return false;
        }
        if (statusFilter === "remaining" && isDone) {
          return false;
        }
        if (missableOnly && !item.is_missable && !item.time_sensitive_note) {
          return false;
        }
        if (!query) {
          return true;
        }
        const searchableText = [
          item.title_en,
          item.title_pl,
          item.description_en ?? "",
          item.description_pl ?? "",
          item.subcategory ?? "",
          item.region ?? "",
          item.chapter_name_en ?? "",
          item.chapter_name_pl ?? "",
          item.quest_giver ?? "",
          item.district ?? "",
          item.county ?? "",
          item.unlock_mission ?? "",
        ]
          .join(" ")
          .toLowerCase();
        return searchableText.includes(query);
      });
  }, [items, category, statusFilter, missableOnly, search, completedSet]);

  function updateCompleted(nextIds: number[]) {
    setCompletedIds(nextIds);
    saveCompletedIds(nextIds);
  }

  function handleToggleItem(id: number) {
    const next = new Set(completedIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    updateCompleted(Array.from(next).sort((a, b) => a - b));
    setSyncAlert(null);
  }

  async function handleCopySyncCode() {
    if (!syncCode) {
      return;
    }
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(syncCode);
      } catch {
        return;
      }
    }
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    setCopied(true);
    copyTimerRef.current = window.setTimeout(() => {
      setCopied(false);
      copyTimerRef.current = null;
    }, 1800);
  }

  function handleImportSyncCode() {
    const result = decodeSyncCode(importInput, validIds);
    if (!result.ok) {
      setSyncAlert({
        type: "error",
        message: ui.importErrors[result.error],
      });
      return;
    }

    updateCompleted(result.ids);
    setImportInput("");
    setSyncAlert({
      type: "success",
      message:
        result.ignoredCount > 0
          ? formatMessage(ui.importSuccessIgnored, {
              count: result.ids.length,
              ignored: result.ignoredCount,
            })
          : formatMessage(ui.importSuccess, { count: result.ids.length }),
    });
  }

  function handleConfirmReset() {
    updateCompleted([]);
    setConfirmingReset(false);
    setSyncAlert({
      type: "success",
      message: ui.resetSuccess,
    });
  }

  function resetFilters() {
    setSearch("");
    setCategory("all");
    setStatusFilter("all");
    setMissableOnly(false);
  }

  const hasActiveFilters =
    search !== "" ||
    category !== "all" ||
    statusFilter !== "all" ||
    missableOnly;

  const progressBars = [
    {
      key: "100",
      title: ui.completion100Title,
      done: hydrated ? progressStats.req100Done : 0,
      total: progressStats.req100Total,
      pct: hydrated ? progressStats.req100Pct : 0,
      badgeClass: "bg-[#14B8A6] text-[#18181B]",
      fillClass: "bg-[#14B8A6]",
    },
    {
      key: "platinum",
      title: ui.platinumProgressTitle,
      done: hydrated ? progressStats.platDone : 0,
      total: progressStats.platTotal,
      pct: hydrated ? progressStats.platPct : 0,
      badgeClass: "bg-[#F59E0B] text-[#18181B]",
      fillClass: "bg-[#F59E0B]",
    },
    {
      key: "overall",
      title: ui.overallProgressTitle,
      done: hydrated ? progressStats.allDone : 0,
      total: progressStats.allTotal,
      pct: hydrated ? progressStats.allPct : 0,
      badgeClass: "bg-[#FF3B7F] text-[#FFFFFF]",
      fillClass: "bg-[#FF3B7F]",
    },
  ] as const;

  return (
    <div className="space-y-4">
      {/* Triple Progress Bars: 100%, Platinum, Overall (299) */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {progressBars.map((bar) => (
          <div key={bar.key} className="editorial-panel p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-mono-num text-xs font-black uppercase tracking-wider text-[#18181B]">
                {bar.title}
              </h2>
              <span
                className={cn(
                  "font-mono-num border border-[#18181B] px-2 py-0.5 text-xs font-black shrink-0",
                  bar.badgeClass,
                )}
              >
                {bar.pct}%
              </span>
            </div>
            <div
              className="h-3.5 w-full border-[1.5px] border-[#18181B] bg-[#F5F3EE]"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={bar.pct}
              aria-label={bar.title}
            >
              <div
                className={cn("h-full transition-all duration-200", bar.fillClass)}
                style={{ width: `${bar.pct}%` }}
              />
            </div>
            <div className="font-mono-num text-[11px] text-[#52525B]">
              {formatMessage(ui.progressCount, {
                done: bar.done,
                total: bar.total,
                pct: bar.pct,
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Filters & Category Tabs */}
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

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div
              role="group"
              aria-label={ui.statusLabel}
              className="flex items-center border-[1.5px] border-[#18181B] bg-[#F5F3EE]"
            >
              {STATUS_OPTIONS.map((statusOption) => (
                <button
                  key={statusOption}
                  type="button"
                  onClick={() => setStatusFilter(statusOption)}
                  className={cn(
                    "font-mono-num px-2.5 py-2 text-xs font-bold uppercase border-r border-[#18181B] last:border-r-0 transition-colors",
                    statusFilter === statusOption
                      ? "bg-[#18181B] text-[#F5F3EE]"
                      : "text-[#18181B] hover:bg-[#EBE8E0]",
                  )}
                >
                  {ui.statuses[statusOption]}
                </button>
              ))}
            </div>

            <button
              type="button"
              aria-pressed={missableOnly}
              onClick={() => setMissableOnly((prev) => !prev)}
              className={cn(
                "inline-flex items-center gap-1.5 border-[1.5px] border-[#18181B] px-3 py-2 font-mono-num text-xs font-bold uppercase transition-colors",
                missableOnly
                  ? "bg-[#F59E0B] text-[#18181B]"
                  : "bg-[#F5F3EE] text-[#18181B] hover:bg-[#EBE8E0]",
              )}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>{ui.missableOnly}</span>
            </button>
          </div>
        </div>

        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label={t.modules.tracker.columns.category}
        >
          {CATEGORY_ORDER.map((cat) => {
            const label =
              cat === "all"
                ? ui.categories.all
                : `${ui.categories[cat]} (${categoryCounts[cat]})`;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={cn(
                  "border border-[#18181B] px-2.5 py-1 font-mono-num text-[11px] font-bold uppercase transition-colors",
                  category === cat
                    ? "bg-[#18181B] text-[#F5F3EE]"
                    : "bg-[#F5F3EE] text-[#18181B] hover:bg-[#EBE8E0]",
                )}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-[#18181B]/20 pt-2 font-mono-num text-[11px] uppercase text-[#52525B]">
          <span>
            {formatMessage(ui.showingCount, {
              shown: filteredItems.length,
              total: items.length,
            })}
          </span>
          {hasActiveFilters && (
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

      {/* Checklist Items */}
      <div className="editorial-panel overflow-hidden">
        {filteredItems.length === 0 ? (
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
            {filteredItems.map((item) => {
              const isDone = hydrated && completedSet.has(item.id);
              const title = pickLocalized(locale, item.title_en, item.title_pl);
              const description = pickLocalized(
                locale,
                item.description_en,
                item.description_pl,
              );
              const chapterName = pickLocalized(
                locale,
                item.chapter_name_en,
                item.chapter_name_pl,
              );

              return (
                <button
                  key={item.id}
                  type="button"
                  role="checkbox"
                  aria-checked={isDone}
                  onClick={() => handleToggleItem(item.id)}
                  className={cn(
                    "w-full p-3.5 sm:p-4 text-left transition-colors flex items-start gap-3",
                    isDone
                      ? "bg-[#EBE8E0] hover:bg-[#E4E0D5]"
                      : "bg-[#FFFFFF] hover:bg-[#F5F3EE]",
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border-[1.5px] border-[#18181B]",
                      isDone ? "bg-[#14B8A6] text-[#18181B]" : "bg-[#FFFFFF]",
                    )}
                    aria-hidden="true"
                  >
                    {isDone && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                  </span>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono-num text-[11px] font-bold text-[#52525B]">
                        #{item.id}
                      </span>

                      <span className="border border-[#18181B] bg-[#F5F3EE] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase">
                        {ui.categories[item.category]}
                      </span>

                      {item.trophy_grade && (
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 border border-[#18181B] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase",
                            getTrophyGradeStyle(item.trophy_grade),
                          )}
                        >
                          <Award className="h-3 w-3" />
                          <span>{item.trophy_grade}</span>
                        </span>
                      )}

                      {item.required_for_100 && (
                        <span className="border border-[#18181B] bg-[#14B8A6] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase text-[#18181B]">
                          {ui.requiredBadge}
                        </span>
                      )}

                      {item.chapter_number !== null && (
                        <span className="border border-[#18181B] bg-[#EBE8E0] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase">
                          {formatMessage(ui.chapterLabel, { num: item.chapter_number })}
                          {chapterName ? ` · ${chapterName}` : ""}
                        </span>
                      )}

                      {item.playable_character && (
                        <span className="border border-[#18181B] bg-[#FFFFFF] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase">
                          {item.playable_character}
                        </span>
                      )}

                      {item.is_mandatory_91 === false && (
                        <span className="border border-[#18181B] bg-[#EBE8E0] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase text-[#52525B]">
                          {ui.optionalStoryBadge}
                        </span>
                      )}

                      {item.quest_giver && (
                        <span className="border border-[#18181B] bg-[#FFFFFF] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase">
                          {item.quest_giver}
                        </span>
                      )}

                      {item.estimated_payout_usd && (
                        <span className="border border-[#18181B] bg-[#14B8A6] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase text-[#18181B]">
                          ${item.estimated_payout_usd}
                        </span>
                      )}

                      {item.items_count !== null && (
                        <span className="border border-[#18181B] bg-[#EBE8E0] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase">
                          {formatMessage(ui.itemsCountLabel, { count: item.items_count })}
                        </span>
                      )}

                      {(item.is_missable || item.time_sensitive_note) && (
                        <span className="inline-flex items-center gap-1 border border-[#18181B] bg-[#F59E0B] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase text-[#18181B]">
                          <AlertTriangle className="h-3 w-3" />
                          <span>{item.time_sensitive_note ?? ui.missableBadge}</span>
                        </span>
                      )}
                    </div>

                    <h3
                      className={cn(
                        "text-sm sm:text-base font-bold",
                        isDone ? "line-through text-[#52525B]" : "text-[#18181B]",
                      )}
                    >
                      {title}
                    </h3>

                    {(item.required_for_platinum_note ||
                      item.required_for_100_note ||
                      item.weight_100_percent ||
                      item.region) && (
                      <div className="flex flex-wrap gap-x-3 gap-y-1 font-mono-num text-[11px] text-[#52525B]">
                        {item.required_for_platinum_note && (
                          <span>
                            {ui.platinumBadge}: {item.required_for_platinum_note}
                          </span>
                        )}
                        {item.required_for_100_note && (
                          <span>
                            {ui.requiredBadge}: {item.required_for_100_note}
                          </span>
                        )}
                        {item.weight_100_percent && (
                          <span>
                            {ui.weightLabel}: {item.weight_100_percent}
                          </span>
                        )}
                        {item.region && <span>{item.region}</span>}
                      </div>
                    )}

                    {description && (
                      <p className="text-xs sm:text-sm text-[#52525B] leading-relaxed">
                        {description}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Base64 Cross-Device Sync & Reset Panel */}
      <section aria-label={ui.syncTitle} className="editorial-panel p-4 sm:p-5 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between border-b-[1.5px] border-[#18181B] pb-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-mono-num text-xs font-black uppercase tracking-wider text-[#18181B]">
              <Share2 className="h-4 w-4 text-[#FF3B7F]" />
              <h2>{ui.syncTitle}</h2>
            </div>
            <p className="text-xs text-[#52525B]">{ui.syncSubtitle}</p>
          </div>

          <div className="shrink-0">
            {!confirmingReset ? (
              <button
                type="button"
                disabled={!hydrated || completedIds.length === 0}
                onClick={() => setConfirmingReset(true)}
                className={cn(
                  "inline-flex items-center gap-1.5 border-[1.5px] border-[#18181B] px-3 py-1.5 font-mono-num text-xs font-bold uppercase transition-colors",
                  !hydrated || completedIds.length === 0
                    ? "bg-[#EBE8E0] text-[#52525B] cursor-not-allowed"
                    : "bg-[#FFFFFF] text-[#18181B] hover:bg-[#FF3B7F] hover:text-[#FFFFFF]",
                )}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{ui.resetButton}</span>
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-num text-xs font-bold text-[#FF3B7F]">
                  {ui.resetConfirmPrompt}
                </span>
                <button
                  type="button"
                  onClick={handleConfirmReset}
                  className="border-[1.5px] border-[#18181B] bg-[#FF3B7F] px-2.5 py-1 font-mono-num text-xs font-bold uppercase text-[#FFFFFF]"
                >
                  {ui.resetConfirmYes}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingReset(false)}
                  className="border-[1.5px] border-[#18181B] bg-[#EBE8E0] px-2.5 py-1 font-mono-num text-xs font-bold uppercase text-[#18181B]"
                >
                  {ui.resetConfirmCancel}
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <label
              htmlFor="tracker-export-code"
              className="block font-mono-num text-[11px] font-bold uppercase tracking-wider text-[#52525B]"
            >
              {ui.exportLabel}
            </label>
            <div className="flex items-stretch gap-2">
              <input
                id="tracker-export-code"
                type="text"
                readOnly
                value={syncCode}
                onFocus={(e) => e.currentTarget.select()}
                className="min-w-0 flex-1 border-[1.5px] border-[#18181B] bg-[#F5F3EE] px-3 py-2 font-mono-num text-xs font-bold text-[#18181B] focus:outline-none"
              />
              <button
                type="button"
                disabled={!syncCode}
                onClick={handleCopySyncCode}
                className={cn(
                  "inline-flex items-center gap-1.5 border-[1.5px] border-[#18181B] px-3 py-2 font-mono-num text-xs font-bold uppercase transition-colors shrink-0",
                  copied
                    ? "bg-[#14B8A6] text-[#18181B]"
                    : "bg-[#18181B] text-[#F5F3EE] hover:bg-[#FF3B7F]",
                )}
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>{ui.copiedCode}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>{ui.copyCode}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="tracker-import-code"
              className="block font-mono-num text-[11px] font-bold uppercase tracking-wider text-[#52525B]"
            >
              {ui.importLabel}
            </label>
            <div className="flex items-stretch gap-2">
              <input
                id="tracker-import-code"
                type="text"
                value={importInput}
                onChange={(e) => setImportInput(e.target.value)}
                placeholder={ui.importPlaceholder}
                className="min-w-0 flex-1 border-[1.5px] border-[#18181B] bg-[#FFFFFF] px-3 py-2 font-mono-num text-xs text-[#18181B] placeholder:text-[#52525B] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleImportSyncCode}
                className="inline-flex items-center gap-1.5 border-[1.5px] border-[#18181B] bg-[#EBE8E0] px-3 py-2 font-mono-num text-xs font-bold uppercase text-[#18181B] hover:bg-[#18181B] hover:text-[#F5F3EE] transition-colors shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{ui.importButton}</span>
              </button>
            </div>
          </div>
        </div>

        {syncAlert && (
          <div
            role="status"
            className={cn(
              "border-[1.5px] border-[#18181B] px-3.5 py-2 font-mono-num text-xs font-bold",
              syncAlert.type === "success"
                ? "bg-[#14B8A6] text-[#18181B]"
                : "bg-[#FF3B7F] text-[#FFFFFF]",
            )}
          >
            {syncAlert.message}
          </div>
        )}
      </section>
    </div>
  );
}
