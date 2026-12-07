import type { MiniGameSpec } from "../../types/game";

type SlidingPuzzleSpec = Extract<MiniGameSpec, { type: "slidingPuzzle" }>;

/**
 * Posuvné puzzle (scéna 2): mriežka size × size, jedno voľné miesto.
 * Stav je pole pozícií: state[pozícia] = číslo dielika (0 až n − 2),
 * voľné miesto má číslo n − 1. Poskladané: state[i] === i.
 */

export type SlideDirection = "left" | "right" | "up" | "down";

/** Poskladaný stav (každý dielik na svojom mieste, voľné miesto vpravo dole). */
export function createSolvedSlidingState(size: number): number[] {
  return Array.from({ length: size * size }, (_, index) => index);
}

/** Číslo voľného miesta (posledný „dielik“). */
export function getEmptyTile(state: number[]) {
  return state.length - 1;
}

/** Pozícia voľného miesta. */
export function getEmptyPosition(state: number[]) {
  return state.indexOf(getEmptyTile(state));
}

/** Malý deterministický generátor (rovnaké zamiešanie na každom zariadení). */
function nextRandom(seed: number) {
  return (Math.imul(seed, 1103515245) + 12345) >>> 0;
}

/**
 * Smer, ktorým sa dielik na pozícii posunie do voľného miesta,
 * alebo null, ak s voľným miestom nesusedí.
 */
export function getSlideDirection(
  state: number[],
  size: number,
  position: number
): SlideDirection | null {
  const empty = getEmptyPosition(state);
  const row = Math.floor(position / size);
  const col = position % size;
  const emptyRow = Math.floor(empty / size);
  const emptyCol = empty % size;

  if (row === emptyRow && col === emptyCol + 1) return "left";
  if (row === emptyRow && col === emptyCol - 1) return "right";
  if (col === emptyCol && row === emptyRow + 1) return "up";
  if (col === emptyCol && row === emptyRow - 1) return "down";

  return null;
}

/** Posunie dielik na pozícii do voľného miesta; nesusediaci dielik nič nezmení. */
export function moveSlidingTile(
  state: number[],
  size: number,
  position: number
): number[] {
  if (getSlideDirection(state, size, position) === null) {
    return state;
  }

  const empty = getEmptyPosition(state);
  const next = [...state];
  next[empty] = state[position];
  next[position] = state[empty];

  return next;
}

/** Pozícia dielika, ktorý sa po stlačení šípky posunie do voľného miesta. */
export function getPositionForArrow(
  state: number[],
  size: number,
  direction: SlideDirection
): number | null {
  const empty = getEmptyPosition(state);
  const row = Math.floor(empty / size);
  const col = empty % size;

  // Šípka doľava posunie doľava dielik, ktorý je vpravo od voľného miesta, atď.
  if (direction === "left" && col < size - 1) return empty + 1;
  if (direction === "right" && col > 0) return empty - 1;
  if (direction === "up" && row < size - 1) return empty + size;
  if (direction === "down" && row > 0) return empty - size;

  return null;
}

/** Je obrázok poskladaný? */
export function isSlidingSolved(state: number[]) {
  return state.every((tile, position) => tile === position);
}

/** Je uložený stav platný (permutácia správnej dĺžky)? */
export function isValidSlidingState(state: unknown, size: number): state is number[] {
  if (!Array.isArray(state) || state.length !== size * size) {
    return false;
  }

  const seen = new Set(state);

  return (
    seen.size === state.length &&
    state.every((tile) => Number.isInteger(tile) && tile >= 0 && tile < state.length)
  );
}

/**
 * Začiatočné rozloženie: z poskladaného stavu urobí shuffleMoves platných
 * ťahov (bez okamžitého vrátenia), takže je vždy riešiteľné a vždy rovnaké.
 * Ak by náhodou vyšlo poskladané, pokračuje ďalšími ťahmi.
 */
export function createSlidingPuzzleState(spec: SlidingPuzzleSpec): number[] {
  const { size } = spec;
  let state = createSolvedSlidingState(size);
  let seed = spec.seed >>> 0;
  let previousEmpty = -1;
  let moves = 0;

  while (moves < spec.shuffleMoves || isSlidingSolved(state)) {
    const empty = getEmptyPosition(state);
    const candidates = state
      .map((_, position) => position)
      .filter(
        (position) =>
          position !== previousEmpty &&
          getSlideDirection(state, size, position) !== null
      );

    seed = nextRandom(seed);
    const position = candidates[seed % candidates.length];
    state = moveSlidingTile(state, size, position);
    previousEmpty = empty;
    moves += 1;
  }

  return state;
}

/** Písmeno dielika pre nápovedu a čítačku (A, B, C…). */
export function getTileLetter(tile: number) {
  return String.fromCharCode(65 + tile);
}
