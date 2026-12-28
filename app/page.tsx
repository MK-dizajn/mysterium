"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { CityAmbient } from "../components/audio/CityAmbient";
import { ArtifactFlow } from "../components/game/ArtifactFlow";
import { CollectionFlow } from "../components/game/CollectionFlow";
import { HistoryFlow } from "../components/game/HistoryFlow";
import { NpcFlow } from "../components/game/NpcFlow";
import { GameLayout } from "../components/layout/GameLayout";
import { PuzzleFlow } from "../components/game/PuzzleFlow";
import { ActTransitionScreen } from "../components/screens/ActTransitionScreen";
import { FinaleChestScreen } from "../components/screens/FinaleChestScreen";
import { FinaleGuardianScreen } from "../components/screens/FinaleGuardianScreen";
import { FinalePhotoScreen } from "../components/screens/FinalePhotoScreen";
import { FinalePlaceScreen } from "../components/screens/FinalePlaceScreen";
import { FinishScreen } from "../components/screens/FinishScreen";
import { IntroScreen } from "../components/screens/IntroScreen";
import { StoryVideoScreen } from "../components/screens/StoryVideoScreen";
import { StoryVideo } from "../components/ui/StoryVideo";
import { LandingScreen } from "../components/screens/LandingScreen";
import { UnlockCodeScreen } from "../components/screens/UnlockCodeScreen";
import { ItemInspector } from "../components/items/ItemInspector";
import { ArtifactUnlock } from "../components/ui/ArtifactUnlock";
import { mysteriumGame } from "../data/mysterium-game";
import { unlockCodes } from "../data/unlock-codes";
import {
  getUnlockedChapterIds,
  migrateLegacySave,
  subscribeToUnlocks,
  unlockChapter,
} from "../lib/unlockStore";
import { applyDevUnlock } from "../lib/devUnlock";
import { readSessionView, writeSessionView } from "../lib/sessionView";
import { GameMenuContext } from "../components/layout/GameMenuContext";
import { chaptersCatalog } from "../data/chapters-catalog";
import { ChapterMenuScreen } from "../components/screens/ChapterMenuScreen";
import { ChapterPrologueScreen } from "../components/screens/ChapterPrologueScreen";
import { ChapterUpcomingScreen } from "../components/screens/ChapterUpcomingScreen";
import {
  arriveAtFirstScene,
  finishPrologueIntro,
  getPrologueStep,
  isPrologueActive,
  openProloguePlace,
  receivePrologueItem,
  applyDialogueChoiceActions,
  applyGameActions,
  clearGameState,
  completeActEnding,
  continueAfterHistory,
  countChapterArtifacts,
  createNewGameState,
  createUnlockedGameState,
  getActLockEvidence,
  getActTransition,
  getCodeItemInfo,
  getSceneClue,
  getSceneCodeItemId,
  FINALE_PHOTO_ASSEMBLED_FLAG,
  FINALE_PHOTO_SEEN_FLAG,
  FINALE_PLACE_SOLVED_FLAG,
  insertFinaleKey,
  leaveFinaleChest,
  leaveFinaleGuardian,
  leaveFinalePhoto,
  leaveFinalePlace,
  markCodeDigitFound,
  setMinigameState,
  completeSceneMiniGame,
  insertSceneKey,
  completeQuietStop,
  enterQuietStop,
  readQuietHistory,
  skipCodeDigit,
  markFinalePhotoAssembled,
  openFinaleChest,
  revealHint,
  setPuzzleFog,
  solvePuzzle,
  submitFinalePlace,
  talkToNpc,
  unlockFinaleLock,
} from "../engine";
import { useGameEngine } from "../hooks/useGameEngine";
import type {
  Artifact,
  ChapterCatalogEntry,
  GameScreen,
  Scene,
  UnlockCode,
} from "../types/game";

