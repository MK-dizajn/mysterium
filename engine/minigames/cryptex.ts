import type { MiniGameSpec } from "../../types/game";

type CryptexSpec = Extract<MiniGameSpec, { type: "cryptex" }>;

/**
 * Kryptex (scéna 4): valec s krúžkami číslic 0–9. Stav je pole číslic
 * (jedna na krúžok), začiatok samé nuly, aby nič nenapovedal.
 */

/** Začiatok: všetky krúžky na 0. */
export function createCryptexState(spec: CryptexSpec): number[] {
  return Array.from({ length: spec.answer.length }, () => 0);
}

/** Otočí jeden krúžok o steps číslic (dokola: po 9 príde 0, pred 0 je 9). */
export function turnCryptexRing(state: number[], ringIndex: number, steps: number): number[] {
  if (ringIndex < 0 || ringIndex >= state.length || !Number.isInteger(steps)) {
    return state;
  }

  return state.map((value, index) =>
    index === ringIndex ? (((value + steps) % 10) + 10) % 10 : value
  );
}

/** Je na krúžkoch nastavený správny údaj z miesta? */
export function isCryptexSolved(spec: CryptexSpec, state: number[]) {
  return state.length === spec.answer.length && state.join("") === spec.answer;
}

/** Je uložený stav platný (správny počet krúžkov, celé číslice 0–9)? */
export function isValidCryptexState(state: unknown, ringCount: number): state is number[] {
  return (
    Array.isArray(state) &&
    state.length === ringCount &&
    state.every((value) => Number.isInteger(value) && value >= 0 && value <= 9)
  );
}
