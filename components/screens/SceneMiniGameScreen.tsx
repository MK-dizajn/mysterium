"use client";

import { useEffect, useRef } from "react";
import type { MiniGameSavedState, SceneMiniGame } from "../../types/game";
import { MiniGame } from "../minigames/MiniGame";
import { ScreenContainer } from "../ui/ScreenContainer";

type SceneMiniGameScreenProps = {
  minigame: SceneMiniGame;
  savedState?: MiniGameSavedState;
  onStateChange: (state: MiniGameSavedState) => void;
  onComplete: (result: { skipped: boolean; free?: boolean }) => void;
};

/**
 * Mini hra scény (kapitola II) po vyriešení úlohy, pred Históriou miesta. Spoločný
 * rám MiniGame bez tajnej schránky: nápovedy v hre zadarmo, „Preskočiť“ podľa
 * dát (scéna 1 bez pokuty, scéna 2 s pokutou, lebo dáva mincu s číslicou), pre
 * čítačku bez pokuty aj hneď; stav sa ukladá (F5 pokračuje).
 */
export function SceneMiniGameScreen({
  minigame,
  savedState,
  onStateChange,
  onComplete,
}: SceneMiniGameScreenProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <ScreenContainer>
      <section
        data-scene-minigame={minigame.id}
        aria-labelledby="scene-minigame-title"
        aria-describedby="scene-minigame-intro"
        className={`relative mx-auto w-full max-w-md ${
          // Pixelový znak: mriežka je na úzkom mobile širšia ako karta, nesmie sa orezať.
          minigame.spec.type === "nonogram" ? "overflow-visible" : "overflow-hidden"
        } rounded-3xl border border-amber-300/20 bg-[radial-gradient(circle_at_50%_30%,rgba(180,120,40,0.14),transparent_60%),linear-gradient(to_bottom,#0b0f1c,#050710)] px-4 py-6 text-center shadow-2xl shadow-black/60`}
      >
        <p className="text-xs font-black uppercase tracking-[0.3em] text-amber-300/80">
          {minigame.eyebrow}
        </p>
        <h1
          id="scene-minigame-title"
          ref={headingRef}
          tabIndex={-1}
          className="mt-2 text-2xl font-black leading-tight text-amber-100 outline-none"
        >
          {minigame.title}
        </h1>

        <MiniGame
          spec={minigame.spec}
          introId="scene-minigame-intro"
          savedState={savedState}
          onStateChange={onStateChange}
          onComplete={onComplete}
        />
      </section>
    </ScreenContainer>
  );
}
