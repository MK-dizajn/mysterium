import {
  getSceneMiniGameState,
  isSceneMiniGameDone,
  type CodeItemInfo,
} from "../../engine";
import type {
  ChapterGuidance,
  GameState,
  MiniGameSavedState,
  Scene,
} from "../../types/game";
import { GameLayout } from "../layout/GameLayout";
import { HistoryScreen } from "../screens/HistoryScreen";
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
  onContinue,
}: HistoryFlowProps) {
  const sceneMiniGame = scene.minigame;

  return (
    <GameLayout
      gameState={gameState}
      totalArtifacts={totalArtifacts}
      onOpenInventory={onOpenInventory}
      onOpenArtifacts={onOpenArtifacts}
      onOpenQuests={onOpenQuests}
    >
      {sceneMiniGame && !isSceneMiniGameDone(gameState, scene) ? (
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
          onInspectItem={onInspectItem}
          onContinue={onContinue}
        />
      )}
    </GameLayout>
  );
}