import type { MiniGameSpec } from "../../types/game";

type ScalesSpec = Extract<MiniGameSpec, { type: "scales" }>;

/**
 * Lekárnické váhy (scéna 3). Stav je pole čísel: na prvom mieste poradie
 * kola (0, 1, 2…), za ním závažia na pravej miske v poradí položenia
 * (aby fungovalo „Zobrať späť“). Ukladá sa ako hodnoty mini hry.
 */

/** Začiatok: prvé kolo, prázdna miska. */
export function createScalesState(spec: ScalesSpec): number[] {
  void spec;
  return [0];
}

export function getScalesRound(state: number[]) {
  return state[0] ?? 0;
}

/** Závažia na pravej miske v poradí položenia. */
export function getScalesPlaced(state: number[]) {
  return state.slice(1);
}

/** Hmotnosť na oboch miskách a rozdiel (kladný = pravá je ťažšia). */
export function getScalesBalance(spec: ScalesSpec, state: number[]) {
  const left = spec.rounds[getScalesRound(state)]?.mass ?? 0;
  const right = getScalesPlaced(state).reduce((sum, value) => sum + value, 0);

  return { left, right, difference: right - left };
}

export function isScalesRoundBalanced(spec: ScalesSpec, state: number[]) {
  return getScalesBalance(spec, state).difference === 0;
}

/** Je vyrovnané posledné kolo? */
export function isScalesSolved(spec: ScalesSpec, state: number[]) {
  return getScalesRound(state) === spec.rounds.length - 1 && isScalesRoundBalanced(spec, state);
}

/** Položí závažie na pravú misku (iba závažie z podnosu, každé raz, nie po vyrovnaní). */
export function placeScalesWeight(spec: ScalesSpec, state: number[], value: number): number[] {
  if (
    !spec.weights.includes(value) ||
    getScalesPlaced(state).includes(value) ||
    isScalesRoundBalanced(spec, state)
  ) {
    return state;
  }

  return [...state, value];
}

/** Vráti závažie z misky na podnos. */
export function removeScalesWeight(spec: ScalesSpec, state: number[], value: number): number[] {
  if (!getScalesPlaced(state).includes(value) || isScalesRoundBalanced(spec, state)) {
    return state;
  }

  return [getScalesRound(state), ...getScalesPlaced(state).filter((placed) => placed !== value)];
}

/** „Zobrať späť“: vráti naposledy položené závažie. */
export function takeBackScalesWeight(spec: ScalesSpec, state: number[]): number[] {
  const placed = getScalesPlaced(state);

  return placed.length ? removeScalesWeight(spec, state, placed[placed.length - 1]) : state;
}

/** Ďalšie kolo s prázdnou miskou (po poslednom kole sa stav nemení). */
export function advanceScalesRound(spec: ScalesSpec, state: number[]): number[] {
  const round = getScalesRound(state);

  return round < spec.rounds.length - 1 ? [round + 1] : state;
}

/**
 * Je uložený stav platný? Kolo z rozsahu, závažia iba z podnosu a každé najviac raz.
 * Poškodený stav: hra začne odznova (prvé kolo, prázdna miska).
 */
export function isValidScalesState(state: unknown, spec: ScalesSpec): state is number[] {
  if (!Array.isArray(state) || state.length < 1 || state.length > spec.weights.length + 1) {
    return false;
  }

  const [round, ...placed] = state;

  return (
    Number.isInteger(round) &&
    round >= 0 &&
    round < spec.rounds.length &&
    placed.every((value) => spec.weights.includes(value)) &&
    new Set(placed).size === placed.length
  );
}

/**
 * Všetky súčty, ktoré sa môžu na pravej miske objaviť (každá kombinácia závaží).
 * Test nimi overí, že sa nikdy neukáže číslo z úlohy scény.
 */
export function getScalesPossibleSums(spec: ScalesSpec) {
  const sums = new Set<number>([0]);

  for (const weight of spec.weights) {
    for (const sum of [...sums]) {
      sums.add(sum + weight);
    }
  }

  return [...sums].sort((a, b) => a - b);
}
