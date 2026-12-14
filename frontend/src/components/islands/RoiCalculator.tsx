import { useMemo, useRef, useState } from "react";
import {
  ArrowDownToLine,
  ArrowUpDown,
  Calculator,
  Check,
  Clock,
  Info,
  RotateCcw,
  ShieldCheck,
  TrendingUp,
  X,
} from "lucide-react";

import {
  compareNullableNumbers,
  formatCurrency,
  formatMessage,
  getTranslations,
  pickLocalized,
  type Locale,
} from "@/i18n/utils";
import {
  CHAPTER_METHOD_PRESETS,
  CHAPTER_VERDICT_TONES,
  calculateRunRoiMetrics,
  type ChapterVerdictTone,
  type RoiCostMode,
  type RoiMethodId,
} from "@/lib/roiChapters";
import { cn } from "@/lib/utils";
import type { Business, BusinessCategory } from "@/types/data";

interface RoiCalculatorProps {
  businesses: Business[];
  locale: Locale;
}

type RoiSortField = "payback" | "hourly_income" | "total_cost";
type SimulatorMode = "story" | "online";

interface ComputedBusiness {
  business: Business;
  upgradesEnabled: boolean;
  totalSetupCost: number;
  netHourlyProfit: number;
  paybackHours: number | null;
  goalHoursPure: number | null;
  goalHoursWithSetup: number | null;
}

const STOCK_EFFICIENCY_FACTOR = 0.7;

const GOAL_PRESETS = [100_000, 1_000_000, 5_000_000, 10_000_000] as const;
const DURATION_PRESETS = [5, 6, 10, 60] as const;

const CATEGORIES: readonly ("all" | BusinessCategory)[] = [
  "all",
  "passive",
  "active",
  "heist",
  "side_activity",
];

const SORT_FIELDS: readonly RoiSortField[] = [
  "payback",
  "hourly_income",
  "total_cost",
];

const VERDICT_BADGE_CLASSES: Record<ChapterVerdictTone, string> = {
  skip: "bg-[#F59E0B] text-[#18181B]",
  early: "bg-[#EBE8E0] text-[#18181B]",
  breakthrough: "bg-[#14B8A6] text-[#18181B]",
  endgame: "bg-[#FF3B7F] text-[#FFFFFF]",
};

function sanitizeNumericInput(value: string): string {
  return value.replace(/[^0-9]/g, "");
}

