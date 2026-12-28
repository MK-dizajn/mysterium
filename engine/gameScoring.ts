import { DEFAULT_PUZZLE_SCORE, HINT_COSTS } from "./constants";

/** Cena nápovedy podľa poradia (0 = prvá); ďalšie by stáli ako posledná. */
export function getHintCost(hintIndex: number) {
  return HINT_COSTS[Math.min(hintIndex, HINT_COSTS.length - 1)];
}

/**
 * Body za úlohu: 100 mínus cena prečítaných nápovied (5, 5, 10). Nápovedy
 * zadarmo (`freeHintIndexes`, políčko „Je hmla…“) sa neodpočítajú.
 */
export function calculatePuzzleScore(hintsUsed: number, freeHintIndexes: readonly number[] = []) {
  // Volanie cez .map() pošle ako druhý argument poradie – nie je to zoznam.
  const freeIndexes = Array.isArray(freeHintIndexes) ? freeHintIndexes : [];
  let cost = 0;

  for (let index = 0; index < hintsUsed; index += 1) {
    if (!freeIndexes.includes(index)) {
      cost += getHintCost(index);
    }
  }

  return Math.max(0, DEFAULT_PUZZLE_SCORE - cost);
}
