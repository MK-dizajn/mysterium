import type { MiniGameSpec } from "../../types/game";

/**
 * Napni laná (kapitola II, scéna 4 Most SNP): mostovka pod lanami sa prehýba.
 *
 * Uložený stav (values) = napnutie každého lana (0 až tensionSteps − 1), v
 * poradí od brehu k pylónu. Ťuknutie napne lano o stupeň; po poslednom stupni
 * sa lano povolí na začiatok (cyklicky), takže sa hra nikdy nezasekne a
 * „Znova“ je iba pomocné.
 *
 * Výška úseku mostovky pod lanom = 2 × jeho lano + susedné laná. Úsek leží
 * rovno, keď je výška presne taká ako pri riešení (`spec.solution`); nižšie je
 * prehnutý, vyššie príliš napnutý. Riešenie z dát je jediné (sústava s
 * maticou 2-1 je regulárna), poradie ťuknutí na výsledok nevplýva.
 */
export type BridgeCablesSpec = Extract<MiniGameSpec, { type: "bridgeCables" }>;

export type BridgeSegmentState = "level" | "sag" | "tight";

/** Výška úsekov pre dané napnutie lán (úsek pod lanom a trochu od susedov). */
function getLift(tensions: number[]) {
  return tensions.map(
    (tension, index) => 2 * tension + (tensions[index - 1] ?? 0) + (tensions[index + 1] ?? 0)
  );
}

/** Začiatok: všetky laná povolené. */
export function createBridgeCablesState(spec: BridgeCablesSpec): number[] {
  return spec.cableNames.map(() => 0);
}

/** Platný uložený stav (dĺžka a rozsah napnutia). */
export function isValidBridgeCablesState(saved: unknown, spec: BridgeCablesSpec): saved is number[] {
  return (
    Array.isArray(saved) &&
    saved.length === spec.cableNames.length &&
    saved.every((value) => Number.isInteger(value) && value >= 0 && value < spec.tensionSteps)
  );
}

/** Napne lano o stupeň (po poslednom stupni späť na začiatok). */
export function tightenBridgeCable(spec: BridgeCablesSpec, values: number[], cableIndex: number) {
  if (cableIndex < 0 || cableIndex >= spec.cableNames.length) {
    return values;
  }

  const next = [...values];
  next[cableIndex] = ((next[cableIndex] ?? 0) + 1) % spec.tensionSteps;
  return next;
}

/**
 * Odchýlka každého úseku od rovnej mostovky: 0 = rovno, záporná = prehnutý
 * (o koľko chýba), kladná = príliš napnutý.
 */
export function getBridgeDeck(spec: BridgeCablesSpec, values: number[]) {
  const target = getLift(spec.solution);
  return getLift(values).map((lift, index) => lift - target[index]);
}

/** Stav úseku podľa odchýlky. */
export function getBridgeSegmentState(offset: number): BridgeSegmentState {
  return offset === 0 ? "level" : offset < 0 ? "sag" : "tight";
}

/** Leží celá mostovka rovno? */
export function isBridgeCablesSolved(spec: BridgeCablesSpec, values: number[]) {
  return getBridgeDeck(spec, values).every((offset) => offset === 0);
}

/**
 * Koľkokrát ešte ťuknúť na každé lano, aby bol most rovný (bez „Znova“, vďaka
 * cyklickému napnutiu z každého stavu).
 */
export function getBridgeTapsToSolve(spec: BridgeCablesSpec, values: number[]) {
  return spec.solution.map(
    (goal, index) => (((goal - (values[index] ?? 0)) % spec.tensionSteps) + spec.tensionSteps) % spec.tensionSteps
  );
}
