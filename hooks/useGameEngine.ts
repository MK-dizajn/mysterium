"use client";

import { useEffect, useState } from "react";
import type { ChapterId, Game, GameState } from "../types/game";
import {
  createNewGameState,
  ensureChaptersBackup,
  getActiveChapterId,
  loadRepairedGameState,
  saveGameState,
  setActiveChapterId,
  switchToChapter,
} from "../engine";
import { readSessionView } from "../lib/sessionView";

/** Uložené hry po kapitolách (id kapitoly → uložená hra). */
export type SavedGames = Record<ChapterId, GameState>;

function loadAllSavedGames(game: Game): SavedGames {
  const savedGames: SavedGames = {};

  for (const chapter of game.chapters) {
    const saved = loadRepairedGameState(game, chapter.id);

    if (saved) {
      savedGames[chapter.id] = saved;
    }
  }

  return savedGames;
}

export function useGameEngine(game: Game) {
  const [gameState, setGameState] = useState<GameState>(
    createNewGameState()
  );

  // Uložená hra poslednej hranej kapitoly (pre „Pokračovať“ na úvodnej obrazovke).
  const [savedGameState, setSavedGameState] =
    useState<GameState | null>(null);

  // Uložené hry všetkých kapitol (pre menu kapitol).
  const [savedGames, setSavedGames] = useState<SavedGames>({});

  const [hasSavedProgress, setHasSavedProgress] =
    useState(false);

  // Uloženie je načítané (a po F5 počas hry už obnovené); dovtedy sa úvod neukáže.
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    // Pred prvým načítaním: jednorazová záloha uloženia kapitoly I.
    ensureChaptersBackup();

    const allSaved = loadAllSavedGames(game);
    const firstChapterId = game.chapters[0]?.id;
    // Posledná hraná kapitola; ak nemá uloženie, platí kapitola I.
    const savedProgress =
      allSaved[getActiveChapterId(game)] ??
      (firstChapterId ? allSaved[firstChapterId] : undefined) ??
      null;

    setSavedGames(allSaved);
    setIsLoaded(true);

    if (!savedProgress) {
      setSavedGameState(null);
      setHasSavedProgress(false);
      return;
    }

    setSavedGameState(savedProgress);
    setHasSavedProgress(true);

    // F5 počas hry (v tejto karte): rovno späť do uloženej hry, ako po „Pokračovať“.
    if (readSessionView() === "game") {
      const chapter = game.chapters[savedProgress.currentChapterIndex];

      if (chapter) {
        setActiveChapterId(chapter.id);
      }

      setGameState(savedProgress);
    }
  }, [game]);

  useEffect(() => {
    if (gameState.screen === "landing") {
      return;
    }

    saveGameState(gameState, game);
    setSavedGameState(gameState);
    setHasSavedProgress(true);

    const chapter = game.chapters[gameState.currentChapterIndex];

    if (chapter) {
      setSavedGames((current) => ({ ...current, [chapter.id]: gameState }));
    }
  }, [gameState, game]);

  /** Pokračuje v uloženej hre (bez id: posledná hraná kapitola). */
  function continueSavedGame(chapterId?: ChapterId) {
    const saved = chapterId ? savedGames[chapterId] : savedGameState;

    if (!saved) {
      return;
    }

    const chapter = game.chapters[saved.currentChapterIndex];

    if (chapter) {
      setActiveChapterId(chapter.id);
    }

    setGameState(saved);
  }

  /**
   * Začne novú hru (aj inú kapitolu): najprv bezpečne zapíše jej uloženie
   * a prepne ukazovateľ (switchToChapter), potom ju spustí. Ak zápis zlyhá,
   * hra inej kapitoly sa nespustí (vráti false); kapitola I sa spustí ako
   * doteraz aj bez uloženia.
   */
  function startGame(newState: GameState): boolean {
    const isSwitched = switchToChapter(game, newState);

    if (!isSwitched && newState.currentChapterIndex !== 0) {
      return false;
    }

    setGameState(newState);
    return true;
  }

  return {
    gameState,
    setGameState,
    hasSavedProgress,
    setHasSavedProgress,
    continueSavedGame,
    startGame,
    // Pre menu kapitol (stav dlaždice: rozohraná, dokončená) po kapitolách.
    savedGames,
    savedGameState,
    isLoaded,
  };
}
