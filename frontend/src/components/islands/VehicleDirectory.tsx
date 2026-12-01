import { useMemo, useState } from "react";
import { ArrowUpDown, Search, X } from "lucide-react";

import {
  compareNullableNumbers,
  formatCurrency,
  formatMessage,
  getTranslations,
  type Locale,
} from "@/i18n/utils";
import { cn } from "@/lib/utils";
import type { Drivetrain, Vehicle, VehicleClass } from "@/types/data";

interface VehicleDirectoryProps {
  vehicles: Vehicle[];
  locale: Locale;
}

type VehicleSortField = "base_price" | "top_speed_mph" | "lap_time_sec";
type SpeedUnit = "mph" | "kmh";

const MPH_TO_KMH = 1.60934;

const VEHICLE_CLASSES: readonly VehicleClass[] = [
  "super",
  "sports",
  "muscle",
  "suv",
  "sedan",
  "motorcycle",
  "offroad",
  "boat",
  "aircraft",
  "utility",
];

const DRIVETRAINS: readonly Drivetrain[] = ["AWD", "RWD", "FWD"];

const SORT_FIELDS: readonly VehicleSortField[] = [
  "top_speed_mph",
  "base_price",
  "lap_time_sec",
];

function formatSpeed(topSpeedMph: number, unit: SpeedUnit): string {
  const value = unit === "kmh" ? topSpeedMph * MPH_TO_KMH : topSpeedMph;
  return value.toFixed(1);
}

