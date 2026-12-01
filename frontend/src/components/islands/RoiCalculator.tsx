import { useMemo, useState } from "react";
import { ArrowUpDown, Calculator, Check, TrendingUp, X } from "lucide-react";

import {
  compareNullableNumbers,
  formatCurrency,
  formatMessage,
  getTranslations,
  pickLocalized,
  type Locale,
} from "@/i18n/utils";
import { cn } from "@/lib/utils";
import type { Business, BusinessCategory } from "@/types/data";

interface RoiCalculatorProps {
  businesses: Business[];
  locale: Locale;
}

type RoiSortField = "payback" | "hourly_income" | "total_cost";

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

const GOAL_PRESETS = [1_000_000, 5_000_000, 10_000_000] as const;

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
  const ui = t.modules.roi.ui;
  const cols = t.modules.roi.columns;

  const [category, setCategory] = useState<"all" | BusinessCategory>("all");
  const [passiveOnly, setPassiveOnly] = useState(false);
  const [soloOnly, setSoloOnly] = useState(false);
  const [targetGoalInput, setTargetGoalInput] = useState("1000000");
  const [sortBy, setSortBy] = useState<RoiSortField>("payback");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [selectedSlug, setSelectedSlug] = useState<string>(businesses[0]?.slug ?? "");
  const [upgradesBySlug, setUpgradesBySlug] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(businesses.map((b) => [b.slug, true])),
  );

  const parsedTargetGoal = useMemo(() => {
    const cleaned = targetGoalInput.replace(/[^0-9]/g, "");
    const value = Number(cleaned);
    return Number.isFinite(value) && value > 0 ? value : 0;
  }, [targetGoalInput]);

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

  if (businesses.length === 0) {
    return (
      <div className="editorial-panel p-6 sm:p-8 space-y-2">
        <div className="inline-block border border-[#18181B] bg-[#14B8A6] px-2.5 py-0.5 font-mono-num text-[11px] font-bold uppercase text-[#18181B]">
          {t.hub.onlineLaunchBadge}
        </div>
        <h2 className="text-lg font-black uppercase tracking-tight text-[#18181B]">
          {t.modules.roi.emptyNoticeTitle}
        </h2>
        <p className="text-sm text-[#52525B] max-w-2xl">
          {t.modules.roi.emptyNoticeBody}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Target Cash Goal & Filters */}
      <div className="editorial-panel p-4 space-y-3">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-6 space-y-2">
            <label
              htmlFor="roi-target-goal"
              className="block font-mono-num text-[11px] font-bold uppercase tracking-wider text-[#52525B]"
            >
              {ui.goalLabel}
            </label>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative flex-1 min-w-0">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono-num text-sm font-black text-[#18181B]">
                  $
                </span>
                <input
                  id="roi-target-goal"
                  type="text"
                  inputMode="numeric"
                  value={targetGoalInput}
                  onChange={(e) => setTargetGoalInput(e.target.value.replace(/[^0-9]/g, ""))}
                  placeholder={ui.goalPlaceholder}
                  className="w-full border-[1.5px] border-[#18181B] bg-[#F5F3EE] py-2 pl-7 pr-3 font-mono-num text-sm font-bold text-[#18181B] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {GOAL_PRESETS.map((preset) => {
                  const active = parsedTargetGoal === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setTargetGoalInput(String(preset))}
                      className={cn(
                        "border border-[#18181B] px-2.5 py-2 font-mono-num text-xs font-bold transition-colors",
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
          </div>

          <div className="lg:col-span-6 flex flex-wrap items-center justify-start lg:justify-end gap-2">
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
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={cols.category}>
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

      {/* Comparison Table + Inspector */}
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
              {/* Desktop Comparison Table */}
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

              {/* Mobile Stacked Cards (375px safe) */}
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

        {/* Business Breakdown Inspector */}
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
  );
}
