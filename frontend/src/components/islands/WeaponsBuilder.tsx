import { useMemo, useRef, useState } from "react";
import {
  ArrowUpDown,
  Check,
  RotateCcw,
  Search,
  SlidersHorizontal,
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
import { cn } from "@/lib/utils";
import type {
  AttachmentSlot,
  Weapon,
  WeaponAttachment,
  WeaponCategory,
} from "@/types/data";

interface WeaponsBuilderProps {
  weapons: Weapon[];
  locale: Locale;
}

type WeaponSortField =
  | "base_price"
  | "dps"
  | "damage"
  | "accuracy"
  | "range_stat";

const CATEGORY_ORDER: readonly ("all" | WeaponCategory)[] = [
  "all",
  "pistol",
  "smg",
  "rifle",
  "shotgun",
  "sniper",
  "heavy",
  "melee",
  "throwable",
];

const SLOT_ORDER: readonly AttachmentSlot[] = [
  "muzzle",
  "optic",
  "magazine",
  "grip",
  "flashlight",
  "finish",
];

const SORT_FIELDS: readonly WeaponSortField[] = [
  "base_price",
  "dps",
  "damage",
  "accuracy",
  "range_stat",
];

type EquippedByWeapon = Record<string, Partial<Record<AttachmentSlot, WeaponAttachment>>>;

function formatDeltaBadge(delta: number): string {
  return delta > 0 ? `+${delta}` : `${delta}`;
}

export default function WeaponsBuilder({ weapons, locale }: WeaponsBuilderProps) {
  const t = getTranslations(locale);
  const ui = t.modules.weapons.ui;
  const cols = t.modules.weapons.columns;

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<"all" | WeaponCategory>("all");
  const [sortBy, setSortBy] = useState<WeaponSortField>("base_price");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [selectedSlug, setSelectedSlug] = useState<string>(weapons[0]?.slug ?? "");
  const [equippedByWeapon, setEquippedByWeapon] = useState<EquippedByWeapon>({});

  const configuratorRef = useRef<HTMLElement | null>(null);

  const filteredWeapons = useMemo(() => {
    const query = search.trim().toLowerCase();
    return weapons
      .filter((weapon) => {
        if (category !== "all" && weapon.category !== category) {
          return false;
        }
        if (!query) {
          return true;
        }
        const name = pickLocalized(locale, weapon.name_en, weapon.name_pl).toLowerCase();
        const ammo = (weapon.ammo_type ?? "").toLowerCase();
        return (
          name.includes(query) ||
          weapon.name_en.toLowerCase().includes(query) ||
          weapon.name_pl.toLowerCase().includes(query) ||
          ammo.includes(query)
        );
      })
      .sort((a, b) => compareNullableNumbers(a[sortBy], b[sortBy], sortDir));
  }, [weapons, search, category, sortBy, sortDir, locale]);

  const selectedWeapon = useMemo(
    () => weapons.find((w) => w.slug === selectedSlug) ?? filteredWeapons[0] ?? null,
    [weapons, selectedSlug, filteredWeapons],
  );

  const activeEquippedMap = useMemo(() => {
    if (!selectedWeapon) {
      return {};
    }
    return equippedByWeapon[selectedWeapon.slug] ?? {};
  }, [selectedWeapon, equippedByWeapon]);

  const attachmentsBySlot = useMemo(() => {
    const grouped: Partial<Record<AttachmentSlot, WeaponAttachment[]>> = {};
    if (!selectedWeapon) {
      return grouped;
    }
    for (const attachment of selectedWeapon.attachments) {
      const list = grouped[attachment.slot] ?? [];
      list.push(attachment);
      grouped[attachment.slot] = list;
    }
    return grouped;
  }, [selectedWeapon]);

  const loadoutSummary = useMemo(() => {
    const equippedList = Object.values(activeEquippedMap).filter(
      (item): item is WeaponAttachment => Boolean(item),
    );
    const attachmentsCost = equippedList.reduce(
      (sum, item) => sum + item.effective_price,
      0,
    );
    const damageDelta = equippedList.reduce((sum, item) => sum + item.damage_delta, 0);
    const accuracyDelta = equippedList.reduce((sum, item) => sum + item.accuracy_delta, 0);
    const rangeDelta = equippedList.reduce((sum, item) => sum + item.range_delta, 0);
    const magSizeDelta = equippedList.reduce((sum, item) => sum + item.mag_size_delta, 0);

    const basePrice = selectedWeapon?.base_price ?? 0;
    const clampStat = (val: number) => Math.max(0, Math.min(100, val));

    return {
      equippedCount: equippedList.length,
      basePrice,
      attachmentsCost,
      totalCost: basePrice + attachmentsCost,
      damageDelta,
      accuracyDelta,
      rangeDelta,
      magSizeDelta,
      modifiedDamage: selectedWeapon ? clampStat(selectedWeapon.damage + damageDelta) : 0,
      modifiedAccuracy: selectedWeapon
        ? clampStat(selectedWeapon.accuracy + accuracyDelta)
        : 0,
      modifiedRange: selectedWeapon
        ? clampStat(selectedWeapon.range_stat + rangeDelta)
        : 0,
      modifiedMagSize:
        selectedWeapon && selectedWeapon.mag_size !== null
          ? Math.max(0, selectedWeapon.mag_size + magSizeDelta)
          : null,
    };
  }, [activeEquippedMap, selectedWeapon]);

  function handleSelectWeapon(slug: string, scrollOnMobile = false) {
    setSelectedSlug(slug);
    if (scrollOnMobile && typeof window !== "undefined" && window.innerWidth < 1024) {
      configuratorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function handleToggleAttachment(weaponSlug: string, attachment: WeaponAttachment) {
    setEquippedByWeapon((prev) => {
      const currentForWeapon = prev[weaponSlug] ?? {};
      const existingInSlot = currentForWeapon[attachment.slot];
      const nextForWeapon = { ...currentForWeapon };

      if (existingInSlot?.slug === attachment.slug) {
        delete nextForWeapon[attachment.slot];
      } else {
        nextForWeapon[attachment.slot] = attachment;
      }

      return {
        ...prev,
        [weaponSlug]: nextForWeapon,
      };
    });
  }

  function handleResetLoadout(weaponSlug: string) {
    setEquippedByWeapon((prev) => {
      const next = { ...prev };
      delete next[weaponSlug];
      return next;
    });
  }

  function handleSortChange(field: WeaponSortField) {
    if (sortBy === field) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortDir(field === "base_price" ? "asc" : "desc");
    }
  }

  function resetFilters() {
    setSearch("");
    setCategory("all");
    setSortBy("base_price");
    setSortDir("asc");
  }

  const statRows = selectedWeapon
    ? [
        {
          key: "damage",
          label: ui.statLabels.damage,
          base: selectedWeapon.damage,
          modified: loadoutSummary.modifiedDamage,
          delta: loadoutSummary.damageDelta,
          max: 100,
        },
        {
          key: "accuracy",
          label: ui.statLabels.accuracy,
          base: selectedWeapon.accuracy,
          modified: loadoutSummary.modifiedAccuracy,
          delta: loadoutSummary.accuracyDelta,
          max: 100,
        },
        {
          key: "range_stat",
          label: ui.statLabels.range_stat,
          base: selectedWeapon.range_stat,
          modified: loadoutSummary.modifiedRange,
          delta: loadoutSummary.rangeDelta,
          max: 100,
        },
      ]
    : [];

  if (weapons.length === 0) {
    return (
      <div className="editorial-panel p-6 sm:p-8 space-y-2">
        <div className="inline-block border border-[#18181B] bg-[#F59E0B] px-2.5 py-0.5 font-mono-num text-[11px] font-bold uppercase text-[#18181B]">
          {t.hub.verifyingBadge}
        </div>
        <h2 className="text-lg font-black uppercase tracking-tight text-[#18181B]">
          {t.modules.weapons.emptyNoticeTitle}
        </h2>
        <p className="text-sm text-[#52525B] max-w-2xl">
          {t.modules.weapons.emptyNoticeBody}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="editorial-panel p-4 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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

          <div className="flex items-center gap-2 shrink-0">
            <label
              htmlFor="weapon-sort"
              className="font-mono-num text-[11px] font-bold uppercase text-[#52525B]"
            >
              {ui.sortBy}:
            </label>
            <select
              id="weapon-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as WeaponSortField)}
              className="border-[1.5px] border-[#18181B] bg-[#FFFFFF] px-2.5 py-2 font-mono-num text-xs font-bold uppercase text-[#18181B] focus:outline-none"
            >
              {SORT_FIELDS.map((field) => (
                <option key={field} value={field}>
                  {field === "base_price" && cols.price}
                  {field === "dps" && cols.dps}
                  {field === "damage" && cols.damage}
                  {field === "accuracy" && cols.accuracy}
                  {field === "range_stat" && cols.range}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setSortDir((prev) => (prev === "asc" ? "desc" : "asc"))}
              className="inline-flex items-center gap-1.5 border-[1.5px] border-[#18181B] bg-[#EBE8E0] px-2.5 py-2 font-mono-num text-xs font-bold uppercase text-[#18181B] hover:bg-[#18181B] hover:text-[#F5F3EE] transition-colors"
              aria-label={sortDir === "asc" ? ui.sortAsc : ui.sortDesc}
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
              <span>{sortDir === "asc" ? ui.sortAsc : ui.sortDesc}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={cols.category}>
          {CATEGORY_ORDER.map((cat) => {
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
              shown: filteredWeapons.length,
              total: weapons.length,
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

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-7 editorial-panel overflow-hidden">
          {filteredWeapons.length === 0 ? (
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
              {/* Desktop scannable table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b-[1.5px] border-[#18181B] bg-[#EBE8E0] font-mono-num text-[11px] uppercase tracking-wider text-[#18181B]">
                      <th className="px-3 py-2.5">{cols.name}</th>
                      <th className="px-2.5 py-2.5">{cols.category}</th>
                      <th className="px-2.5 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleSortChange("dps")}
                          className="inline-flex items-center gap-1 hover:text-[#FF3B7F]"
                        >
                          {cols.dps}
                        </button>
                      </th>
                      <th className="px-2.5 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleSortChange("damage")}
                          className="inline-flex items-center gap-1 hover:text-[#FF3B7F]"
                        >
                          {ui.statLabels.damage}
                        </button>
                      </th>
                      <th className="px-2.5 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleSortChange("base_price")}
                          className="inline-flex items-center gap-1 hover:text-[#FF3B7F]"
                        >
                          {cols.price}
                        </button>
                      </th>
                      <th className="px-2.5 py-2.5 text-right">{cols.attachments}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredWeapons.map((weapon) => {
                      const isSelected = selectedWeapon?.slug === weapon.slug;
                      const weaponEquippedCount = Object.keys(
                        equippedByWeapon[weapon.slug] ?? {},
                      ).length;

                      return (
                        <tr
                          key={weapon.slug}
                          onClick={() => handleSelectWeapon(weapon.slug)}
                          className={cn(
                            "cursor-pointer border-b border-[#18181B]/20 last:border-b-0 transition-colors",
                            isSelected ? "bg-[#EBE8E0]" : "bg-[#FFFFFF] hover:bg-[#F5F3EE]",
                          )}
                        >
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-2">
                              {isSelected && (
                                <span
                                  className="inline-block h-2.5 w-1.5 bg-[#FF3B7F] shrink-0"
                                  aria-hidden="true"
                                />
                              )}
                              <div className="min-w-0">
                                <div className="font-bold text-[#18181B] leading-snug">
                                  {pickLocalized(locale, weapon.name_en, weapon.name_pl)}
                                </div>
                                <div className="font-mono-num text-[11px] text-[#52525B]">
                                  {weapon.ammo_type ?? t.common.none}
                                  {weapon.reload_time_sec !== null &&
                                    ` · ${weapon.reload_time_sec.toFixed(1)}${t.common.secUnit}`}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-2.5 py-2.5">
                            <span className="border border-[#18181B] bg-[#F5F3EE] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase">
                              {ui.categories[weapon.category]}
                            </span>
                          </td>
                          <td className="px-2.5 py-2.5 text-right font-mono-num">
                            {weapon.dps !== null ? weapon.dps.toFixed(1) : t.common.none}
                          </td>
                          <td className="px-2.5 py-2.5 text-right font-mono-num">
                            {weapon.damage}
                          </td>
                          <td className="px-2.5 py-2.5 text-right font-mono-num font-bold">
                            {formatCurrency(weapon.base_price)}
                          </td>
                          <td className="px-2.5 py-2.5 text-right font-mono-num">
                            <span
                              className={cn(
                                "inline-block border border-[#18181B] px-1.5 py-0.5 text-[11px] font-bold",
                                weaponEquippedCount > 0
                                  ? "bg-[#14B8A6] text-[#18181B]"
                                  : "bg-[#FFFFFF] text-[#52525B]",
                              )}
                            >
                              {weaponEquippedCount}/{weapon.attachments.length}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile compact stacked rows (375px safe) */}
              <div className="md:hidden divide-y divide-[#18181B]/25">
                {filteredWeapons.map((weapon) => {
                  const isSelected = selectedWeapon?.slug === weapon.slug;
                  const weaponEquippedCount = Object.keys(
                    equippedByWeapon[weapon.slug] ?? {},
                  ).length;

                  return (
                    <div
                      key={weapon.slug}
                      className={cn(
                        "p-3.5 space-y-2.5",
                        isSelected ? "bg-[#EBE8E0]" : "bg-[#FFFFFF]",
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="border border-[#18181B] bg-[#F5F3EE] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase">
                              {ui.categories[weapon.category]}
                            </span>
                            {isSelected && (
                              <span className="border border-[#18181B] bg-[#FF3B7F] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase text-[#FFFFFF]">
                                {ui.selectedBadge}
                              </span>
                            )}
                          </div>
                          <h3 className="mt-1 font-bold text-sm text-[#18181B]">
                            {pickLocalized(locale, weapon.name_en, weapon.name_pl)}
                          </h3>
                        </div>

                        <div className="text-right font-mono-num shrink-0">
                          <div className="text-sm font-black text-[#18181B]">
                            {formatCurrency(weapon.base_price)}
                          </div>
                          <div className="text-[11px] text-[#52525B]">
                            {cols.dps}: {weapon.dps !== null ? weapon.dps.toFixed(1) : t.common.none}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <div className="font-mono-num text-[11px] text-[#52525B] flex flex-wrap gap-2">
                          <span>{ui.statLabels.damage}: {weapon.damage}</span>
                          <span>{ui.statLabels.accuracy}: {weapon.accuracy}</span>
                          <span>{ui.statLabels.range_stat}: {weapon.range_stat}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSelectWeapon(weapon.slug, true)}
                          className="border border-[#18181B] bg-[#18181B] px-2.5 py-1 font-mono-num text-[11px] font-bold uppercase text-[#F5F3EE] shrink-0"
                        >
                          {ui.configure} ({weaponEquippedCount}/{weapon.attachments.length})
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Interactive Loadout Configurator Panel */}
        <aside
          ref={configuratorRef}
          aria-label={ui.loadoutTitle}
          className="lg:col-span-5 editorial-panel p-4 sm:p-5 lg:sticky lg:top-6 space-y-4"
        >
          {!selectedWeapon ? (
            <p className="text-sm text-[#52525B]">{ui.selectPrompt}</p>
          ) : (
            <>
              <div className="flex items-start justify-between gap-3 border-b-[1.5px] border-[#18181B] pb-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-mono-num text-[10px] font-bold uppercase tracking-widest text-[#FF3B7F]">
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    <span>{ui.loadoutTitle}</span>
                  </div>
                  <h2 className="mt-1 text-lg font-black uppercase tracking-tight text-[#18181B]">
                    {pickLocalized(locale, selectedWeapon.name_en, selectedWeapon.name_pl)}
                  </h2>
                  <p className="font-mono-num text-[11px] text-[#52525B]">
                    {ui.categories[selectedWeapon.category]}
                    {selectedWeapon.ammo_type ? ` · ${selectedWeapon.ammo_type}` : ""}
                  </p>
                </div>

                {loadoutSummary.equippedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => handleResetLoadout(selectedWeapon.slug)}
                    className="inline-flex items-center gap-1 border border-[#18181B] bg-[#F5F3EE] px-2.5 py-1 font-mono-num text-[11px] font-bold uppercase hover:bg-[#EBE8E0] shrink-0"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>{ui.resetLoadout}</span>
                  </button>
                )}
              </div>

              {/* Cost Breakdown */}
              <div className="border-[1.5px] border-[#18181B] bg-[#EBE8E0] p-3 space-y-2">
                <div className="flex items-center justify-between font-mono-num text-xs">
                  <span className="text-[#52525B] uppercase">{ui.baseCost}</span>
                  <span className="font-bold">{formatCurrency(loadoutSummary.basePrice)}</span>
                </div>
                <div className="flex items-center justify-between font-mono-num text-xs">
                  <span className="text-[#52525B] uppercase">
                    {ui.attachmentsCost} ({formatMessage(ui.equippedCount, { count: loadoutSummary.equippedCount })})
                  </span>
                  <span className="font-bold">
                    {formatCurrency(loadoutSummary.attachmentsCost)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t-[1.5px] border-[#18181B] pt-2 font-mono-num">
                  <span className="text-xs font-black uppercase">{ui.totalCost}</span>
                  <span className="text-lg font-black text-[#FF3B7F]">
                    {formatCurrency(loadoutSummary.totalCost)}
                  </span>
                </div>
              </div>

              {/* Modified Stats */}
              <div className="space-y-2.5">
                <div className="font-mono-num text-[11px] font-bold uppercase tracking-wider text-[#52525B]">
                  {ui.modifiedStats}
                </div>

                {statRows.map((stat) => (
                  <div key={stat.key} className="space-y-1">
                    <div className="flex items-center justify-between font-mono-num text-xs">
                      <span className="font-bold">{stat.label}</span>
                      <div className="flex items-center gap-2">
                        {stat.delta !== 0 && (
                          <span
                            className={cn(
                              "border border-[#18181B] px-1.5 py-0.5 text-[10px] font-bold",
                              stat.delta > 0
                                ? "bg-[#14B8A6] text-[#18181B]"
                                : "bg-[#FF3B7F] text-[#FFFFFF]",
                            )}
                          >
                            {formatDeltaBadge(stat.delta)}
                          </span>
                        )}
                        <span className="font-black">
                          {stat.modified}
                          <span className="text-[#52525B] font-normal">/{stat.max}</span>
                        </span>
                      </div>
                    </div>
                    <div className="h-2 w-full border border-[#18181B] bg-[#F5F3EE]">
                      <div
                        className="h-full bg-[#18181B] transition-all"
                        style={{ width: `${stat.modified}%` }}
                      />
                    </div>
                  </div>
                ))}

                {loadoutSummary.modifiedMagSize !== null && (
                  <div className="flex items-center justify-between border border-[#18181B] bg-[#F5F3EE] px-3 py-1.5 font-mono-num text-xs">
                    <span className="font-bold uppercase">{ui.magSize}</span>
                    <div className="flex items-center gap-2">
                      {loadoutSummary.magSizeDelta !== 0 && (
                        <span
                          className={cn(
                            "border border-[#18181B] px-1.5 py-0.5 text-[10px] font-bold",
                            loadoutSummary.magSizeDelta > 0
                              ? "bg-[#14B8A6] text-[#18181B]"
                              : "bg-[#FF3B7F] text-[#FFFFFF]",
                          )}
                        >
                          {formatDeltaBadge(loadoutSummary.magSizeDelta)}
                        </span>
                      )}
                      <span className="font-black">{loadoutSummary.modifiedMagSize}</span>
                    </div>
                  </div>
                )}

                {selectedWeapon.unlock_requirement_en && (
                  <div className="border-l-[3px] border-[#F59E0B] bg-[#F5F3EE] px-3 py-1.5 text-xs">
                    <span className="font-mono-num font-bold uppercase text-[#18181B]">
                      {ui.unlockReq}:{" "}
                    </span>
                    <span className="text-[#52525B]">
                      {pickLocalized(
                        locale,
                        selectedWeapon.unlock_requirement_en,
                        selectedWeapon.unlock_requirement_pl,
                      )}
                    </span>
                  </div>
                )}
              </div>

              {/* Attachment Slots */}
              <div className="space-y-3 border-t-[1.5px] border-[#18181B] pt-3">
                {selectedWeapon.attachments.length === 0 ? (
                  <p className="text-xs text-[#52525B]">{ui.noAttachments}</p>
                ) : (
                  <>
                    <p className="text-[11px] text-[#52525B]">{ui.slotLimitNote}</p>
                    {SLOT_ORDER.map((slot) => {
                      const options = attachmentsBySlot[slot];
                      if (!options || options.length === 0) {
                        return null;
                      }
                      const equipped = activeEquippedMap[slot];

                      return (
                        <div key={slot} className="space-y-1.5">
                          <div className="font-mono-num text-[11px] font-bold uppercase tracking-wider text-[#18181B]">
                            {ui.slots[slot]}
                          </div>
                          <div className="space-y-1.5">
                            {options.map((att) => {
                              const isEquipped = equipped?.slug === att.slug;
                              const deltas = [
                                att.damage_delta !== 0
                                  ? `${ui.statLabels.damage} ${formatDeltaBadge(att.damage_delta)}`
                                  : null,
                                att.accuracy_delta !== 0
                                  ? `${ui.statLabels.accuracy} ${formatDeltaBadge(att.accuracy_delta)}`
                                  : null,
                                att.range_delta !== 0
                                  ? `${ui.statLabels.range_stat} ${formatDeltaBadge(att.range_delta)}`
                                  : null,
                                att.mag_size_delta !== 0
                                  ? `${ui.statLabels.mag_size} ${formatDeltaBadge(att.mag_size_delta)}`
                                  : null,
                              ].filter((item): item is string => item !== null);

                              return (
                                <button
                                  key={att.slug}
                                  type="button"
                                  aria-pressed={isEquipped}
                                  onClick={() =>
                                    handleToggleAttachment(selectedWeapon.slug, att)
                                  }
                                  className={cn(
                                    "w-full border-[1.5px] border-[#18181B] p-2.5 text-left transition-colors",
                                    isEquipped
                                      ? "bg-[#18181B] text-[#F5F3EE]"
                                      : "bg-[#FFFFFF] text-[#18181B] hover:bg-[#F5F3EE]",
                                  )}
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="flex items-center gap-2 min-w-0">
                                      <span
                                        className={cn(
                                          "flex h-4 w-4 shrink-0 items-center justify-center border",
                                          isEquipped
                                            ? "border-[#14B8A6] bg-[#14B8A6] text-[#18181B]"
                                            : "border-[#18181B] bg-[#F5F3EE]",
                                        )}
                                      >
                                        {isEquipped && <Check className="h-3 w-3 stroke-[3]" />}
                                      </span>
                                      <span className="text-xs font-bold leading-snug">
                                        {pickLocalized(locale, att.name_en, att.name_pl)}
                                      </span>
                                    </div>

                                    <div className="font-mono-num text-xs font-bold shrink-0 flex items-center gap-1.5">
                                      {att.price_override !== null &&
                                        att.price_override !== att.default_price && (
                                          <span
                                            className={cn(
                                              "text-[10px] line-through",
                                              isEquipped ? "text-[#A1A1AA]" : "text-[#52525B]",
                                            )}
                                          >
                                            {formatCurrency(att.default_price)}
                                          </span>
                                        )}
                                      <span
                                        className={cn(
                                          att.effective_price === 0 &&
                                            (isEquipped ? "text-[#14B8A6]" : "text-[#14B8A6]"),
                                        )}
                                      >
                                        {att.effective_price === 0
                                          ? ui.freeLabel
                                          : formatCurrency(att.effective_price)}
                                      </span>
                                    </div>
                                  </div>

                                  {deltas.length > 0 && (
                                    <div className="mt-1.5 pl-6 flex flex-wrap gap-1">
                                      {deltas.map((deltaText) => (
                                        <span
                                          key={deltaText}
                                          className={cn(
                                            "border px-1.5 py-0.5 font-mono-num text-[10px] font-bold",
                                            isEquipped
                                              ? "border-[#F5F3EE]/40 bg-[#27272A] text-[#F5F3EE]"
                                              : "border-[#18181B]/40 bg-[#EBE8E0] text-[#18181B]",
                                          )}
                                        >
                                          {deltaText}
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </>
                )}
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
