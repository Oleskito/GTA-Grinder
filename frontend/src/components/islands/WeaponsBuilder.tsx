import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  ChevronDown,
  ChevronUp,
  GitCompareArrows,
  Search,
  Wrench,
  X,
} from "lucide-react";

import {
  formatCurrency,
  formatMessage,
  getTranslations,
  pickLocalized,
  type Locale,
} from "@/i18n/utils";
import { cn } from "@/lib/utils";
import { buildWeaponRouteIndex } from "@/lib/weaponRoutes";
import {
  filterAndSortWeapons,
  formatWeaponStat,
  getMainCategoryForWeapon,
  localizeWeaponHowToGet,
  MAX_COMPARE_WEAPONS,
  toggleCompareWeaponId,
  WEAPON_MAIN_CATEGORY_ORDER,
  WEAPON_MOD_SLOT_ORDER,
  WEAPON_SORT_FIELDS,
  WEAPON_SUBCATEGORIES_BY_MAIN,
  WEAPON_CATEGORY_ORDER,
  type WeaponCategoryFilter,
  type WeaponMainCategory,
  type WeaponSortField,
  type WeaponVariantFilter,
} from "@/lib/weaponsFilter";
import type { Weapon, WeaponCategory } from "@/types/data";

interface WeaponsBuilderProps {
  weapons: Weapon[];
  locale: Locale;
}

const VARIANT_OPTIONS: readonly WeaponVariantFilter[] = ["all", "standard", "unique"];

function getBestMetricValue(
  items: readonly Weapon[],
  getter: (w: Weapon) => number | null,
  mode: "max" | "min",
): number | null {
  const values = items.map(getter).filter((v): v is number => v !== null);
  if (values.length < 2) {
    return null;
  }
  const unique = new Set(values);
  if (unique.size < 2) {
    return null;
  }
  return mode === "max" ? Math.max(...values) : Math.min(...values);
}

