import type { GameState, Scene } from "../types/game";

/**
 * Políčko „Je hmla…“ pri úlohe (kapitola II, scéna 7 Starý most). Zaškrtnuté
 * políčko je príznak `fogOption.flagId`. Nápoveda otvorená počas zaškrtnutia
 * dostane vlastný príznak „zadarmo“ a ten ostane aj po odškrtnutí; nápovedy
 * otvorené predtým ostávajú zaplatené. Nič nové sa do uloženia nepridáva,
 * všetko sú obyčajné príznaky (flags).
 */

/** Príznak nápovedy zadarmo (index od 0). */
export function getFreeHintFlagId(scene: Scene, hintIndex: number): string | null {
  const fog = scene.puzzle?.fogOption;
  return fog ? `${fog.flagId}_napoveda_${hintIndex + 1}_zadarmo` : null;
}

export function isPuzzleFogOn(gameState: GameState, scene: Scene): boolean {
  const fog = scene.puzzle?.fogOption;
  return Boolean(fog && gameState.flags[fog.flagId]);
}

/** Zaškrtne alebo odškrtne políčko; už zadarmo otvorené nápovedy nemení. */
export function setPuzzleFog(gameState: GameState, scene: Scene, isOn: boolean): GameState {
  const fog = scene.puzzle?.fogOption;

  if (!fog || Boolean(gameState.flags[fog.flagId]) === isOn) {
    return gameState;
  }

  return {
    ...gameState,
    flags: { ...gameState.flags, [fog.flagId]: isOn },
  };
}

export function isHintFree(gameState: GameState, scene: Scene, hintIndex: number): boolean {
  const flagId = getFreeHintFlagId(scene, hintIndex);
  return Boolean(flagId && gameState.flags[flagId]);
}

/** Indexy prečítaných nápovedí, ktoré boli zadarmo. */
export function getFreeHintIndexes(gameState: GameState, scene: Scene, hintsUsed: number): number[] {
  return Array.from({ length: hintsUsed }, (_, index) => index).filter((index) =>
    isHintFree(gameState, scene, index)
  );
}
