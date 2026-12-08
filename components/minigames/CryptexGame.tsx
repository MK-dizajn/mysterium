"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { MiniGameSpec } from "../../types/game";
import { isCryptexSolved, turnCryptexRing } from "../../engine";
import { HAPTIC, vibrate } from "../../lib/haptics";
import { soundManager } from "../../lib/soundManager";
import { ActionButton } from "../ui/ActionButton";
import { useReducedMotion } from "../items/useReducedMotion";
import { CRYPTEX_VIEW, CryptexArt, getCryptexRingBox } from "./CryptexArt";

type CryptexSpec = Extract<MiniGameSpec, { type: "cryptex" }>;

type CryptexGameProps = {
  spec: CryptexSpec;
  /** Číslice na krúžkoch zľava doprava. */
  values: number[];
  onChange: (values: number[]) => void;
  onSolved: () => void;
};

/** Ako dlho ostanú zapadnuté krúžky viditeľné, kým sa kryptex otvorí. */
const SOLVED_SHOW_MS = 900;
const REDUCED_SOLVED_SHOW_MS = 300;
/** Koľko px ťahu prstom otočí krúžok o jednu číslicu. */
const DRAG_STEP_PX = 18;

const ARROW_BUTTON =
  "flex h-11 w-full min-w-11 items-center justify-center rounded-xl border border-amber-300/40 bg-slate-900 text-lg text-amber-200 active:scale-95 disabled:opacity-40 motion-reduce:active:scale-100";

/**
 * Kryptex (scéna 4): 4 krúžky s číslicami 0–9. Krúžok sa otáča tlačidlami
 * ▲ ▼, ťahom prstom hore a dole alebo šípkami na klávesnici (krúžok je
 * „otočný ovládač“ pre čítačku). „Potiahnuť za konce“ overí rok z tabule;
 * zlý rok neprezradí, ktorý krúžok nesedí.
 */
