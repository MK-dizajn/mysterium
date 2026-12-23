import type { ChapterId, Game, GameState } from "../types/game";
import {
  ACTIVE_CHAPTER_KEY,
  CHAPTERS_BACKUP_KEY,
  SAVE_KEY,
  getChapterSaveKey,
} from "./constants";
import { migrateFinishedSaveToFinale } from "./finale";
import {
  createNewGameState,
  migrateUpcomingSaveToNextScene,
} from "./gameEngine";
import { repairGameProgress } from "./gameProgress";
import { migrateKeyRitualSave } from "./keyRitual";

/*
 * Uloženie po kapitolách (krok 1b, 21. 12. 2026):
 * - kapitola I (prvá v dátach) ostáva pod „mysterium-progress-v2“ bez zmeny,
 * - ďalšie kapitoly majú vlastný kľúč (getChapterSaveKey),
 * - ukazovateľ poslednej hranej kapitoly (ACTIVE_CHAPTER_KEY) určuje „Pokračovať“;
 *   ak chýba, je poškodený alebo ukazuje na neexistujúcu kapitolu, platí kapitola I,
 * - pri prvom spustení sa uloženie kapitoly I raz zálohuje (CHAPTERS_BACKUP_KEY).
 * Zálohy a odložené poškodené záznamy majú názov podľa kľúča svojej kapitoly,
 * pri kapitole I sú teda rovnaké ako doteraz.
 */
const corruptedKey = (key: string) => `${key}-corrupted`;
const repairBackupKey = (key: string) => `${key}-backup-before-repair`;
/** Uloženie dohranej hry pred prevodom do finále (zapíše sa iba raz). */
const finaleBackupKey = (key: string) => `${key}-backup-before-finale`;

// Neplatné číslo kapitoly alebo scény nenahrádzame nulou, ale označíme ho,
// aby ho repairGameProgress rozpoznal a hráča poslal na správne miesto.
const INVALID_INDEX = -1;

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) && value.every((item) => typeof item === "string")
  );
}

/**
 * Doplní chýbajúce alebo poškodené polia zo staršieho uloženia
 * predvolenými hodnotami, aby obnovená hra nespadla.
 */
function normalizeGameState(value: unknown): GameState | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const saved = value as Partial<GameState>;
  const defaults = createNewGameState();

  return {
    ...defaults,
    ...saved,
    currentChapterIndex: isNonNegativeInteger(saved.currentChapterIndex)
      ? saved.currentChapterIndex
      : INVALID_INDEX,
    currentSceneIndex: isNonNegativeInteger(saved.currentSceneIndex)
      ? saved.currentSceneIndex
      : INVALID_INDEX,
    score:
      typeof saved.score === "number" && Number.isFinite(saved.score)
        ? saved.score
        : defaults.score,
    artifacts: Array.isArray(saved.artifacts)
      ? saved.artifacts
      : defaults.artifacts,
    inventory: Array.isArray(saved.inventory)
      ? saved.inventory
      : defaults.inventory,
    quests: Array.isArray(saved.quests) ? saved.quests : defaults.quests,
    flags:
      saved.flags && typeof saved.flags === "object" && !Array.isArray(saved.flags)
        ? saved.flags
        : defaults.flags,
    hintsUsed:
      saved.hintsUsed &&
      typeof saved.hintsUsed === "object" &&
      !Array.isArray(saved.hintsUsed)
        ? saved.hintsUsed
        : defaults.hintsUsed,
    foundCodeItemIds: isStringArray(saved.foundCodeItemIds)
      ? saved.foundCodeItemIds
      : defaults.foundCodeItemIds,
    revealedCodeItemIds: isStringArray(saved.revealedCodeItemIds)
      ? saved.revealedCodeItemIds
      : defaults.revealedCodeItemIds,
    // Od mini hier (N0); staršie uloženia ich nemajú – doplnia sa prázdne.
    skippedCodeItemIds: isStringArray(saved.skippedCodeItemIds)
      ? saved.skippedCodeItemIds
      : defaults.skippedCodeItemIds,
    minigameState:
      saved.minigameState &&
      typeof saved.minigameState === "object" &&
      !Array.isArray(saved.minigameState)
        ? saved.minigameState
        : defaults.minigameState,
  };
}

