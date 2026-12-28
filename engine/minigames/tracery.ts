import type { MiniGameSpec } from "../../types/game";

/**
 * Kružba (kapitola II, scéna 6 Gotická veža): sústredné kamenné prstence v
 * kruhovom okne. Cieľ: hlavný výrez každého prstenca je pod pevnou značkou lúča.
 *
 * Uložený stav (values) = najprv poloha každého prstenca od vonkajšieho
 * (0 = hlavný výrez pod značkou, inak o koľko krokov je za ňou v smere
 * hodinových ručičiek), potom zoznam otočení (poradie prstenca), aby „Späť o
 * krok“ fungovalo aj po F5.
 *
 * Prepojenie: ťuknutie otočí prstenec o krok v smere hodinových ručičiek a s
 * ním aj najbližší vnútornejší prstenec; vnútorný prstenec sa otáča sám.
 * Každé otočenie sa dá vrátiť (rovnaké ťuknutie zopakované `steps − 1`-krát),
 * takže z každého stavu sa dá dostať do každého a mŕtvy stav nevznikne.
 * Riešenie: zarovnať vonkajší, potom stredný, nakoniec vnútorný prstenec.
 */
export type TracerySpec = Extract<MiniGameSpec, { type: "tracery" }>;

/** Najviac zapamätaných otočení pre „Späť o krok“. */
export const TRACERY_MAX_HISTORY = 60;

function mod(value: number, steps: number) {
  return ((value % steps) + steps) % steps;
}

/** Začiatok: polohy z dát, bez otočení. */
export function createTraceryState(spec: TracerySpec): number[] {
  return spec.start.map((position) => mod(position, spec.steps));
}

/** Polohy prstencov (bez zoznamu otočení). */
export function getTraceryPositions(spec: TracerySpec, values: number[]): number[] {
  return values.slice(0, spec.start.length);
}

/** Zoznam otočení (poradie prstencov), najnovšie posledné. */
export function getTraceryHistory(spec: TracerySpec, values: number[]): number[] {
  return values.slice(spec.start.length);
}

/** Platný uložený stav: polohy v rozsahu a otočenia iba platných prstencov. */
export function isValidTraceryState(saved: unknown, spec: TracerySpec): saved is number[] {
  const rings = spec.start.length;
  return (
    Array.isArray(saved) &&
    saved.length >= rings &&
    saved.length <= rings + TRACERY_MAX_HISTORY &&
    saved.every((value, index) =>
      Number.isInteger(value) && value >= 0 && value < (index < rings ? spec.steps : rings)
    )
  );
}

/** Otočí polohy: prstenec `ring` a najbližší vnútornejší o `direction` krokov. */
export function turnTraceryPositions(spec: TracerySpec, positions: number[], ring: number, direction = 1): number[] {
  return positions.map((position, index) =>
    index === ring || index === ring + 1 ? mod(position + direction, spec.steps) : position
  );
}

/** Ťuknutie na prstenec: otočí ho (aj vnútornejší) a zapamätá si otočenie. */
export function turnTraceryRing(spec: TracerySpec, values: number[], ring: number): number[] {
  if (ring < 0 || ring >= spec.start.length) {
    return values;
  }

  const positions = turnTraceryPositions(spec, getTraceryPositions(spec, values), ring);
  const history = [...getTraceryHistory(spec, values), ring].slice(-TRACERY_MAX_HISTORY);
  return [...positions, ...history];
}

/** „Späť o krok“: vráti posledné otočenie (bez otočení nič). */
export function undoTraceryTurn(spec: TracerySpec, values: number[]): number[] {
  const history = getTraceryHistory(spec, values);

  if (history.length === 0) {
    return values;
  }

  const ring = history[history.length - 1];
  const positions = turnTraceryPositions(spec, getTraceryPositions(spec, values), ring, -1);
  return [...positions, ...history.slice(0, -1)];
}

/** Je hlavný výrez prstenca pod značkou? */
export function isTraceryRingAligned(values: number[], ring: number) {
  return values[ring] === 0;
}

/** Koľko prstencov je zarovnaných. */
export function countTraceryAligned(spec: TracerySpec, values: number[]) {
  return getTraceryPositions(spec, values).filter((position) => position === 0).length;
}

/** Sú všetky prstence zarovnané? */
export function isTracerySolved(spec: TracerySpec, values: number[]) {
  return values.length >= spec.start.length && countTraceryAligned(spec, values) === spec.start.length;
}

/** Najmenší počet ťuknutí na zarovnanie z daných polôh (postupne od vonkajšieho prstenca). */
export function getTraceryMovesLeft(spec: TracerySpec, positions: number[]) {
  let current = [...positions];
  let total = 0;

  for (let ring = 0; ring < current.length; ring += 1) {
    const taps = mod(-current[ring], spec.steps);
    for (let tap = 0; tap < taps; tap += 1) {
      current = turnTraceryPositions(spec, current, ring);
    }
    total += taps;
  }

  return total;
}
