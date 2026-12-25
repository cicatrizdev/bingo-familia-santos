import { beforeEach, describe, expect, it, vi } from "vitest";
import type { RoundState } from "../engine";
import {
  createRound,
  drawBall,
  finishRound,
  pauseForCheck,
  recordCheck,
  startRound,
  togglePrenda,
} from "../engine";
import { loadRound, parseStoredRound, STORAGE_KEY, saveRound } from "./roundStorage";

/** Deterministic "random": always index 0, so draws go 1, 2, 3, ... */
const firstIndex = () => 0;

function activeRound(): RoundState {
  let state = createRound(75);
  for (const p of [3, 7, 40]) state = togglePrenda(state, p);
  state = startRound(state);
  for (let i = 0; i < 7; i += 1) state = drawBall(state, firstIndex);
  return state;
}

function pausedRound(): RoundState {
  let state = startRound(togglePrenda(createRound(90), 88));
  for (let i = 0; i < 15; i += 1) state = drawBall(state, firstIndex);
  state = pauseForCheck(state);
  state = recordCheck(state, 15);
  state = recordCheck(state, 42);
  return state;
}

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("AC-6 localStorage persistence (bingo-familia-santos:v1)", () => {
  it("uses the versioned key bingo-familia-santos:v1", () => {
    expect(STORAGE_KEY).toBe("bingo-familia-santos:v1");
    saveRound(activeRound());
    expect(localStorage.getItem("bingo-familia-santos:v1")).not.toBeNull();
  });

  it("returns a fresh 75-ball setup when nothing is stored", () => {
    expect(loadRound()).toEqual(createRound(75));
  });

  it("round-trips an active round exactly (mode, drawn sequence, prendas, status)", () => {
    const state = activeRound();
    saveRound(state);
    const restored = loadRound();
    expect(restored).toEqual(state);
    expect(restored.status).toBe("active");
    expect(restored.drawn).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(restored.prendas).toEqual([3, 7, 40]);
  });

  it("round-trips a paused 90-ball round with its verification lookups", () => {
    const state = pausedRound();
    saveRound(state);
    const restored = loadRound();
    expect(restored).toEqual(state);
    expect(restored.mode).toBe(90);
    expect(restored.status).toBe("paused");
    expect(restored.checked).toEqual([15, 42]);
  });

  it("round-trips setup and finished states", () => {
    const setup = togglePrenda(createRound(90), 12);
    saveRound(setup);
    expect(loadRound()).toEqual(setup);

    const finished = finishRound(pausedRound());
    saveRound(finished);
    expect(loadRound()).toEqual(finished);
  });

  it("falls back to setup on corrupt JSON", () => {
    localStorage.setItem(STORAGE_KEY, "{not json");
    expect(loadRound()).toEqual(createRound(75));
  });

  it("falls back to setup on a wrong or missing version", () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 2, state: activeRound() }));
    expect(loadRound()).toEqual(createRound(75));
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ state: activeRound() }));
    expect(loadRound()).toEqual(createRound(75));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(activeRound()));
    expect(loadRound()).toEqual(createRound(75));
  });

  it("falls back to setup on an invalid schema", () => {
    const bad: unknown[] = [
      null,
      42,
      "texto",
      [],
      { version: 1 },
      { version: 1, state: null },
      { version: 1, state: { mode: 80, status: "active", prendas: [], drawn: [], checked: [] } },
      { version: 1, state: { mode: 75, status: "voando", prendas: [], drawn: [], checked: [] } },
      { version: 1, state: { mode: 75, status: "active", prendas: [], drawn: "1,2", checked: [] } },
      { version: 1, state: { mode: 75, status: "active", prendas: [], drawn: [1] } },
    ];
    for (const value of bad) {
      expect(parseStoredRound(value)).toBeNull();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
      expect(loadRound()).toEqual(createRound(75));
    }
  });

  it("falls back to setup on out-of-range, non-integer or duplicated numbers", () => {
    const base = { mode: 75, status: "active", prendas: [], drawn: [], checked: [] };
    const bad = [
      { ...base, drawn: [0] },
      { ...base, drawn: [76] },
      { ...base, drawn: [1.5] },
      { ...base, drawn: ["3"] },
      { ...base, drawn: [4, 4] },
      { ...base, prendas: [90] },
      { ...base, mode: 90, prendas: [91] },
      { ...base, status: "paused", checked: [-1] },
    ];
    for (const state of bad) {
      expect(parseStoredRound({ version: 1, state })).toBeNull();
    }
    // 76..90 are valid only in 90-ball mode.
    expect(
      parseStoredRound({ version: 1, state: { ...base, mode: 90, drawn: [76, 90] } }),
    ).not.toBeNull();
  });

  it("falls back to setup when the status contradicts the stored balls", () => {
    const base = { mode: 75, prendas: [], drawn: [], checked: [] };
    expect(parseStoredRound({ version: 1, state: { ...base, status: "setup", drawn: [1] } })).toBe(
      null,
    );
    expect(
      parseStoredRound({
        version: 1,
        state: { ...base, status: "active", drawn: [1], checked: [1] },
      }),
    ).toBeNull();
  });

  it("sorts restored prendas ascending", () => {
    const state = { mode: 75, status: "active", prendas: [40, 3, 7], drawn: [1], checked: [] };
    expect(parseStoredRound({ version: 1, state })?.prendas).toEqual([3, 7, 40]);
  });

  it("does not throw when localStorage is unavailable", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("quota", "QuotaExceededError");
    });
    expect(() => saveRound(activeRound())).not.toThrow();
    expect(loadRound()).toEqual(createRound(75));
  });
});
