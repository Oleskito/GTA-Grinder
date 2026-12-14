export type RoiMethodId =
  | "kingfishers-camps"
  | "kenton-diving"
  | "moses-cars"
  | "bret-hunts"
  | "randy-wishlist"
  | "yasmani-jewelry"
  | "small-banks"
  | "large-vaults"
  | "pilot-pete-drops";

export type RoiCostMode = "upfront" | "per_run";

export type ChapterVerdictTone = "skip" | "early" | "breakthrough" | "endgame";

export interface RoiMethodPreset {
  entryCost: number;
  costMode: RoiCostMode;
  upgradesCost: number;
  durationMinutes: number;
  avgPayout: number;
}

export const CHAPTER_METHOD_PRESETS: Record<RoiMethodId, RoiMethodPreset> = {
  "kingfishers-camps": {
    entryCost: 0,
    costMode: "upfront",
    upgradesCost: 0,
    durationMinutes: 10,
    avgPayout: 2000,
  },
  "kenton-diving": {
    entryCost: 0,
    costMode: "upfront",
    upgradesCost: 0,
    durationMinutes: 12,
    avgPayout: 1800,
  },
  "moses-cars": {
    entryCost: 0,
    costMode: "upfront",
    upgradesCost: 0,
    durationMinutes: 5,
    avgPayout: 2500,
  },
  "bret-hunts": {
    entryCost: 0,
    costMode: "upfront",
    upgradesCost: 0,
    durationMinutes: 6,
    avgPayout: 2250,
  },
  "randy-wishlist": {
    entryCost: 0,
    costMode: "upfront",
    upgradesCost: 0,
    durationMinutes: 10,
    avgPayout: 32500,
  },
  "yasmani-jewelry": {
    entryCost: 0,
    costMode: "upfront",
    upgradesCost: 0,
    durationMinutes: 6,
    avgPayout: 17500,
  },
  "small-banks": {
    entryCost: 0,
    costMode: "upfront",
    upgradesCost: 0,
    durationMinutes: 6,
    avgPayout: 25000,
  },
  "large-vaults": {
    entryCost: 10000,
    costMode: "per_run",
    upgradesCost: 0,
    durationMinutes: 5,
    avgPayout: 135000,
  },
  "pilot-pete-drops": {
    entryCost: 0,
    costMode: "upfront",
    upgradesCost: 0,
    durationMinutes: 8,
    avgPayout: 15000,
  },
};

export const CHAPTER_VERDICT_TONES: Record<string, ChapterVerdictTone> = {
  ch1: "skip",
  ch2: "early",
  ch3: "breakthrough",
  ch4_5: "endgame",
};

export interface RunRoiInput {
  entryCost: number;
  costMode: RoiCostMode;
  upgradesCost: number;
  upgradesEnabled: boolean;
  durationMinutes: number;
  grossPayoutPerRun: number;
  targetGoal: number;
}

export interface RunRoiResult {
  runsPerHour: number | null;
  netProfitPerRun: number;
  netHourlyProfit: number | null;
  totalUpfrontInvestment: number;
  paybackHours: number | null;
  paybackRuns: number | null;
  goalHoursPure: number | null;
  goalHoursWithSetup: number | null;
}

/** Calculate hourly profit, break-even payback time, and cash goal duration for a run or business cycle. */
export function calculateRunRoiMetrics(input: RunRoiInput): RunRoiResult {
  const safeDuration = input.durationMinutes > 0 ? input.durationMinutes : 0;
  const safeEntry = Math.max(0, input.entryCost);
  const safeUpgrades = input.upgradesEnabled ? Math.max(0, input.upgradesCost) : 0;
  const safeGross = Math.max(0, input.grossPayoutPerRun);
  const safeGoal = Math.max(0, input.targetGoal);

  const runsPerHour = safeDuration > 0 ? 60 / safeDuration : null;
  const perRunFee = input.costMode === "per_run" ? safeEntry : 0;
  const netProfitPerRun = safeGross - perRunFee;
  const totalUpfrontInvestment =
    input.costMode === "upfront" ? safeEntry + safeUpgrades : safeUpgrades;

  const netHourlyProfit =
    runsPerHour !== null ? Math.round(netProfitPerRun * runsPerHour) : null;

  const isProfitable = netHourlyProfit !== null && netHourlyProfit > 0 && netProfitPerRun > 0;

  const paybackHours =
    isProfitable && totalUpfrontInvestment > 0
      ? totalUpfrontInvestment / netHourlyProfit
      : isProfitable && totalUpfrontInvestment === 0
        ? 0
        : null;

  const paybackRuns =
    isProfitable && totalUpfrontInvestment > 0
      ? Math.ceil(totalUpfrontInvestment / netProfitPerRun)
      : isProfitable && totalUpfrontInvestment === 0
        ? 0
        : null;

  const goalHoursPure =
    isProfitable && safeGoal > 0 ? safeGoal / netHourlyProfit : safeGoal === 0 ? 0 : null;

  const goalHoursWithSetup =
    isProfitable && safeGoal > 0
      ? (safeGoal + totalUpfrontInvestment) / netHourlyProfit
      : safeGoal === 0
        ? paybackHours
        : null;

  return {
    runsPerHour,
    netProfitPerRun,
    netHourlyProfit,
    totalUpfrontInvestment,
    paybackHours,
    paybackRuns,
    goalHoursPure,
    goalHoursWithSetup,
  };
}