function getFirstChapterId(game: Game) {
  return game.chapters[0]?.id ?? "";
}

/** Kľúč uloženia kapitoly s daným id (kapitola I = doterajší kľúč). */
export function getSaveKeyForChapter(game: Game, chapterId: ChapterId) {
  return getChapterSaveKey(chapterId, getFirstChapterId(game));
}

/** Kľúč, pod ktorý patrí uložená hra (podľa jej kapitoly). */
function getSaveKeyForState(game: Game, gameState: GameState) {
  const chapter = game.chapters[gameState.currentChapterIndex];
  return chapter ? getSaveKeyForChapter(game, chapter.id) : SAVE_KEY;
}

function loadGameStateFromKey(key: string): GameState | null {
  let savedProgress: string | null;

  try {
    savedProgress = localStorage.getItem(key);
  } catch {
    return null;
  }

  if (!savedProgress) {
    return null;
  }

  let gameState: GameState | null = null;

  try {
    gameState = normalizeGameState(JSON.parse(savedProgress));
  } catch {
    gameState = null;
  }

  if (!gameState) {
    // Poškodený záznam nemažeme, iba ho odložíme bokom pre prípadnú obnovu.
    try {
      localStorage.setItem(corruptedKey(key), savedProgress);
    } catch {
      // Úložisko nie je dostupné, nič viac sa nedá urobiť.
    }
  }

  return gameState;
}

/** Uložená hra kapitoly I (doterajší kľúč). */
export function loadGameState(): GameState | null {
  return loadGameStateFromKey(SAVE_KEY);
}

/**
 * Obrazovku truhlice po akte hra už nepoužíva (krok B2). Uloženie
 * pred truhlicou pokračuje koncom aktu, číslo scény aj akt už sedia.
 */
function migrateRemovedScreens(gameState: GameState): GameState {
  if (gameState.screen !== "actChest") {
    return gameState;
  }

  return {
    ...gameState,
    screen: "actTransition",
  };
}

/**
 * Načíta uloženú hru kapitoly (bez id kapitola I) a ak ukazuje na neexistujúcu
 * kapitolu alebo scénu alebo na obrazovku, ktorá už neexistuje, opraví ju. Hru
 * dohranú pred finále presunie do finále. Pôvodné uloženie sa pred opravou aj
 * pred prevodom do finále odloží pod samostatný kľúč. Oprava sa zapíše vždy
 * iba pod kľúč tej istej kapitoly.
 */
export function loadRepairedGameState(
  game: Game,
  chapterId: ChapterId = getFirstChapterId(game)
): GameState | null {
  const key = getSaveKeyForChapter(game, chapterId);
  const isFirstChapter = key === SAVE_KEY;
  const gameState = loadGameStateFromKey(key);

  if (!gameState) {
    return null;
  }

  const repairedState = migrateRemovedScreens(
    repairGameProgress(game, gameState)
  );

  // Ďalšia kapitola: uloženie musí patriť práve jej. Inak (oprava by ho
  // presunula do inej kapitoly) sa nepoužije a nič sa neprepíše.
  if (
    !isFirstChapter &&
    game.chapters[repairedState.currentChapterIndex]?.id !== chapterId
  ) {
    return null;
  }

  const chapter = game.chapters[repairedState.currentChapterIndex];
  // Hra dohraná pred finále ide do finále; hra na dočasnej karte
  // „pripravujeme“ ide na scénu, ktorá medzitým pribudla. Staré uloženie s
  // doskou z fontány má obrad s mincou hotový (migrateKeyRitualSave).
  const finaleState = chapter
    ? migrateUpcomingSaveToNextScene(
        migrateFinishedSaveToFinale(
          chapter,
          migrateKeyRitualSave(repairedState, chapter, chapter.quests)
        ),
        chapter
      )
    : repairedState;

  if (finaleState === gameState) {
    return gameState;
  }

  try {
    const originalProgress = localStorage.getItem(key);

    if (originalProgress && repairedState !== gameState) {
      localStorage.setItem(repairBackupKey(key), originalProgress);
    }

    // Záloha pred prevodom do finále sa neprepisuje, ostane prvé uloženie.
    if (
      originalProgress &&
      finaleState !== repairedState &&
      localStorage.getItem(finaleBackupKey(key)) === null
    ) {
      localStorage.setItem(finaleBackupKey(key), originalProgress);
    }
  } catch {
    // Úložisko nie je dostupné, oprava aj tak pokračuje.
  }

  writeSave(key, finaleState);

  return finaleState;
}

