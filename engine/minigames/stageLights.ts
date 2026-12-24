import type { GameState, MiniGameSavedState, Quest, Scene, StageLightsZone } from "../../types/game";
import { markCodeDigitFound, skipCodeDigit } from "../codeNotebook";
import { runSceneEvents } from "../events";
import { SKIP_PENALTY } from "../constants";

/**
 * Svetlá na javisku (kapitola II, scéna 1): pásma priečelia zhora nadol.
 * Uložený stav (values) = indexy rozsvietených pásiem, vzostupne.
 */
export const STAGE_LIGHTS_ZONES: readonly StageLightsZone[] = [
  "sudosie",
  "napis",
  "medailony",
  "balkon",
  "vchody",
];

/** Začiatok: všetko tmavé. */
export function createStageLightsState(): number[] {
  return [];
}

/** Platný uložený stav: rôzne celé čísla 0–4 vzostupne. */
export function isValidStageLightsState(saved: unknown): saved is number[] {
  return (
    Array.isArray(saved) &&
    saved.length <= STAGE_LIGHTS_ZONES.length &&
    saved.every(
      (value, index) =>
        Number.isInteger(value) &&
        value >= 0 &&
        value < STAGE_LIGHTS_ZONES.length &&
        (index === 0 || value > saved[index - 1])
    )
  );
}

/** Patrí štítok (pásmo `labelZone`) do pásma s indexom `zoneIndex`? */
export function isStageLabelCorrect(labelZone: StageLightsZone, zoneIndex: number) {
  return STAGE_LIGHTS_ZONES[zoneIndex] === labelZone;
}

/** Rozsvieti pásmo (ak je štítok správny); inak stav nemení. */
export function placeStageLabel(
  values: number[],
  labelZone: StageLightsZone,
  zoneIndex: number
): number[] {
  if (!isStageLabelCorrect(labelZone, zoneIndex) || values.includes(zoneIndex)) {
    return values;
  }

  return [...values, zoneIndex].sort((a, b) => a - b);
}

/** Sú rozsvietené všetky pásma? */
export function isStageLightsSolved(values: number[]) {
  return values.length === STAGE_LIGHTS_ZONES.length;
}

/** Rozsvietené pásma ako mená (pre kresbu). */
export function getLitStageZones(values: number[]): StageLightsZone[] {
  return values.map((index) => STAGE_LIGHTS_ZONES[index]).filter(Boolean);
}

/* ===== Mini hra scény (po vyriešení úlohy, pred Históriou miesta) ===== */

/** Je mini hra scény hotová (alebo scéna žiadnu nemá)? */
export function isSceneMiniGameDone(gameState: GameState, scene: Scene) {
  return !scene.minigame || Boolean(gameState.flags[scene.minigame.doneFlagId]);
}

/**
 * Mini hra scény skončila: vyriešená, alebo preskočená. Uloží príznak a spustí
 * udalosti `minigameDone` (predmety za hru). Hra bez číslice (`codeItemId`)
 * body nemení, iba preskočenie bez `freeSkip` stojí pokutu (Most SNP). S číslicou: po vyriešení je číslica nájdená; po preskočení sa
 * odhalí a strhne sa pokuta (nie pri `freeSkip` a pri preskočení pre čítačku).
 * Opakované volanie nič nezdvojí.
 */
export function completeSceneMiniGame(
  gameState: GameState,
  scene: Scene,
  result: { skipped: boolean; free?: boolean } = { skipped: false },
  questDefinitions: Quest[] = []
): GameState {
  const minigame = scene.minigame;

  if (!minigame || gameState.flags[minigame.doneFlagId]) {
    return gameState;
  }

  const doneState = runSceneEvents(
    {
      ...gameState,
      flags: { ...gameState.flags, [minigame.doneFlagId]: true },
    },
    scene,
    "minigameDone",
    questDefinitions
  );

  if (!minigame.codeItemId) {
    // Hra bez číslice s pokutou (Most SNP): preskočenie −10 bodov, pre čítačku
    // a pri `freeSkip` (scéna 1) bez pokuty. Vyriešenie body nemení.
    return result.skipped && !result.free && !minigame.spec.freeSkip
      ? { ...doneState, score: Math.max(0, doneState.score - SKIP_PENALTY) }
      : doneState;
  }

  return result.skipped
    ? skipCodeDigit(doneState, minigame.codeItemId, {
        free: Boolean(result.free || minigame.spec.freeSkip),
      })
    : markCodeDigitFound(doneState, minigame.codeItemId);
}

/** Uložený stav mini hry scény. */
export function getSceneMiniGameState(
  gameState: GameState,
  scene: Scene
): MiniGameSavedState | undefined {
  return scene.minigame ? gameState.minigameState?.[scene.minigame.id] : undefined;
}
