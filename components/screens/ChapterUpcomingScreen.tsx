"use client";

import { useEffect, useRef } from "react";
import type { ChapterUpcoming } from "../../types/game";
import { ActionButton } from "../ui/ActionButton";
import { ScreenContainer } from "../ui/ScreenContainer";

type ChapterUpcomingScreenProps = {
  upcoming: ChapterUpcoming;
  onBackToMenu: () => void;
};

/**
 * Dočasná karta za poslednou hotovou scénou kapitoly (kapitola II po scéne 1):
 * ďalšia zastávka sa pripravuje. Kapitola v menu ostáva „Rozohraná“.
 */
export function ChapterUpcomingScreen({ upcoming, onBackToMenu }: ChapterUpcomingScreenProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <ScreenContainer>
      <section
        data-chapter-upcoming
        aria-labelledby="chapter-upcoming-title"
        className="relative mx-auto w-full max-w-md overflow-hidden rounded-3xl border border-amber-300/20 bg-[radial-gradient(circle_at_50%_30%,rgba(180,120,40,0.18),transparent_60%),linear-gradient(to_bottom,#0b0f1c,#050710)] px-5 py-8 text-center shadow-2xl shadow-black/60"
      >
        <h1
          id="chapter-upcoming-title"
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-black leading-snug text-amber-100 outline-none"
        >
          {upcoming.title}
        </h1>

        <div className="mt-8 flex flex-col gap-3">
          <ActionButton
            variant="secondary"
            onClick={onBackToMenu}
            className="motion-reduce:transition-none motion-reduce:active:scale-100"
          >
            {upcoming.backLabel}
          </ActionButton>
        </div>
      </section>
    </ScreenContainer>
  );
}
