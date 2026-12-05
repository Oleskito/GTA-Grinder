export const TRACKER_STORAGE_KEY = "gtagrinder_tracker_v1";

export type CompletionSource = "manual" | "auto";
export type CompletionMap = Record<number, CompletionSource>;

interface SyncPayload {
  v: 1;
  done: number[];
}

interface StoredTrackerPayload extends SyncPayload {
  sources?: Record<string, CompletionSource>;
  suppressed?: number[];
}

export interface TrackerStoredState {
  map: CompletionMap;
  suppressedParents: number[];
}

export type SyncDecodeResult =
  | { ok: true; ids: number[]; ignoredCount: number }
  | {
      ok: false;
      error: "empty" | "invalidBase64" | "invalidSchema" | "noValidIds";
    };

function normalizeIdList(ids: Iterable<number>, validIds?: Set<number>): number[] {
  const unique = new Set<number>();
  for (const id of ids) {
    if (Number.isInteger(id) && id > 0 && (!validIds || validIds.has(id))) {
      unique.add(id);
    }
  }
  return Array.from(unique).sort((a, b) => a - b);
}

/** Encode completed numeric IDs into a compact schema-v1 Base64 sync code. */
export function encodeSyncCode(ids: Iterable<number>): string {
  const payload: SyncPayload = {
    v: 1,
    done: normalizeIdList(ids),
  };
  return window.btoa(JSON.stringify(payload));
}

/** Decode and validate a schema-v1 Base64 sync code against known item IDs. */
export function decodeSyncCode(
  rawCode: string,
  validIds: Set<number>,
): SyncDecodeResult {
  const trimmed = rawCode.trim();
  if (!trimmed) {
    return { ok: false, error: "empty" };
  }

  let decodedJson: string;
  try {
    decodedJson = window.atob(trimmed);
  } catch {
    return { ok: false, error: "invalidBase64" };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(decodedJson);
  } catch {
    return { ok: false, error: "invalidSchema" };
  }

  if (
    typeof parsed !== "object" ||
    parsed === null ||
    (parsed as { v?: unknown }).v !== 1 ||
    !Array.isArray((parsed as { done?: unknown }).done)
  ) {
    return { ok: false, error: "invalidSchema" };
  }

  const rawIds = (parsed as { done: unknown[] }).done;
  for (const entry of rawIds) {
    if (typeof entry !== "number" || !Number.isInteger(entry) || entry <= 0) {
      return { ok: false, error: "invalidSchema" };
    }
  }

  const numericIds = rawIds as number[];
  const matched = normalizeIdList(numericIds, validIds);
  const ignoredCount = new Set(numericIds).size - matched.length;

  if (numericIds.length > 0 && matched.length === 0) {
    return { ok: false, error: "noValidIds" };
  }

  return { ok: true, ids: matched, ignoredCount };
}

/** Safely read completed IDs, selection sources, and parent uncheck overrides from localStorage. */
export function loadTrackerState(validIds: Set<number>): TrackerStoredState {
  if (typeof window === "undefined") {
    return { map: {}, suppressedParents: [] };
  }
  try {
    const raw = window.localStorage.getItem(TRACKER_STORAGE_KEY);
    if (!raw) {
      return { map: {}, suppressedParents: [] };
    }
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const ids = normalizeIdList(
        parsed.filter((v): v is number => typeof v === "number"),
        validIds,
      );
      const map: CompletionMap = {};
      for (const id of ids) {
        map[id] = "manual";
      }
      return { map, suppressedParents: [] };
    }
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      (parsed as { v?: unknown }).v === 1 &&
      Array.isArray((parsed as { done?: unknown }).done)
    ) {
      const done = (parsed as { done: unknown[] }).done.filter(
        (v): v is number => typeof v === "number",
      );
      const ids = normalizeIdList(done, validIds);
      const rawSources = (parsed as StoredTrackerPayload).sources;
      const map: CompletionMap = {};
      for (const id of ids) {
        const storedSource = rawSources?.[String(id)];
        map[id] = storedSource === "auto" ? "auto" : "manual";
      }
      const rawSuppressed = (parsed as StoredTrackerPayload).suppressed;
      const suppressedParents = Array.isArray(rawSuppressed)
        ? normalizeIdList(
            rawSuppressed.filter((v): v is number => typeof v === "number"),
            validIds,
          ).filter((id) => !(id in map))
        : [];
      return { map, suppressedParents };
    }
    return { map: {}, suppressedParents: [] };
  } catch {
    return { map: {}, suppressedParents: [] };
  }
}

/** Safely read completed IDs and manual/auto sources from localStorage on the client. */
export function loadCompletedState(validIds: Set<number>): CompletionMap {
  return loadTrackerState(validIds).map;
}

/** Safely read completed IDs from localStorage on the client. */
export function loadCompletedIds(validIds: Set<number>): number[] {
  return Object.keys(loadCompletedState(validIds))
    .map((key) => Number(key))
    .sort((a, b) => a - b);
}

/** Persist completed IDs, selection sources, and suppressed parent IDs to localStorage. */
export function saveTrackerState(state: TrackerStoredState): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    const ids = normalizeIdList(Object.keys(state.map).map((key) => Number(key)));
    const sources: Record<string, CompletionSource> = {};
    for (const id of ids) {
      sources[String(id)] = state.map[id] === "auto" ? "auto" : "manual";
    }
    const suppressed = normalizeIdList(state.suppressedParents).filter((id) => !(id in state.map));
    const payload: StoredTrackerPayload = {
      v: 1,
      done: ids,
      sources,
      ...(suppressed.length > 0 ? { suppressed } : {}),
    };
    window.localStorage.setItem(TRACKER_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or privacy-mode errors gracefully.
  }
}

/** Persist completed IDs and selection sources to localStorage cleanly. */
export function saveCompletedState(completionMap: CompletionMap): void {
  saveTrackerState({ map: completionMap, suppressedParents: [] });
}

/** Persist completed IDs to localStorage in deterministic sorted schema-v1 JSON. */
export function saveCompletedIds(ids: Iterable<number>): void {
  const map: CompletionMap = {};
  for (const id of ids) {
    if (Number.isInteger(id) && id > 0) {
      map[id] = "manual";
    }
  }
  saveCompletedState(map);
}
