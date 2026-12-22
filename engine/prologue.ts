import type { Chapter, GameScreen, GameState } from "../types/game";

/*
 * Úvod kapitoly (prológ, kapitola II – krok 1c). Postup je v príznakoch
 * uloženia kapitoly, takže F5 aj „Pokračovať“ vrátia hráča na ten istý krok:
 *   úvod → Strážca → hláška o Inventári → karta miesta → („Som pri …“) scéna 1.
 */
export const PROLOGUE_INTRO_SEEN_FLAG = "prologue_intro_seen";
export const PROLOGUE_ITEM_RECEIVED_FLAG = "prologue_item_received";
export const PROLOGUE_PLACE_OPENED_FLAG = "prologue_place_opened";
/** Hráč na karte ťukol „Som pri …“: úvod skončil, hrá sa prvá scéna. */
export const PROLOGUE_ARRIVED_FLAG = "prologue_arrived";

/**
 * Hráč je ešte v úvode kapitoly: kapitola bez scén vždy, kapitola
 * so scénami, kým hráč na karte nepotvrdí príchod („Som pri …“).
 */
export function isPrologueActive(chapter: Chapter, gameState: GameState) {
  if (!chapter.prologue) {
    return false;
  }

  return chapter.scenes.length === 0 || !gameState.flags[PROLOGUE_ARRIVED_FLAG];
}

export type PrologueStep = "intro" | "guardian" | "received" | "place";

/** Krok prológu podľa príznakov uloženej hry. */
export function getPrologueStep(gameState: GameState): PrologueStep {
  if (gameState.flags[PROLOGUE_PLACE_OPENED_FLAG]) {
    return "place";
  }

  if (gameState.flags[PROLOGUE_ITEM_RECEIVED_FLAG]) {
    return "received";
  }

  if (gameState.flags[PROLOGUE_INTRO_SEEN_FLAG]) {
    return "guardian";
  }

  return "intro";
}

function setFlag(gameState: GameState, flagId: string): GameState {
  if (gameState.flags[flagId]) {
    return gameState;
  }

  return {
    ...gameState,
    flags: { ...gameState.flags, [flagId]: true },
  };
}

/** „Pokračovať“ na úvodnej obrazovke kapitoly. */
export function finishPrologueIntro(gameState: GameState): GameState {
  return setFlag(gameState, PROLOGUE_INTRO_SEEN_FLAG);
}

/** Strážca odovzdá predmet: pribudne do Inventára (iba raz). */
export function receivePrologueItem(
  chapter: Chapter,
  gameState: GameState
): GameState {
  const item = chapter.prologue?.item;

  if (!item) {
    return gameState;
  }

  const withFlag = setFlag(
    finishPrologueIntro(gameState),
    PROLOGUE_ITEM_RECEIVED_FLAG
  );

  if (withFlag.inventory.some((owned) => owned.id === item.id)) {
    return withFlag;
  }

  return { ...withFlag, inventory: [...withFlag.inventory, item] };
}

/** „Ísť k …“: karta miesta (predmet musí byť v Inventári). */
export function openProloguePlace(
  chapter: Chapter,
  gameState: GameState
): GameState {
  return setFlag(
    receivePrologueItem(chapter, gameState),
    PROLOGUE_PLACE_OPENED_FLAG
  );
}

/**
 * „Som pri …“ na karte miesta: úvod skončí (všetky jeho kroky ostanú
 * zapísané) a začne prvá scéna. Kapitola bez scén ostane na karte.
 */
export function arriveAtFirstScene(
  chapter: Chapter,
  gameState: GameState
): GameState {
  if (chapter.scenes.length === 0 || !chapter.prologue?.arriveLabel) {
    return gameState;
  }

  const withFlags = setFlag(
    openProloguePlace(chapter, gameState),
    PROLOGUE_ARRIVED_FLAG
  );

  return {
    ...withFlags,
    currentSceneIndex: 0,
    screen: "puzzle",
    returnScreen: undefined,
  };
}

/** Obrazovky, ktoré kapitola v úvode smie mať v uložení. */
const PROLOGUE_SCREENS: GameScreen[] = ["intro", "inventory", "artifacts", "quests"];

/**
 * Oprava uloženia kapitoly v úvode (bez scén, alebo pred „Som pri …“):
 * ostane na svojom úvode (nikdy nie „dohraná“). Platná hra sa vráti bez zmeny.
 */
export function repairPrologueState(gameState: GameState): GameState {
  const isScreenValid = PROLOGUE_SCREENS.includes(gameState.screen);
  const isCollection = isScreenValid && gameState.screen !== "intro";
  const isReturnValid =
    !isCollection || gameState.returnScreen === "intro";

  if (
    gameState.currentSceneIndex === 0 &&
    isScreenValid &&
    isReturnValid &&
    !gameState.activeNpcId &&
    !gameState.activeDialogueId &&
    !gameState.activeDialogueNodeId
  ) {
    return gameState;
  }

  return {
    ...gameState,
    currentSceneIndex: 0,
    screen: isScreenValid ? gameState.screen : "intro",
    returnScreen: isCollection ? "intro" : undefined,
    activeDialogueId: undefined,
    activeDialogueNodeId: undefined,
    activeNpcId: undefined,
  };
}