export function CryptexGame({ spec, values, onChange, onSolved }: CryptexGameProps) {
  const reducedMotion = useReducedMotion();
  const idPrefix = `cryptex-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const ringCount = spec.answer.length;
  const [isWrong, setIsWrong] = useState(false);
  const [wrongCount, setWrongCount] = useState(0);
  const [isSolved, setIsSolved] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const valuesRef = useRef(values);
  const dragRef = useRef<{ ring: number; startY: number; applied: number } | null>(null);
  const onSolvedRef = useRef(onSolved);

  useEffect(() => {
    valuesRef.current = values;
  }, [values]);

  useEffect(() => {
    onSolvedRef.current = onSolved;
  }, [onSolved]);

  // Krúžky zapadli: chvíľu ostanú viditeľné, potom sa kryptex otvorí.
  useEffect(() => {
    if (!isSolved) {
      return;
    }

    const timer = window.setTimeout(
      () => onSolvedRef.current(),
      reducedMotion ? REDUCED_SOLVED_SHOW_MS : SOLVED_SHOW_MS
    );

    return () => window.clearTimeout(timer);
  }, [isSolved, reducedMotion]);

  function turn(ring: number, steps: number, announce: boolean) {
    if (isSolved || steps === 0) {
      return;
    }

    const next = turnCryptexRing(valuesRef.current, ring, steps);
    valuesRef.current = next;
    setIsWrong(false);
    soundManager.play("dial-click");
    vibrate(HAPTIC.step);

    // Pri ovládaní šípkami na krúžku hodnotu prečíta čítačka sama.
    if (announce) {
      setAnnouncement(`Krúžok ${ring + 1}: ${next[ring]}`);
    }

    onChange(next);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>, ring: number) {
    const steps =
      event.key === "ArrowUp" || event.key === "ArrowRight"
        ? 1
        : event.key === "ArrowDown" || event.key === "ArrowLeft"
          ? -1
          : 0;

    if (!steps) {
      return;
    }

    event.preventDefault();
    turn(ring, steps, false);
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>, ring: number) {
    dragRef.current = { ring, startY: event.clientY, applied: 0 };

    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Niektoré prehliadače zachytenie nepodporujú – tlačidlá fungujú aj tak.
    }
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;

    if (!drag) {
      return;
    }

    // Ťah hore pridá číslicu (spodná susedná príde do okienka), ťah dole uberie.
    const total = Math.trunc((drag.startY - event.clientY) / DRAG_STEP_PX);
    const steps = total - drag.applied;

    if (steps !== 0) {
      drag.applied = total;
      turn(drag.ring, steps, true);
    }
  }

  function endDrag() {
    dragRef.current = null;
  }

  function submit() {
    if (isSolved) {
      return;
    }

    if (isCryptexSolved(spec, valuesRef.current)) {
      setIsWrong(false);
      setIsSolved(true);
      soundManager.play("minigame-correct-step");
      vibrate(HAPTIC.lock);
      return;
    }

    setIsWrong(true);
    setWrongCount((count) => count + 1);
    soundManager.play("minigame-wrong");
    vibrate(HAPTIC.wrong);
  }

  const ringIndexes = Array.from({ length: ringCount }, (_, index) => index);

  return (
    <div className="mt-4 w-full">
      <div
        key={wrongCount}
        data-cryptex
        data-solved={isSolved ? "true" : "false"}
        className={`mx-auto w-full max-w-[300px] ${isWrong ? "minigame-shake" : ""}`}
      >
        <div className="grid grid-cols-4 gap-2">
          {ringIndexes.map((ring) => (
            <button
              key={ring}
              type="button"
              data-ring-up={ring}
              disabled={isSolved}
              onClick={() => turn(ring, 1, true)}
              aria-label={`Krúžok ${ring + 1}: o jeden vyššie`}
              className={ARROW_BUTTON}
            >
              ▲
            </button>
          ))}
        </div>

        <div
          role="group"
          aria-label="Kryptex so štyrmi krúžkami číslic. Krúžok otočíš tlačidlami, ťahom prstom hore a dole alebo šípkami."
          className="relative mt-2"
        >
          <CryptexArt idPrefix={idPrefix} digit="" frame="closed" values={values} />

          {ringIndexes.map((ring) => {
            const box = getCryptexRingBox(ring);
            // Plocha na ťah je o kúsok širšia ako krúžok (po okraj susedného).
            const pad = 1.5;

            return (
              <div
                key={ring}
                role="spinbutton"
                tabIndex={0}
                data-ring={ring}
                aria-label={`Krúžok ${ring + 1} zo ${ringCount}`}
                aria-valuemin={0}
                aria-valuemax={9}
                aria-valuenow={values[ring]}
                aria-disabled={isSolved}
                onKeyDown={(event) => handleKeyDown(event, ring)}
                onPointerDown={(event) => handlePointerDown(event, ring)}
                onPointerMove={handlePointerMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                className="absolute cursor-ns-resize touch-none select-none rounded-md outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
                style={{
                  left: `${((box.x - pad) / CRYPTEX_VIEW.width) * 100}%`,
                  top: `${(box.y / CRYPTEX_VIEW.height) * 100}%`,
                  width: `${((box.width + pad * 2) / CRYPTEX_VIEW.width) * 100}%`,
                  height: `${(box.height / CRYPTEX_VIEW.height) * 100}%`,
                }}
              />
            );
          })}
        </div>

        <div className="mt-2 grid grid-cols-4 gap-2">
          {ringIndexes.map((ring) => (
            <button
              key={ring}
              type="button"
              data-ring-down={ring}
              disabled={isSolved}
              onClick={() => turn(ring, -1, true)}
              aria-label={`Krúžok ${ring + 1}: o jeden nižšie`}
              className={ARROW_BUTTON}
            >
              ▼
            </button>
          ))}
        </div>
      </div>

      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <div aria-live="polite">
        {isWrong && (
          <p className="mt-3 rounded-2xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm leading-6 text-red-100">
            {spec.wrongText}
          </p>
        )}
      </div>

      {isSolved ? (
        <p role="status" className="mt-3 text-sm leading-6 text-amber-100">
          {spec.solvedText}
        </p>
      ) : (
        <ActionButton onClick={submit} className="mt-4">
          {spec.submitLabel}
        </ActionButton>
      )}
    </div>
  );
}
