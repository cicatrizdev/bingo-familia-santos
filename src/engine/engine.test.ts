import { afterEach, describe, expect, it, vi } from "vitest";
import {
  boardCells,
  canDraw,
  checkNumber,
  createRound,
  drawBall,
  finishRound,
  formatBall,
  isExhausted,
  isPrendaCallout,
  letterFor,
  newRound,
  pauseForCheck,
  pickDistinct,
  prendaSummary,
  type RoundState,
  randomizePrendas,
  recordCheck,
  remainingBalls,
  resumeRound,
  secureRandomInt,
  setMode,
  startRound,
  togglePrenda,
  undoLastDraw,
} from "./index";

/** Deterministic RandomInt cycling through the given values. */
function sequence(values: number[]) {
  let i = 0;
  return (maxExclusive: number) => {
    const v = values[i % values.length] ?? 0;
    i += 1;
    return v % maxExclusive;
  };
}

function started(mode: 75 | 90, prendas: number[] = []): RoundState {
  let s = createRound(mode);
  for (const p of prendas) s = togglePrenda(s, p);
  return startRound(s);
}

function drawMany(state: RoundState, count: number): RoundState {
  let s = state;
  for (let i = 0; i < count; i += 1) s = drawBall(s);
  return s;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("AC-1 setup: 75/90 modes, letters and prendas", () => {
  it("AC-1.1 creates a 75-ball setup with no prendas and no draws", () => {
    const s = createRound(75);
    expect(s).toEqual({ mode: 75, status: "setup", prendas: [], drawn: [], checked: [] });
  });

  it("AC-1.2 creates a 90-ball setup", () => {
    expect(createRound(90).mode).toBe(90);
  });

  it("AC-1.3 maps B-I-N-G-O letters in 75 mode", () => {
    expect(letterFor(75, 1)).toBe("B");
    expect(letterFor(75, 15)).toBe("B");
    expect(letterFor(75, 16)).toBe("I");
    expect(letterFor(75, 30)).toBe("I");
    expect(letterFor(75, 31)).toBe("N");
    expect(letterFor(75, 45)).toBe("N");
    expect(letterFor(75, 46)).toBe("G");
    expect(letterFor(75, 60)).toBe("G");
    expect(letterFor(75, 61)).toBe("O");
    expect(letterFor(75, 75)).toBe("O");
    expect(formatBall(75, 12)).toBe("B 12");
    expect(formatBall(75, 70)).toBe("O 70");
  });

  it("AC-1.4 omits letters in 90 mode", () => {
    for (const n of [1, 15, 16, 45, 75, 76, 90]) {
      expect(letterFor(90, n)).toBeNull();
    }
    expect(formatBall(90, 12)).toBe("12");
  });

  it("AC-1.5 manual prendas toggle on and off, stay sorted, and reject out-of-range values", () => {
    let s = createRound(75);
    s = togglePrenda(s, 40);
    s = togglePrenda(s, 7);
    s = togglePrenda(s, 75);
    expect(s.prendas).toEqual([7, 40, 75]);
    s = togglePrenda(s, 40);
    expect(s.prendas).toEqual([7, 75]);
    for (const bad of [0, 76, 90, -3, 2.5, Number.NaN]) {
      expect(togglePrenda(s, bad).prendas).toEqual([7, 75]);
    }
    const s90 = togglePrenda(createRound(90), 90);
    expect(s90.prendas).toEqual([90]);
  });

  it("AC-1.6 switching mode in setup drops prendas outside the new range", () => {
    let s = createRound(90);
    s = togglePrenda(s, 10);
    s = togglePrenda(s, 88);
    s = setMode(s, 75);
    expect(s.mode).toBe(75);
    expect(s.prendas).toEqual([10]);
  });

  it("AC-1.7 random prendas are distinct, within range, and match the requested count", () => {
    for (const mode of [75, 90] as const) {
      for (const count of [0, 1, 5, mode]) {
        const s = randomizePrendas(createRound(mode), count);
        expect(s.prendas).toHaveLength(count);
        expect(new Set(s.prendas).size).toBe(count);
        for (const p of s.prendas) {
          expect(p).toBeGreaterThanOrEqual(1);
          expect(p).toBeLessThanOrEqual(mode);
        }
        expect([...s.prendas].sort((a, b) => a - b)).toEqual(s.prendas);
      }
    }
  });

  it("AC-1.8 random prendas reject invalid counts", () => {
    expect(() => randomizePrendas(createRound(75), 76)).toThrow(RangeError);
    expect(() => randomizePrendas(createRound(90), 91)).toThrow(RangeError);
    expect(() => randomizePrendas(createRound(75), -1)).toThrow(RangeError);
    expect(() => randomizePrendas(createRound(75), 1.5)).toThrow(RangeError);
  });

  it("AC-1.9 random prendas can be edited manually before starting", () => {
    let s = randomizePrendas(createRound(75), 3, sequence([0]));
    expect(s.prendas).toHaveLength(3);
    const first = s.prendas[0] ?? 0;
    s = togglePrenda(s, first);
    expect(s.prendas).not.toContain(first);
    expect(s.prendas).toHaveLength(2);
  });

  it("AC-1.10 starting locks prendas and shows 0 drawn balls", () => {
    let s = started(75, [3, 33]);
    expect(s.status).toBe("active");
    expect(s.drawn).toEqual([]);
    expect(s.prendas).toEqual([3, 33]);
    s = togglePrenda(s, 50);
    s = randomizePrendas(s, 5);
    s = setMode(s, 90);
    expect(s.prendas).toEqual([3, 33]);
    expect(s.mode).toBe(75);
  });

  it("AC-1.11 state is JSON-serializable without loss", () => {
    const s = drawMany(started(90, [4, 80]), 10);
    const roundTrip = JSON.parse(JSON.stringify(s)) as RoundState;
    expect(roundTrip).toEqual(s);
  });
});

describe("randomness: crypto.getRandomValues with rejection sampling", () => {
  it("RNG-1 rejects values in the biased tail and returns an unbiased index", () => {
    const range = 0x1_0000_0000;
    const limit = range - (range % 75);
    const samples = [limit, limit + 10, 74];
    let call = 0;
    const spy = vi.spyOn(crypto, "getRandomValues").mockImplementation((array) => {
      if (array instanceof Uint32Array) {
        array[0] = samples[call] ?? 0;
      }
      call += 1;
      return array;
    });
    expect(secureRandomInt(75)).toBe(74);
    expect(spy).toHaveBeenCalledTimes(3);
  });

  it("RNG-2 always returns values inside [0, maxExclusive)", () => {
    for (let i = 0; i < 2000; i += 1) {
      const v = secureRandomInt(90);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(90);
    }
    expect(secureRandomInt(1)).toBe(0);
    expect(() => secureRandomInt(0)).toThrow(RangeError);
  });

  it("RNG-3 pickDistinct never repeats", () => {
    const picked = pickDistinct(90, 1, 90);
    expect(new Set(picked).size).toBe(90);
  });
});

describe("AC-2 draws: no repeats, counter, ordered history, end of pool", () => {
  for (const mode of [75, 90] as const) {
    it(`AC-2.${mode} full ${mode}/${mode} run has zero duplicates, exact counter and history order`, () => {
      let s = started(mode);
      const order: number[] = [];
      for (let i = 1; i <= mode; i += 1) {
        expect(canDraw(s)).toBe(true);
        s = drawBall(s);
        expect(s.drawn).toHaveLength(i);
        const last = s.drawn[s.drawn.length - 1] ?? 0;
        order.push(last);
        expect(remainingBalls(s)).toHaveLength(mode - i);
        expect(remainingBalls(s)).not.toContain(last);
      }
      expect(new Set(s.drawn).size).toBe(mode);
      expect([...s.drawn].sort((a, b) => a - b)).toEqual(
        Array.from({ length: mode }, (_, i) => i + 1),
      );
      expect(s.drawn).toEqual(order);
      expect(isExhausted(s)).toBe(true);
      expect(canDraw(s)).toBe(false);
      const after = drawBall(s);
      expect(after).toBe(s);
      expect(after.drawn).toHaveLength(mode);
    });
  }
});

describe("AC-3 prenda callout and summary", () => {
  it("AC-3.1 callout triggers on every configured prenda and never on non-prenda draws", () => {
    const prendas = [2, 17, 44, 58, 75];
    let s = started(75, prendas);
    let callouts = 0;
    while (!isExhausted(s)) {
      s = drawBall(s);
      const last = s.drawn[s.drawn.length - 1] ?? 0;
      expect(isPrendaCallout(s)).toBe(prendas.includes(last));
      if (isPrendaCallout(s)) callouts += 1;
    }
    expect(callouts).toBe(prendas.length);
  });

  it("AC-3.2 no callout before any draw or in a round without prendas", () => {
    expect(isPrendaCallout(started(90))).toBe(false);
    const s = drawMany(started(90), 20);
    expect(isPrendaCallout(s)).toBe(false);
  });

  it("AC-3.3 prenda summary counts configured / drawn / remaining", () => {
    let s = started(90, [5, 10, 15]);
    expect(prendaSummary(s)).toMatchObject({
      configuredCount: 3,
      drawnCount: 0,
      remainingCount: 3,
    });
    while (!s.drawn.includes(5) || !s.drawn.includes(15)) {
      s = drawBall(s);
    }
    const summary = prendaSummary(s);
    expect(summary.drawn).toContain(5);
    expect(summary.drawn).toContain(15);
    expect(summary.drawnCount + summary.remainingCount).toBe(3);
    expect(summary.configuredCount).toBe(3);
  });

  it("AC-3.4 board marks prenda cells whether undrawn or drawn", () => {
    let s = started(75, [1, 2]);
    let cells = boardCells(s);
    expect(cells.filter((c) => c.prenda).map((c) => c.ball)).toEqual([1, 2]);
    s = drawMany(s, 75);
    cells = boardCells(s);
    expect(cells.filter((c) => c.prenda).map((c) => c.ball)).toEqual([1, 2]);
    expect(cells.every((c) => c.state !== "undrawn")).toBe(true);
  });
});

describe("AC-4 board states and undo last draw", () => {
  it("AC-4.1 board distinguishes undrawn, drawn, last drawn and prenda", () => {
    let s = started(75, [3]);
    s = drawBall(s, () => 0); // draws 1
    s = drawBall(s, () => 1); // remaining [2,3,...]; index 1 -> 3
    const cells = boardCells(s);
    const byBall = (n: number) => cells.find((c) => c.ball === n);
    expect(byBall(1)?.state).toBe("drawn");
    expect(byBall(3)?.state).toBe("last");
    expect(byBall(3)?.prenda).toBe(true);
    expect(byBall(4)?.state).toBe("undrawn");
    expect(byBall(4)?.prenda).toBe(false);
  });

  it("AC-4.2 undo restores the exact prior state and returns the ball to the pool", () => {
    const before = drawMany(started(90, [8]), 12);
    const after = drawBall(before);
    const undone = undoLastDraw(after);
    expect(undone).toEqual(before);
    const removed = after.drawn[after.drawn.length - 1] ?? 0;
    expect(remainingBalls(undone)).toContain(removed);
    expect(undone.drawn).toEqual(before.drawn);
    expect(undone.prendas).toEqual(before.prendas);
  });

  it("AC-4.3 undoing a prenda ball restores the prenda callout state correctly", () => {
    let s = started(75, [1]);
    s = drawBall(s, () => 0); // 1 is prenda
    expect(isPrendaCallout(s)).toBe(true);
    s = drawBall(s, () => 0); // next remaining smallest
    expect(isPrendaCallout(s)).toBe(false);
    // Draw until prenda? already drawn. Undo back to prenda draw:
    s = undoLastDraw(s);
    expect(s.drawn).toEqual([1]);
    expect(isPrendaCallout(s)).toBe(true);
    expect(prendaSummary(s).drawnCount).toBe(1);
    s = undoLastDraw(s);
    expect(s.drawn).toEqual([]);
    expect(isPrendaCallout(s)).toBe(false);
    expect(prendaSummary(s)).toMatchObject({ drawnCount: 0, remainingCount: 1 });
    expect(remainingBalls(s)).toContain(1);
  });

  it("AC-4.4 undo with nothing drawn, or while paused, is a no-op", () => {
    const fresh = started(75);
    expect(undoLastDraw(fresh)).toBe(fresh);
    const paused = pauseForCheck(drawMany(started(75), 3));
    expect(undoLastDraw(paused)).toBe(paused);
  });
});

describe("AC-5 BINGO! Conferir: pause, verify, resume, finish", () => {
  it("AC-5.1 pause blocks draws", () => {
    const active = drawMany(started(75), 5);
    const paused = pauseForCheck(active);
    expect(paused.status).toBe("paused");
    expect(canDraw(paused)).toBe(false);
    expect(drawBall(paused)).toBe(paused);
  });

  it("AC-5.2 verification flags drawn hits and undrawn misses", () => {
    const paused = pauseForCheck(drawMany(started(75), 10));
    const hit = paused.drawn[0] ?? 0;
    const miss = remainingBalls(paused)[0] ?? 0;
    expect(checkNumber(paused, hit)).toBe("drawn");
    expect(checkNumber(paused, miss)).toBe("not-drawn");
    expect(checkNumber(paused, 0)).toBe("invalid");
    expect(checkNumber(paused, 76)).toBe("invalid");
    const checked = recordCheck(recordCheck(paused, hit), miss);
    expect(checked.checked).toEqual([hit, miss]);
    expect(recordCheck(checked, hit).checked).toEqual([hit, miss]);
  });

  it("AC-5.3 resume restores the exact paused state", () => {
    const active = drawMany(started(90, [9, 90]), 15);
    const paused = recordCheck(pauseForCheck(active), 9);
    const resumed = resumeRound(paused);
    expect(resumed).toEqual(active);
    expect(resumed.status).toBe("active");
    expect(canDraw(resumed)).toBe(true);
  });

  it("AC-5.4 finish ends the round and a new round resets to setup keeping the mode", () => {
    const paused = pauseForCheck(drawMany(started(90, [9]), 7));
    const finished = finishRound(paused);
    expect(finished.status).toBe("finished");
    expect(finished.drawn).toEqual(paused.drawn);
    expect(drawBall(finished)).toBe(finished);
    const next = newRound(finished);
    expect(next).toEqual(createRound(90));
    expect(next.status).toBe("setup");
  });
});