export default function WeaponsBuilder({ weapons, locale }: WeaponsBuilderProps) {
  const t = getTranslations(locale);
  const ui = t.modules.weapons.ui;
  const cols = t.modules.weapons.columns;

  const [search, setSearch] = useState("");
  const [mainCategory, setMainCategory] = useState<WeaponMainCategory>("all");
  const [subcategory, setSubcategory] = useState<WeaponCategoryFilter>("all");
  const [variant, setVariant] = useState<WeaponVariantFilter>("all");
  const [sortBy, setSortBy] = useState<WeaponSortField>("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);

  useEffect(() => {
    const paramCategory = new URLSearchParams(window.location.search).get("category");
    if (
      paramCategory &&
      paramCategory !== "all" &&
      WEAPON_CATEGORY_ORDER.includes(paramCategory as WeaponCategoryFilter)
    ) {
      const targetCategory = paramCategory as WeaponCategory;
      setMainCategory(getMainCategoryForWeapon(targetCategory));
      setSubcategory(targetCategory);
    }
  }, []);

  useEffect(() => {
    if (!isCompareModalOpen) {
      return;
    }
    if (compareIds.length === 0) {
      setIsCompareModalOpen(false);
      return;
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsCompareModalOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isCompareModalOpen, compareIds.length]);

  const variantCounts = useMemo(() => {
    let standard = 0;
    let unique = 0;
    for (const weapon of weapons) {
      if (weapon.is_unique) {
        unique += 1;
      } else {
        standard += 1;
      }
    }
    return {
      all: weapons.length,
      standard,
      unique,
    } satisfies Record<WeaponVariantFilter, number>;
  }, [weapons]);

  const variantScopedWeapons = useMemo(() => {
    if (variant === "standard") {
      return weapons.filter((w) => !w.is_unique);
    }
    if (variant === "unique") {
      return weapons.filter((w) => w.is_unique);
    }
    return weapons;
  }, [weapons, variant]);

  const { categoryCounts, mainCategoryCounts } = useMemo(() => {
    const subCounts: Record<WeaponCategoryFilter, number> = {
      all: variantScopedWeapons.length,
      Pistols: 0,
      Revolvers: 0,
      "Submachine Guns": 0,
      Shotguns: 0,
      "Assault Rifles": 0,
      "Tactical Rifles": 0,
      "Machine Guns": 0,
      "Sniper Rifles": 0,
      Launchers: 0,
      Explosives: 0,
      Melee: 0,
    };
    const mainCounts: Record<WeaponMainCategory, number> = {
      all: variantScopedWeapons.length,
      sidearms: 0,
      longarms: 0,
      equipment: 0,
    };
    for (const weapon of variantScopedWeapons) {
      subCounts[weapon.category_en] += 1;
      const parent = getMainCategoryForWeapon(weapon.category_en);
      mainCounts[parent] += 1;
    }
    return { categoryCounts: subCounts, mainCategoryCounts: mainCounts };
  }, [variantScopedWeapons]);

  const filteredWeapons = useMemo(
    () =>
      filterAndSortWeapons(weapons, {
        search,
        mainCategory,
        subcategory,
        variant,
        sortBy,
        sortDir,
        locale,
      }),
    [weapons, search, mainCategory, subcategory, variant, sortBy, sortDir, locale],
  );

  const weaponRouteIndex = useMemo(() => buildWeaponRouteIndex(weapons), [weapons]);

  const weaponsById = useMemo(
    () => new Map(weapons.map((weapon) => [weapon.id, weapon])),
    [weapons],
  );

  const compareWeapons = useMemo(
    () =>
      compareIds
        .map((id) => weaponsById.get(id))
        .filter((w): w is Weapon => w !== undefined),
    [compareIds, weaponsById],
  );

  const compareHighlights = useMemo(
    () => ({
      damage: getBestMetricValue(compareWeapons, (w) => w.damage, "max"),
      accuracy: getBestMetricValue(compareWeapons, (w) => w.accuracy, "max"),
      handling: getBestMetricValue(compareWeapons, (w) => w.handling, "max"),
      range: getBestMetricValue(compareWeapons, (w) => w.range, "max"),
      mag_size: getBestMetricValue(compareWeapons, (w) => w.mag_size, "max"),
      base_price_usd: getBestMetricValue(compareWeapons, (w) => w.base_price_usd, "min"),
    }),
    [compareWeapons],
  );

  const hasActiveFilters =
    search !== "" || mainCategory !== "all" || subcategory !== "all" || variant !== "all";

  function handleSortColumn(field: WeaponSortField) {
    if (sortBy === field) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortDir(field === "name" || field === "base_price_usd" ? "asc" : "desc");
    }
  }

  function toggleExpanded(weaponId: string) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(weaponId)) {
        next.delete(weaponId);
      } else {
        next.add(weaponId);
      }
      return next;
    });
  }

  function handleToggleCompare(weaponId: string) {
    setCompareIds((prev) => toggleCompareWeaponId(prev, weaponId));
  }

  function handleSelectMainCategory(nextMain: WeaponMainCategory) {
    setMainCategory(nextMain);
    setSubcategory("all");
  }

  function resetFilters() {
    setSearch("");
    setMainCategory("all");
    setSubcategory("all");
    setVariant("all");
  }

  function renderSortIcon(field: WeaponSortField) {
    if (sortBy !== field) {
      return <ArrowUpDown className="h-3 w-3 opacity-40" />;
    }
    return sortDir === "asc" ? (
      <ArrowUp className="h-3 w-3 text-[#FF3B7F]" />
    ) : (
      <ArrowDown className="h-3 w-3 text-[#FF3B7F]" />
    );
  }

  function handleClearCompare() {
    setCompareIds([]);
    setIsCompareModalOpen(false);
  }

  function renderComparisonTable() {
    return (
      <div className="overflow-x-auto bg-[#FFFFFF]">
        <table className="w-full min-w-[600px] border-collapse text-left">
          <thead>
            <tr className="border-b border-[#18181B] bg-[#F5F3EE]">
              <th className="w-36 px-3.5 py-2.5 font-mono-num text-[11px] font-bold uppercase text-[#52525B]">
                {cols.name}
              </th>
              {compareWeapons.map((cw) => (
                <th key={cw.id} className="border-l border-[#18181B]/25 px-3.5 py-2.5 align-top">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-black uppercase text-[#18181B]">{cw.name}</div>
                      <div className="font-mono-num text-[10px] uppercase text-[#52525B]">
                        {pickLocalized(locale, cw.category_en, cw.category_pl)}
                        {cw.is_unique ? ` · ${ui.uniqueBadge}` : ""}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleCompare(cw.id)}
                      aria-label={`${ui.compareRemove} ${cw.name}`}
                      className="shrink-0 border border-[#18181B] bg-[#F5F3EE] p-0.5 text-[#18181B] hover:bg-[#FF3B7F] hover:text-[#FFFFFF] transition-colors"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#18181B]/20 font-mono-num text-xs">
            {(
              [
                { key: "damage", label: cols.damage, decimals: 1 },
                { key: "accuracy", label: cols.accuracy, decimals: 1 },
                { key: "handling", label: cols.handling, decimals: 1 },
                { key: "range", label: cols.range, decimals: 1 },
                { key: "mag_size", label: cols.magSize, decimals: 0 },
              ] as const
            ).map(({ key, label, decimals }) => (
              <tr key={key}>
                <td className="bg-[#F5F3EE]/60 px-3.5 py-2 font-bold uppercase text-[#52525B]">
                  {label}
                </td>
                {compareWeapons.map((cw) => {
                  const val = cw[key];
                  const isBest =
                    compareHighlights[key] !== null && val === compareHighlights[key];
                  const barPct = val !== null ? Math.max(0, Math.min(100, val * 10)) : 0;
                  return (
                    <td
                      key={cw.id}
                      className={cn(
                        "border-l border-[#18181B]/25 px-3.5 py-2 font-bold align-top",
                        isBest ? "bg-[#14B8A6]/25 text-[#18181B]" : "text-[#18181B]",
                      )}
                    >
                      <div className="space-y-1">
                        <div>{formatWeaponStat(val, decimals, ui.notApplicable)}</div>
                        {key !== "mag_size" && (
                          <div className="h-[5px] w-full border border-[#18181B] bg-[#F5F3EE]">
                            {val !== null && (
                              <div
                                className={cn(
                                  "h-full border-r border-[#18181B]",
                                  isBest ? "bg-[#18181B]" : "bg-[#14B8A6]",
                                )}
                                style={{ width: `${barPct}%` }}
                              />
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}

            <tr>
              <td className="bg-[#F5F3EE]/60 px-3.5 py-2 font-bold uppercase text-[#52525B]">
                {cols.price}
              </td>
              {compareWeapons.map((cw) => {
                const isBest =
                  compareHighlights.base_price_usd !== null &&
                  cw.base_price_usd === compareHighlights.base_price_usd;
                return (
                  <td
                    key={cw.id}
                    className={cn(
                      "border-l border-[#18181B]/25 px-3.5 py-2 font-bold",
                      isBest ? "bg-[#14B8A6]/25 text-[#18181B]" : "text-[#18181B]",
                    )}
                  >
                    {formatCurrency(cw.base_price_usd, ui.notApplicable)}
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="bg-[#F5F3EE]/60 px-3.5 py-2 font-bold uppercase text-[#52525B]">
                {ui.modificationsTitle}
              </td>
              {compareWeapons.map((cw) => (
                <td
                  key={cw.id}
                  className="border-l border-[#18181B]/25 px-3.5 py-2 text-[11px] font-sans text-[#18181B]"
                >
                  <span className="font-mono-num font-bold uppercase">
                    {ui.slotStatuses[cw.modifications.slot_status]}
                  </span>
                  <div className="mt-0.5 text-[#52525B]">
                    {cw.category_en === "Melee" || cw.category_en === "Explosives"
                      ? ui.notCustomizableEquipment
                      : pickLocalized(locale, cw.modifications.summary_en, cw.modifications.summary_pl)}
                  </div>
                </td>
              ))}
            </tr>

            <tr>
              <td className="bg-[#F5F3EE]/60 px-3.5 py-2 font-bold uppercase text-[#52525B]">
                {ui.howToGetLabel}
              </td>
              {compareWeapons.map((cw) => (
                <td
                  key={cw.id}
                  className="border-l border-[#18181B]/25 px-3.5 py-2 text-[11px] font-sans text-[#52525B]"
                >
                  {localizeWeaponHowToGet(cw.how_to_get, locale)}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className={cn("space-y-6", compareWeapons.length > 0 && "pb-24")}>
      {/* Controls & Filters */}
      <div className="editorial-panel p-4 space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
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
              aria-label={ui.variantFilterLabel}
              className="flex items-center border-[1.5px] border-[#18181B] bg-[#F5F3EE]"
            >
              {VARIANT_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  aria-pressed={variant === opt}
                  onClick={() => setVariant(opt)}
                  className={cn(
                    "font-mono-num px-2.5 py-2 text-xs font-bold uppercase border-r border-[#18181B] last:border-r-0 transition-colors",
                    variant === opt
                      ? "bg-[#18181B] text-[#F5F3EE]"
                      : "text-[#18181B] hover:bg-[#EBE8E0]",
                  )}
                >
                  {`${ui.variants[opt]} (${variantCounts[opt]})`}
                </button>
              ))}
            </div>

            <div className="flex items-center border-[1.5px] border-[#18181B] bg-[#F5F3EE]">
              <label
                htmlFor="weapon-sort-select"
                className="border-r border-[#18181B] px-2.5 py-2 font-mono-num text-[11px] font-bold uppercase text-[#52525B]"
              >
                {ui.sortBy}
              </label>
              <select
                id="weapon-sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as WeaponSortField)}
                className="bg-transparent px-2.5 py-2 font-mono-num text-xs font-bold uppercase text-[#18181B] focus:outline-none"
              >
                {WEAPON_SORT_FIELDS.map((field) => (
                  <option key={field} value={field}>
                    {ui.statLabels[field]}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setSortDir((prev) => (prev === "asc" ? "desc" : "asc"))}
                aria-label={sortDir === "asc" ? ui.sortAsc : ui.sortDesc}
                className="inline-flex items-center gap-1 border-l border-[#18181B] px-2.5 py-2 font-mono-num text-xs font-bold uppercase text-[#18181B] hover:bg-[#EBE8E0] transition-colors"
              >
                <ArrowUpDown className="h-3.5 w-3.5" />
                <span>{sortDir === "asc" ? ui.sortAsc : ui.sortDesc}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Two-Level Category Hierarchy (Main Category -> Subcategory) */}
        <div className="space-y-2">
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label={cols.category}
          >
            {WEAPON_MAIN_CATEGORY_ORDER.map((mainCat) => {
              const isSelected = mainCategory === mainCat;
              return (
                <button
                  key={mainCat}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleSelectMainCategory(mainCat)}
                  className={cn(
                    "border-[1.5px] border-[#18181B] px-3 py-1.5 font-mono-num text-xs font-bold uppercase transition-colors",
                    isSelected
                      ? "bg-[#18181B] text-[#F5F3EE]"
                      : "bg-[#F5F3EE] text-[#18181B] hover:bg-[#EBE8E0]",
                  )}
                >
                  {`${ui.mainCategories[mainCat]} (${mainCategoryCounts[mainCat]})`}
                </button>
              );
            })}
          </div>

          {mainCategory !== "all" && (
            <div
              className="flex flex-wrap items-center gap-1.5 border-l-[3px] border-[#14B8A6] pl-2.5"
              role="group"
              aria-label={ui.mainCategories[mainCategory]}
            >
              <button
                type="button"
                aria-pressed={subcategory === "all"}
                onClick={() => setSubcategory("all")}
                className={cn(
                  "border border-[#18181B] px-2.5 py-1 font-mono-num text-[11px] font-bold uppercase transition-colors",
                  subcategory === "all"
                    ? "bg-[#14B8A6] text-[#18181B]"
                    : "bg-[#FFFFFF] text-[#18181B] hover:bg-[#EBE8E0]",
                )}
              >
                {`${ui.allInMainCategory[mainCategory]} (${mainCategoryCounts[mainCategory]})`}
              </button>

              {WEAPON_SUBCATEGORIES_BY_MAIN[mainCategory].map((sub) => {
                const isSubSelected = subcategory === sub;
                return (
                  <button
                    key={sub}
                    type="button"
                    aria-pressed={isSubSelected}
                    onClick={() => setSubcategory(sub)}
                    className={cn(
                      "border border-[#18181B] px-2.5 py-1 font-mono-num text-[11px] font-bold uppercase transition-colors",
                      isSubSelected
                        ? "bg-[#14B8A6] text-[#18181B]"
                        : "bg-[#FFFFFF] text-[#18181B] hover:bg-[#EBE8E0]",
                    )}
                  >
                    {`${ui.subcategoryTabs[sub]} (${categoryCounts[sub]})`}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#18181B]/20 pt-2 font-mono-num text-[11px] uppercase text-[#52525B]">
          <span>
            {mainCategory === "all"
              ? formatMessage(ui.showingCount, {
                shown: filteredWeapons.length,
                total: mainCategoryCounts.all,
              })
              : formatMessage(ui.showingCountInCategory, {
                shown: filteredWeapons.length,
                total: mainCategoryCounts[mainCategory],
                category: ui.mainCategories[mainCategory],
              })}
          </span>
          <div className="flex items-center gap-3">
            {compareWeapons.length === 0 && (
              <span className="hidden sm:inline text-[10px]">{ui.compareHint}</span>
            )}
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
      </div>

      {/* Side-by-Side Comparison Matrix */}
      {compareWeapons.length > 0 && (
        <section
          aria-label={formatMessage(ui.compareTitle, { count: compareWeapons.length })}
          className="editorial-panel overflow-hidden"
        >
          <div className="flex items-center justify-between border-b-[1.5px] border-[#18181B] bg-[#EBE8E0] px-4 py-2.5">
            <div className="flex items-center gap-2 font-mono-num text-xs font-black uppercase text-[#18181B]">
              <GitCompareArrows className="h-4 w-4 text-[#FF3B7F]" />
              <span>{formatMessage(ui.compareTitle, { count: compareWeapons.length })}</span>
            </div>
            <button
              type="button"
              onClick={handleClearCompare}
              className="inline-flex items-center gap-1 border border-[#18181B] bg-[#FFFFFF] px-2.5 py-1 font-mono-num text-[11px] font-bold uppercase text-[#18181B] hover:bg-[#FF3B7F] hover:text-[#FFFFFF] transition-colors"
            >
              <X className="h-3 w-3" />
              <span>{ui.compareClear}</span>
            </button>
          </div>

          {renderComparisonTable()}
        </section>
      )}

      {/* Weapons Table / Accordion List */}
      <div className="editorial-panel overflow-hidden">
        {/* Desktop Clickable Sort Headers */}
        <div className="hidden lg:grid lg:grid-cols-[minmax(0,1fr)_56px_56px_56px_56px_56px_88px_132px] items-center gap-2 border-b-[1.5px] border-[#18181B] bg-[#EBE8E0] px-4 py-2.5 font-mono-num text-[11px] font-bold uppercase text-[#18181B]">
          <button
            type="button"
            onClick={() => handleSortColumn("name")}
            className="flex items-center gap-1.5 text-left hover:text-[#FF3B7F]"
          >
            <span>{cols.name}</span>
            {renderSortIcon("name")}
          </button>
          {(
            [
              { field: "damage", label: cols.damage },
              { field: "accuracy", label: cols.accuracy },
              { field: "handling", label: cols.handling },
              { field: "range", label: cols.range },
              { field: "mag_size", label: cols.magSize },
              { field: "base_price_usd", label: cols.price },
            ] as const
          ).map(({ field, label }) => (
            <button
              key={field}
              type="button"
              onClick={() => handleSortColumn(field)}
              className="flex items-center justify-end gap-1 text-right hover:text-[#FF3B7F]"
            >
              <span>{label}</span>
              {renderSortIcon(field)}
            </button>
          ))}
          <span className="text-right text-[#52525B]">{ui.compareAction}</span>
        </div>

        {filteredWeapons.length === 0 ? (
          <div className="p-8 text-center space-y-3 bg-[#FFFFFF]">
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
            {filteredWeapons.map((weapon) => {
              const isExpanded = expandedIds.has(weapon.id);
              const isCompared = compareIds.includes(weapon.id);
              const isCompareDisabled = !isCompared && compareIds.length >= MAX_COMPARE_WEAPONS;
              const categoryLabel = pickLocalized(locale, weapon.category_en, weapon.category_pl);
              const modSummary = pickLocalized(
                locale,
                weapon.modifications.summary_en,
                weapon.modifications.summary_pl,
              );

              return (
                <div
                  key={weapon.id}
                  className={cn(
                    "transition-colors",
                    isExpanded ? "bg-[#EBE8E0]" : "bg-[#FFFFFF] hover:bg-[#F5F3EE]",
                  )}
                >
                  {/* Collapsed Row (Minimal & Scannable — zero stat bars or mod lists) */}
                  <div className="flex flex-col gap-2.5 px-3.5 py-3 sm:px-4 lg:grid lg:grid-cols-[minmax(0,1fr)_56px_56px_56px_56px_56px_88px_132px] lg:items-center lg:gap-2">
                    {/* Name + Category + Discreet Badges */}
                    <button
                      type="button"
                      onClick={() => toggleExpanded(weapon.id)}
                      aria-expanded={isExpanded}
                      className="min-w-0 text-left flex flex-wrap items-center gap-1.5 focus:outline-none"
                    >
                      <span className="text-sm font-bold text-[#18181B]">{weapon.name}</span>
                      <span className="border border-[#18181B] bg-[#F5F3EE] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase text-[#18181B]">
                        {categoryLabel}
                      </span>
                      {weapon.is_unique && (
                        <span className="border border-[#18181B] bg-[#F59E0B] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase text-[#18181B]">
                          {ui.uniqueBadge}
                        </span>
                      )}
                      {!weapon.stats_verified && (
                        <span className="border border-[#18181B]/40 bg-[#EBE8E0] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase text-[#52525B]">
                          {ui.unverifiedBadge}
                        </span>
                      )}
                    </button>

                    {/* Desktop Numeric Stats */}
                    <span className="hidden lg:block font-mono-num text-xs font-bold text-right text-[#18181B]">
                      {formatWeaponStat(weapon.damage, 1, ui.notApplicable)}
                    </span>
                    <span className="hidden lg:block font-mono-num text-xs font-bold text-right text-[#18181B]">
                      {formatWeaponStat(weapon.accuracy, 1, ui.notApplicable)}
                    </span>
                    <span className="hidden lg:block font-mono-num text-xs font-bold text-right text-[#18181B]">
                      {formatWeaponStat(weapon.handling, 1, ui.notApplicable)}
                    </span>
                    <span className="hidden lg:block font-mono-num text-xs font-bold text-right text-[#18181B]">
                      {formatWeaponStat(weapon.range, 1, ui.notApplicable)}
                    </span>
                    <span className="hidden lg:block font-mono-num text-xs font-bold text-right text-[#18181B]">
                      {formatWeaponStat(weapon.mag_size, 0, ui.notApplicable)}
                    </span>
                    <span className="hidden lg:block font-mono-num text-xs font-bold text-right text-[#18181B]">
                      {formatCurrency(weapon.base_price_usd, ui.notApplicable)}
                    </span>

                    {/* Mobile Compact Numeric Strip */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono-num text-[11px] text-[#18181B] lg:hidden">
                      <span>
                        <span className="text-[#52525B]">{cols.damage}</span>{" "}
                        <strong>{formatWeaponStat(weapon.damage, 1, ui.notApplicable)}</strong>
                      </span>
                      <span>
                        <span className="text-[#52525B]">{cols.accuracy}</span>{" "}
                        <strong>{formatWeaponStat(weapon.accuracy, 1, ui.notApplicable)}</strong>
                      </span>
                      <span>
                        <span className="text-[#52525B]">{cols.handling}</span>{" "}
                        <strong>{formatWeaponStat(weapon.handling, 1, ui.notApplicable)}</strong>
                      </span>
                      <span>
                        <span className="text-[#52525B]">{cols.range}</span>{" "}
                        <strong>{formatWeaponStat(weapon.range, 1, ui.notApplicable)}</strong>
                      </span>
                      <span>
                        <span className="text-[#52525B]">{cols.magSize}</span>{" "}
                        <strong>{formatWeaponStat(weapon.mag_size, 0, ui.notApplicable)}</strong>
                      </span>
                      <span>
                        <span className="text-[#52525B]">{cols.price}</span>{" "}
                        <strong>{formatCurrency(weapon.base_price_usd, ui.notApplicable)}</strong>
                      </span>
                    </div>

                    {/* Compare + Expand Controls */}
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        aria-pressed={isCompared}
                        disabled={isCompareDisabled}
                        title={isCompareDisabled ? ui.compareLimitTooltip : undefined}
                        onClick={() => handleToggleCompare(weapon.id)}
                        className={cn(
                          "inline-flex items-center gap-1 border px-2 py-1 font-mono-num text-[10px] font-bold uppercase transition-colors",
                          isCompared
                            ? "border-[#18181B] bg-[#14B8A6] text-[#18181B]"
                            : isCompareDisabled
                              ? "cursor-not-allowed border-[#18181B]/40 bg-[#EBE8E0] text-[#52525B]"
                              : "border-[#18181B] bg-[#F5F3EE] text-[#18181B] hover:bg-[#18181B] hover:text-[#F5F3EE]",
                        )}
                      >
                        {isCompared && <Check className="h-3 w-3 stroke-[3]" />}
                        <span>{isCompared ? ui.comparingBadge : ui.compareAction}</span>
                      </button>

                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        aria-label={weapon.name}
                        onClick={() => toggleExpanded(weapon.id)}
                        className="inline-flex items-center justify-center border border-[#18181B] bg-[#F5F3EE] p-1 text-[#18181B] hover:bg-[#18181B] hover:text-[#F5F3EE] transition-colors"
                      >
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Expanded Drawer: Stat Bars + Acquisition + 7-Slot Matrix */}
                  {isExpanded && (
                    <div className="border-t-[1.5px] border-[#18181B] bg-[#F5F3EE] px-4 py-4 grid grid-cols-1 gap-5 lg:grid-cols-2">
                      {/* Left: Stat Bars (0-10 Scale) */}
                      <div className="space-y-3 border border-[#18181B] bg-[#FFFFFF] p-3.5">
                        <div className="flex items-center justify-between gap-2 border-b border-[#18181B]/20 pb-2">
                          <span className="font-mono-num text-[11px] font-black uppercase text-[#18181B]">
                            {ui.statBarsTitle}
                          </span>
                          <span
                            className={cn(
                              "border border-[#18181B] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase",
                              weapon.stats_verified
                                ? "bg-[#14B8A6] text-[#18181B]"
                                : "bg-[#EBE8E0] text-[#52525B]",
                            )}
                          >
                            {weapon.stats_verified ? ui.verifiedStatsBadge : ui.pendingStatsBadge}
                          </span>
                        </div>

                        <div className="space-y-2.5">
                          {(
                            [
                              { label: ui.statLabels.damage, value: weapon.damage },
                              { label: ui.statLabels.accuracy, value: weapon.accuracy },
                              { label: ui.statLabels.handling, value: weapon.handling },
                              { label: ui.statLabels.range, value: weapon.range },
                            ] as const
                          ).map(({ label, value }) => {
                            const pct = value !== null ? Math.max(0, Math.min(100, value * 10)) : 0;
                            return (
                              <div key={label} className="space-y-1">
                                <div className="flex items-center justify-between font-mono-num text-xs">
                                  <span className="font-bold uppercase text-[#52525B]">
                                    {label}
                                  </span>
                                  <span className="font-black text-[#18181B]">
                                    {formatWeaponStat(value, 1, ui.notApplicable)}
                                  </span>
                                </div>
                                <div className="h-2 w-full border border-[#18181B] bg-[#F5F3EE]">
                                  {value !== null && (
                                    <div
                                      className="h-full border-r-2 border-[#18181B] bg-[#14B8A6]"
                                      style={{ width: `${pct}%` }}
                                    />
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        <div className="grid grid-cols-2 gap-2 border-t border-[#18181B]/20 pt-2.5 font-mono-num text-xs">
                          <div className="border border-[#18181B]/30 bg-[#F5F3EE] px-2.5 py-1.5">
                            <div className="text-[10px] font-bold uppercase text-[#52525B]">
                              {ui.statLabels.mag_size}
                            </div>
                            <div className="font-black text-[#18181B]">
                              {formatWeaponStat(weapon.mag_size, 0, ui.notApplicable)}
                            </div>
                          </div>
                          <div className="border border-[#18181B]/30 bg-[#F5F3EE] px-2.5 py-1.5">
                            <div className="text-[10px] font-bold uppercase text-[#52525B]">
                              {ui.statLabels.base_price_usd}
                            </div>
                            <div className="font-black text-[#18181B]">
                              {formatCurrency(weapon.base_price_usd, ui.notApplicable)}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Right: Acquisition, Base Variant & Modification Slots */}
                      <div className="space-y-3 border border-[#18181B] bg-[#FFFFFF] p-3.5">
                        <div className="space-y-2 border-b border-[#18181B]/20 pb-2.5 text-xs">
                          {weapon.is_unique && (
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono-num text-[10px] font-bold uppercase text-[#52525B]">
                                {ui.baseWeaponLabel}
                              </span>
                              <span className="font-bold text-[#18181B]">
                                {weapon.base_weapon}
                              </span>
                            </div>
                          )}
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-mono-num text-[10px] font-bold uppercase text-[#52525B]">
                                {ui.howToGetLabel}
                              </div>
                              <div className="mt-0.5 text-xs font-medium text-[#18181B]">
                                {localizeWeaponHowToGet(weapon.how_to_get, locale)}
                              </div>
                            </div>
                            <a
                              href={weaponRouteIndex.getDetailHref(weapon.id, locale)}
                              onClick={(e) => e.stopPropagation()}
                              className="shrink-0 inline-flex items-center border border-[#18181B] bg-[#F5F3EE] px-2.5 py-1 font-mono-num text-[10px] font-bold uppercase text-[#18181B] hover:bg-[#18181B] hover:text-[#F5F3EE] transition-colors"
                            >
                              {ui.detailsLink}
                            </a>
                          </div>
                        </div>

                        <div className="space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 font-mono-num text-[11px] font-black uppercase text-[#18181B]">
                              <Wrench className="h-3.5 w-3.5 text-[#FF3B7F]" />
                              <span>{ui.modificationsTitle}</span>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={cn(
                                  "border border-[#18181B] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase text-[#18181B]",
                                  weapon.modifications.slot_status === "modifiable"
                                    ? "bg-[#14B8A6]"
                                    : weapon.modifications.slot_status === "unique_preset"
                                      ? "bg-[#F59E0B]"
                                      : "bg-[#EBE8E0] text-[#52525B]",
                                )}
                              >
                                {ui.slotStatuses[weapon.modifications.slot_status]}
                              </span>

                              {weapon.modifications.total_slots !== null &&
                                weapon.category_en !== "Melee" &&
                                weapon.category_en !== "Explosives" && (
                                  <span className="border border-[#18181B] bg-[#F5F3EE] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase text-[#18181B]">
                                    {formatMessage(ui.slotsCountLabel, {
                                      count: weapon.modifications.total_slots,
                                    })}
                                  </span>
                                )}
                            </div>
                          </div>

                          {weapon.category_en === "Melee" ||
                            weapon.category_en === "Explosives" ? (
                            <div className="border border-[#18181B]/30 bg-[#F5F3EE] px-3 py-2 text-xs font-medium text-[#52525B]">
                              {ui.notCustomizableEquipment}
                            </div>
                          ) : (
                            <>
                              <p className="text-xs text-[#52525B]">{modSummary}</p>

                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                                {WEAPON_MOD_SLOT_ORDER.map((slotKey) => {
                                  const slotCfg = weapon.modifications.slots[slotKey];
                                  const state = slotCfg.available;
                                  const isPreset =
                                    state === true &&
                                    weapon.modifications.slot_status === "unique_preset";
                                  const stateLabel =
                                    state === null
                                      ? ui.slotStates.pending
                                      : state
                                        ? isPreset
                                          ? ui.slotStates.preset
                                          : ui.slotStates.available
                                        : ui.slotStates.unavailable;

                                  return (
                                    <div
                                      key={slotKey}
                                      className={cn(
                                        "border px-2 py-1.5 font-mono-num",
                                        state === true
                                          ? isPreset
                                            ? "border-[#18181B] bg-[#F59E0B]/20 text-[#18181B]"
                                            : "border-[#18181B] bg-[#14B8A6]/20 text-[#18181B]"
                                          : state === null
                                            ? "border-dashed border-[#18181B]/50 bg-[#F5F3EE] text-[#52525B]"
                                            : "border-[#18181B]/25 bg-[#F5F3EE]/60 text-[#52525B]",
                                      )}
                                    >
                                      <div className="text-[10px] font-bold uppercase">
                                        {ui.slots[slotKey]}
                                      </div>
                                      <div className="text-[10px]">{stateLabel}</div>
                                    </div>
                                  );
                                })}
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Sticky Bottom Compare Bar */}
      {compareWeapons.length > 0 && (
        <div
          role="region"
          aria-label={formatMessage(ui.compareBarButton, { count: compareWeapons.length })}
          className="fixed inset-x-0 bottom-0 z-40 border-t-[1.5px] border-[#18181B] bg-[#EBE8E0] px-4 py-2.5"
        >
          <div className="mx-auto flex max-w-6xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              {compareWeapons.map((cw) => (
                <span
                  key={cw.id}
                  className="inline-flex items-center gap-1 border border-[#18181B] bg-[#FFFFFF] px-2 py-1 font-mono-num text-[11px] font-bold text-[#18181B]"
                >
                  <span className="truncate max-w-[160px]">{cw.name}</span>
                  <button
                    type="button"
                    onClick={() => handleToggleCompare(cw.id)}
                    aria-label={`${ui.compareRemove} ${cw.name}`}
                    className="text-[#52525B] hover:text-[#FF3B7F]"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleClearCompare}
                className="border-[1.5px] border-[#18181B] bg-[#FFFFFF] px-3 py-1.5 font-mono-num text-xs font-bold uppercase text-[#18181B] hover:bg-[#FF3B7F] hover:text-[#FFFFFF] transition-colors"
              >
                {ui.compareClearShort}
              </button>
              <button
                type="button"
                onClick={() => setIsCompareModalOpen(true)}
                className="inline-flex items-center gap-1.5 border-[1.5px] border-[#18181B] bg-[#14B8A6] px-3.5 py-1.5 font-mono-num text-xs font-black uppercase text-[#18181B] hover:bg-[#18181B] hover:text-[#F5F3EE] transition-colors"
              >
                <GitCompareArrows className="h-3.5 w-3.5" />
                <span>{formatMessage(ui.compareBarButton, { count: compareWeapons.length })}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Comparison Modal Overlay */}
      {isCompareModalOpen && compareWeapons.length > 0 && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="weapon-compare-modal-title"
          onClick={() => setIsCompareModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/70 p-4"
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="editorial-panel w-full max-w-5xl max-h-[85vh] flex flex-col overflow-hidden bg-[#FFFFFF]"
          >
            <div className="flex items-center justify-between border-b-[1.5px] border-[#18181B] bg-[#EBE8E0] px-4 py-3">
              <div className="flex items-center gap-2 font-mono-num text-xs font-black uppercase text-[#18181B]">
                <GitCompareArrows className="h-4 w-4 text-[#FF3B7F]" />
                <h2 id="weapon-compare-modal-title">
                  {formatMessage(ui.compareTitle, { count: compareWeapons.length })}
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleClearCompare}
                  className="border border-[#18181B] bg-[#FFFFFF] px-2.5 py-1 font-mono-num text-[11px] font-bold uppercase text-[#18181B] hover:bg-[#FF3B7F] hover:text-[#FFFFFF] transition-colors"
                >
                  {ui.compareClear}
                </button>
                <button
                  type="button"
                  onClick={() => setIsCompareModalOpen(false)}
                  aria-label={ui.compareClose}
                  className="border border-[#18181B] bg-[#18181B] px-2.5 py-1 font-mono-num text-[11px] font-bold uppercase text-[#F5F3EE] hover:bg-[#FF3B7F] transition-colors"
                >
                  {ui.compareClose}
                </button>
              </div>
            </div>

            <div className="overflow-y-auto">{renderComparisonTable()}</div>
          </div>
        </div>
      )}
    </div>
  );
}