export default function Home() {
  const {
    gameState,
    setGameState,
    hasSavedProgress,
    setHasSavedProgress,
    continueSavedGame,
    startGame,
    savedGames,
    savedGameState,
    isLoaded,
  } = useGameEngine(mysteriumGame);

  // Uloženie je načítané (po F5 počas hry už obnovené); dovtedy tmavé pozadie,
  // aby úvod pri F5 počas hry nezablikal.
  const isSessionReady = isLoaded;

  // Novú kapitolu sa nepodarilo uložiť (plné úložisko): krátke upozornenie v menu.
  const [chapterMenuNotice, setChapterMenuNotice] = useState<string | null>(null);

  const [selectedArtifact, setSelectedArtifact] =
    useState<Artifact | null>(null);

  const [unlockedArtifact, setUnlockedArtifact] =
    useState<Artifact | null>(null);

  const [inspectedItemId, setInspectedItemId] =
    useState<string | null>(null);

  const [previousScreen, setPreviousScreen] =
    useState<GameScreen>("puzzle");

  const [artifactPreviousScreen, setArtifactPreviousScreen] =
    useState<GameScreen>("artifacts");

  // Úvodné video sa nedá prehrať (súbor chýba): príznak sa neukladá,
  // aby sa video ukázalo, keď súbor pribudne.
  const [isIntroVideoUnavailable, setIsIntroVideoUnavailable] =
    useState(false);

  // Video 3 vo finále sa nedá prehrať: ostane obrazovka s textom.
  const [isFinaleVideoUnavailable, setIsFinaleVideoUnavailable] =
    useState(false);

  // Úvodná obrazovka, menu kapitol alebo obrazovka kódu (neukladá sa do hry).
  // F5 v menu kapitol ostane v menu (pamäť karty, lib/sessionView.ts). Na serveri
  // sa číta iba „landing“; kým sa nenačíta uloženie, ukazuje sa tmavé pozadie,
  // preto sa úvod a menu nemôžu pri načítaní líšiť.
  const [menuView, setMenuView] = useState<
    | { view: "landing" }
    | { view: "chapters" }
    | { view: "code"; returnTo: "landing" | "chapters"; chapter?: ChapterCatalogEntry }
  >(() =>
    typeof window !== "undefined" && readSessionView() === "chapters"
      ? { view: "chapters" }
      : { view: "landing" }
  );

  // Odomknuté kapitoly v tomto zariadení (prekreslí menu po odomknutí).
  const unlockedChapterIdsKey = useSyncExternalStore(
    subscribeToUnlocks,
    () => getUnlockedChapterIds().join(","),
    () => ""
  );
  const unlockedChapterIds = unlockedChapterIdsKey
    ? unlockedChapterIdsKey.split(",")
    : [];

  // Staršie hry dostanú svoju kapitolu odomknutú; pri vývoji obchádzanie zámku.
  useEffect(() => {
    migrateLegacySave(mysteriumGame);
    applyDevUnlock(chaptersCatalog);
  }, []);

  // Kde hráč v tejto karte je (hra, úvod, menu kapitol) – pre F5.
  useEffect(() => {
    if (!isSessionReady) {
      return;
    }

    const isInChapters =
      menuView.view === "chapters" ||
      (menuView.view === "code" && menuView.returnTo === "chapters");

    writeSessionView(
      gameState.screen !== "landing"
        ? "game"
        : isInChapters
          ? "chapters"
          : "landing"
    );
  }, [isSessionReady, gameState.screen, menuView]);

  const fallbackChapter = mysteriumGame.chapters[0];

  const currentChapter =
    mysteriumGame.chapters[gameState.currentChapterIndex] ??
    fallbackChapter;

  // Kapitola bez scén (kapitola II zatiaľ iba s úvodom) nemá aktuálnu scénu.
  const currentScene: Scene | undefined =
    currentChapter.scenes[gameState.currentSceneIndex] ??
    currentChapter.scenes[0];

  const totalArtifacts = countChapterArtifacts(currentChapter);

  const sceneCodeItemId = currentScene ? getSceneCodeItemId(currentScene) : null;

  const sceneCodeItem = sceneCodeItemId
    ? getCodeItemInfo(currentChapter, gameState, sceneCodeItemId)
    : null;

  const inspectedItem = inspectedItemId
    ? getCodeItemInfo(currentChapter, gameState, inspectedItemId)
    : null;

  function findCodeDigit(itemId: string) {
    setGameState((currentState) => markCodeDigitFound(currentState, itemId));
  }

  const ambientScreen: GameScreen = unlockedArtifact
    ? "artifact"
    : gameState.screen;

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: "auto",
      });
    });

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [
    gameState.screen,
    gameState.currentChapterIndex,
    gameState.currentSceneIndex,
    gameState.currentActId,
  ]);

  // Uloženú hru s neexistujúcou scénou opraví už načítanie
  // (loadRepairedGameState v useGameEngine), preto tu netreba kontrolu.

  function updateGameScreen(screen: GameScreen) {
    setGameState((currentState) => ({
      ...currentState,
      screen,
    }));
  }

  function resetSessionScreens() {
    setSelectedArtifact(null);
    setUnlockedArtifact(null);
    setPreviousScreen("puzzle");
    setArtifactPreviousScreen("artifacts");
  }

  /**
   * Nová hra kapitoly (bez id kapitola I). Kapitola I sa zmaže a začne ako
   * doteraz; iná kapitola sa najprv bezpečne uloží (startGame) a uloženie
   * ostatných kapitol ostane. Vráti false, ak sa kapitolu nepodarilo uložiť.
   */
  function startNewGame(chapterId: string = mysteriumGame.chapters[0].id): boolean {
    const chapterIndex = mysteriumGame.chapters.findIndex(
      (chapter) => chapter.id === chapterId
    );

    if (chapterIndex < 0) {
      return false;
    }

    if (chapterIndex === 0) {
      clearGameState();
    }

    const isStarted = startGame({
      ...createNewGameState(),
      currentChapterIndex: chapterIndex,
      screen: "intro",
    });

    if (isStarted) {
      resetSessionScreens();
      setHasSavedProgress(false);
    }

    return isStarted;
  }

  /** Kód odomkol časť hry: nová uložená hra od odomknutého aktu („Vydaj sa k …“). */
  function unlockWithCode(code: UnlockCode) {
    // Kód kapitoly odomkne kapitolu a začne ju; kód aktu odomkne aj kapitolu.
    unlockChapter(code.target.chapterId, code.target.actId ? "actCode" : "code");

    if (!code.target.actId) {
      setMenuView({ view: "landing" });
      startNewGame(code.target.chapterId);
      return;
    }

    const unlockedState = createUnlockedGameState(mysteriumGame, code);

    if (!unlockedState) {
      return;
    }

    // Kód aktu: nová hra jeho kapitoly (kapitola I sa najprv zmaže ako doteraz).
    if (unlockedState.currentChapterIndex === 0) {
      clearGameState();
    }

    if (!startGame(unlockedState)) {
      return;
    }

    resetSessionScreens();
    setMenuView({ view: "landing" });
  }

  function openInventory() {
    setGameState((currentState) => ({
      ...currentState,
      returnScreen: currentState.screen,
      screen: "inventory",
    }));
  }

  function openArtifacts() {
    setGameState((currentState) => ({
      ...currentState,
      returnScreen: currentState.screen,
      screen: "artifacts",
    }));
  }

  function openQuests() {
    setGameState((currentState) => ({
      ...currentState,
      returnScreen: currentState.screen,
      screen: "quests",
    }));
  }

  function closeCollection() {
    setGameState((currentState) => ({
      ...currentState,
      screen: currentState.returnScreen ?? "puzzle",
      returnScreen: undefined,
    }));
  }

  function openArtifact(artifact: Artifact) {
    setArtifactPreviousScreen(gameState.screen);
    setSelectedArtifact(artifact);
    updateGameScreen("artifact");
  }

  function openNpcDialogue(npcId: string) {
    const npc = currentScene?.npcs?.find(
      (item) => item.id === npcId
    );

    if (!npc) {
      return;
    }

    setPreviousScreen(gameState.screen);

    setGameState((currentState) =>
      talkToNpc(currentState, npc)
    );
  }

  function closeNpcDialogue() {
    setGameState((currentState) => ({
      ...currentState,
      screen: previousScreen,
      activeNpcId: undefined,
      activeDialogueId: undefined,
      activeDialogueNodeId: undefined,
    }));
  }

  function chooseDialogueNode(nodeId: string) {
    setGameState((currentState) => ({
      ...currentState,
      activeDialogueNodeId: nodeId,
    }));
  }

  /** „Menu“ v hornej lište: úvod s „Pokračovať v kapitole …“, uloženie ostane. */
  function openMenuFromGame() {
    resetSessionScreens();
    setInspectedItemId(null);
    setMenuView({ view: "landing" });
    updateGameScreen("landing");
  }

  function finishActEnding() {
    setGameState((currentState) =>
      completeActEnding(currentChapter, currentState)
    );
  }

  function renderCurrentScreen() {
    if (unlockedArtifact) {
      return (
        <ArtifactUnlock
          artifact={unlockedArtifact}
          onComplete={() => setUnlockedArtifact(null)}
        />
      );
    }

    // Inventár, zápisník kódov, Artefakty a úlohy (aj v kapitole bez scén).
    if (
      gameState.screen === "inventory" ||
      gameState.screen === "artifacts" ||
      gameState.screen === "quests"
    ) {
      return (
        <CollectionFlow
          gameState={gameState}
          chapter={currentChapter}
          onBack={closeCollection}
          onOpenArtifact={openArtifact}
          onInspectItem={setInspectedItemId}
        />
      );
    }

    // Úvod kapitoly (kapitola II): bez scén vždy, so scénami do „Som pri …“.
    if (!currentScene || isPrologueActive(currentChapter, gameState)) {
      const prologue = currentChapter.prologue;

      if (!prologue || gameState.screen === "landing") {
        return renderMenu();
      }

      const step = getPrologueStep(gameState);
      const prologueScreen = (
        <ChapterPrologueScreen
          prologue={prologue}
          step={step}
          onFinishIntro={() => setGameState(finishPrologueIntro)}
          onReceiveItem={() =>
            setGameState((currentState) =>
              receivePrologueItem(currentChapter, currentState)
            )
          }
          onOpenPlace={() =>
            setGameState((currentState) =>
              openProloguePlace(currentChapter, currentState)
            )
          }
          onArrive={
            currentScene
              ? () =>
                  setGameState((currentState) =>
                    arriveAtFirstScene(currentChapter, currentState)
                  )
              : undefined
          }
          onBackToMenu={() => {
            // Uloženie ostane na karte (obrazovka „landing“ sa neukladá),
            // v menu je kapitola „Rozohraná“.
            resetSessionScreens();
            setMenuView({ view: "chapters" });
            updateGameScreen("landing");
          }}
        />
      );

      // Úvodná obrazovka bez lišty; od Strážcu lišta s Inventárom.
      if (step === "intro") {
        return prologueScreen;
      }

      return (
        <GameLayout
          gameState={gameState}
          totalArtifacts={totalArtifacts}
          onOpenInventory={openInventory}
          onOpenArtifacts={openArtifacts}
          onOpenQuests={openQuests}
        >
          {prologueScreen}
        </GameLayout>
      );
    }

    if (gameState.screen === "npc") {
      return (
        <NpcFlow
          gameState={gameState}
          totalArtifacts={totalArtifacts}
          scene={currentScene}
          onOpenInventory={openInventory}
          onOpenArtifacts={openArtifacts}
          onOpenQuests={openQuests}
          onChooseNode={chooseDialogueNode}
          onApplyChoiceActions={(choice) => {
            setGameState((currentState) =>
              applyDialogueChoiceActions(
                currentState,
                choice,
                currentChapter.quests
              )
            );
          }}
          onClose={closeNpcDialogue}
        />
      );
    }

    if (
      gameState.screen === "artifact" &&
      selectedArtifact
    ) {
      return (
        <ArtifactFlow
          artifact={selectedArtifact}
          onBack={() => {
            setSelectedArtifact(null);
            updateGameScreen(artifactPreviousScreen);
          }}
        />
      );
    }

    if (
      gameState.screen === "artifact" &&
      !selectedArtifact
    ) {
      return (
        <CollectionFlow
          gameState={{
            ...gameState,
            screen: "artifacts",
          }}
          chapter={currentChapter}
          onBack={closeCollection}
          onOpenArtifact={openArtifact}
          onInspectItem={setInspectedItemId}
        />
      );
    }

    if (gameState.screen === "intro") {
      const introVideo = currentChapter.introVideo;

      if (
        introVideo &&
        !isIntroVideoUnavailable &&
        !gameState.flags[introVideo.seenFlagId]
      ) {
        return (
          <StoryVideoScreen
            video={introVideo}
            onDone={() =>
              setGameState((currentState) => ({
                ...currentState,
                flags: {
                  ...currentState.flags,
                  [introVideo.seenFlagId]: true,
                },
              }))
            }
            onUnavailable={() => setIsIntroVideoUnavailable(true)}
          />
        );
      }

      // Po odomknutí kódom „Vydaj sa…“ odomknutého aktu, inak začiatok kapitoly.
      const arrival =
        currentChapter.acts.find((act) => act.id === gameState.currentActId)
          ?.arrival ?? currentChapter.arrival;

      // Kapitola bez „Vydaj sa…“ ide rovno na prvú úlohu.
      if (arrival) {
        return (
          <IntroScreen
            arrival={arrival}
            // Bod zastávky, ku ktorej „Vydaj sa…“ vedie (prvá scéna aktu).
            mapPoint={currentScene.mapPoint}
            showFallbackText={isIntroVideoUnavailable}
            onContinue={() => updateGameScreen("puzzle")}
          />
        );
      }
    }

    if (gameState.screen === "puzzle") {
      return (
        <PuzzleFlow
          gameState={gameState}
          totalArtifacts={totalArtifacts}
          scene={currentScene}
          arrivalRoute={
            currentChapter.scenes[gameState.currentSceneIndex - 1]?.route
          }
          guidance={currentChapter.guidance}
          onOpenInventory={openInventory}
          onOpenArtifacts={openArtifacts}
          onOpenQuests={openQuests}
          onOpenNpcDialogue={openNpcDialogue}
          onCompleteGuardianVideo={(actions) => {
            setGameState((currentState) =>
              applyGameActions(
                currentState,
                actions,
                currentChapter.quests
              )
            );
          }}
          onReadDetectiveNote={(flagId) => {
            setGameState((currentState) => ({
              ...currentState,
              flags: {
                ...currentState.flags,
                [flagId]: true,
              },
            }));
          }}
          onEnterQuietStop={() => {
            setGameState((currentState) =>
              enterQuietStop(currentState, currentScene)
            );
          }}
          onRevealHint={() => {
            setGameState((currentState) =>
              revealHint(currentState, currentScene)
            );
          }}
          onToggleFog={(isOn) => {
            setGameState((currentState) =>
              setPuzzleFog(currentState, currentScene, isOn)
            );
          }}
          onSolved={() => {
            setGameState((currentState) => {
              const nextState = solvePuzzle(
                currentState,
                currentScene,
                currentChapter.quests
              );

              const newlyUnlockedArtifact =
                nextState.artifacts.find(
                  (artifact) =>
                    !currentState.artifacts.some(
                      (currentArtifact) =>
                        currentArtifact.id === artifact.id
                    )
                );

              if (newlyUnlockedArtifact) {
                setUnlockedArtifact(newlyUnlockedArtifact);
              }

              return nextState;
            });
          }}
        />
      );
    }

    if (gameState.screen === "history") {
      return (
        <HistoryFlow
          gameState={gameState}
          totalArtifacts={totalArtifacts}
          codeItem={sceneCodeItem}
          clue={getSceneClue(currentScene)}
          guidance={currentChapter.guidance}
          onInspectItem={setInspectedItemId}
          scene={currentScene}
          nextScene={currentChapter.scenes[gameState.currentSceneIndex + 1]}
          onOpenInventory={openInventory}
          onOpenArtifacts={openArtifacts}
          onOpenQuests={openQuests}
          onMiniGameStateChange={(state) => {
            const minigameId = currentScene.minigame?.id;

            if (minigameId) {
              setGameState((currentState) =>
                setMinigameState(currentState, minigameId, state)
              );
            }
          }}
          onMiniGameComplete={(result) => {
            setGameState((currentState) =>
              completeSceneMiniGame(
                currentState,
                currentScene,
                result,
                currentChapter.quests
              )
            );
          }}
          onQuietHistoryRead={() => {
            setGameState((currentState) =>
              readQuietHistory(currentState, currentScene)
            );
          }}
          onQuietMomentDone={() => {
            setGameState((currentState) =>
              completeQuietStop(currentState, currentScene)
            );
          }}
          onUseKey={() => {
            setGameState((currentState) =>
              insertSceneKey(currentState, currentScene, currentChapter.quests)
            );
          }}
          onContinue={() => {
            setGameState((currentState) =>
              continueAfterHistory(
                currentState,
                currentChapter
              )
            );
          }}
        />
      );
    }

    const actTransition =
      gameState.screen === "actTransition"
        ? getActTransition(currentChapter, gameState)
        : null;

    if (gameState.screen === "actTransition" && actTransition) {
      return (
        <ActTransitionScreen
          completedActTitle={actTransition.completedAct.title}
          nextActTitle={actTransition.nextAct?.title ?? ""}
          evidenceCount={actTransition.evidenceCount}
          ending={actTransition.completedAct.ending}
          keyPieceNotches={getActLockEvidence(
            currentChapter,
            actTransition.completedAct
          )
            .filter((item) => item.inspect?.art === "keyTooth")
            .sort(
              (first, second) =>
                (first.inspect?.artPart ?? 0) - (second.inspect?.artPart ?? 0)
            )
            .map((item) => item.inspect?.countPoints)}
          photo={currentChapter.finale?.photo}
          ownedItemIds={gameState.inventory.map((item) => item.id)}
          onContinue={finishActEnding}
        />
      );
    }

    if (gameState.screen === "finaleGuardian" && currentChapter.finale) {
      const guardian = currentChapter.finale.guardian;
      const leaveGuardian = () =>
        setGameState((currentState) =>
          leaveFinaleGuardian(currentChapter, currentState)
        );

      // Video 3 na celú obrazovku (bez lišty hry); po ňom hneď truhlica.
      if (guardian.videoSrc && !isFinaleVideoUnavailable) {
        return (
          <StoryVideo
            title={guardian.title}
            src={guardian.videoSrc}
            posterSrc={guardian.posterSrc}
            captionsSrc={guardian.captionsSrc}
            description={guardian.text}
            skipLabel={guardian.skipLabel}
            onDone={leaveGuardian}
            onUnavailable={() => setIsFinaleVideoUnavailable(true)}
          />
        );
      }

      return (
        <GameLayout
          gameState={gameState}
          totalArtifacts={totalArtifacts}
          onOpenInventory={openInventory}
          onOpenArtifacts={openArtifacts}
          onOpenQuests={openQuests}
        >
          <FinaleGuardianScreen
            guardian={guardian}
            onContinue={leaveGuardian}
          />
        </GameLayout>
      );
    }

    if (gameState.screen === "finaleChest" && currentChapter.finale) {
      return (
        <GameLayout
          gameState={gameState}
          totalArtifacts={totalArtifacts}
          onOpenInventory={openInventory}
          onOpenArtifacts={openArtifacts}
          onOpenQuests={openQuests}
        >
          <FinaleChestScreen
            chapter={currentChapter}
            gameState={gameState}
            onUnlock={(actId, digits) => {
              const unlock = unlockFinaleLock(
                currentChapter,
                gameState,
                actId,
                digits
              );

              if (unlock.gameState !== gameState) {
                setGameState(unlock.gameState);
              }

              return unlock.result;
            }}
            onOpenChest={() =>
              setGameState(
                (currentState) =>
                  openFinaleChest(
                    currentChapter,
                    insertFinaleKey(currentChapter, currentState).gameState
                  ).gameState
              )
            }
            onContinue={() =>
              setGameState((currentState) =>
                leaveFinaleChest(currentChapter, currentState)
              )
            }
            onInspectItem={setInspectedItemId}
          />
        </GameLayout>
      );
    }

    if (gameState.screen === "finalePhoto" && currentChapter.finale) {
      return (
        <GameLayout
          gameState={gameState}
          totalArtifacts={totalArtifacts}
          onOpenInventory={openInventory}
          onOpenArtifacts={openArtifacts}
          onOpenQuests={openQuests}
        >
          <FinalePhotoScreen
            photo={currentChapter.finale.photo}
            ownedFragmentIds={gameState.inventory.map((item) => item.id)}
            isAssembled={Boolean(
              gameState.flags[FINALE_PHOTO_ASSEMBLED_FLAG]
            )}
            onAssembled={() =>
              setGameState((currentState) =>
                markFinalePhotoAssembled(currentChapter, currentState)
              )
            }
            onContinue={() =>
              setGameState((currentState) =>
                leaveFinalePhoto(currentChapter, currentState)
              )
            }
          />
        </GameLayout>
      );
    }

    if (gameState.screen === "finalePlace" && currentChapter.finale) {
      return (
        <GameLayout
          gameState={gameState}
          totalArtifacts={totalArtifacts}
          onOpenInventory={openInventory}
          onOpenArtifacts={openArtifacts}
          onOpenQuests={openQuests}
        >
          <FinalePlaceScreen
            finale={currentChapter.finale}
            ownedFragmentIds={gameState.inventory.map((item) => item.id)}
            isSolved={Boolean(gameState.flags[FINALE_PLACE_SOLVED_FLAG])}
            onSubmit={(answer) => {
              const result = submitFinalePlace(
                currentChapter,
                gameState,
                answer
              );

              if (result.gameState !== gameState) {
                setGameState(result.gameState);
              }

              return result.isCorrect;
            }}
            onFinish={() =>
              setGameState((currentState) =>
                leaveFinalePlace(currentChapter, currentState)
              )
            }
          />
        </GameLayout>
      );
    }

    // Inventár, zápisník kódov a Artefakty ostávajú dostupné aj po konci kapitoly.
    if (gameState.screen === "finish") {
      return (
        <GameLayout
          gameState={gameState}
          totalArtifacts={totalArtifacts}
          onOpenInventory={openInventory}
          onOpenArtifacts={openArtifacts}
          onOpenQuests={openQuests}
        >
          {currentChapter.finale && (
            <FinishScreen
              finale={currentChapter.finale}
              score={gameState.score}
              ownedFragmentIds={gameState.inventory.map((item) => item.id)}
              hasSeenPhoto={Boolean(gameState.flags[FINALE_PHOTO_SEEN_FLAG])}
              isPlaceSolved={Boolean(gameState.flags[FINALE_PLACE_SOLVED_FLAG])}
              onRestart={() => startNewGame(currentChapter.id)}
            />
          )}
          {/* Kapitola ešte nie je celá (kapitola II): dočasná karta namiesto záveru. */}
          {!currentChapter.finale && currentChapter.upcoming && (
            <ChapterUpcomingScreen
              upcoming={currentChapter.upcoming}
              onBackToMenu={() => {
                resetSessionScreens();
                setMenuView({ view: "chapters" });
                updateGameScreen("landing");
              }}
            />
          )}
        </GameLayout>
      );
    }

    return renderMenu();
  }

  /** Úvodná obrazovka, menu kapitol alebo obrazovka kódu. */
  function renderMenu() {
    if (menuView.view === "code") {
      return (
        <UnlockCodeScreen
          codes={unlockCodes}
          hasSavedProgress={hasSavedProgress}
          getTargetTitle={(code) =>
            mysteriumGame.chapters
              .find((chapter) => chapter.id === code.target.chapterId)
              ?.acts.find((act) => act.id === code.target.actId)?.title ??
            code.label
          }
          onUnlock={unlockWithCode}
          onBack={() => setMenuView({ view: menuView.returnTo })}
          context={
            menuView.chapter && {
              eyebrow: "Odomknúť kapitolu",
              title: `Kapitola ${menuView.chapter.number}`,
              text: "Zadaj kód, ktorý si dostal ku kapitole.",
            }
          }
        />
      );
    }

    if (menuView.view === "chapters") {
      // Každá kapitola má vlastné uloženie (body, akt, dokončená).
      const savedChapters = Object.fromEntries(
        mysteriumGame.chapters.flatMap((chapter) => {
          const saved = savedGames[chapter.id];

          return saved
            ? [[chapter.id, {
                state: saved,
                actTitle: chapter.acts.find((act) => act.id === saved.currentActId)?.title,
              }]]
            : [];
        })
      );

      return (
        <ChapterMenuScreen
          catalog={chaptersCatalog}
          unlockedChapterIds={unlockedChapterIds}
          savedChapters={savedChapters}
          notice={chapterMenuNotice}
          partCodeChapterIds={unlockCodes
            .filter((code) => code.target.actId)
            .map((code) => code.target.chapterId)}
          unfinishedChapterIds={mysteriumGame.chapters
            .filter((chapter) => chapter.upcoming)
            .map((chapter) => chapter.id)}
          onEnterCode={(chapter) =>
            setMenuView({ view: "code", returnTo: "chapters", chapter })
          }
          onEnterPartCode={() =>
            setMenuView({ view: "code", returnTo: "chapters" })
          }
          onStart={(chapter) => {
            if (startNewGame(chapter.id)) {
              setChapterMenuNotice(null);
              setMenuView({ view: "landing" });
            } else {
              setChapterMenuNotice(
                "Kapitolu sa nepodarilo uložiť. Uvoľni miesto v prehliadači a skús to znova."
              );
            }
          }}
          onContinue={(chapter) => {
            setChapterMenuNotice(null);
            setMenuView({ view: "landing" });
            continueSavedGame(chapter.id);
          }}
          onBack={() => {
            setChapterMenuNotice(null);
            setMenuView({ view: "landing" });
          }}
        />
      );
    }

    // Rozohraná kapitola podľa uloženej hry (napríklad „Pokračovať v kapitole II“).
    const continueChapterId = savedGameState
      ? mysteriumGame.chapters[savedGameState.currentChapterIndex]?.id
      : undefined;
    const continueChapterNumber = chaptersCatalog.find(
      (entry) => entry.id === continueChapterId
    )?.number;

    return (
      <LandingScreen
        hasSavedProgress={hasSavedProgress}
        continueChapterNumber={continueChapterNumber}
        onContinueGame={() => continueSavedGame()}
        onOpenChapters={() => setMenuView({ view: "chapters" })}
        onOpenUnlockCode={() =>
          setMenuView({ view: "code", returnTo: "landing" })
        }
        previewNotice={mysteriumGame.previewNotice}
      />
    );
  }

  // Kým sa nenačíta uloženie a pamäť karty: iba tmavé pozadie (bez bliknutia úvodu pri F5).
  if (!isSessionReady) {
    return <main aria-busy="true" className="min-h-screen bg-[#03050a]" />;
  }

  return (
    <GameMenuContext.Provider value={openMenuFromGame}>
      <CityAmbient currentScreen={ambientScreen} />
      {renderCurrentScreen()}

      {inspectedItem && (
        <ItemInspector
          info={inspectedItem}
          onFound={() => findCodeDigit(inspectedItem.item.id)}
          onSkip={(options) =>
            setGameState((currentState) =>
              skipCodeDigit(currentState, inspectedItem.item.id, options)
            )
          }
          onClose={() => setInspectedItemId(null)}
          minigameState={gameState.minigameState?.[inspectedItem.item.id]}
          onMinigameStateChange={(state) =>
            setGameState((currentState) =>
              setMinigameState(currentState, inspectedItem.item.id, state)
            )
          }
        />
      )}
    </GameMenuContext.Provider>
  );
}