function parsePositiveInt(value: string): number {
  const cleaned = sanitizeNumericInput(value);
  if (!cleaned) {
    return 0;
  }
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function computeBusinessMetrics(
  business: Business,
  upgradesEnabled: boolean,
  targetGoal: number,
): ComputedBusiness {
  const hasUpgrades = business.upgrades_cost > 0;
  const activeUpgrades = upgradesEnabled && hasUpgrades;
  const totalSetupCost =
    business.base_setup_cost + (activeUpgrades ? business.upgrades_cost : 0);
  const netHourlyProfit =
    activeUpgrades || !hasUpgrades
      ? business.hourly_income
      : Math.round(business.hourly_income * STOCK_EFFICIENCY_FACTOR);

  const paybackHours =
    netHourlyProfit > 0 ? totalSetupCost / netHourlyProfit : null;
  const goalHoursPure =
    netHourlyProfit > 0 ? targetGoal / netHourlyProfit : null;
  const goalHoursWithSetup =
    netHourlyProfit > 0 ? (targetGoal + totalSetupCost) / netHourlyProfit : null;

  return {
    business,
    upgradesEnabled: activeUpgrades,
    totalSetupCost,
    netHourlyProfit,
    paybackHours,
    goalHoursPure,
    goalHoursWithSetup,
  };
}

export default function RoiCalculator({ businesses, locale }: RoiCalculatorProps) {
  const t = getTranslations(locale);
  const roiCopy = t.modules.roi;
  const ui = roiCopy.ui;
  const cols = roiCopy.columns;
  const banner = roiCopy.onlineBanner;
  const sim = roiCopy.simulator;
  const guide = roiCopy.chaptersGuide;

  const simulatorRef = useRef<HTMLElement | null>(null);

  // Interactive ROI & Run Simulator state
  const [simulatorMode, setSimulatorMode] = useState<SimulatorMode>("story");
  const [activeMethodId, setActiveMethodId] = useState<RoiMethodId | null>(null);
  const [activeMethodName, setActiveMethodName] = useState<string | null>(null);
  const [entryCostInput, setEntryCostInput] = useState("0");
  const [costMode, setCostMode] = useState<RoiCostMode>("upfront");
  const [upgradesCostInput, setUpgradesCostInput] = useState("0");
  const [upgradesEnabled, setUpgradesEnabled] = useState(true);
  const [durationInput, setDurationInput] = useState("5");
  const [payoutInput, setPayoutInput] = useState("25000");
  const [targetGoalInput, setTargetGoalInput] = useState("1000000");
  const [loadedNoticeName, setLoadedNoticeName] = useState<string | null>(null);

  // Chapter guide filter state
  const [selectedChapterId, setSelectedChapterId] = useState<string>("all");

  // GTA 6 Online database business comparison state (active when roi.json is populated)
  const [category, setCategory] = useState<"all" | BusinessCategory>("all");
  const [passiveOnly, setPassiveOnly] = useState(false);
  const [soloOnly, setSoloOnly] = useState(false);
  const [sortBy, setSortBy] = useState<RoiSortField>("payback");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [selectedSlug, setSelectedSlug] = useState<string>(businesses[0]?.slug ?? "");
  const [upgradesBySlug, setUpgradesBySlug] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(businesses.map((b) => [b.slug, true])),
  );

  const parsedTargetGoal = useMemo(
    () => parsePositiveInt(targetGoalInput),
    [targetGoalInput],
  );

  const simulatorResult = useMemo(() => {
    return calculateRunRoiMetrics({
      entryCost: parsePositiveInt(entryCostInput),
      costMode,
      upgradesCost: parsePositiveInt(upgradesCostInput),
      upgradesEnabled: costMode === "upfront" && upgradesEnabled,
      durationMinutes: parsePositiveInt(durationInput),
      grossPayoutPerRun: parsePositiveInt(payoutInput),
      targetGoal: parsedTargetGoal,
    });
  }, [
    entryCostInput,
    costMode,
    upgradesCostInput,
    upgradesEnabled,
    durationInput,
    payoutInput,
    parsedTargetGoal,
  ]);

  const visibleChapters = useMemo(() => {
    if (selectedChapterId === "all") {
      return guide.chapters;
    }
    return guide.chapters.filter((chapter) => chapter.id === selectedChapterId);
  }, [guide.chapters, selectedChapterId]);

  const computedList = useMemo(() => {
    return businesses
      .filter((business) => {
        if (category !== "all" && business.category !== category) {
          return false;
        }
        if (passiveOnly && !business.is_passive) {
          return false;
        }
        if (soloOnly && !business.is_solo_friendly) {
          return false;
        }
        return true;
      })
      .map((business) =>
        computeBusinessMetrics(
          business,
          upgradesBySlug[business.slug] ?? true,
          parsedTargetGoal,
        ),
      )
      .sort((a, b) => {
        switch (sortBy) {
          case "payback":
            return compareNullableNumbers(a.paybackHours, b.paybackHours, sortDir);
          case "hourly_income":
            return compareNullableNumbers(a.netHourlyProfit, b.netHourlyProfit, sortDir);
          case "total_cost":
            return compareNullableNumbers(a.totalSetupCost, b.totalSetupCost, sortDir);
        }
      });
  }, [businesses, category, passiveOnly, soloOnly, upgradesBySlug, parsedTargetGoal, sortBy, sortDir]);

  const selectedComputed = useMemo(() => {
    return (
      computedList.find((entry) => entry.business.slug === selectedSlug) ??
      computedList[0] ??
      null
    );
  }, [computedList, selectedSlug]);

  function handleLoadMethodIntoCalculator(methodId: RoiMethodId, methodName: string) {
    const preset = CHAPTER_METHOD_PRESETS[methodId];
    setSimulatorMode("story");
    setActiveMethodId(methodId);
    setActiveMethodName(methodName);
    setEntryCostInput(String(preset.entryCost));
    setCostMode(preset.costMode);
    setUpgradesCostInput(String(preset.upgradesCost));
    setUpgradesEnabled(true);
    setDurationInput(String(preset.durationMinutes));
    setPayoutInput(String(preset.avgPayout));
    setLoadedNoticeName(methodName);

    simulatorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handleSelectSimulatorMode(mode: SimulatorMode) {
    setSimulatorMode(mode);
    if (mode === "online" && activeMethodId !== null) {
      setActiveMethodId(null);
      setActiveMethodName(null);
      setLoadedNoticeName(null);
      setCostMode("upfront");
    }
  }

  function handleResetSimulator() {
    setActiveMethodId(null);
    setActiveMethodName(null);
    setLoadedNoticeName(null);
    setEntryCostInput("0");
    setCostMode("upfront");
    setUpgradesCostInput("0");
    setUpgradesEnabled(true);
    setDurationInput(simulatorMode === "online" ? "60" : "5");
    setPayoutInput("25000");
    setTargetGoalInput("1000000");
  }

  function clearCustomSelectionOnEdit() {
    if (activeMethodId !== null) {
      setActiveMethodId(null);
      setActiveMethodName(null);
      setLoadedNoticeName(null);
    }
  }

  function handleToggleBusinessUpgrade(slug: string) {
    setUpgradesBySlug((prev) => ({
      ...prev,
      [slug]: !(prev[slug] ?? true),
    }));
  }

  function handleSetAllUpgrades(enabled: boolean) {
    setUpgradesBySlug(
      Object.fromEntries(businesses.map((business) => [business.slug, enabled])),
    );
  }

  function handleSortField(field: RoiSortField) {
    if (sortBy === field) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortDir(field === "hourly_income" ? "desc" : "asc");
    }
  }

  function resetFilters() {
    setCategory("all");
    setPassiveOnly(false);
    setSoloOnly(false);
    setSortBy("payback");
    setSortDir("asc");
  }

  const hasActiveFilters = category !== "all" || passiveOnly || soloOnly;

  return (
    <div className="space-y-6">
      {/* 1. GTA 6 Online Ready Status Banner */}
      <section
        aria-label={banner.badge}
        className="border-[1.5px] border-[#14B8A6] border-l-[4px] bg-[#141414] p-5 sm:p-6 space-y-3 text-[#FFFFFF]"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 border border-[#14B8A6] bg-[#14B8A6] px-2.5 py-0.5 font-mono-num text-[11px] font-black uppercase tracking-wider text-[#141414]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{banner.badge}</span>
            </div>
            <h2 className="text-lg sm:text-xl font-black uppercase tracking-tight text-[#FFFFFF]">
              {banner.title}
            </h2>
            <p className="text-xs sm:text-sm text-[#E4E4E7] max-w-3xl leading-relaxed">
              {banner.body}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          {banner.highlights.map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-1.5 border border-[#14B8A6]/70 bg-[#1F2937] px-2.5 py-1 font-mono-num text-[11px] font-bold text-[#F5F3EE]"
            >
              <Check className="h-3 w-3 text-[#14B8A6]" />
              <span>{item}</span>
            </span>
          ))}
        </div>
      </section>

      {/* 2. Interactive ROI & Run Simulator */}
      <section
        ref={simulatorRef}
        id="roi-simulator-panel"
        aria-label={sim.title}
        className="editorial-panel p-4 sm:p-6 space-y-4 scroll-mt-4"
      >
        <div className="flex flex-col gap-3 border-b-[1.5px] border-[#18181B] pb-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <Calculator className="h-4 w-4 text-[#FF3B7F]" />
              <h2 className="text-base sm:text-lg font-black uppercase tracking-tight text-[#18181B]">
                {sim.title}
              </h2>
            </div>

            <button
              type="button"
              onClick={handleResetSimulator}
              className="inline-flex items-center gap-1.5 border-[1.5px] border-[#18181B] bg-[#EBE8E0] px-3 py-1.5 font-mono-num text-xs font-bold uppercase text-[#18181B] hover:bg-[#18181B] hover:text-[#F5F3EE] transition-colors self-start sm:self-auto"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{sim.resetPreset}</span>
            </button>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2 font-mono-num text-[11px]">
              <span className="uppercase text-[#52525B] font-bold">
                {sim.activePresetLabel}:
              </span>
              <span
                className={cn(
                  "border border-[#18181B] px-2 py-0.5 font-bold",
                  activeMethodName
                    ? "bg-[#14B8A6] text-[#18181B]"
                    : simulatorMode === "online"
                      ? "bg-[#141414] text-[#14B8A6]"
                      : "bg-[#EBE8E0] text-[#18181B]",
                )}
              >
                {activeMethodName ??
                  (simulatorMode === "online" ? sim.onlinePresetName : sim.customPresetName)}
              </span>
            </div>

            <div
              role="tablist"
              aria-label={sim.activePresetLabel}
              className="inline-flex border-[1.5px] border-[#18181B] bg-[#F5F3EE] self-start sm:self-auto"
            >
              <button
                type="button"
                role="tab"
                aria-selected={simulatorMode === "story"}
                onClick={() => handleSelectSimulatorMode("story")}
                className={cn(
                  "px-3 py-1.5 font-mono-num text-[11px] font-bold uppercase border-r border-[#18181B] transition-colors",
                  simulatorMode === "story"
                    ? "bg-[#18181B] text-[#F5F3EE]"
                    : "text-[#18181B] hover:bg-[#EBE8E0]",
                )}
              >
                {sim.modes.story}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={simulatorMode === "online"}
                onClick={() => handleSelectSimulatorMode("online")}
                className={cn(
                  "px-3 py-1.5 font-mono-num text-[11px] font-bold uppercase transition-colors",
                  simulatorMode === "online"
                    ? "bg-[#14B8A6] text-[#141414]"
                    : "text-[#18181B] hover:bg-[#EBE8E0]",
                )}
              >
                {sim.modes.online}
              </button>
            </div>
          </div>
        </div>

        {simulatorMode === "online" && (
          <div
            role="note"
            className="flex items-start gap-2.5 border-[1.5px] border-[#14B8A6] bg-[#141414] px-3.5 py-2.5 text-xs text-[#F5F3EE] leading-relaxed"
          >
            <ShieldCheck className="h-4 w-4 text-[#14B8A6] shrink-0 mt-0.5" />
            <span>{sim.onlineModeHint}</span>
          </div>
        )}

        {loadedNoticeName && (
          <div
            role="status"
            className="flex items-center justify-between gap-2 border-[1.5px] border-[#18181B] bg-[#14B8A6]/20 px-3 py-2 font-mono-num text-xs font-bold text-[#18181B]"
          >
            <span>{formatMessage(sim.loadedToast, { name: loadedNoticeName })}</span>
            <button
              type="button"
              onClick={() => setLoadedNoticeName(null)}
              aria-label={t.modules.tracker.ui.dismissToast}
              className="p-0.5 hover:text-[#FF3B7F]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
          {/* Simulator Inputs */}
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* Entry / Setup Cost */}
              <div className="space-y-1.5">
                <label
                  htmlFor="sim-entry-cost"
                  className="block font-mono-num text-[11px] font-bold uppercase tracking-wider text-[#52525B]"
                >
                  {sim.entryCostLabel}
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono-num text-sm font-black text-[#18181B]">
                    $
                  </span>
                  <input
                    id="sim-entry-cost"
                    type="text"
                    inputMode="numeric"
                    value={entryCostInput}
                    onChange={(e) => {
                      clearCustomSelectionOnEdit();
                      setEntryCostInput(sanitizeNumericInput(e.target.value));
                    }}
                    className="w-full border-[1.5px] border-[#18181B] bg-[#F5F3EE] py-2 pl-7 pr-3 font-mono-num text-sm font-bold text-[#18181B] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>
              </div>

              {/* Cost Mode */}
              <div className="space-y-1.5">
                <span className="block font-mono-num text-[11px] font-bold uppercase tracking-wider text-[#52525B]">
                  {sim.entryCostModeLabel}
                </span>
                <div className="grid grid-cols-2 border-[1.5px] border-[#18181B] bg-[#F5F3EE]">
                  {(["upfront", "per_run"] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        clearCustomSelectionOnEdit();
                        setCostMode(mode);
                      }}
                      className={cn(
                        "px-2 py-2 font-mono-num text-[11px] font-bold uppercase transition-colors first:border-r first:border-[#18181B]",
                        costMode === mode
                          ? "bg-[#18181B] text-[#F5F3EE]"
                          : "text-[#18181B] hover:bg-[#EBE8E0]",
                      )}
                    >
                      {sim.costModes[mode]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Duration (minutes) */}
              <div className="space-y-1.5">
                <label
                  htmlFor="sim-duration-min"
                  className="block font-mono-num text-[11px] font-bold uppercase tracking-wider text-[#52525B]"
                >
                  {sim.durationLabel}
                </label>
                <div className="flex items-center gap-1.5">
                  <div className="relative flex-1 min-w-0">
                    <Clock className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#52525B]" />
                    <input
                      id="sim-duration-min"
                      type="text"
                      inputMode="numeric"
                      value={durationInput}
                      onChange={(e) => {
                        clearCustomSelectionOnEdit();
                        setDurationInput(sanitizeNumericInput(e.target.value));
                      }}
                      className="w-full border-[1.5px] border-[#18181B] bg-[#F5F3EE] py-2 pl-8 pr-3 font-mono-num text-sm font-bold text-[#18181B] focus:bg-[#FFFFFF] focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {DURATION_PRESETS.map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => {
                          clearCustomSelectionOnEdit();
                          setDurationInput(String(mins));
                        }}
                        className={cn(
                          "border border-[#18181B] px-2 py-2 font-mono-num text-[11px] font-bold transition-colors",
                          parsePositiveInt(durationInput) === mins
                            ? "bg-[#18181B] text-[#F5F3EE]"
                            : "bg-[#F5F3EE] text-[#18181B] hover:bg-[#EBE8E0]",
                        )}
                      >
                        {mins}m
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Average Gross Payout */}
              <div className="space-y-1.5">
                <label
                  htmlFor="sim-payout"
                  className="block font-mono-num text-[11px] font-bold uppercase tracking-wider text-[#52525B]"
                >
                  {sim.payoutLabel}
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono-num text-sm font-black text-[#18181B]">
                    $
                  </span>
                  <input
                    id="sim-payout"
                    type="text"
                    inputMode="numeric"
                    value={payoutInput}
                    onChange={(e) => {
                      clearCustomSelectionOnEdit();
                      setPayoutInput(sanitizeNumericInput(e.target.value));
                    }}
                    className="w-full border-[1.5px] border-[#18181B] bg-[#F5F3EE] py-2 pl-7 pr-3 font-mono-num text-sm font-bold text-[#18181B] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Upgrades Cost + Target Cash Goal */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 border-t border-[#18181B]/20 pt-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="sim-upgrades-cost"
                    className="font-mono-num text-[11px] font-bold uppercase tracking-wider text-[#52525B]"
                  >
                    {sim.upgradesCostLabel}
                  </label>
                  <button
                    type="button"
                    aria-pressed={upgradesEnabled}
                    onClick={() => setUpgradesEnabled((prev) => !prev)}
                    className={cn(
                      "border border-[#18181B] px-2 py-0.5 font-mono-num text-[10px] font-bold uppercase transition-colors",
                      upgradesEnabled
                        ? "bg-[#14B8A6] text-[#18181B]"
                        : "bg-[#F5F3EE] text-[#52525B]",
                    )}
                  >
                    {upgradesEnabled ? sim.upgradesOn : sim.upgradesOff}
                  </button>
                </div>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono-num text-sm font-black text-[#18181B]">
                    $
                  </span>
                  <input
                    id="sim-upgrades-cost"
                    type="text"
                    inputMode="numeric"
                    disabled={!upgradesEnabled}
                    value={upgradesCostInput}
                    onChange={(e) => {
                      clearCustomSelectionOnEdit();
                      setUpgradesCostInput(sanitizeNumericInput(e.target.value));
                    }}
                    className={cn(
                      "w-full border-[1.5px] border-[#18181B] py-2 pl-7 pr-3 font-mono-num text-sm font-bold focus:outline-none",
                      upgradesEnabled
                        ? "bg-[#F5F3EE] text-[#18181B] focus:bg-[#FFFFFF]"
                        : "bg-[#EBE8E0] text-[#52525B] opacity-70",
                    )}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="roi-target-goal"
                  className="block font-mono-num text-[11px] font-bold uppercase tracking-wider text-[#52525B]"
                >
                  {sim.goalLabel}
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono-num text-sm font-black text-[#18181B]">
                    $
                  </span>
                  <input
                    id="roi-target-goal"
                    type="text"
                    inputMode="numeric"
                    value={targetGoalInput}
                    onChange={(e) => setTargetGoalInput(sanitizeNumericInput(e.target.value))}
                    placeholder={ui.goalPlaceholder}
                    className="w-full border-[1.5px] border-[#18181B] bg-[#F5F3EE] py-2 pl-7 pr-3 font-mono-num text-sm font-bold text-[#18181B] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {GOAL_PRESETS.map((preset) => {
                const active = parsedTargetGoal === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setTargetGoalInput(String(preset))}
                    className={cn(
                      "border border-[#18181B] px-2.5 py-1.5 font-mono-num text-xs font-bold transition-colors",
                      active
                        ? "bg-[#FF3B7F] text-[#FFFFFF]"
                        : "bg-[#F5F3EE] text-[#18181B] hover:bg-[#EBE8E0]",
                    )}
                  >
                    {formatCurrency(preset)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live ROI Breakdown */}
          <div className="lg:col-span-5 border-[1.5px] border-[#18181B] bg-[#EBE8E0] p-4 space-y-3">
            <div className="border-b border-[#18181B] pb-2 flex items-center justify-between">
              <span className="font-mono-num text-xs font-black uppercase tracking-wider text-[#18181B]">
                {sim.resultsTitle}
              </span>
              <span className="font-mono-num text-[11px] font-bold text-[#52525B]">
                {simulatorResult.runsPerHour !== null
                  ? `${simulatorResult.runsPerHour.toFixed(1)} / ${t.common.hoursShort}`
                  : t.common.none}
              </span>
            </div>

            <div className="border-[1.5px] border-[#18181B] bg-[#FFFFFF] p-3 flex items-center justify-between gap-2">
              <span className="font-mono-num text-xs font-black uppercase text-[#18181B]">
                {sim.netHourlyLabel}
              </span>
              <span
                className={cn(
                  "font-mono-num text-xl font-black",
                  simulatorResult.netHourlyProfit !== null && simulatorResult.netHourlyProfit > 0
                    ? "text-[#14B8A6]"
                    : "text-[#FF3B7F]",
                )}
              >
                {simulatorResult.netHourlyProfit !== null
                  ? `${formatCurrency(simulatorResult.netHourlyProfit)}/${t.common.hoursShort}`
                  : t.common.none}
              </span>
            </div>

            <div className="space-y-1.5 font-mono-num text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#52525B] uppercase">{sim.runsPerHourLabel}</span>
                <span className="font-bold text-[#18181B]">
                  {simulatorResult.runsPerHour !== null
                    ? simulatorResult.runsPerHour.toFixed(1)
                    : t.common.none}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#52525B] uppercase">{sim.netPerRunLabel}</span>
                <span className="font-bold text-[#18181B]">
                  {formatCurrency(simulatorResult.netProfitPerRun)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#52525B] uppercase">{sim.totalInvestmentLabel}</span>
                <span className="font-bold text-[#18181B]">
                  {formatCurrency(simulatorResult.totalUpfrontInvestment)}
                </span>
              </div>
            </div>

            <div className="space-y-2 border-t border-[#18181B] pt-2.5 font-mono-num text-xs">
              <div className="border border-[#18181B] bg-[#FFFFFF] p-2.5 flex items-center justify-between gap-2">
                <span className="font-bold uppercase text-[#52525B]">{sim.paybackTimeLabel}</span>
                <span className="font-black text-[#18181B] text-right">
                  {simulatorResult.paybackHours === null
                    ? sim.unprofitableLabel
                    : simulatorResult.paybackHours === 0
                      ? sim.paybackInstant
                      : `${simulatorResult.paybackHours.toFixed(2)} ${t.common.hoursShort} (${formatMessage(
                          sim.paybackRunsSuffix,
                          { runs: simulatorResult.paybackRuns ?? 0 },
                        )})`}
                </span>
              </div>

              <div className="border border-[#18181B] bg-[#FFFFFF] p-2.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold uppercase text-[#52525B] flex items-center gap-1.5">
                    <TrendingUp className="h-3.5 w-3.5 text-[#FF3B7F]" />
                    <span>{sim.goalTimeLabel}</span>
                  </span>
                  <span className="text-sm font-black text-[#FF3B7F]">
                    {simulatorResult.goalHoursPure !== null
                      ? `${simulatorResult.goalHoursPure.toFixed(1)} ${t.common.hoursShort}`
                      : t.common.none}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-[#18181B]/20 pt-1.5 text-[11px]">
                  <span className="text-[#52525B] uppercase">{sim.goalWithSetupLabel}</span>
                  <span className="font-bold text-[#18181B]">
                    {simulatorResult.goalHoursWithSetup !== null
                      ? `${simulatorResult.goalHoursWithSetup.toFixed(1)} ${t.common.hoursShort}`
                      : t.common.none}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. GTA 6 Online Businesses Table (shown automatically once roi.json has entries) */}
      {businesses.length > 0 && (
        <div className="space-y-4">
          <div className="editorial-panel p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSetAllUpgrades(true)}
                  className="border-[1.5px] border-[#18181B] bg-[#EBE8E0] px-2.5 py-2 font-mono-num text-xs font-bold uppercase text-[#18181B] hover:bg-[#14B8A6] transition-colors"
                >
                  {ui.allUpgradesOn}
                </button>
                <button
                  type="button"
                  onClick={() => handleSetAllUpgrades(false)}
                  className="border-[1.5px] border-[#18181B] bg-[#EBE8E0] px-2.5 py-2 font-mono-num text-xs font-bold uppercase text-[#18181B] hover:bg-[#F59E0B] transition-colors"
                >
                  {ui.allUpgradesOff}
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <label
                  htmlFor="roi-sort"
                  className="font-mono-num text-[11px] font-bold uppercase text-[#52525B]"
                >
                  {ui.sortBy}:
                </label>
                <select
                  id="roi-sort"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as RoiSortField)}
                  className="border-[1.5px] border-[#18181B] bg-[#FFFFFF] px-2.5 py-2 font-mono-num text-xs font-bold uppercase text-[#18181B] focus:outline-none"
                >
                  {SORT_FIELDS.map((field) => (
                    <option key={field} value={field}>
                      {ui.sortOptions[field]}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => setSortDir((prev) => (prev === "asc" ? "desc" : "asc"))}
                  className="inline-flex items-center gap-1 border-[1.5px] border-[#18181B] bg-[#EBE8E0] px-2.5 py-2 font-mono-num text-xs font-bold uppercase hover:bg-[#18181B] hover:text-[#F5F3EE] transition-colors"
                >
                  <ArrowUpDown className="h-3.5 w-3.5" />
                  <span>{sortDir === "asc" ? ui.sortAsc : ui.sortDesc}</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div
                className="flex flex-wrap items-center gap-1.5"
                role="group"
                aria-label={cols.category}
              >
                {CATEGORIES.map((cat) => (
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
                    {ui.categories[cat]}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  aria-pressed={passiveOnly}
                  onClick={() => setPassiveOnly((prev) => !prev)}
                  className={cn(
                    "border border-[#18181B] px-2.5 py-1 font-mono-num text-[11px] font-bold uppercase transition-colors",
                    passiveOnly
                      ? "bg-[#14B8A6] text-[#18181B]"
                      : "bg-[#F5F3EE] text-[#18181B] hover:bg-[#EBE8E0]",
                  )}
                >
                  {ui.passiveOnly}
                </button>
                <button
                  type="button"
                  aria-pressed={soloOnly}
                  onClick={() => setSoloOnly((prev) => !prev)}
                  className={cn(
                    "border border-[#18181B] px-2.5 py-1 font-mono-num text-[11px] font-bold uppercase transition-colors",
                    soloOnly
                      ? "bg-[#14B8A6] text-[#18181B]"
                      : "bg-[#F5F3EE] text-[#18181B] hover:bg-[#EBE8E0]",
                  )}
                >
                  {ui.soloOnly}
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between border-t border-[#18181B]/20 pt-2 font-mono-num text-[11px] text-[#52525B]">
              <span>
                {formatMessage(ui.showingCount, {
                  shown: computedList.length,
                  total: businesses.length,
                })}
              </span>
              <span className="text-[11px]">{ui.upgradeEfficiencyNote}</span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 font-bold uppercase text-[#FF3B7F] hover:underline self-start sm:self-auto"
                >
                  <X className="h-3 w-3" />
                  <span>{ui.clearFilters}</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-8 editorial-panel overflow-hidden">
              {computedList.length === 0 ? (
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
                <>
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b-[1.5px] border-[#18181B] bg-[#EBE8E0] font-mono-num text-[11px] uppercase tracking-wider text-[#18181B]">
                          <th className="px-3 py-2.5 w-8">#</th>
                          <th className="px-3 py-2.5">{cols.name}</th>
                          <th className="px-2.5 py-2.5 text-center">{ui.upgradesLabel}</th>
                          <th className="px-2.5 py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => handleSortField("total_cost")}
                              className="hover:text-[#FF3B7F]"
                            >
                              {cols.setup}
                            </button>
                          </th>
                          <th className="px-2.5 py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => handleSortField("hourly_income")}
                              className="hover:text-[#FF3B7F]"
                            >
                              {cols.hourly}
                            </button>
                          </th>
                          <th className="px-2.5 py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => handleSortField("payback")}
                              className="hover:text-[#FF3B7F]"
                            >
                              {cols.payback}
                            </button>
                          </th>
                          <th className="px-3 py-2.5 text-right">{cols.goalHours}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {computedList.map((entry, idx) => {
                          const { business } = entry;
                          const isSelected = selectedComputed?.business.slug === business.slug;
                          return (
                            <tr
                              key={business.slug}
                              onClick={() => setSelectedSlug(business.slug)}
                              className={cn(
                                "cursor-pointer border-b border-[#18181B]/20 last:border-b-0 transition-colors",
                                isSelected ? "bg-[#EBE8E0]" : "bg-[#FFFFFF] hover:bg-[#F5F3EE]",
                              )}
                            >
                              <td className="px-3 py-2.5 font-mono-num text-xs font-black text-[#52525B]">
                                {idx + 1}
                              </td>
                              <td className="px-3 py-2.5">
                                <div className="flex items-center gap-2">
                                  {isSelected && (
                                    <span
                                      className="inline-block h-2.5 w-1.5 bg-[#FF3B7F] shrink-0"
                                      aria-hidden="true"
                                    />
                                  )}
                                  <div>
                                    <div className="font-bold text-[#18181B]">
                                      {pickLocalized(locale, business.name_en, business.name_pl)}
                                    </div>
                                    <div className="mt-0.5 flex flex-wrap items-center gap-1 font-mono-num text-[10px] uppercase">
                                      <span className="border border-[#18181B]/50 bg-[#F5F3EE] px-1">
                                        {ui.categories[business.category]}
                                      </span>
                                      <span className="border border-[#18181B]/50 bg-[#F5F3EE] px-1">
                                        {business.is_solo_friendly ? ui.soloBadge : ui.coopBadge}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td
                                className="px-2.5 py-2.5 text-center"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  aria-pressed={entry.upgradesEnabled}
                                  onClick={() => handleToggleBusinessUpgrade(business.slug)}
                                  className={cn(
                                    "inline-flex items-center gap-1 border border-[#18181B] px-2 py-0.5 font-mono-num text-[10px] font-bold uppercase",
                                    entry.upgradesEnabled
                                      ? "bg-[#14B8A6] text-[#18181B]"
                                      : "bg-[#F5F3EE] text-[#52525B]",
                                  )}
                                >
                                  {entry.upgradesEnabled && <Check className="h-3 w-3" />}
                                  <span>{entry.upgradesEnabled ? t.common.yes : t.common.no}</span>
                                </button>
                              </td>
                              <td className="px-2.5 py-2.5 text-right font-mono-num">
                                {formatCurrency(entry.totalSetupCost)}
                              </td>
                              <td className="px-2.5 py-2.5 text-right font-mono-num font-bold text-[#14B8A6]">
                                {formatCurrency(entry.netHourlyProfit)}
                              </td>
                              <td className="px-2.5 py-2.5 text-right font-mono-num font-black">
                                {entry.paybackHours !== null
                                  ? `${entry.paybackHours.toFixed(1)} ${t.common.hoursShort}`
                                  : t.common.none}
                              </td>
                              <td className="px-3 py-2.5 text-right font-mono-num font-bold text-[#FF3B7F]">
                                {entry.goalHoursPure !== null
                                  ? `${entry.goalHoursPure.toFixed(1)} ${t.common.hoursShort}`
                                  : t.common.none}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="md:hidden divide-y divide-[#18181B]/25">
                    {computedList.map((entry, idx) => {
                      const { business } = entry;
                      const isSelected = selectedComputed?.business.slug === business.slug;
                      return (
                        <div
                          key={business.slug}
                          onClick={() => setSelectedSlug(business.slug)}
                          className={cn(
                            "p-3.5 space-y-2.5",
                            isSelected ? "bg-[#EBE8E0]" : "bg-[#FFFFFF]",
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5 font-mono-num text-[10px] font-bold uppercase">
                                <span className="border border-[#18181B] bg-[#18181B] px-1.5 py-0.5 text-[#F5F3EE]">
                                  #{idx + 1}
                                </span>
                                <span className="border border-[#18181B] bg-[#F5F3EE] px-1.5 py-0.5">
                                  {ui.categories[business.category]}
                                </span>
                                <span className="border border-[#18181B] bg-[#F5F3EE] px-1.5 py-0.5">
                                  {business.is_solo_friendly ? ui.soloBadge : ui.coopBadge}
                                </span>
                              </div>
                              <h3 className="mt-1 font-bold text-sm text-[#18181B]">
                                {pickLocalized(locale, business.name_en, business.name_pl)}
                              </h3>
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleBusinessUpgrade(business.slug);
                              }}
                              className={cn(
                                "border border-[#18181B] px-2 py-1 font-mono-num text-[10px] font-bold uppercase shrink-0",
                                entry.upgradesEnabled
                                  ? "bg-[#14B8A6] text-[#18181B]"
                                  : "bg-[#F5F3EE] text-[#52525B]",
                              )}
                            >
                              {ui.upgradesLabel}: {entry.upgradesEnabled ? t.common.yes : t.common.no}
                            </button>
                          </div>

                          <div className="grid grid-cols-2 gap-2 border-t border-[#18181B]/15 pt-2 font-mono-num text-xs">
                            <div>
                              <div className="text-[10px] uppercase text-[#52525B]">{cols.setup}</div>
                              <div className="font-bold">{formatCurrency(entry.totalSetupCost)}</div>
                            </div>
                            <div className="text-right">
                              <div className="text-[10px] uppercase text-[#52525B]">{cols.hourly}</div>
                              <div className="font-bold text-[#14B8A6]">
                                {formatCurrency(entry.netHourlyProfit)}
                              </div>
                            </div>
                            <div>
                              <div className="text-[10px] uppercase text-[#52525B]">{cols.payback}</div>
                              <div className="font-black">
                                {entry.paybackHours !== null
                                  ? `${entry.paybackHours.toFixed(1)} ${t.common.hoursShort}`
                                  : t.common.none}
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-[10px] uppercase text-[#52525B]">{cols.goalHours}</div>
                              <div className="font-black text-[#FF3B7F]">
                                {entry.goalHoursPure !== null
                                  ? `${entry.goalHoursPure.toFixed(1)} ${t.common.hoursShort}`
                                  : t.common.none}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            <aside
              aria-label={ui.inspectorTitle}
              className="lg:col-span-4 editorial-panel p-4 sm:p-5 lg:sticky lg:top-6 space-y-4"
            >
              {selectedComputed && (
                <>
                  <div className="border-b-[1.5px] border-[#18181B] pb-3 space-y-1">
                    <div className="flex items-center gap-1.5 font-mono-num text-[10px] font-bold uppercase tracking-widest text-[#FF3B7F]">
                      <Calculator className="h-3.5 w-3.5" />
                      <span>{ui.inspectorTitle}</span>
                    </div>
                    <h2 className="text-lg font-black uppercase tracking-tight text-[#18181B]">
                      {pickLocalized(
                        locale,
                        selectedComputed.business.name_en,
                        selectedComputed.business.name_pl,
                      )}
                    </h2>
                    <div className="flex flex-wrap items-center gap-1.5 pt-1 font-mono-num text-[10px] font-bold uppercase">
                      <span className="border border-[#18181B] bg-[#EBE8E0] px-1.5 py-0.5">
                        {selectedComputed.business.is_passive ? ui.passiveBadge : ui.activeBadge}
                      </span>
                      <span className="border border-[#18181B] bg-[#EBE8E0] px-1.5 py-0.5">
                        {selectedComputed.business.is_solo_friendly ? ui.soloBadge : ui.coopBadge}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    aria-pressed={selectedComputed.upgradesEnabled}
                    onClick={() =>
                      handleToggleBusinessUpgrade(selectedComputed.business.slug)
                    }
                    className={cn(
                      "w-full border-[1.5px] border-[#18181B] p-3 text-left font-mono-num text-xs font-bold uppercase flex items-center justify-between transition-colors",
                      selectedComputed.upgradesEnabled
                        ? "bg-[#14B8A6] text-[#18181B]"
                        : "bg-[#F5F3EE] text-[#18181B] hover:bg-[#EBE8E0]",
                    )}
                  >
                    <span>
                      {selectedComputed.upgradesEnabled ? ui.upgradesOn : ui.upgradesOff}
                    </span>
                    <span className="border border-[#18181B] bg-[#FFFFFF] px-2 py-0.5 text-[10px]">
                      {selectedComputed.upgradesEnabled ? t.common.yes : t.common.no}
                    </span>
                  </button>

                  <div className="border-[1.5px] border-[#18181B] bg-[#EBE8E0] p-3 space-y-2 font-mono-num text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[#52525B] uppercase">{ui.baseSetupLabel}</span>
                      <span className="font-bold">
                        {formatCurrency(selectedComputed.business.base_setup_cost)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#52525B] uppercase">{ui.upgradesCostLabel}</span>
                      <span className="font-bold">
                        {selectedComputed.upgradesEnabled
                          ? formatCurrency(selectedComputed.business.upgrades_cost)
                          : "$0"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between border-t border-[#18181B] pt-2">
                      <span className="font-black uppercase">{ui.totalSetupLabel}</span>
                      <span className="font-black">
                        {formatCurrency(selectedComputed.totalSetupCost)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-black uppercase">{ui.netHourlyLabel}</span>
                      <span className="font-black text-[#14B8A6]">
                        {formatCurrency(selectedComputed.netHourlyProfit)}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2 font-mono-num text-xs">
                    <div className="border-[1.5px] border-[#18181B] bg-[#FFFFFF] p-3 flex items-center justify-between">
                      <span className="font-bold uppercase text-[#52525B]">{ui.paybackLabel}</span>
                      <span className="text-base font-black text-[#18181B]">
                        {selectedComputed.paybackHours !== null
                          ? `${selectedComputed.paybackHours.toFixed(1)} ${t.common.hoursShort}`
                          : t.common.none}
                      </span>
                    </div>

                    <div className="border-[1.5px] border-[#18181B] bg-[#FFFFFF] p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold uppercase text-[#52525B] flex items-center gap-1.5">
                          <TrendingUp className="h-3.5 w-3.5 text-[#FF3B7F]" />
                          <span>{ui.goalPureLabel}</span>
                        </span>
                        <span className="text-base font-black text-[#FF3B7F]">
                          {selectedComputed.goalHoursPure !== null
                            ? `${selectedComputed.goalHoursPure.toFixed(1)} ${t.common.hoursShort}`
                            : t.common.none}
                        </span>
                      </div>
                      <div className="flex items-center justify-between border-t border-[#18181B]/20 pt-2 text-[11px]">
                        <span className="text-[#52525B] uppercase">{ui.goalWithSetupLabel}</span>
                        <span className="font-bold">
                          {selectedComputed.goalHoursWithSetup !== null
                            ? `${selectedComputed.goalHoursWithSetup.toFixed(1)} ${t.common.hoursShort}`
                            : t.common.none}
                        </span>
                      </div>
                    </div>
                  </div>

                  {selectedComputed.business.notes_en && (
                    <div className="border-l-[3px] border-[#F59E0B] bg-[#F5F3EE] px-3 py-2 text-xs text-[#18181B] leading-relaxed">
                      {pickLocalized(
                        locale,
                        selectedComputed.business.notes_en,
                        selectedComputed.business.notes_pl,
                      )}
                    </div>
                  )}
                </>
              )}
            </aside>
          </div>
        </div>
      )}

      {/* 4. Verified Chapter 1–5 Money-Making Methods Guide */}
      <section aria-labelledby="chapter-guide-heading" className="space-y-4">
        <div className="editorial-panel p-5 sm:p-6 space-y-4">
          <div className="space-y-2">
            <span className="inline-block border border-[#18181B] bg-[#FF3B7F] px-2.5 py-0.5 font-mono-num text-[11px] font-bold uppercase tracking-widest text-[#FFFFFF]">
              {guide.badge}
            </span>
            <h2
              id="chapter-guide-heading"
              className="text-lg sm:text-xl font-black uppercase tracking-tight text-[#18181B]"
            >
              {guide.title}
            </h2>
            <p className="text-xs sm:text-sm text-[#52525B] max-w-3xl leading-relaxed">
              {guide.subtitle}
            </p>
          </div>

          <div
            role="tablist"
            aria-label={guide.title}
            className="flex flex-wrap items-center gap-1.5 border-t border-[#18181B]/20 pt-3"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedChapterId === "all"}
              onClick={() => setSelectedChapterId("all")}
              className={cn(
                "border border-[#18181B] px-3 py-1.5 font-mono-num text-xs font-bold uppercase transition-colors",
                selectedChapterId === "all"
                  ? "bg-[#18181B] text-[#F5F3EE]"
                  : "bg-[#F5F3EE] text-[#18181B] hover:bg-[#EBE8E0]",
              )}
            >
              {guide.allChaptersTab}
            </button>
            {guide.chapters.map((chapter) => (
              <button
                key={chapter.id}
                type="button"
                role="tab"
                aria-selected={selectedChapterId === chapter.id}
                onClick={() => setSelectedChapterId(chapter.id)}
                className={cn(
                  "border border-[#18181B] px-3 py-1.5 font-mono-num text-xs font-bold uppercase transition-colors",
                  selectedChapterId === chapter.id
                    ? "bg-[#18181B] text-[#F5F3EE]"
                    : "bg-[#F5F3EE] text-[#18181B] hover:bg-[#EBE8E0]",
                )}
              >
                {chapter.tabLabel}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {visibleChapters.map((chapter) => {
            const verdictTone = CHAPTER_VERDICT_TONES[chapter.id] ?? "early";
            return (
              <article key={chapter.id} className="editorial-panel overflow-hidden">
                <div className="border-b-[1.5px] border-[#18181B] bg-[#EBE8E0] p-4 sm:p-5 space-y-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                      <div className="font-mono-num text-[11px] font-bold uppercase tracking-widest text-[#52525B]">
                        {chapter.chapterLabel}
                      </div>
                      <h3 className="text-base sm:text-lg font-black uppercase tracking-tight text-[#18181B]">
                        {chapter.title}
                      </h3>
                    </div>

                    <span
                      className={cn(
                        "self-start sm:self-auto border border-[#18181B] px-2.5 py-1 font-mono-num text-[11px] font-black uppercase shrink-0",
                        VERDICT_BADGE_CLASSES[verdictTone],
                      )}
                    >
                      {chapter.verdictBadge}
                    </span>
                  </div>

                  <div className="flex items-start gap-2 border-l-[3px] border-[#18181B] bg-[#F5F3EE] px-3 py-2 text-xs text-[#18181B] leading-relaxed">
                    <Info className="h-3.5 w-3.5 text-[#FF3B7F] shrink-0 mt-0.5" />
                    <span>{chapter.mechanicsNote}</span>
                  </div>
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b-[1.5px] border-[#18181B] bg-[#F5F3EE] font-mono-num text-[11px] uppercase tracking-wider text-[#18181B]">
                        <th className="px-4 py-2.5">{guide.columns.method}</th>
                        <th className="px-3 py-2.5 text-right">{guide.columns.entryCost}</th>
                        <th className="px-3 py-2.5 text-right">{guide.columns.duration}</th>
                        <th className="px-3 py-2.5 text-right">{guide.columns.payout}</th>
                        <th className="px-3 py-2.5 text-right">{guide.columns.hourly}</th>
                        <th className="px-4 py-2.5 text-right">{guide.columns.action}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {chapter.methods.map((method) => {
                        const methodId = method.id as RoiMethodId;
                        const isLoaded = activeMethodId === methodId;
                        return (
                          <tr
                            key={method.id}
                            className={cn(
                              "border-b border-[#18181B]/20 last:border-b-0 transition-colors",
                              isLoaded ? "bg-[#14B8A6]/10" : "bg-[#FFFFFF] hover:bg-[#F5F3EE]",
                            )}
                          >
                            <td className="px-4 py-3 align-top max-w-md">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-bold text-[#18181B]">{method.name}</span>
                                <span className="border border-[#18181B] bg-[#EBE8E0] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase text-[#18181B]">
                                  {method.verdictTag}
                                </span>
                              </div>
                              <div className="mt-1 font-mono-num text-[11px] font-semibold text-[#52525B]">
                                {method.unlockNote}
                              </div>
                              <p className="mt-1 text-xs text-[#52525B] leading-relaxed">
                                {method.mechanicsDetail}
                              </p>
                            </td>
                            <td className="px-3 py-3 text-right align-top font-mono-num text-xs font-bold text-[#18181B] whitespace-nowrap">
                              {method.entryCostLabel}
                            </td>
                            <td className="px-3 py-3 text-right align-top font-mono-num text-xs text-[#18181B] whitespace-nowrap">
                              {method.durationLabel}
                            </td>
                            <td className="px-3 py-3 text-right align-top font-mono-num text-xs font-bold text-[#18181B] whitespace-nowrap">
                              {method.payoutLabel}
                            </td>
                            <td className="px-3 py-3 text-right align-top font-mono-num text-xs font-black text-[#14B8A6] whitespace-nowrap">
                              {method.hourlyLabel}
                            </td>
                            <td className="px-4 py-3 text-right align-top whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => handleLoadMethodIntoCalculator(methodId, method.name)}
                                className={cn(
                                  "inline-flex items-center gap-1.5 border-[1.5px] border-[#18181B] px-3 py-1.5 font-mono-num text-[11px] font-bold uppercase transition-colors",
                                  isLoaded
                                    ? "bg-[#14B8A6] text-[#18181B]"
                                    : "bg-[#18181B] text-[#F5F3EE] hover:bg-[#FF3B7F]",
                                )}
                              >
                                {isLoaded ? (
                                  <Check className="h-3.5 w-3.5" />
                                ) : (
                                  <ArrowDownToLine className="h-3.5 w-3.5" />
                                )}
                                <span>
                                  {isLoaded ? guide.loadedButton : guide.loadButton}
                                </span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards (375px safe) */}
                <div className="md:hidden divide-y divide-[#18181B]/25">
                  {chapter.methods.map((method) => {
                    const methodId = method.id as RoiMethodId;
                    const isLoaded = activeMethodId === methodId;
                    return (
                      <div
                        key={method.id}
                        className={cn(
                          "p-4 space-y-3",
                          isLoaded ? "bg-[#14B8A6]/10" : "bg-[#FFFFFF]",
                        )}
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="border border-[#18181B] bg-[#EBE8E0] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase text-[#18181B]">
                              {method.verdictTag}
                            </span>
                            <span className="font-mono-num text-[10px] font-semibold text-[#52525B]">
                              {method.unlockNote}
                            </span>
                          </div>
                          <h4 className="font-bold text-sm text-[#18181B]">{method.name}</h4>
                          <p className="text-xs text-[#52525B] leading-relaxed">
                            {method.mechanicsDetail}
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-2 border-t border-[#18181B]/15 pt-2.5 font-mono-num text-xs">
                          <div>
                            <div className="text-[10px] uppercase text-[#52525B]">
                              {guide.columns.entryCost}
                            </div>
                            <div className="font-bold text-[#18181B]">{method.entryCostLabel}</div>
                          </div>
                          <div className="text-right">
                            <div className="text-[10px] uppercase text-[#52525B]">
                              {guide.columns.duration}
                            </div>
                            <div className="font-bold text-[#18181B]">{method.durationLabel}</div>
                          </div>
                          <div>
                            <div className="text-[10px] uppercase text-[#52525B]">
                              {guide.columns.payout}
                            </div>
                            <div className="font-bold text-[#18181B]">{method.payoutLabel}</div>
                          </div>
                          <div className="text-right">
                            <div className="text-[10px] uppercase text-[#52525B]">
                              {guide.columns.hourly}
                            </div>
                            <div className="font-black text-[#14B8A6]">{method.hourlyLabel}</div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleLoadMethodIntoCalculator(methodId, method.name)}
                          className={cn(
                            "w-full inline-flex items-center justify-center gap-1.5 border-[1.5px] border-[#18181B] px-3 py-2 font-mono-num text-xs font-bold uppercase transition-colors",
                            isLoaded
                              ? "bg-[#14B8A6] text-[#18181B]"
                              : "bg-[#18181B] text-[#F5F3EE] hover:bg-[#FF3B7F]",
                          )}
                        >
                          {isLoaded ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <ArrowDownToLine className="h-3.5 w-3.5" />
                          )}
                          <span>{isLoaded ? guide.loadedButton : guide.loadButton}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
