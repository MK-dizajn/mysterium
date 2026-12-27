"use client";

import { useEffect, useRef } from "react";
import { getMapsSearchUrl } from "../../engine";
import type { Scene, SceneArrival } from "../../types/game";
import { ActionButton } from "../ui/ActionButton";
import { ScreenContainer } from "../ui/ScreenContainer";

type SceneArrivalScreenProps = {
  scene: Scene;
  arrival: SceneArrival;
  onArrive: () => void;
};

/**
 * Karta miesta pred scénou (kapitola II): bez adresy a navigácie. Scéna 2 je
 * hneď vedľa, preto bez máp; scéna 3 má „Otvoriť v mapách“ iba podľa názvu
 * (bez presného bodu). „Som pri …“ zapíše príznak, F5 sa ku karte nevráti.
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

        {/* Veta o bezpečnosti v samostatnom riadku (Most SNP), ak ju karta má. */}
        {arrival.safetyNote && (
          <p
            data-arrival-safety
            className="mt-4 rounded-2xl border border-amber-300/30 bg-amber-400/10 px-4 py-3 text-center text-[16px] font-bold leading-snug text-amber-100"
          >
            {arrival.safetyNote}
          </p>
        )}

        <div className="mt-6 flex flex-col gap-3">
          {/* Mapy podľa názvu miesta, alebo hotový odkaz z dát (Sad Janka Kráľa: vstup do parku). */}
          {arrival.mapsLabel && (arrival.mapsUrl || arrival.mapsQuery) && (
            <a
              data-arrival-maps
              href={arrival.mapsUrl ?? getMapsSearchUrl(arrival.mapsQuery ?? "")}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[54px] w-full items-center justify-center rounded-2xl border border-slate-600 bg-slate-900 px-5 py-4 text-sm font-black uppercase tracking-[0.1em] text-slate-100 transition hover:border-amber-300/40 hover:bg-slate-800 motion-reduce:transition-none"
            >
              {arrival.mapsLabel}
            </a>
          )}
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
