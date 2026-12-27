"use client";

import { useEffect, useRef } from "react";
import type { PrologueStep } from "../../engine";
import type { ChapterPrologue } from "../../types/game";
import { NextPlaceCard } from "../finale/NextPlaceCard";
import { ShadowPlateArt } from "../items/ShadowPlateArt";
import { ActionButton } from "../ui/ActionButton";
import { ScreenContainer } from "../ui/ScreenContainer";
import { VoiceButton } from "../ui/VoiceButton";

type ChapterPrologueScreenProps = {
  prologue: ChapterPrologue;
  step: PrologueStep;
  onFinishIntro: () => void;
  onReceiveItem: () => void;
  onOpenPlace: () => void;
  /** „Som pri …“ na karte (iba keď kapitola už má scény). */
  onArrive?: () => void;
  onBackToMenu: () => void;
};

/** Pri vypnutých animáciách sa tlačidlá ani pri stlačení nehýbu. */
const STILL_BUTTON = "motion-reduce:transition-none motion-reduce:active:scale-100";

const PANEL =
  "relative mx-auto w-full max-w-md overflow-hidden rounded-3xl border border-amber-300/20 bg-[radial-gradient(circle_at_50%_30%,rgba(180,120,40,0.18),transparent_60%),linear-gradient(to_bottom,#0b0f1c,#050710)] px-5 py-8 text-center shadow-2xl shadow-black/60";

/**
 * Úvod kapitoly bez scén (kapitola II, krok 1c): úvodná obrazovka, Strážca
 * (zatiaľ text, miesto pre video a hlas), hláška o Inventári a karta miesta.
 * Krok určujú príznaky uloženia (engine/prologue.ts), F5 ho zachová.
 */
export function ChapterPrologueScreen({
  prologue,
  step,
  onFinishIntro,
  onReceiveItem,
  onOpenPlace,
  onArrive,
  onBackToMenu,
}: ChapterPrologueScreenProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const isFirstRender = useRef(true);

  // Nový krok: hore na obrazovku a zameranie na nadpis (nie pri prvom zobrazení).
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    headingRef.current?.focus({ preventScroll: true });
  }, [step]);

  if (step === "intro") {
    return (
      <ScreenContainer>
        <section
          data-prologue-step="intro"
          aria-labelledby="prologue-intro-title"
          className={PANEL}
        >
          <p className="text-xs font-black uppercase tracking-[0.3em] text-amber-300/80">
            {prologue.intro.eyebrow}
          </p>
          <h1
            id="prologue-intro-title"
            ref={headingRef}
            tabIndex={-1}
            className="mt-3 text-3xl font-black leading-tight text-amber-100 outline-none"
          >
            {prologue.intro.title}
          </h1>

          <div className="mx-auto mt-5 h-px w-24 bg-gradient-to-r from-transparent via-amber-300/60 to-transparent" />

          <div className="mt-8 flex flex-col gap-3">
            <ActionButton onClick={onFinishIntro} className={STILL_BUTTON}>
              {prologue.intro.continueLabel}
            </ActionButton>
          </div>
        </section>
      </ScreenContainer>
    );
  }

  if (step === "guardian") {
    const guardian = prologue.guardian;

    return (
      <ScreenContainer>
        <section
          data-prologue-step="guardian"
          aria-labelledby="prologue-guardian-title"
          className={PANEL}
        >
          {/* Miesto pre nahraný hlas Strážcu (keď pribudne v dátach). */}
          {guardian.voiceSrc && (
            <div className="mb-4 flex justify-end">
              <VoiceButton src={guardian.voiceSrc} />
            </div>
          )}

          <h1
            id="prologue-guardian-title"
            ref={headingRef}
            tabIndex={-1}
            className="text-3xl font-black text-amber-100 outline-none"
          >
            {guardian.title}
          </h1>

          <div className="mx-auto mt-5 h-px w-24 bg-gradient-to-r from-transparent via-amber-300/60 to-transparent" />

          <p className="mt-6 text-left text-[16px] leading-normal text-slate-200">
            {guardian.text}
          </p>

          <div className="mt-8 flex flex-col gap-3">
            <ActionButton onClick={onReceiveItem} className={STILL_BUTTON}>
              {guardian.continueLabel}
            </ActionButton>
          </div>
        </section>
      </ScreenContainer>
    );
  }

  if (step === "received") {
    const item = prologue.item;

    return (
      <ScreenContainer>
        <section
          data-prologue-step="received"
          aria-labelledby="prologue-received-title"
          className={PANEL}
        >
          {item.view?.art === "shadowPlate" && (
            <ShadowPlateArt
              numeral={item.view.numeral}
              cutout={item.view.cutout}
              rimSymbol={item.view.rimSymbol}
              className="mx-auto block h-44 w-auto drop-shadow-[0_10px_18px_rgba(0,0,0,0.6)]"
            />
          )}

          <h1
            id="prologue-received-title"
            ref={headingRef}
            tabIndex={-1}
            role="status"
            className="mt-6 text-xl font-black leading-snug text-amber-100 outline-none"
          >
            {prologue.itemNotice}
          </h1>

          <div className="mt-8 flex flex-col gap-3">
            <ActionButton onClick={onOpenPlace} className={STILL_BUTTON}>
              {prologue.goLabel}
            </ActionButton>
          </div>
        </section>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <div data-prologue-step="place" className="mx-auto w-full max-w-md">
        <NextPlaceCard
          nextPlace={prologue.place}
          titleRef={headingRef}
          titleId="prologue-place-title"
          isMainHeading
        >
          {/* Kapitola so scénami: „Som pri …“ začne prvú scénu. */}
          <div className="flex flex-col gap-3">
            {onArrive && prologue.arriveLabel && (
              <ActionButton onClick={onArrive} className={STILL_BUTTON}>
                {prologue.arriveLabel}
              </ActionButton>
            )}
            <ActionButton
              variant="secondary"
              onClick={onBackToMenu}
              className={STILL_BUTTON}
            >
              {prologue.backLabel}
            </ActionButton>
          </div>
        </NextPlaceCard>
      </div>
    </ScreenContainer>
  );
}
