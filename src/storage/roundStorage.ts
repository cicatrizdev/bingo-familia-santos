import type { BingoMode, RoundState, RoundStatus } from "../engine";
import { createRound } from "../engine";

/** Versioned key. Bump the suffix (and STORAGE_VERSION) if the shape ever changes. */
export const STORAGE_KEY = "bingo-familia-santos:v1";
export const STORAGE_VERSION = 1;

interface StoredRound {
  version: typeof STORAGE_VERSION;
  state: RoundState;
}

const STATUSES: readonly RoundStatus[] = ["setup", "active", "paused", "finished"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isMode(value: unknown): value is BingoMode {
  return value === 75 || value === 90;
}

function isStatus(value: unknown): value is RoundStatus {
  return typeof value === "string" && STATUSES.some((status) => status === value);
}

/** Array of distinct integers within [1, mode]. */
function isBallList(value: unknown, mode: BingoMode): value is number[] {
  if (!Array.isArray(value)) {
    return false;
  }
  const seen = new Set<number>();
  for (const item of value) {
    if (typeof item !== "number" || !Number.isInteger(item) || item < 1 || item > mode) {
      return false;
    }
    if (seen.has(item)) {
      return false;
    }
    seen.add(item);
  }
  return true;
}

/**
 * Validates an unknown parsed value as a stored round. Returns a clean copy of
 * the state, or null when anything is off (wrong version, bad schema, numbers
 * out of range, duplicates, or a status that contradicts the drawn balls).
 */
export function parseStoredRound(value: unknown): RoundState | null {
  if (!isRecord(value) || value.version !== STORAGE_VERSION || !isRecord(value.state)) {
    return null;
  }
  const { mode, status, prendas, drawn, checked } = value.state;
  if (!isMode(mode) || !isStatus(status)) {
    return null;
  }
  if (!isBallList(prendas, mode) || !isBallList(drawn, mode) || !isBallList(checked, mode)) {
    return null;
  }
  if (status === "setup" && (drawn.length > 0 || checked.length > 0)) {
    return null;
  }
  if (status !== "paused" && status !== "finished" && checked.length > 0) {
    return null;
  }
  return {
    mode,
    status,
    prendas: [...prendas].sort((a, b) => a - b),
    drawn: [...drawn],
    checked: [...checked],
  };
}

function getStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    // Accessing localStorage can throw (e.g. blocked site data).
    return null;
  }
}

/** Restores the saved round, falling back to a fresh 75-ball setup on any problem. */
export function loadRound(): RoundState {
  const storage = getStorage();
  if (storage === null) {
    return createRound(75);
  }
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw === null) {
      return createRound(75);
    }
    return parseStoredRound(JSON.parse(raw)) ?? createRound(75);
  } catch {
    return createRound(75);
  }
}

/** Saves the round. Never throws: storage may be unavailable or full. */
export function saveRound(state: RoundState): void {
  const storage = getStorage();
  if (storage === null) {
    return;
  }
  const payload: StoredRound = { version: STORAGE_VERSION, state };
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore quota / security errors; the round keeps working in memory.
  }
}
