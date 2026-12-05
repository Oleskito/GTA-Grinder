import { Fragment, useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import {
  AlertTriangle,
  Award,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Lock,
  RotateCcw,
  Search,
  Share2,
  X,
} from "lucide-react";

import { formatMessage, getTranslations, pickLocalized, type Locale } from "@/i18n/utils";
import {
  decodeSyncCode,
  encodeSyncCode,
  loadTrackerState,
  saveTrackerState,
  type CompletionMap,
} from "@/lib/trackerSync";
import {
  buildChildSearchableText,
  buildParentSearchableText,
  buildTrackerSyncGraph,
  completionMapToIds,
  computeQuestlineToggle,
  computeToggleWithSources,
  EXPANDABLE_DRAWER_PARENT_IDS,
  getDrawerChildrenForItem,
  getEntriesForTab,
  getItemSubProgress,
  isCollectibleSideQuestPrereq,
  isPureOptionalItem,
  isStrictAutoOnlyParent,
  parse100Weight,
  reconcileDerivedUpwardMap,
  STRANGERS_FREAKS_TROPHY_ID,
  TRACKER_TAB_ORDER,
  TRACKER_TABS_WITH_COUNT,
  type QuestlineGroup,
  type SearchMetadataLookup,
  type SubProgressInfo,
  type TrackerDisplayEntry,
  type TrackerTab,
} from "@/lib/trackerSyncRules";
import { cn } from "@/lib/utils";
import type { ProgressItem } from "@/types/data";

interface ProgressTrackerProps {
  items: ProgressItem[];
  locale: Locale;
}

type StatusFilter = "all" | "completed" | "remaining";

const STATUS_OPTIONS: readonly StatusFilter[] = ["all", "completed", "remaining"];

function formatSubProgressLabel(
  info: SubProgressInfo,
  subUi: Record<string, string>,
): string {
  switch (info.kind) {
    case "meditationSpots":
      return formatMessage(subUi.meditationSpots, {
        done: info.done,
        total: info.total,
        sessions: info.sessionsDone ?? 0,
        totalSessions: info.sessionsTotal ?? 0,
      });
    case "chapterMissions":
      return formatMessage(subUi.chapterMissions, {
        done: info.done,
        total: info.total,
        num: info.chapterNum ?? 1,
      });
    case "cardSets":
    case "treasureSets":
    case "sfQuestlines":
    case "optionalTasks":
      return formatMessage(subUi[info.kind], {
        done: info.done,
        total: info.total,
        target: info.target ?? info.total,
      });
    default:
      return formatMessage(subUi[info.kind], {
        done: info.done,
        total: info.total,
      });
  }
}

function translateMetaValue(
  map: Record<string, string>,
  raw: string | null | undefined,
): string | null {
  if (!raw) {
    return null;
  }
  return map[raw] ?? raw;
}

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

  const graph = useMemo(() => buildTrackerSyncGraph(items), [items]);
  const validIds = useMemo(() => new Set(items.map((item) => item.id)), [items]);

  const [hydrated, setHydrated] = useState(false);
  const [completedMap, setCompletedMap] = useState<CompletionMap>({});
  const [suppressedParents, setSuppressedParents] = useState<number[]>([]);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<TrackerTab>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [missableOnly, setMissableOnly] = useState(false);
  const [expandedKeys, setExpandedKeys] = useState<Set<string>>(() => new Set());

  const [importInput, setImportInput] = useState("");
  const [syncAlert, setSyncAlert] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [pendingCascade, setPendingCascade] = useState<{
    itemName: string;
    addedCount: number;
    nextMap: CompletionMap;
    nextSuppressedParents: number[];
  } | null>(null);
  const [undoToast, setUndoToast] = useState<{
    previousMap: CompletionMap;
    previousSuppressedParents: number[];
    count: number;
  } | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const undoTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const loadedState = loadTrackerState(validIds);
    setCompletedMap(
      reconcileDerivedUpwardMap(loadedState.map, graph, loadedState.suppressedParents),
    );
    setSuppressedParents(loadedState.suppressedParents);
    setHydrated(true);
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      if (undoTimerRef.current !== null) {
        window.clearTimeout(undoTimerRef.current);
      }
    };
  }, [validIds, graph]);

  useEffect(() => {
    if (!pendingCascade) {
      return;
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setPendingCascade(null);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [pendingCascade]);

  const completedIds = useMemo(() => completionMapToIds(completedMap), [completedMap]);
  const completedSet = useMemo(() => new Set(completedIds), [completedIds]);

  const tabCounts = useMemo(() => {
    const counts: Record<TrackerTab, number> = {
      all: 0,
      checklist_100: 0,
      trophies: 0,
      story_missions: 0,
      strangers_freaks: 0,
    };
    for (const tab of TRACKER_TAB_ORDER) {
      counts[tab] = getEntriesForTab(tab, graph).length;
    }
    return counts;
  }, [graph]);

  const progressStats = useMemo(() => {
    const req100Done = graph.checklist100Items.filter((item) => completedSet.has(item.id)).length;
    const req100Total = graph.checklist100Items.length;
    const rawWeight = graph.concrete100Items.reduce((sum, item) => {
      if (!completedSet.has(item.id)) {
        return sum;
      }
      return sum + parse100Weight(item.weight_100_percent);
    }, 0);
    const req100WeightPct = Math.min(100, Math.round(rawWeight));

    const platDone = graph.trophyItems.filter((item) => completedSet.has(item.id)).length;
    const platTotal = graph.trophyItems.length;
    const platPct = platTotal > 0 ? Math.round((platDone / platTotal) * 100) : 0;

    const actionableDone = graph.actionableItems.filter((item) =>
      completedSet.has(item.id),
    ).length;
    const actionableTotal = graph.actionableItems.length;
    const actionablePct =
      actionableTotal > 0 ? Math.round((actionableDone / actionableTotal) * 100) : 0;

    return {
      req100Done,
      req100Total,
      req100WeightPct,
      platDone,
      platTotal,
      platPct,
      actionableDone,
      actionableTotal,
      actionablePct,
    };
  }, [graph, completedSet]);

  const syncCode = useMemo(() => {
    if (!hydrated) {
      return "";
    }
    return encodeSyncCode(completedIds);
  }, [hydrated, completedIds]);

  const searchMeta = useMemo<SearchMetadataLookup>(
    () => ({
      subcategories: ui.metadata.subcategories,
      regions: ui.metadata.regions,
      timeSensitiveNotes: ui.metadata.timeSensitiveNotes,
      playableCharacters: ui.metadata.playableCharacters,
      trophyGrades: ui.metadata.trophyGrades,
      optionalBadge: ui.optionalBadge,
    }),
    [ui.metadata, ui.optionalBadge],
  );

  interface FilteredRenderEntry {
    entry: TrackerDisplayEntry;
    matchedChildIds: Set<number> | null;
    autoExpandSearch: boolean;
  }

  const filteredEntries = useMemo((): FilteredRenderEntry[] => {
    const query = search.trim().toLowerCase();
    const rawEntries = getEntriesForTab(activeTab, graph);
    const result: FilteredRenderEntry[] = [];

    for (const entry of rawEntries) {
      if (entry.kind === "chapter") {
        const ch = entry.chapter;
        const isDone = completedSet.has(ch.trophyId);
        if (statusFilter === "completed" && !isDone) {
          continue;
        }
        if (statusFilter === "remaining" && isDone) {
          continue;
        }
        const hasTimedMission = ch.allMissions.some(
          (m) => m.is_missable || Boolean(m.time_sensitive_note),
        );
        if (missableOnly && !hasTimedMission) {
          continue;
        }
        if (!query) {
          result.push({ entry, matchedChildIds: null, autoExpandSearch: false });
          continue;
        }
        const chapterHeaderText = [
          `chapter ${ch.chapterNumber}`,
          `rozdział ${ch.chapterNumber}`,
          ch.chapterNameEn,
          ch.chapterNamePl,
        ]
          .join(" ")
          .toLowerCase();
        const headerMatches = chapterHeaderText.includes(query);
        const matchingMissions = ch.allMissions.filter((m) =>
          buildChildSearchableText(m, searchMeta).includes(query),
        );
        if (!headerMatches && matchingMissions.length === 0) {
          continue;
        }
        const matchedSet =
          matchingMissions.length > 0 ? new Set(matchingMissions.map((m) => m.id)) : null;
        result.push({
          entry,
          matchedChildIds: !headerMatches && matchedSet ? matchedSet : null,
          autoExpandSearch: matchingMissions.length > 0,
        });
        continue;
      }

      if (entry.kind === "questline") {
        const ql = entry.questline;
        const isDone = ql.taskIds.length > 0 && ql.taskIds.every((id) => completedSet.has(id));
        if (statusFilter === "completed" && !isDone) {
          continue;
        }
        if (statusFilter === "remaining" && isDone) {
          continue;
        }
        const hasTimedTask = ql.tasks.some(
          (task) => task.is_missable || Boolean(task.time_sensitive_note),
        );
        if (missableOnly && !hasTimedTask) {
          continue;
        }
        if (!query) {
          result.push({ entry, matchedChildIds: null, autoExpandSearch: false });
          continue;
        }
        const giverMatches = ql.questGiver.toLowerCase().includes(query);
        const matchingTasks = ql.tasks.filter((task) =>
          buildChildSearchableText(task, searchMeta).includes(query),
        );
        if (!giverMatches && matchingTasks.length === 0) {
          continue;
        }
        const matchedSet = matchingTasks.length > 0 ? new Set(matchingTasks.map((t) => t.id)) : null;
        result.push({
          entry,
          matchedChildIds: !giverMatches && matchedSet ? matchedSet : null,
          autoExpandSearch: matchingTasks.length > 0,
        });
        continue;
      }

      const item = entry.item;
      const isDone = completedSet.has(item.id);
      if (statusFilter === "completed" && !isDone) {
        continue;
      }
      if (statusFilter === "remaining" && isDone) {
        continue;
      }

      const drawerChildren =
        item.id === STRANGERS_FREAKS_TROPHY_ID
          ? graph.questlines.filter((q) => q.countsForSfTrophy).flatMap((q) => q.tasks)
          : EXPANDABLE_DRAWER_PARENT_IDS.has(item.id)
            ? getDrawerChildrenForItem(item.id, graph)
            : [];

      const hasTimedChild = drawerChildren.some(
        (child) => child.is_missable || Boolean(child.time_sensitive_note),
      );
      if (missableOnly && !item.is_missable && !item.time_sensitive_note && !hasTimedChild) {
        continue;
      }

      if (!query) {
        result.push({ entry, matchedChildIds: null, autoExpandSearch: false });
        continue;
      }

      const parentMatches = buildParentSearchableText(item, searchMeta).includes(query);
      const matchingChildren = drawerChildren.filter((child) =>
        buildChildSearchableText(child, searchMeta).includes(query),
      );
      if (!parentMatches && matchingChildren.length === 0) {
        continue;
      }
      result.push({
        entry,
        matchedChildIds:
          matchingChildren.length > 0 ? new Set(matchingChildren.map((c) => c.id)) : null,
        autoExpandSearch: matchingChildren.length > 0,
      });
    }

    return result;
  }, [activeTab, graph, statusFilter, missableOnly, search, completedSet, searchMeta]);

  function toggleDrawer(key: string) {
    setExpandedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }

  function clearUndoToast() {
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    setUndoToast(null);
  }

  function updateTrackerState(nextMap: CompletionMap, nextSuppressed: number[]) {
    setCompletedMap(nextMap);
    setSuppressedParents(nextSuppressed);
    saveTrackerState({ map: nextMap, suppressedParents: nextSuppressed });
  }

  function commitCascadeMap(
    previousMap: CompletionMap,
    previousSuppressed: number[],
    nextMap: CompletionMap,
    nextSuppressed: number[],
    addedAutoCount: number,
  ) {
    updateTrackerState(nextMap, nextSuppressed);
    setSyncAlert(null);

    if (addedAutoCount > 2) {
      if (undoTimerRef.current !== null) {
        window.clearTimeout(undoTimerRef.current);
      }
      setUndoToast({
        previousMap: { ...previousMap },
        previousSuppressedParents: [...previousSuppressed],
        count: addedAutoCount,
      });
      undoTimerRef.current = window.setTimeout(() => {
        setUndoToast(null);
        undoTimerRef.current = null;
      }, 8000);
    } else {
      clearUndoToast();
    }
  }

  function handleToggleItem(id: number, labelOverride?: string) {
    const { nextMap, nextSuppressedParents, addedAutoIds, willCheck } =
      computeToggleWithSources(completedMap, id, graph, suppressedParents);
    if (nextMap === completedMap) {
      return;
    }

    if (willCheck && addedAutoIds.length > 15) {
      const targetItem = graph.itemsById.get(id);
      const itemName =
        labelOverride ??
        (targetItem ? pickLocalized(locale, targetItem.title_en, targetItem.title_pl) : `#${id}`);
      setPendingCascade({
        itemName,
        addedCount: addedAutoIds.length,
        nextMap,
        nextSuppressedParents,
      });
      return;
    }

    commitCascadeMap(
      completedMap,
      suppressedParents,
      nextMap,
      nextSuppressedParents,
      addedAutoIds.length,
    );
  }

  function handleToggleQuestline(questline: QuestlineGroup) {
    const { nextMap, nextSuppressedParents, addedAutoIds } = computeQuestlineToggle(
      completedMap,
      questline,
      graph,
      suppressedParents,
    );
    commitCascadeMap(
      completedMap,
      suppressedParents,
      nextMap,
      nextSuppressedParents,
      addedAutoIds.length,
    );
  }

  function handleConfirmPendingCascade() {
    if (!pendingCascade) {
      return;
    }
    commitCascadeMap(
      completedMap,
      suppressedParents,
      pendingCascade.nextMap,
      pendingCascade.nextSuppressedParents,
      pendingCascade.addedCount,
    );
    setPendingCascade(null);
  }

  function handleUndoCascade() {
    if (!undoToast) {
      return;
    }
    updateTrackerState(undoToast.previousMap, undoToast.previousSuppressedParents);
    clearUndoToast();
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

    const importedMap: CompletionMap = {};
    for (const id of result.ids) {
      importedMap[id] = "manual";
    }
    updateTrackerState(reconcileDerivedUpwardMap(importedMap, graph), []);
    clearUndoToast();
    setPendingCascade(null);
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
    updateTrackerState({}, []);
    clearUndoToast();
    setPendingCascade(null);
    setConfirmingReset(false);
    setSyncAlert({
      type: "success",
      message: ui.resetSuccess,
    });
  }

  function resetFilters() {
    setSearch("");
    setActiveTab("all");
    setStatusFilter("all");
    setMissableOnly(false);
  }

  function handleScrollToTransfer(event: MouseEvent<HTMLAnchorElement>) {
    const target = document.getElementById("progress-transfer");
    if (!target) {
      return;
    }
    event.preventDefault();
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const hasActiveFilters =
    search !== "" ||
    activeTab !== "all" ||
    statusFilter !== "all" ||
    missableOnly;

  const currentTabTotal = tabCounts[activeTab];

  const progressBars = [
    {
      key: "100",
      title: ui.completion100Title,
      pct: hydrated ? progressStats.req100WeightPct : 0,
      subtitle: formatMessage(ui.progressCount100, {
        done: hydrated ? progressStats.req100Done : 0,
        total: progressStats.req100Total,
        weightPct: hydrated ? progressStats.req100WeightPct : 0,
      }),
      badgeClass: "bg-[#14B8A6] text-[#18181B]",
      fillClass: "bg-[#14B8A6]",
    },
    {
      key: "platinum",
      title: ui.platinumProgressTitle,
      pct: hydrated ? progressStats.platPct : 0,
      subtitle: formatMessage(ui.platinumProgressCount, {
        done: hydrated ? progressStats.platDone : 0,
        total: progressStats.platTotal,
      }),
      badgeClass: "bg-[#F59E0B] text-[#18181B]",
      fillClass: "bg-[#F59E0B]",
    },
    {
      key: "overall",
      title: ui.overallProgressTitle,
      pct: hydrated ? progressStats.actionablePct : 0,
      subtitle: formatMessage(ui.progressCount, {
        done: hydrated ? progressStats.actionableDone : 0,
        total: progressStats.actionableTotal,
        pct: hydrated ? progressStats.actionablePct : 0,
      }),
      badgeClass: "bg-[#FF3B7F] text-[#FFFFFF]",
      fillClass: "bg-[#FF3B7F]",
    },
  ] as const;

  return (
    <div className="space-y-4">
      <p className="text-xs text-[#52525B] leading-relaxed">
        {ui.autoSaveNote.prefix}
        <a
          href="#progress-transfer"
          onClick={handleScrollToTransfer}
          className="font-semibold text-[#18181B] underline decoration-[#FF3B7F] decoration-[1.5px] underline-offset-2 hover:text-[#FF3B7F] transition-colors"
        >
          {ui.autoSaveNote.linkText}
        </a>
        {ui.autoSaveNote.suffix}
      </p>

      {/* Triple Progress Bars: 100% Completion (35), Platinum Trophy (55), Actionable (279) */}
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
            <div className="font-mono-num text-[11px] text-[#52525B]">{bar.subtitle}</div>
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
          {TRACKER_TAB_ORDER.map((tab) => {
            const label = TRACKER_TABS_WITH_COUNT.has(tab)
              ? `${ui.tabs[tab]} (${tabCounts[tab]})`
              : ui.tabs[tab];
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={cn(
                  "border border-[#18181B] px-2.5 py-1 font-mono-num text-[11px] font-bold uppercase transition-colors",
                  activeTab === tab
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
              shown: filteredEntries.length,
              total: currentTabTotal,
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
        {filteredEntries.length === 0 ? (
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
            {filteredEntries.map(({ entry, matchedChildIds, autoExpandSearch }) => {
              const renderChildRow = (child: ProgressItem, showDescription = false) => {
                const childDone = hydrated && completedSet.has(child.id);
                const childTitle = pickLocalized(locale, child.title_en, child.title_pl);
                const childDesc = pickLocalized(locale, child.description_en, child.description_pl);
                const childMissionNum =
                  child.category === "story_missions"
                    ? (graph.storyMissionNumberById.get(child.id) ?? null)
                    : null;
                const childTimeNote = translateMetaValue(
                  ui.metadata.timeSensitiveNotes,
                  child.time_sensitive_note,
                );
                const childIsPureOptional = isPureOptionalItem(child);
                const childChar =
                  child.playable_character &&
                  (translateMetaValue(ui.metadata.playableCharacters, child.playable_character) ??
                    child.playable_character);
                const childMeta =
                  child.category === "banks"
                    ? [
                        child.district && child.county
                          ? `${child.district}, ${child.county}`
                          : null,
                        child.estimated_payout_usd ? `$${child.estimated_payout_usd}` : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")
                    : child.items_count !== null
                      ? formatMessage(ui.itemsCountLabel, { count: child.items_count })
                      : childChar;

                return (
                  <button
                    key={child.id}
                    type="button"
                    role="checkbox"
                    aria-checked={childDone}
                    onClick={(event) => {
                      event.stopPropagation();
                      handleToggleItem(child.id);
                    }}
                    className={cn(
                      "w-full flex items-start justify-between gap-3 px-2.5 py-2 text-left border border-[#18181B]/20 transition-colors",
                      childDone
                        ? "bg-[#EBE8E0] hover:bg-[#E4E0D5]"
                        : "bg-[#FFFFFF] hover:bg-[#F5F3EE]",
                    )}
                  >
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <span
                        className={cn(
                          "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center border-[1.5px] border-[#18181B]",
                          childDone ? "bg-[#14B8A6] text-[#18181B]" : "bg-[#FFFFFF]",
                        )}
                        aria-hidden="true"
                      >
                        {childDone && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>

                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {childMissionNum !== null && (
                            <span className="shrink-0 border border-[#18181B] bg-[#18181B] px-1 py-0.5 font-mono-num text-[9px] font-bold uppercase text-[#F5F3EE]">
                              #{childMissionNum}
                            </span>
                          )}

                          <span
                            className={cn(
                              "text-xs font-semibold",
                              childDone ? "line-through text-[#52525B]" : "text-[#18181B]",
                            )}
                          >
                            {childTitle}
                          </span>

                          {childIsPureOptional && (
                            <span className="shrink-0 border border-[#18181B] bg-[#EBE8E0] px-1 py-0.5 font-mono-num text-[9px] font-bold uppercase text-[#52525B]">
                              {ui.optionalBadge}
                            </span>
                          )}

                          {childTimeNote && (
                            <span
                              className={cn(
                                "shrink-0 border border-[#18181B] px-1 py-0.5 font-mono-num text-[9px] font-bold uppercase text-[#18181B]",
                                child.is_missable ? "bg-[#F59E0B]" : "bg-[#EBE8E0]",
                              )}
                            >
                              {childTimeNote}
                            </span>
                          )}
                        </div>

                        {showDescription && childDesc && (
                          <p className="text-[11px] text-[#52525B] leading-snug">{childDesc}</p>
                        )}
                      </div>
                    </div>

                    {childMeta && (
                      <span className="shrink-0 font-mono-num text-[10px] text-[#52525B] text-right pt-0.5">
                        {childMeta}
                      </span>
                    )}
                  </button>
                );
              };

              if (entry.kind === "chapter") {
                const ch = entry.chapter;
                const chapterTitle = `${formatMessage(ui.drawerChapterHeading, { num: ch.chapterNumber })}: ${pickLocalized(locale, ch.chapterNameEn, ch.chapterNamePl)}`;
                const mandatoryDone = ch.mandatoryIds.filter((id) => completedSet.has(id)).length;
                const allMandatoryDone =
                  ch.mandatoryIds.length > 0 && mandatoryDone === ch.mandatoryIds.length;
                const isDone = hydrated && completedSet.has(ch.trophyId);
                const isExpanded = autoExpandSearch || expandedKeys.has(ch.id);
                const chapterTrophy = graph.itemsById.get(ch.trophyId);
                const chapterTrophyTitle = chapterTrophy
                  ? pickLocalized(locale, chapterTrophy.title_en, chapterTrophy.title_pl)
                  : null;
                const chTimedNotes = Array.from(
                  new Set(
                    ch.allMissions
                      .filter((m) => m.is_missable)
                      .map((m) =>
                        translateMetaValue(ui.metadata.timeSensitiveNotes, m.time_sensitive_note),
                      )
                      .filter((n): n is string => Boolean(n)),
                  ),
                );
                const visibleMissions = matchedChildIds
                  ? ch.allMissions.filter((m) => matchedChildIds.has(m.id))
                  : ch.allMissions;

                return (
                  <div
                    key={ch.id}
                    className={cn("transition-colors", isDone ? "bg-[#EBE8E0]" : "bg-[#FFFFFF]")}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-stretch">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={isDone}
                        onClick={() => handleToggleItem(ch.trophyId, chapterTitle)}
                        className={cn(
                          "min-w-0 flex-1 p-3.5 sm:p-4 text-left transition-colors flex items-start gap-3",
                          isDone ? "hover:bg-[#E4E0D5]" : "hover:bg-[#F5F3EE]",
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
                            <span className="border border-[#18181B] bg-[#18181B] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase text-[#F5F3EE]">
                              {formatMessage(ui.chapterLabel, { num: ch.chapterNumber })}
                            </span>

                            <span
                              className={cn(
                                "border border-[#18181B] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase",
                                allMandatoryDone
                                  ? "bg-[#14B8A6] text-[#18181B]"
                                  : "bg-[#FFFFFF] text-[#18181B]",
                              )}
                            >
                              {formatMessage(ui.chapterMandatoryProgress, {
                                done: hydrated ? mandatoryDone : 0,
                                total: ch.mandatoryIds.length,
                              })}
                            </span>

                            {chapterTrophyTitle && (
                              <span className="inline-flex items-center gap-1 border border-[#18181B] bg-[#EBE8E0] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase text-[#18181B]">
                                <Award className="h-3 w-3" />
                                <span>
                                  {formatMessage(ui.questlineLinkedTrophy, {
                                    title: chapterTrophyTitle,
                                  })}
                                </span>
                              </span>
                            )}

                            {chTimedNotes.map((note) => (
                              <span
                                key={note}
                                className="inline-flex items-center gap-1 border border-[#18181B] bg-[#F59E0B] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase text-[#18181B]"
                              >
                                <AlertTriangle className="h-3 w-3" />
                                <span>{note}</span>
                              </span>
                            ))}
                          </div>

                          <h3
                            className={cn(
                              "text-sm sm:text-base font-bold",
                              isDone ? "line-through text-[#52525B]" : "text-[#18181B]",
                            )}
                          >
                            {chapterTitle}
                          </h3>
                        </div>
                      </button>

                      <div className="flex items-start px-3.5 pb-3.5 sm:px-4 sm:py-4 sm:pl-0 shrink-0">
                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          onClick={() => toggleDrawer(ch.id)}
                          className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 border-[1.5px] border-[#18181B] bg-[#F5F3EE] px-2.5 py-1.5 font-mono-num text-[11px] font-bold uppercase text-[#18181B] hover:bg-[#18181B] hover:text-[#F5F3EE] transition-colors"
                        >
                          {isExpanded ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                          <span>{isExpanded ? ui.collapseMissions : ui.expandMissions}</span>
                        </button>
                      </div>
                    </div>

                    {isExpanded && visibleMissions.length > 0 && (
                      <div className="border-t-[1.5px] border-[#18181B] bg-[#F5F3EE] px-3.5 py-3 sm:px-5 sm:py-3.5 grid grid-cols-1 gap-1.5">
                        {visibleMissions.map((mission) => renderChildRow(mission, true))}
                      </div>
                    )}
                  </div>
                );
              }

              if (entry.kind === "questline") {
                const ql = entry.questline;
                const qlDoneCount = ql.taskIds.filter((id) => completedSet.has(id)).length;
                const isDone = hydrated && ql.taskIds.length > 0 && qlDoneCount === ql.taskIds.length;
                const isExpanded = autoExpandSearch || expandedKeys.has(ql.id);
                const charLabel = translateMetaValue(
                  ui.metadata.playableCharacters,
                  ql.playableCharacter,
                );
                const linkedTrophyItem =
                  ql.linkedTrophyId !== null ? graph.itemsById.get(ql.linkedTrophyId) : undefined;
                const linkedTrophyTitle = linkedTrophyItem
                  ? pickLocalized(locale, linkedTrophyItem.title_en, linkedTrophyItem.title_pl)
                  : null;
                const qlTimedNotes = Array.from(
                  new Set(
                    ql.tasks
                      .filter((task) => task.is_missable)
                      .map((task) =>
                        translateMetaValue(
                          ui.metadata.timeSensitiveNotes,
                          task.time_sensitive_note,
                        ),
                      )
                      .filter((n): n is string => Boolean(n)),
                  ),
                );
                const visibleTasks = matchedChildIds
                  ? ql.tasks.filter((task) => matchedChildIds.has(task.id))
                  : ql.tasks;

                return (
                  <div
                    key={ql.id}
                    className={cn("transition-colors", isDone ? "bg-[#EBE8E0]" : "bg-[#FFFFFF]")}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-stretch">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={isDone}
                        onClick={() => handleToggleQuestline(ql)}
                        className={cn(
                          "min-w-0 flex-1 p-3.5 sm:p-4 text-left transition-colors flex items-start gap-3",
                          isDone ? "hover:bg-[#E4E0D5]" : "hover:bg-[#F5F3EE]",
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
                            <span
                              className={cn(
                                "border border-[#18181B] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase",
                                ql.countsForSfTrophy
                                  ? "bg-[#14B8A6] text-[#18181B]"
                                  : "bg-[#EBE8E0] text-[#52525B]",
                              )}
                            >
                              {ql.countsForSfTrophy
                                ? ui.questlineSfBadge
                                : ui.questlineOptionalBadge}
                            </span>

                            <span
                              className={cn(
                                "border border-[#18181B] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase",
                                isDone
                                  ? "bg-[#14B8A6] text-[#18181B]"
                                  : "bg-[#FFFFFF] text-[#18181B]",
                              )}
                            >
                              {formatMessage(ui.questlineTasksProgress, {
                                done: hydrated ? qlDoneCount : 0,
                                total: ql.taskIds.length,
                              })}
                            </span>

                            {isDone && (
                              <span className="border border-[#18181B] bg-[#18181B] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase text-[#F5F3EE]">
                                {ui.questlineCompleteBadge}
                              </span>
                            )}

                            <span className="border border-[#18181B] bg-[#EBE8E0] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase">
                              {formatMessage(ui.questlineUnlockChapter, { num: ql.unlockChapter })}
                            </span>

                            {charLabel && (
                              <span className="border border-[#18181B] bg-[#FFFFFF] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase">
                                {charLabel}
                              </span>
                            )}

                            {linkedTrophyTitle && (
                              <span className="inline-flex items-center gap-1 border border-[#18181B] bg-[#FFFFFF] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase text-[#18181B]">
                                <Award className="h-3 w-3" />
                                <span>
                                  {formatMessage(ui.questlineLinkedTrophy, {
                                    title: linkedTrophyTitle,
                                  })}
                                </span>
                              </span>
                            )}

                            {qlTimedNotes.map((note) => (
                              <span
                                key={note}
                                className="inline-flex items-center gap-1 border border-[#18181B] bg-[#F59E0B] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase text-[#18181B]"
                              >
                                <AlertTriangle className="h-3 w-3" />
                                <span>{note}</span>
                              </span>
                            ))}
                          </div>

                          <h3
                            className={cn(
                              "text-sm sm:text-base font-bold",
                              isDone ? "line-through text-[#52525B]" : "text-[#18181B]",
                            )}
                          >
                            {ql.questGiver}
                          </h3>
                        </div>
                      </button>

                      <div className="flex items-start px-3.5 pb-3.5 sm:px-4 sm:py-4 sm:pl-0 shrink-0">
                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          onClick={() => toggleDrawer(ql.id)}
                          className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 border-[1.5px] border-[#18181B] bg-[#F5F3EE] px-2.5 py-1.5 font-mono-num text-[11px] font-bold uppercase text-[#18181B] hover:bg-[#18181B] hover:text-[#F5F3EE] transition-colors"
                        >
                          {isExpanded ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {formatMessage(
                              isExpanded ? ui.collapseChildren : ui.expandChildren,
                              { count: visibleTasks.length },
                            )}
                          </span>
                        </button>
                      </div>
                    </div>

                    {isExpanded && visibleTasks.length > 0 && (
                      <div className="border-t-[1.5px] border-[#18181B] bg-[#F5F3EE] px-3.5 py-3 sm:px-5 sm:py-3.5 grid grid-cols-1 gap-1.5">
                        {visibleTasks.map((task) => renderChildRow(task, true))}
                      </div>
                    )}
                  </div>
                );
              }

              const item = entry.item;
              const isDone = hydrated && completedSet.has(item.id);
              const title = pickLocalized(locale, item.title_en, item.title_pl);
              const description = pickLocalized(locale, item.description_en, item.description_pl);
              const chapterName = pickLocalized(
                locale,
                item.chapter_name_en,
                item.chapter_name_pl,
              );
              const trophyGradeLabel = translateMetaValue(
                ui.metadata.trophyGrades,
                item.trophy_grade,
              );
              const playableCharacterLabel = translateMetaValue(
                ui.metadata.playableCharacters,
                item.playable_character,
              );
              const timeSensitiveLabel = translateMetaValue(
                ui.metadata.timeSensitiveNotes,
                item.time_sensitive_note,
              );
              const platinumNoteLabel = translateMetaValue(
                ui.metadata.platinumNotes,
                item.required_for_platinum_note,
              );
              const completion100NoteLabel = translateMetaValue(
                ui.metadata.completion100Notes,
                item.required_for_100_note,
              );
              const weightLabel = translateMetaValue(
                ui.metadata.weights,
                item.weight_100_percent,
              );
              const regionLabel = translateMetaValue(ui.metadata.regions, item.region);
              const storyMissionNumber =
                item.category === "story_missions"
                  ? (graph.storyMissionNumberById.get(item.id) ?? null)
                  : null;
              const isStrictLocked = isStrictAutoOnlyParent(item.id);
              const strictHintMap = ui.strictParentHints as Record<string, string>;
              const strictHint = isStrictLocked
                ? (strictHintMap[String(item.id)] ?? ui.autoMetaHint)
                : null;
              const subProgress = getItemSubProgress(item.id, completedSet, graph);
              const subProgressText = subProgress
                ? formatSubProgressLabel(subProgress, ui.subProgress)
                : null;
              const isAutoSyncedComplete =
                isDone && subProgress !== null && item.category === "trophies_checklist";

              const drawerKey = `item:${item.id}`;
              const hasDrawer = EXPANDABLE_DRAWER_PARENT_IDS.has(item.id);
              const allDrawerChildren =
                item.id === STRANGERS_FREAKS_TROPHY_ID
                  ? []
                  : hasDrawer
                    ? getDrawerChildrenForItem(item.id, graph)
                    : [];
              const visibleDrawerChildren = matchedChildIds
                ? allDrawerChildren.filter((child) => matchedChildIds.has(child.id))
                : allDrawerChildren;
              const sfDrawerQuestlines =
                item.id === STRANGERS_FREAKS_TROPHY_ID
                  ? graph.questlines.filter((ql) => {
                      if (!ql.countsForSfTrophy) {
                        return false;
                      }
                      if (!matchedChildIds) {
                        return true;
                      }
                      return ql.tasks.some((task) => matchedChildIds.has(task.id));
                    })
                  : [];
              const drawerItemCount =
                item.id === STRANGERS_FREAKS_TROPHY_ID
                  ? sfDrawerQuestlines.length
                  : visibleDrawerChildren.length;
              const isExpanded =
                hasDrawer && (autoExpandSearch || expandedKeys.has(drawerKey));

              const metaEntries: Array<{ key: string; text: string }> = [];
              if (platinumNoteLabel) {
                metaEntries.push({
                  key: "plat",
                  text: `${ui.platinumLabel}: ${platinumNoteLabel}`,
                });
              }
              if (completion100NoteLabel) {
                metaEntries.push({
                  key: "req100",
                  text: `${ui.required100Label}: ${completion100NoteLabel}`,
                });
              }
              if (weightLabel) {
                metaEntries.push({
                  key: "weight",
                  text: `${ui.weightLabel}: ${weightLabel}`,
                });
              }
              if (regionLabel) {
                metaEntries.push({
                  key: "region",
                  text: regionLabel,
                });
              }

              const isPlatinumMainTrophy = item.trophy_grade === "Platinum";
              const typeBadgeLabel =
                item.category === "trophies_checklist"
                  ? isPlatinumMainTrophy
                    ? ui.platinumCardBadge
                    : translateMetaValue(ui.metadata.subcategories, item.subcategory) ??
                      ui.tabs.trophies
                  : ui.categories[item.category];
              const isPureOptional = isPureOptionalItem(item);
              const isQuestPrereq = isCollectibleSideQuestPrereq(item);

              return (
                <div
                  key={item.id}
                  className={cn("transition-colors", isDone ? "bg-[#EBE8E0]" : "bg-[#FFFFFF]")}
                >
                  <div className="flex flex-col sm:flex-row sm:items-stretch">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={isDone}
                      aria-disabled={isStrictLocked ? true : undefined}
                      title={strictHint ?? undefined}
                      onClick={() => handleToggleItem(item.id)}
                      className={cn(
                        "min-w-0 flex-1 p-3.5 sm:p-4 text-left transition-colors flex items-start gap-3",
                        isStrictLocked && "cursor-default",
                        isDone
                          ? "hover:bg-[#E4E0D5]"
                          : isStrictLocked
                            ? ""
                            : "hover:bg-[#F5F3EE]",
                      )}
                    >
                      <span
                        className={cn(
                          "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border-[1.5px] border-[#18181B]",
                          isDone ? "bg-[#14B8A6] text-[#18181B]" : "bg-[#FFFFFF]",
                          isStrictLocked && !isDone && "bg-[#EBE8E0]",
                        )}
                        aria-hidden="true"
                      >
                        {isDone ? (
                          <Check className="h-3.5 w-3.5 stroke-[3]" />
                        ) : isStrictLocked ? (
                          <Lock className="h-3 w-3 text-[#52525B]" />
                        ) : null}
                      </span>

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {storyMissionNumber !== null && (
                            <span className="border border-[#18181B] bg-[#18181B] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase text-[#F5F3EE]">
                              {formatMessage(ui.missionNumberLabel, { num: storyMissionNumber })}
                            </span>
                          )}

                          <span
                            className={cn(
                              "border border-[#18181B] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase",
                              isPlatinumMainTrophy
                                ? "bg-[#14B8A6] text-[#18181B]"
                                : "bg-[#F5F3EE] text-[#18181B]",
                            )}
                          >
                            {typeBadgeLabel}
                          </span>

                          {trophyGradeLabel && item.trophy_grade && !isPlatinumMainTrophy && (
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 border border-[#18181B] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase",
                                getTrophyGradeStyle(item.trophy_grade),
                              )}
                            >
                              <Award className="h-3 w-3" />
                              <span>{trophyGradeLabel}</span>
                            </span>
                          )}

                          {item.required_for_100 && item.category !== "trophies_checklist" && (
                            <span className="border border-[#18181B] bg-[#14B8A6] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase text-[#18181B]">
                              {ui.requiredBadge}
                            </span>
                          )}

                          {isPureOptional && (
                            <span className="border border-[#18181B] bg-[#EBE8E0] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase text-[#52525B]">
                              {ui.optionalBadge}
                            </span>
                          )}

                          {isQuestPrereq && (
                            <span className="border border-[#18181B] bg-[#EBE8E0] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase text-[#18181B]">
                              {ui.questPrereqBadge}
                            </span>
                          )}

                          {subProgressText && (
                            <span
                              className={cn(
                                "border border-[#18181B] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase",
                                isAutoSyncedComplete
                                  ? "bg-[#14B8A6] text-[#18181B]"
                                  : "bg-[#FFFFFF] text-[#18181B]",
                              )}
                            >
                              {subProgressText}
                            </span>
                          )}

                          {isAutoSyncedComplete ? (
                            <span className="border border-[#18181B] bg-[#18181B] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase text-[#F5F3EE]">
                              {ui.autoSyncedBadge}
                            </span>
                          ) : (
                            isStrictLocked && (
                              <span className="inline-flex items-center gap-1 border border-[#18181B] bg-[#EBE8E0] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase text-[#18181B]">
                                <Lock className="h-3 w-3" />
                                <span>{ui.strictParentBadge}</span>
                              </span>
                            )
                          )}

                          {item.chapter_number !== null && (
                            <span className="border border-[#18181B] bg-[#EBE8E0] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase">
                              {`${formatMessage(ui.chapterLabel, { num: item.chapter_number })}${
                                chapterName ? ` · ${chapterName}` : ""
                              }`}
                            </span>
                          )}

                          {playableCharacterLabel && (
                            <span className="border border-[#18181B] bg-[#FFFFFF] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase">
                              {playableCharacterLabel}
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

                          {(item.is_missable || timeSensitiveLabel) && (
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 border border-[#18181B] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase text-[#18181B]",
                                item.is_missable ? "bg-[#F59E0B]" : "bg-[#EBE8E0]",
                              )}
                            >
                              {item.is_missable && <AlertTriangle className="h-3 w-3" />}
                              <span>{timeSensitiveLabel ?? ui.missableBadge}</span>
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

                        {metaEntries.length > 0 && (
                          <div className="flex flex-wrap items-center gap-y-1 font-mono-num text-[11px] leading-snug text-[#52525B] break-words">
                            {metaEntries.map((entryMeta, idx) => (
                              <Fragment key={entryMeta.key}>
                                {idx > 0 && (
                                  <span className="mx-2 opacity-40" aria-hidden="true">
                                    |
                                  </span>
                                )}
                                <span>{entryMeta.text}</span>
                              </Fragment>
                            ))}
                          </div>
                        )}

                        {description && (
                          <p className="text-xs sm:text-sm text-[#52525B] leading-relaxed">
                            {description}
                          </p>
                        )}

                        {strictHint && !isDone && (
                          <div className="flex items-center gap-1.5 border-l-[3px] border-[#F59E0B] bg-[#F5F3EE] px-2.5 py-1.5 text-xs font-medium text-[#18181B]">
                            <Lock className="h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
                            <span>{strictHint}</span>
                          </div>
                        )}
                      </div>
                    </button>

                    {hasDrawer && drawerItemCount > 0 && (
                      <div className="flex items-start px-3.5 pb-3.5 sm:px-4 sm:py-4 sm:pl-0 shrink-0">
                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          onClick={() => toggleDrawer(drawerKey)}
                          className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 border-[1.5px] border-[#18181B] bg-[#F5F3EE] px-2.5 py-1.5 font-mono-num text-[11px] font-bold uppercase text-[#18181B] hover:bg-[#18181B] hover:text-[#F5F3EE] transition-colors"
                        >
                          {isExpanded ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {formatMessage(
                              isExpanded ? ui.collapseChildren : ui.expandChildren,
                              { count: drawerItemCount },
                            )}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>

                  {hasDrawer && isExpanded && drawerItemCount > 0 && (
                    <div className="border-t-[1.5px] border-[#18181B] bg-[#F5F3EE] px-3.5 py-3 sm:px-5 sm:py-3.5 space-y-3">
                      {item.id === STRANGERS_FREAKS_TROPHY_ID ? (
                        sfDrawerQuestlines.map((ql) => {
                          const qlDoneCount = ql.taskIds.filter((id) =>
                            completedSet.has(id),
                          ).length;
                          const qlComplete = qlDoneCount === ql.taskIds.length;
                          const visibleQlTasks = matchedChildIds
                            ? ql.tasks.filter((task) => matchedChildIds.has(task.id))
                            : ql.tasks;
                          return (
                            <div key={ql.id} className="space-y-1.5">
                              <div className="flex items-center justify-between font-mono-num text-[11px] font-bold uppercase text-[#52525B]">
                                <span>{ql.questGiver}</span>
                                <span className={qlComplete ? "text-[#14B8A6]" : undefined}>
                                  {qlDoneCount} / {ql.taskIds.length}
                                </span>
                              </div>
                              <div className="grid grid-cols-1 gap-1.5">
                                {visibleQlTasks.map((task) => renderChildRow(task, false))}
                              </div>
                            </div>
                          );
                        })
                      ) : item.id === 58 ? (
                        <>
                          {visibleDrawerChildren.some(
                            (child) => child.subcategory === "Small Bank",
                          ) && (
                            <div className="space-y-1.5">
                              <p className="font-mono-num text-[11px] font-bold uppercase text-[#52525B]">
                                {ui.drawerSmallBanksHeading}
                              </p>
                              <div className="grid grid-cols-1 gap-1.5">
                                {visibleDrawerChildren
                                  .filter((child) => child.subcategory === "Small Bank")
                                  .map((child) => renderChildRow(child, false))}
                              </div>
                            </div>
                          )}
                          {visibleDrawerChildren.some(
                            (child) => child.subcategory === "Large Bank Vault",
                          ) && (
                            <div className="space-y-1.5">
                              <p className="font-mono-num text-[11px] font-bold uppercase text-[#52525B]">
                                {ui.drawerLargeVaultsHeading}
                              </p>
                              <div className="grid grid-cols-1 gap-1.5">
                                {visibleDrawerChildren
                                  .filter((child) => child.subcategory === "Large Bank Vault")
                                  .map((child) => renderChildRow(child, false))}
                              </div>
                            </div>
                          )}
                        </>
                      ) : item.id === 56 ? (
                        [1, 2, 3, 4, 5].map((chapterNum) => {
                          const chapterMissions = visibleDrawerChildren.filter(
                            (child) => child.chapter_number === chapterNum,
                          );
                          if (chapterMissions.length === 0) {
                            return null;
                          }
                          const firstMission = chapterMissions[0];
                          const chapName = pickLocalized(
                            locale,
                            firstMission.chapter_name_en,
                            firstMission.chapter_name_pl,
                          );
                          const chapDone = chapterMissions.filter((m) =>
                            completedSet.has(m.id),
                          ).length;
                          return (
                            <div key={chapterNum} className="space-y-1.5">
                              <div className="flex items-center justify-between font-mono-num text-[11px] font-bold uppercase text-[#52525B]">
                                <span>
                                  {formatMessage(ui.drawerChapterHeading, { num: chapterNum })}
                                  {chapName ? ` · ${chapName}` : ""}
                                </span>
                                <span>
                                  {chapDone} / {chapterMissions.length}
                                </span>
                              </div>
                              <div className="grid grid-cols-1 gap-1.5">
                                {chapterMissions.map((child) => renderChildRow(child, false))}
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <div className="grid grid-cols-1 gap-1.5">
                          {visibleDrawerChildren.map((child) => renderChildRow(child, false))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Cross-Device Progress Transfer & Reset Panel */}
      <section
        id="progress-transfer"
        aria-label={ui.syncTitle}
        className="scroll-mt-24 editorial-panel p-4 sm:p-5 space-y-4"
      >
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

      {/* Vice Editorial Cascade Confirmation Modal (> 15 additional items) */}
      {pendingCascade && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cascade-confirm-title"
          onClick={() => setPendingCascade(null)}
        >
          <div
            className="w-full max-w-md border-2 border-[#18181B] bg-[#FFFFFF] p-5 space-y-4"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b-[1.5px] border-[#18181B] pb-3">
              <div className="flex items-center gap-2 font-mono-num text-xs font-black uppercase tracking-wider text-[#18181B]">
                <AlertTriangle className="h-4 w-4 text-[#F59E0B]" />
                <h2 id="cascade-confirm-title">{ui.cascadeConfirmTitle}</h2>
              </div>
              <button
                type="button"
                aria-label={ui.cascadeConfirmCancel}
                onClick={() => setPendingCascade(null)}
                className="border border-[#18181B] bg-[#F5F3EE] p-1 text-[#18181B] hover:bg-[#EBE8E0] transition-colors"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <p className="text-sm font-medium leading-relaxed text-[#18181B]">
              {formatMessage(ui.cascadeConfirmBody, {
                itemName: pendingCascade.itemName,
                count: pendingCascade.addedCount,
              })}
            </p>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPendingCascade(null)}
                className="border-[1.5px] border-[#18181B] bg-[#EBE8E0] px-4 py-2 font-mono-num text-xs font-bold uppercase text-[#18181B] hover:bg-[#FFFFFF] transition-colors"
              >
                {ui.cascadeConfirmCancel}
              </button>
              <button
                type="button"
                onClick={handleConfirmPendingCascade}
                className="border-[1.5px] border-[#18181B] bg-[#14B8A6] px-4 py-2 font-mono-num text-xs font-black uppercase text-[#18181B] hover:bg-[#18181B] hover:text-[#F5F3EE] transition-colors"
              >
                {ui.cascadeConfirmYes}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8-Second Undo Toast Banner (> 2 auto-synced items) */}
      {undoToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 items-center justify-between gap-3 border-2 border-[#18181B] bg-[#18181B] px-4 py-3 text-[#F5F3EE]"
        >
          <span className="font-mono-num text-xs font-bold">
            {formatMessage(ui.undoToastBody, { count: undoToast.count })}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleUndoCascade}
              className="inline-flex items-center gap-1.5 border-[1.5px] border-[#F5F3EE] bg-[#FF3B7F] px-3 py-1 font-mono-num text-xs font-black uppercase text-[#FFFFFF] hover:bg-[#F59E0B] hover:text-[#18181B] hover:border-[#18181B] transition-colors"
            >
              <RotateCcw className="h-3 w-3" />
              <span>{ui.undoAction}</span>
            </button>
            <button
              type="button"
              aria-label={ui.dismissToast}
              onClick={clearUndoToast}
              className="border border-[#F5F3EE]/40 p-1 text-[#F5F3EE] hover:bg-[#F5F3EE] hover:text-[#18181B] transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
