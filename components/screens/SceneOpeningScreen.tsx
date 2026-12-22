"use client";

import { useEffect, useRef } from "react";
import type { Scene, SceneOpening } from "../../types/game";
import { ActionButton } from "../ui/ActionButton";
import { ScreenContainer } from "../ui/ScreenContainer";
import { VoiceButton } from "../ui/VoiceButton";

type SceneOpeningScreenProps = {
  scene: Scene;
  opening: SceneOpening;
  onContinue: () => void;
};

/**
 * Úvodná obrazovka scény (kapitola II): pátračova poznámka pred úlohou.
 * Text je skutočný text (číta ho aj čítačka); po „Pokračovať“ sa zapíše
 * príznak, takže F5 sa k poznámke nevráti.
 */
export function SceneOpeningScreen({ scene, opening, onContinue }: SceneOpeningScreenProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <ScreenContainer>
      <section
        data-scene-opening={scene.id}
        aria-labelledby="scene-opening-title"
        className="relative mx-auto w-full max-w-md overflow-hidden rounded-3xl border border-amber-300/20 bg-[radial-gradient(circle_at_50%_30%,rgba(180,120,40,0.18),transparent_60%),linear-gradient(to_bottom,#0b0f1c,#050710)] px-5 py-8 shadow-2xl shadow-black/60"
      >
        <p className="text-center text-xs font-black uppercase tracking-[0.3em] text-amber-300/80">
          {opening.eyebrow}
        </p>
        <h1
          id="scene-opening-title"
          ref={headingRef}
          tabIndex={-1}
          className="mt-3 text-center text-3xl font-black leading-tight text-amber-100 outline-none"
        >
          {scene.title}
        </h1>

        <div className="mx-auto mt-5 h-px w-24 bg-gradient-to-r from-transparent via-amber-300/60 to-transparent" />

        <div className="mt-6 flex items-start gap-3">
          <p className="min-w-0 flex-1 border-l-2 border-amber-300/50 pl-4 text-[16px] italic leading-normal text-amber-100">
            {scene.cinematicText}
          </p>
          <VoiceButton src={scene.cinematicAudioSrc} />
        </div>

        <div className="mt-8 flex flex-col gap-3">
          <ActionButton
            onClick={onContinue}
            className="motion-reduce:transition-none motion-reduce:active:scale-100"
          >
            {opening.continueLabel}
          </ActionButton>
        </div>
      </section>
    </ScreenContainer>
  );
}
