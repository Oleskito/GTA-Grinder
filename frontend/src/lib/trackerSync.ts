export const TRACKER_STORAGE_KEY = "gtagrinder_tracker_v1";

interface SyncPayload {
  v: 1;
  done: number[];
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

/** Safely read completed IDs from localStorage on the client. */
export function loadCompletedIds(validIds: Set<number>): number[] {
  if (typeof window === "undefined") {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(TRACKER_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return normalizeIdList(parsed.filter((v): v is number => typeof v === "number"), validIds);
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
      return normalizeIdList(done, validIds);
    }
    return [];
  } catch {
    return [];
  }
}

/** Persist completed IDs to localStorage in deterministic sorted schema-v1 JSON. */
export function saveCompletedIds(ids: Iterable<number>): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    const payload: SyncPayload = {
      v: 1,
      done: normalizeIdList(ids),
    };
    window.localStorage.setItem(TRACKER_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or privacy-mode errors gracefully.
  }
}
