import type { Chapter, GameState, Quest, Scene } from "../types/game";
import { runSceneEvents } from "./events";
import { isSceneMiniGameDone } from "./minigames/stageLights";

/*
 * Obrad s kľúčom (kapitola II, scéna 2, 23. 12. 2026): po mini hre sa na
 * spodnej obruči fontány objaví výklenok, hráč doň vloží mincu a za odsunutým
 * kusom bočnej steny nájde Tieňovú dosku II. Bez bodov, chýb, pokuty a zdržania.
 * Kľúč (minca) ostáva v Inventári. Postup sa ukladá príznakom (F5) a odmena
 * (udalosť `keyUsed`) príde iba raz.
 */

/** Je obrad hotový (alebo ho scéna nemá)? */
export function isKeyRitualDone(gameState: GameState, scene: Scene) {
  return !scene.keyRitual || Boolean(gameState.flags[scene.keyRitual.doneFlagId]);
}

/** Čaká obrad na hráča? (po mini hre, kým kľúč nevložil) */
export function isKeyRitualPending(gameState: GameState, scene: Scene) {
  return Boolean(scene.keyRitual) && isSceneMiniGameDone(gameState, scene) && !isKeyRitualDone(gameState, scene);
}

/**
 * Hráč vložil kľúč: zapíše príznak a spustí udalosti `keyUsed` (odmena).
 * Pred koncom mini hry a po obrade nerobí nič, takže opakované ťuknutie ani
 * F5 nič nezdvojí. Body sa nemenia, kľúč sa z Inventára neodoberá.
 */
export function insertSceneKey(
  gameState: GameState,
  scene: Scene,
  questDefinitions: Quest[] = []
): GameState {
  const ritual = scene.keyRitual;

  if (!ritual || !isKeyRitualPending(gameState, scene)) {
    return gameState;
  }

  return runSceneEvents(
    {
      ...gameState,
      flags: { ...gameState.flags, [ritual.doneFlagId]: true },
    },
    scene,
    "keyUsed",
    questDefinitions
  );
}

/**
 * Oprava starého uloženia (pred obradom dostal hráč dosku hneď po mini hre):
 * - kto už má odmenu v Inventári, má obrad hotový (bez opakovania),
 * - kto je už za scénou s obradom a odmenu nemá, dostane ju (nesmie mu chýbať).
 * Inak sa nič nemení.
 */
export function migrateKeyRitualSave(gameState: GameState, chapter: Chapter, questDefinitions: Quest[] = []): GameState {
  return chapter.scenes.reduce((state, scene, sceneIndex) => {
    const ritual = scene.keyRitual;

    if (!ritual || state.flags[ritual.doneFlagId]) {
      return state;
    }

    if (state.inventory.some((item) => item.id === ritual.rewardItemId)) {
      return { ...state, flags: { ...state.flags, [ritual.doneFlagId]: true } };
    }

    if (state.currentSceneIndex > sceneIndex && isSceneMiniGameDone(state, scene)) {
      return insertSceneKey(state, scene, questDefinitions);
    }

    return state;
  }, gameState);
}
