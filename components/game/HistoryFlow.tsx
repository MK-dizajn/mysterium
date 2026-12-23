import {
  getQuietStopStep,
  getSceneCodeItem,
  getSceneMiniGameState,
  isKeyRitualDone,
  isSceneMiniGameDone,
  type CodeItemInfo,
} from "../../engine";
import type {
  ChapterGuidance,
  GameState,
  MiniGameSavedState,
  Scene,
} from "../../types/game";
import { FountainCoinProvider } from "../chapter-two/FountainCoinContext";
import { GameLayout } from "../layout/GameLayout";
import { HistoryScreen } from "../screens/HistoryScreen";
import { QuietMomentScreen, QuietSymbolScreen } from "../screens/QuietStopScreens";
import { SceneMiniGameScreen } from "../screens/SceneMiniGameScreen";

type HistoryFlowProps = {
  gameState: GameState;
  scene: Scene;
  /** Nasledujúca zastávka (bod pre odkaz do máp pri „Ďalšej stope“). */
  nextScene?: Scene;
  totalArtifacts: number;
  codeItem: CodeItemInfo | null;
  clue?: string;
  guidance: ChapterGuidance;
  onOpenInventory: () => void;
  onOpenArtifacts: () => void;
  onOpenQuests: () => void;
  onInspectItem: (itemId: string) => void;
  /** Mini hra scény po vyriešení úlohy (kapitola II): uložený stav a koniec hry. */
  onMiniGameStateChange: (state: MiniGameSavedState) => void;
  /** Hra skončila: vyriešená, alebo preskočená (free = bez pokuty pre čítačku). */
  onMiniGameComplete: (result: { skipped: boolean; free?: boolean }) => void;
  /** Tichá zastávka: História prečítaná (ďalej tichý okamih). */
  onQuietHistoryRead: () => void;
  /** Tichá zastávka: tichý okamih skončil (scéna splnená, symbol). */
  onQuietMomentDone: () => void;
  /** Obrad s kľúčom (minca do výklenku fontány): odmena raz, bez bodov. */
  onUseKey: () => void;
  onContinue: () => void;
};

export function HistoryFlow({
  gameState,
  scene,
  nextScene,
  totalArtifacts,
  codeItem,
  clue,
  guidance,
  onOpenInventory,
  onOpenArtifacts,
  onOpenQuests,
  onInspectItem,
  onMiniGameStateChange,
  onMiniGameComplete,
  onQuietHistoryRead,
  onQuietMomentDone,
  onUseKey,
  onContinue,
}: HistoryFlowProps) {
  const sceneMiniGame = scene.minigame;
  // Tichá zastávka: História → tichý okamih → symbol (podľa príznakov, F5).
  const quietStep = getQuietStopStep(gameState, scene);

  return (
    <GameLayout
      gameState={gameState}
      totalArtifacts={totalArtifacts}
      onOpenInventory={onOpenInventory}
      onOpenArtifacts={onOpenArtifacts}
      onOpenQuests={onOpenQuests}
    >
      {/* Minca z fontány pre obrázok fontány (mini hra aj História): ťuknutím sa otvorí. */}
      <FountainCoinProvider value={getSceneCodeItem(scene)}>
      {quietStep === "moment" && scene.quietStop ? (
        // Tichá zastávka: tichý okamih po Histórii miesta, potom symbol.
        <QuietMomentScreen
          scene={scene}
          quietStop={scene.quietStop}
          onContinue={onQuietMomentDone}
        />
      ) : quietStep === "symbol" && scene.quietStop && scene.symbolReward ? (
        <QuietSymbolScreen
          scene={scene}
          symbol={scene.symbolReward}
          continueLabel={scene.quietStop.continueLabel}
          onContinue={onContinue}
        />
      ) : sceneMiniGame && !isSceneMiniGameDone(gameState, scene) ? (
        // Úloha je vyriešená: najprv mini hra, História miesta až po nej (príznak, F5).
        <SceneMiniGameScreen
          key={sceneMiniGame.id}
          minigame={sceneMiniGame}
          savedState={getSceneMiniGameState(gameState, scene)}
          onStateChange={onMiniGameStateChange}
          onComplete={onMiniGameComplete}
        />
      ) : (
        <HistoryScreen
          scene={scene}
          nextScene={nextScene}
          codeItem={codeItem}
          clue={clue}
          guidance={guidance}
          keyRitualDone={isKeyRitualDone(gameState, scene)}
          onUseKey={onUseKey}
          onInspectItem={onInspectItem}
          onContinue={quietStep === "history" ? onQuietHistoryRead : onContinue}
        />
      )}
      </FountainCoinProvider>
    </GameLayout>
  );
}