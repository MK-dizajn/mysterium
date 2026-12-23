"use client";

import { useEffect, useRef } from "react";
import type { Scene, SceneArrival } from "../../types/game";
import { ActionButton } from "../ui/ActionButton";
import { ScreenContainer } from "../ui/ScreenContainer";

type SceneArrivalScreenProps = {
  scene: Scene;
  arrival: SceneArrival;
  onArrive: () => void;
};

/**
 * Karta miesta pred scénou (kapitola II, scéna 2): miesto je hneď vedľa
 * predchádzajúceho, preto bez adresy, máp a navigácie. „Som pri …“ zapíše
 * príznak, takže F5 sa ku karte nevráti.
 */
export function SceneArrivalScreen({ scene, arrival, onArrive }: SceneArrivalScreenProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <ScreenContainer>
      <section
        data-scene-arrival={scene.id}
        aria-labelledby="scene-arrival-title"
        className="mx-auto w-full max-w-md rounded-3xl border border-amber-300/30 bg-gradient-to-b from-[#1c1408] to-[#0b0f1c] p-5 shadow-2xl shadow-black/50"
      >
        <h1
          id="scene-arrival-title"
          ref={headingRef}
          tabIndex={-1}
          className="text-center text-xs font-black uppercase tracking-[0.3em] text-amber-300 outline-none"
        >
          {arrival.cardTitle}
        </h1>

        <p className="mt-3 text-center text-2xl font-black leading-8 text-amber-50">
          {arrival.name}
        </p>

        <p className="mt-4 text-center text-[16px] leading-normal text-slate-100">
          {arrival.note}
        </p>

        <div className="mt-6 flex flex-col gap-3">
          <ActionButton
            onClick={onArrive}
            className="motion-reduce:transition-none motion-reduce:active:scale-100"
          >
            {arrival.arriveLabel}
          </ActionButton>
        </div>
      </section>
    </ScreenContainer>
  );
}
