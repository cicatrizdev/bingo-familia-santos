import { pickDistinct, secureRandomInt } from "./random";
import type { BingoLetter, BingoMode, RandomInt, RoundState } from "./types";

export function allBalls(mode: BingoMode): number[] {
  const balls: number[] = [];
  for (let n = 1; n <= mode; n += 1) {
    balls.push(n);
  }
  return balls;
}

export function isValidBall(mode: BingoMode, value: number): boolean {
  return Number.isInteger(value) && value >= 1 && value <= mode;
}

/** B-I-N-G-O letter for 75-ball mode; null in 90-ball mode. */
export function letterFor(mode: BingoMode, ball: number): BingoLetter | null {
  if (mode === 90 || !isValidBall(mode, ball)) {
    return null;
  }
  if (ball <= 15) return "B";
  if (ball <= 30) return "I";
  if (ball <= 45) return "N";
  if (ball <= 60) return "G";
  return "O";
}

/** "B 12" in 75 mode, "12" in 90 mode. */
export function formatBall(mode: BingoMode, ball: number): string {
  const letter = letterFor(mode, ball);
  return letter === null ? String(ball) : `${letter} ${ball}`;
}

export function createRound(mode: BingoMode = 75): RoundState {
  return { mode, status: "setup", prendas: [], drawn: [], checked: [] };
}

/** Changing the mode during setup clears prendas that would fall out of range. */
export function setMode(state: RoundState, mode: BingoMode): RoundState {
  if (state.status !== "setup" || state.mode === mode) {
    return state;
  }
  return { ...state, mode, prendas: state.prendas.filter((p) => p <= mode) };
}

export function togglePrenda(state: RoundState, ball: number): RoundState {
  if (state.status !== "setup" || !isValidBall(state.mode, ball)) {
    return state;
  }
  const prendas = state.prendas.includes(ball)
    ? state.prendas.filter((p) => p !== ball)
    : [...state.prendas, ball].sort((a, b) => a - b);
  return { ...state, prendas };
}

export function clearPrendas(state: RoundState): RoundState {
  if (state.status !== "setup") {
    return state;
  }
  return { ...state, prendas: [] };
}

/** Replaces the prenda set with `count` distinct random balls in range. */
export function randomizePrendas(
  state: RoundState,
  count: number,
  randomInt: RandomInt = secureRandomInt,
): RoundState {
  if (state.status !== "setup") {
    return state;
  }
  if (!Number.isInteger(count) || count < 0 || count > state.mode) {
    throw new RangeError(`Quantidade de prendas inválida: ${count}`);
  }
  return { ...state, prendas: pickDistinct(count, 1, state.mode, randomInt) };
}

export function startRound(state: RoundState): RoundState {
  if (state.status !== "setup") {
    return state;
  }
  return {
    ...state,
    status: "active",
    prendas: [...state.prendas].sort((a, b) => a - b),
    drawn: [],
    checked: [],
  };
}

export function remainingBalls(state: RoundState): number[] {
  const drawn = new Set(state.drawn);
  return allBalls(state.mode).filter((n) => !drawn.has(n));
}

export function isExhausted(state: RoundState): boolean {
  return state.drawn.length >= state.mode;
}

export function canDraw(state: RoundState): boolean {
  return state.status === "active" && !isExhausted(state);
}

export function drawBall(state: RoundState, randomInt: RandomInt = secureRandomInt): RoundState {
  if (!canDraw(state)) {
    return state;
  }
  const pool = remainingBalls(state);
  const index = randomInt(pool.length);
  const ball = pool[index];
  if (ball === undefined) {
    return state;
  }
  return { ...state, drawn: [...state.drawn, ball] };
}

export function lastDrawn(state: RoundState): number | null {
  const last = state.drawn[state.drawn.length - 1];
  return last === undefined ? null : last;
}

export function isPrenda(state: RoundState, ball: number): boolean {
  return state.prendas.includes(ball);
}

/** True only when the most recent draw is a configured prenda. */
export function isPrendaCallout(state: RoundState): boolean {
  const last = lastDrawn(state);
  return last !== null && state.drawn.length > 0 && isPrenda(state, last);
}

export interface PrendaSummary {
  configured: number[];
  drawn: number[];
  remaining: number[];
  configuredCount: number;
  drawnCount: number;
  remainingCount: number;
}

export function prendaSummary(state: RoundState): PrendaSummary {
  const drawn = state.prendas.filter((p) => state.drawn.includes(p));
  const remaining = state.prendas.filter((p) => !state.drawn.includes(p));
  return {
    configured: [...state.prendas],
    drawn,
    remaining,
    configuredCount: state.prendas.length,
    drawnCount: drawn.length,
    remainingCount: remaining.length,
  };
}

export function canUndo(state: RoundState): boolean {
  return state.status === "active" && state.drawn.length > 0;
}

/** Removes only the most recently drawn ball and returns it to the pool. */
export function undoLastDraw(state: RoundState): RoundState {
  if (!canUndo(state)) {
    return state;
  }
  return { ...state, drawn: state.drawn.slice(0, -1) };
}

/** "BINGO! Conferir": pauses immediately and blocks draws. */
export function pauseForCheck(state: RoundState): RoundState {
  if (state.status !== "active") {
    return state;
  }
  return { ...state, status: "paused", checked: [] };
}

export type CheckResult = "drawn" | "not-drawn" | "invalid";

export function checkNumber(state: RoundState, value: number): CheckResult {
  if (!isValidBall(state.mode, value)) {
    return "invalid";
  }
  return state.drawn.includes(value) ? "drawn" : "not-drawn";
}

export function recordCheck(state: RoundState, value: number): RoundState {
  if (state.status !== "paused" || !isValidBall(state.mode, value)) {
    return state;
  }
  if (state.checked.includes(value)) {
    return state;
  }
  return { ...state, checked: [...state.checked, value] };
}

export function clearChecks(state: RoundState): RoundState {
  if (state.status !== "paused") {
    return state;
  }
  return { ...state, checked: [] };
}

/** Restores the exact paused round as active. */
export function resumeRound(state: RoundState): RoundState {
  if (state.status !== "paused") {
    return state;
  }
  return { ...state, status: "active", checked: [] };
}

export function finishRound(state: RoundState): RoundState {
  if (state.status !== "paused" && state.status !== "active") {
    return state;
  }
  return { ...state, status: "finished" };
}

/** Back to a fresh setup screen, keeping the previously chosen mode. */
export function newRound(state: RoundState): RoundState {
  return createRound(state.mode);
}

export type CellState = "undrawn" | "drawn" | "last";

export interface BoardCell {
  ball: number;
  letter: BingoLetter | null;
  state: CellState;
  prenda: boolean;
}

export function boardCells(state: RoundState): BoardCell[] {
  const last = lastDrawn(state);
  return allBalls(state.mode).map((ball) => {
    let cellState: CellState = "undrawn";
    if (state.drawn.includes(ball)) {
      cellState = ball === last ? "last" : "drawn";
    }
    return {
      ball,
      letter: letterFor(state.mode, ball),
      state: cellState,
      prenda: isPrenda(state, ball),
    };
  });
}
