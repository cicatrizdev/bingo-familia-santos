export type BingoMode = 75 | 90;

export type RoundStatus = "setup" | "active" | "paused" | "finished";

export type BingoLetter = "B" | "I" | "N" | "G" | "O";

/**
 * Whole round state. Plain objects, arrays and primitives only, so it can be
 * JSON-serialized as-is (Gate 2 persistence plugs straight in).
 */
export interface RoundState {
  mode: BingoMode;
  status: RoundStatus;
  /** Locked once the round starts. Sorted ascending. */
  prendas: number[];
  /** Drawn balls in draw order. The last item is the most recent draw. */
  drawn: number[];
  /** Numbers the caller looked up while verifying a card, in lookup order. */
  checked: number[];
}

/** Returns an integer in [0, maxExclusive). */
export type RandomInt = (maxExclusive: number) => number;