export default function VehicleDirectory({
  vehicles,
  locale,
}: VehicleDirectoryProps) {
  const t = getTranslations(locale);
  const ui = t.modules.vehicles.ui;
  const cols = t.modules.vehicles.columns;

  const [search, setSearch] = useState("");
  const [vehicleClass, setVehicleClass] = useState<"all" | VehicleClass>("all");
  const [drivetrain, setDrivetrain] = useState<"all" | Drivetrain>("all");
  const [dealership, setDealership] = useState<"all" | string>("all");
  const [stealableOnly, setStealableOnly] = useState(false);
  const [speedUnit, setSpeedUnit] = useState<SpeedUnit>("mph");
  const [sortBy, setSortBy] = useState<VehicleSortField>("top_speed_mph");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const dealerships = useMemo(() => {
    const unique = new Set(vehicles.map((v) => v.dealership));
    return Array.from(unique).sort((a, b) => a.localeCompare(b));
  }, [vehicles]);

  const filteredVehicles = useMemo(() => {
    const query = search.trim().toLowerCase();
    return vehicles
      .filter((vehicle) => {
        if (vehicleClass !== "all" && vehicle.vehicle_class !== vehicleClass) {
          return false;
        }
        if (drivetrain !== "all" && vehicle.drivetrain !== drivetrain) {
          return false;
        }
        if (dealership !== "all" && vehicle.dealership !== dealership) {
          return false;
        }
        if (stealableOnly && !vehicle.is_stealable) {
          return false;
        }
        if (!query) {
          return true;
        }
        const fullName = `${vehicle.manufacturer} ${vehicle.model_name}`.toLowerCase();
        return (
          fullName.includes(query) ||
          vehicle.manufacturer.toLowerCase().includes(query) ||
          vehicle.model_name.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => compareNullableNumbers(a[sortBy], b[sortBy], sortDir));
  }, [
    vehicles,
    search,
    vehicleClass,
    drivetrain,
    dealership,
    stealableOnly,
    sortBy,
    sortDir,
  ]);

  const hasActiveFilters =
    search !== "" ||
    vehicleClass !== "all" ||
    drivetrain !== "all" ||
    dealership !== "all" ||
    stealableOnly;

  function resetFilters() {
    setSearch("");
    setVehicleClass("all");
    setDrivetrain("all");
    setDealership("all");
    setStealableOnly(false);
    setSortBy("top_speed_mph");
    setSortDir("desc");
  }

  function handleHeaderSort(field: VehicleSortField) {
    if (sortBy === field) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortDir(field === "top_speed_mph" ? "desc" : "asc");
    }
  }

  function formatDealership(value: string): string {
    return value === "street_only" ? t.common.streetOnly : value;
  }

  const speedUnitLabel = speedUnit === "kmh" ? t.common.kmhUnit : t.common.mphUnit;

  if (vehicles.length === 0) {
    return (
      <div className="editorial-panel p-6 sm:p-8 space-y-2">
        <div className="inline-block border border-[#18181B] bg-[#F59E0B] px-2.5 py-0.5 font-mono-num text-[11px] font-bold uppercase text-[#18181B]">
          {t.hub.verifyingBadge}
        </div>
        <h2 className="text-lg font-black uppercase tracking-tight text-[#18181B]">
          {t.modules.vehicles.emptyNoticeTitle}
        </h2>
        <p className="text-sm text-[#52525B] max-w-2xl">
          {t.modules.vehicles.emptyNoticeBody}
        </p>
      </div>
    );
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

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div
              role="group"
              aria-label={ui.unitLabel}
              className="flex items-center border-[1.5px] border-[#18181B] bg-[#F5F3EE]"
            >
              {(["mph", "kmh"] as const).map((unit) => (
                <button
                  key={unit}
                  type="button"
                  onClick={() => setSpeedUnit(unit)}
                  className={cn(
                    "font-mono-num px-2.5 py-1.5 text-xs font-bold uppercase transition-colors",
                    speedUnit === unit
                      ? "bg-[#FF3B7F] text-[#FFFFFF]"
                      : "text-[#18181B] hover:bg-[#EBE8E0]",
                  )}
                >
                  {unit === "mph" ? t.common.mphUnit : t.common.kmhUnit}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <label
                htmlFor="vehicle-sort"
                className="font-mono-num text-[11px] font-bold uppercase text-[#52525B]"
              >
                {ui.sortBy}:
              </label>
              <select
                id="vehicle-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as VehicleSortField)}
                className="border-[1.5px] border-[#18181B] bg-[#FFFFFF] px-2.5 py-1.5 font-mono-num text-xs font-bold uppercase text-[#18181B] focus:outline-none"
              >
                {SORT_FIELDS.map((field) => (
                  <option key={field} value={field}>
                    {field === "top_speed_mph" && cols.speed}
                    {field === "base_price" && cols.price}
                    {field === "lap_time_sec" && cols.lapTime}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setSortDir((prev) => (prev === "asc" ? "desc" : "asc"))}
                className="inline-flex items-center gap-1 border-[1.5px] border-[#18181B] bg-[#EBE8E0] px-2.5 py-1.5 font-mono-num text-xs font-bold uppercase hover:bg-[#18181B] hover:text-[#F5F3EE] transition-colors"
              >
                <ArrowUpDown className="h-3.5 w-3.5" />
                <span>{sortDir === "asc" ? ui.sortAsc : ui.sortDesc}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <select
            aria-label={cols.class}
            value={vehicleClass}
            onChange={(e) => setVehicleClass(e.target.value as "all" | VehicleClass)}
            className="w-full border-[1.5px] border-[#18181B] bg-[#F5F3EE] px-2.5 py-2 font-mono-num text-xs font-bold uppercase text-[#18181B] focus:bg-[#FFFFFF] focus:outline-none"
          >
            <option value="all">{ui.allClasses}</option>
            {VEHICLE_CLASSES.map((cls) => (
              <option key={cls} value={cls}>
                {ui.classes[cls]}
              </option>
            ))}
          </select>

          <select
            aria-label={cols.drivetrain}
            value={drivetrain}
            onChange={(e) => setDrivetrain(e.target.value as "all" | Drivetrain)}
            className="w-full border-[1.5px] border-[#18181B] bg-[#F5F3EE] px-2.5 py-2 font-mono-num text-xs font-bold uppercase text-[#18181B] focus:bg-[#FFFFFF] focus:outline-none"
          >
            <option value="all">{ui.allDrivetrains}</option>
            {DRIVETRAINS.map((drive) => (
              <option key={drive} value={drive}>
                {drive}
              </option>
            ))}
          </select>

          <select
            aria-label={cols.dealership}
            value={dealership}
            onChange={(e) => setDealership(e.target.value)}
            className="w-full border-[1.5px] border-[#18181B] bg-[#F5F3EE] px-2.5 py-2 text-xs font-bold text-[#18181B] focus:bg-[#FFFFFF] focus:outline-none"
          >
            <option value="all">{ui.allDealerships}</option>
            {dealerships.map((dealer) => (
              <option key={dealer} value={dealer}>
                {formatDealership(dealer)}
              </option>
            ))}
          </select>

          <button
            type="button"
            aria-pressed={stealableOnly}
            onClick={() => setStealableOnly((prev) => !prev)}
            className={cn(
              "w-full border-[1.5px] border-[#18181B] px-3 py-2 font-mono-num text-xs font-bold uppercase transition-colors text-left flex items-center justify-between",
              stealableOnly
                ? "bg-[#14B8A6] text-[#18181B]"
                : "bg-[#F5F3EE] text-[#18181B] hover:bg-[#EBE8E0]",
            )}
          >
            <span>{ui.stealableOnly}</span>
            <span>{stealableOnly ? t.common.yes : t.common.no}</span>
          </button>
        </div>

        <div className="flex items-center justify-between border-t border-[#18181B]/20 pt-2 font-mono-num text-[11px] uppercase text-[#52525B]">
          <span>
            {formatMessage(ui.showingCount, {
              shown: filteredVehicles.length,
              total: vehicles.length,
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

      <div className="editorial-panel overflow-hidden">
        {filteredVehicles.length === 0 ? (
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
                    <th className="px-4 py-2.5">{cols.name}</th>
                    <th className="px-3 py-2.5">{cols.class}</th>
                    <th className="px-3 py-2.5">{cols.dealership}</th>
                    <th className="px-3 py-2.5 text-center">{cols.drivetrain}</th>
                    <th className="px-3 py-2.5 text-center">{cols.seats}</th>
                    <th className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleHeaderSort("top_speed_mph")}
                        className="hover:text-[#FF3B7F]"
                      >
                        {cols.speed} ({speedUnitLabel})
                      </button>
                    </th>
                    <th className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleHeaderSort("lap_time_sec")}
                        className="hover:text-[#FF3B7F]"
                      >
                        {cols.lapTime}
                      </button>
                    </th>
                    <th className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleHeaderSort("base_price")}
                        className="hover:text-[#FF3B7F]"
                      >
                        {cols.price}
                      </button>
                    </th>
                    <th className="px-3 py-2.5 text-center">{cols.stealable}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredVehicles.map((vehicle) => (
                    <tr
                      key={vehicle.slug}
                      className="border-b border-[#18181B]/20 last:border-b-0 bg-[#FFFFFF] hover:bg-[#F5F3EE] transition-colors"
                    >
                      <td className="px-4 py-2.5">
                        <span className="text-xs uppercase text-[#52525B] mr-1.5">
                          {vehicle.manufacturer}
                        </span>
                        <span className="font-bold text-[#18181B]">
                          {vehicle.model_name}
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="border border-[#18181B] bg-[#F5F3EE] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase">
                          {ui.classes[vehicle.vehicle_class]}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-xs text-[#18181B]">
                        {formatDealership(vehicle.dealership)}
                      </td>
                      <td className="px-3 py-2.5 text-center font-mono-num text-xs font-bold">
                        {vehicle.drivetrain ?? t.common.none}
                      </td>
                      <td className="px-3 py-2.5 text-center font-mono-num text-xs">
                        {vehicle.seats}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono-num font-bold">
                        {formatSpeed(vehicle.top_speed_mph, speedUnit)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono-num text-xs text-[#52525B]">
                        {vehicle.lap_time_sec !== null
                          ? `${vehicle.lap_time_sec.toFixed(2)}${t.common.secUnit}`
                          : t.common.none}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono-num font-bold">
                        {vehicle.base_price !== null ? (
                          formatCurrency(vehicle.base_price)
                        ) : (
                          <span className="border border-[#18181B] bg-[#F59E0B] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#18181B]">
                            {t.common.streetOnly}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-center font-mono-num text-[11px] font-bold">
                        <span
                          className={cn(
                            "inline-block border border-[#18181B] px-1.5 py-0.5 uppercase",
                            vehicle.is_stealable
                              ? "bg-[#14B8A6] text-[#18181B]"
                              : "bg-[#EBE8E0] text-[#52525B]",
                          )}
                        >
                          {vehicle.is_stealable ? t.common.yes : t.common.no}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile stacked cards (375px safe) */}
            <div className="md:hidden divide-y divide-[#18181B]/25">
              {filteredVehicles.map((vehicle) => (
                <div key={vehicle.slug} className="p-3.5 bg-[#FFFFFF] space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="border border-[#18181B] bg-[#F5F3EE] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase">
                          {ui.classes[vehicle.vehicle_class]}
                        </span>
                        {vehicle.drivetrain && (
                          <span className="border border-[#18181B] bg-[#EBE8E0] px-1.5 py-0.5 font-mono-num text-[10px] font-bold">
                            {vehicle.drivetrain}
                          </span>
                        )}
                        {vehicle.is_stealable && (
                          <span className="border border-[#18181B] bg-[#14B8A6] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase">
                            {cols.stealable}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 font-bold text-sm text-[#18181B]">
                        <span className="text-[#52525B] font-normal mr-1">
                          {vehicle.manufacturer}
                        </span>
                        {vehicle.model_name}
                      </h3>
                    </div>

                    <div className="text-right font-mono-num shrink-0">
                      {vehicle.base_price !== null ? (
                        <div className="text-sm font-black text-[#18181B]">
                          {formatCurrency(vehicle.base_price)}
                        </div>
                      ) : (
                        <span className="inline-block border border-[#18181B] bg-[#F59E0B] px-1.5 py-0.5 text-[10px] font-bold uppercase">
                          {t.common.streetOnly}
                        </span>
                      )}
                      <div className="mt-0.5 text-xs font-bold text-[#FF3B7F]">
                        {formatSpeed(vehicle.top_speed_mph, speedUnit)} {speedUnitLabel}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] font-mono-num text-[#52525B] pt-1 border-t border-[#18181B]/15">
                    <span className="truncate pr-2">
                      {formatDealership(vehicle.dealership)}
                    </span>
                    <span className="shrink-0">
                      {cols.lapTime}:{" "}
                      {vehicle.lap_time_sec !== null
                        ? `${vehicle.lap_time_sec.toFixed(2)}${t.common.secUnit}`
                        : t.common.none}{" "}
                      · {cols.seats}: {vehicle.seats}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