function writeSave(key: string, gameState: GameState) {
  try {
    localStorage.setItem(key, JSON.stringify(gameState));
  } catch {
    // Plné alebo zablokované úložisko nesmie zastaviť hru.
  }
}

/**
 * Uloží hru pod kľúč jej kapitoly. Bez hry (game) ide o kapitolu I,
 * ako doteraz.
 */
export function saveGameState(gameState: GameState, game?: Game) {
  writeSave(game ? getSaveKeyForState(game, gameState) : SAVE_KEY, gameState);
}

/** Zmaže uloženie jednej kapitoly (bez id kapitolu I); ostatné kapitoly ostanú. */
export function clearGameState(game?: Game, chapterId?: ChapterId) {
  try {
    localStorage.removeItem(
      game && chapterId ? getSaveKeyForChapter(game, chapterId) : SAVE_KEY
    );
  } catch {
    // Úložisko nie je dostupné.
  }
}

/**
 * Posledná hraná kapitola. Ak ukazovateľ chýba, je poškodený alebo ukazuje
 * na kapitolu, ktorá v dátach nie je, platí kapitola I.
 */
export function getActiveChapterId(game: Game): ChapterId {
  const firstChapterId = getFirstChapterId(game);

  try {
    const parsed = JSON.parse(localStorage.getItem(ACTIVE_CHAPTER_KEY) ?? "null");

    if (
      parsed?.version === 1 &&
      typeof parsed.chapterId === "string" &&
      game.chapters.some((chapter) => chapter.id === parsed.chapterId)
    ) {
      return parsed.chapterId;
    }
  } catch {
    // Poškodený alebo nedostupný ukazovateľ: kapitola I.
  }

  return firstChapterId;
}

/** Zapíše ukazovateľ a overí ho spätným prečítaním. */
export function setActiveChapterId(chapterId: ChapterId): boolean {
  const value = JSON.stringify({ version: 1, chapterId });

  try {
    localStorage.setItem(ACTIVE_CHAPTER_KEY, value);
    return localStorage.getItem(ACTIVE_CHAPTER_KEY) === value;
  } catch {
    return false;
  }
}

/**
 * Jednorazová záloha uloženia kapitoly I. Zapíše sa iba raz, overí sa
 * spätným prečítaním (znak po znaku) a už sa neprepíše. Neúspešná záloha
 * sa odstráni, aby sa pri ďalšom spustení zopakovala.
 */
export function ensureChaptersBackup(): boolean {
  try {
    if (localStorage.getItem(CHAPTERS_BACKUP_KEY) !== null) {
      return true;
    }

    const original = localStorage.getItem(SAVE_KEY);

    if (original === null) {
      return true;
    }

    localStorage.setItem(CHAPTERS_BACKUP_KEY, original);

    if (localStorage.getItem(CHAPTERS_BACKUP_KEY) === original) {
      return true;
    }

    localStorage.removeItem(CHAPTERS_BACKUP_KEY);
  } catch {
    // Plné alebo zablokované úložisko: záloha sa skúsi pri ďalšom spustení.
  }

  return false;
}

/**
 * Bezpečné prepnutie na kapitolu novej hry: 1. zapíše uloženie pod kľúč
 * jej kapitoly, 2. overí ho spätným prečítaním, 3. až potom prepne
 * ukazovateľ. Uloženie inej kapitoly sa pri tom nezapisuje. Zavretie karty
 * medzi krokmi nechá ukazovateľ na pôvodnej kapitole.
 */
export function switchToChapter(game: Game, gameState: GameState): boolean {
  const chapter = game.chapters[gameState.currentChapterIndex];

  if (!chapter) {
    return false;
  }

  const key = getSaveKeyForChapter(game, chapter.id);
  const value = JSON.stringify(gameState);

  try {
    localStorage.setItem(key, value);

    if (localStorage.getItem(key) !== value) {
      return false;
    }
  } catch {
    return false;
  }

  return setActiveChapterId(chapter.id);
}
