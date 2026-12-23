import type { GameState, Scene } from "../types/game";
import { getPuzzleSolvedFlagId } from "./gameProgress";

/*
 * Tichá zastávka (kapitola II, scéna 3 Rybné námestie): bez úlohy, nápovedí,
 * mini hry, bodov, pokuty, zvukov a predmetov. Postup sa ukladá iba príznakmi,
 * takže F5 vráti hráča na tú istú obrazovku:
 * 1. karta miesta a pátračova poznámka (ako pri iných scénach, obrazovka „puzzle“),
 * 2. po poznámke História miesta (obrazovka „history“, `enterQuietStop`),
 * 3. tichý okamih (po prečítaní histórie, príznak `historyReadFlagId`),
 * 4. symbol do Zápisníka symbolov (po tichom okamihu príznak „scéna splnená“,
 *    `completeQuietStop`), potom „Pokračovať“ ako po každej Histórii miesta.
 */

/** Je scéna tichá zastávka? */
export function isQuietStop(scene: Scene | undefined) {
  return Boolean(scene?.quietStop);
}

/** Po pátračovej poznámke: zapíše príznak poznámky a ukáže Históriu miesta (body sa nemenia). */
export function enterQuietStop(gameState: GameState, scene: Scene): GameState {
  if (!scene.quietStop || gameState.screen !== "puzzle") {
    return gameState;
  }

  return {
    ...gameState,
    screen: "history",
    flags: scene.opening
      ? { ...gameState.flags, [scene.opening.seenFlagId]: true }
      : gameState.flags,
  };
}

/** Hráč prečítal Históriu miesta: ďalej tichý okamih. */
export function readQuietHistory(gameState: GameState, scene: Scene): GameState {
  const quietStop = scene.quietStop;

  if (!quietStop || gameState.flags[quietStop.historyReadFlagId]) {
    return gameState;
  }

  return {
    ...gameState,
    flags: { ...gameState.flags, [quietStop.historyReadFlagId]: true },
  };
}

/**
 * Po tichom okamihu: scéna je splnená (príznak ako pri vyriešenej úlohe, aby
 * fungovalo pokračovanie, oprava uloženia a Zápisník symbolov). Body sa nemenia.
 */
export function completeQuietStop(gameState: GameState, scene: Scene): GameState {
  const solvedFlagId = getPuzzleSolvedFlagId(scene);

  if (!scene.quietStop || gameState.flags[solvedFlagId]) {
    return gameState;
  }

  return {
    ...gameState,
    flags: {
      ...gameState.flags,
      [scene.quietStop.historyReadFlagId]: true,
      [solvedFlagId]: true,
    },
  };
}

/** Krok tichej zastávky na obrazovke Histórie (podľa príznakov). */
export function getQuietStopStep(gameState: GameState, scene: Scene) {
  if (!scene.quietStop) {
    return null;
  }

  if (gameState.flags[getPuzzleSolvedFlagId(scene)]) {
    return "symbol" as const;
  }

  return gameState.flags[scene.quietStop.historyReadFlagId]
    ? ("moment" as const)
    : ("history" as const);
}

/**
 * Pre súhrn bodov po scénach (príde so záverom kapitoly II): tichá zastávka
 * namiesto bodov ukáže svoj text („Tichá zastávka“), ostatné scény null.
 */
export function getSceneScoreLabel(scene: Scene): string | null {
  return scene.quietStop?.scoreLabel ?? null;
}
