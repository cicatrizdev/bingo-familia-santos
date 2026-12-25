import type { RandomInt } from "./types";

const UINT32_RANGE = 0x1_0000_0000;

/**
 * Unbiased random integer in [0, maxExclusive) from crypto.getRandomValues,
 * using rejection sampling so there is no modulo bias.
 */
export const secureRandomInt: RandomInt = (maxExclusive) => {
  if (!Number.isInteger(maxExclusive) || maxExclusive <= 0 || maxExclusive > UINT32_RANGE) {
    throw new RangeError(`maxExclusive inválido: ${maxExclusive}`);
  }
  if (maxExclusive === 1) {
    return 0;
  }
  const limit = UINT32_RANGE - (UINT32_RANGE % maxExclusive);
  const buffer = new Uint32Array(1);
  for (;;) {
    crypto.getRandomValues(buffer);
    const value = buffer[0] ?? 0;
    if (value < limit) {
      return value % maxExclusive;
    }
  }
};

/** Picks `count` distinct integers from [min, max], sorted ascending. */
export function pickDistinct(
  count: number,
  min: number,
  max: number,
  randomInt: RandomInt = secureRandomInt,
): number[] {
  const pool: number[] = [];
  for (let n = min; n <= max; n += 1) {
    pool.push(n);
  }
  if (!Number.isInteger(count) || count < 0 || count > pool.length) {
    throw new RangeError(`Quantidade inválida: ${count}`);
  }
  // Partial Fisher–Yates shuffle.
  for (let i = 0; i < count; i += 1) {
    const j = i + randomInt(pool.length - i);
    const a = pool[i];
    const b = pool[j];
    if (a === undefined || b === undefined) {
      throw new Error("Índice fora do intervalo");
    }
    pool[i] = b;
    pool[j] = a;
  }
  return pool.slice(0, count).sort((x, y) => x - y);
}
