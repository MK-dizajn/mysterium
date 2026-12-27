import type { MiniGameSpec } from "../../types/game";

/**
 * Hviezdna mapa (kapitola II, scéna 5 Sad Janka Kráľa): hráč spája dvojice
 * hviezd podľa pátračovho náčrtu.
 *
 * Uložený stav (values) = pre každú úsečku zo `spec.edges` 1 (svieti) alebo 0.
 * Správna dvojica úsečku rozsvieti, chybná nič nemení (bez trestu). Spojenú
 * úsečku nejde zrušiť a každú nespojenú ide vždy spojiť, takže hra sa nikdy
 * nezasekne. Výber prvej hviezdy sa neukladá (po F5 sa začína novou dvojicou).
 *
 * Hviezdy na oblohe: najprv hviezdy súhvezdia, potom klamlivé. Poradie mien
 * pre čítačku je zamiešané semienkom (vždy rovnako), aby neprezradilo tvar.
 */
export type StarMapSpec = Extract<MiniGameSpec, { type: "starMap" }>;

export type StarMapPoint = { x: number; y: number; index: number; isDecoy: boolean };

/** Všetky hviezdy na oblohe: súhvezdie (index 0 až n − 1), potom klamlivé. */
export function getStarMapPoints(spec: StarMapSpec): StarMapPoint[] {
  return [
    ...spec.stars.map((star, index) => ({ ...star, index, isDecoy: false })),
    ...spec.decoys.map((star, index) => ({ ...star, index: spec.stars.length + index, isDecoy: true })),
  ];
}

/** Začiatok: žiadna úsečka nesvieti. */
export function createStarMapState(spec: StarMapSpec): number[] {
  return spec.edges.map(() => 0);
}

/** Platný uložený stav (dĺžka a iba 0 alebo 1). */
export function isValidStarMapState(saved: unknown, spec: StarMapSpec): saved is number[] {
  return (
    Array.isArray(saved) &&
    saved.length === spec.edges.length &&
    saved.every((value) => value === 0 || value === 1)
  );
}

/** Úsečka medzi dvoma hviezdami (poradie hviezd nehrá rolu), alebo −1. */
export function findStarMapEdge(spec: StarMapSpec, first: number, second: number) {
  return spec.edges.findIndex(
    ([a, b]) => (a === first && b === second) || (a === second && b === first)
  );
}

export type StarMapLinkResult = { values: number[]; result: "linked" | "repeat" | "wrong" };

/** Hráč spojil dve hviezdy: rozsvieti úsečku, alebo nič (chybná či už svietiaca dvojica). */
export function linkStarMapPair(
  spec: StarMapSpec,
  values: number[],
  first: number,
  second: number
): StarMapLinkResult {
  const edge = first === second ? -1 : findStarMapEdge(spec, first, second);

  if (edge < 0) {
    return { values, result: "wrong" };
  }

  if (values[edge] === 1) {
    return { values, result: "repeat" };
  }

  const next = [...values];
  next[edge] = 1;
  return { values: next, result: "linked" };
}

/** Koľko úsečiek svieti. */
export function countStarMapLinks(values: number[]) {
  return values.filter((value) => value === 1).length;
}

/** Svietia všetky úsečky? */
export function isStarMapSolved(spec: StarMapSpec, values: number[]) {
  return values.length === spec.edges.length && values.every((value) => value === 1);
}

/**
 * Mená hviezd pre čítačku: „Hviezda 1“ až „Hviezda N“ v zamiešanom poradí
 * (vráti číslo mena pre každú hviezdu z `getStarMapPoints`).
 */
export function getStarMapNameNumbers(spec: StarMapSpec): number[] {
  const count = spec.stars.length + spec.decoys.length;
  const order = Array.from({ length: count }, (_, index) => index);
  let seed = spec.seed >>> 0 || 1;

  for (let index = count - 1; index > 0; index -= 1) {
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
    const swap = seed % (index + 1);
    [order[index], order[swap]] = [order[swap], order[index]];
  }

  // order[k] = hviezda, ktorá dostane meno k + 1
  const numbers = new Array<number>(count);
  order.forEach((star, position) => {
    numbers[star] = position + 1;
  });
  return numbers;
}

/** Najmenšia vzdialenosť bodu od úsečky (pre test rozmiestnenia klamlivých hviezd). */
export function getStarMapSegmentDistance(
  point: { x: number; y: number },
  from: { x: number; y: number },
  to: { x: number; y: number }
) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = dx * dx + dy * dy;
  const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((point.x - from.x) * dx + (point.y - from.y) * dy) / length));
  return Math.hypot(point.x - from.x - t * dx, point.y - from.y - t * dy);
}
