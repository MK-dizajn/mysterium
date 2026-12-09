"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { MiniGameSpec } from "../../types/game";
import {
  SECRET_INK_CELL,
  SECRET_INK_HEIGHT,
  SECRET_INK_WIDTH,
  flipSecretInk,
  getSecretInkCellCenter,
  getSecretInkHeat,
  getSecretInkStage,
  heatSecretInk,
  isSecretInkFlipped,
  type SecretInkStage,
} from "../../engine";
import { HAPTIC, vibrate } from "../../lib/haptics";
import { soundManager } from "../../lib/soundManager";
import { useReducedMotion } from "../items/useReducedMotion";
import { ActionButton } from "../ui/ActionButton";
import { getCandleSvg, getSecretInkCellOpacity, getSecretInkFrontSvg, getSecretInkSvg } from "./secretInkArt";

type SecretInkSpec = Extract<MiniGameSpec, { type: "secretInk" }>;

type SecretInkGameProps = {
  spec: SecretInkSpec;
  /** Stav: obrátenie a zohriate bunky (engine/minigames/secretInk.ts). */
  values: number[];
  /** Po tretej nápovede sa jemne rozžiari stred ružice. */
  showCenterHint: boolean;
  onChange: (values: number[]) => void;
  onSolved: () => void;
};

/** Dotočenie zadnej strany po obrátení (CSS secret-ink-flip-in). */
const FLIP_MS = 220;
/** Ťah po prednej strane dlhší ako toto (CSS px) mapu obráti. */
const FRONT_DRAG_PX = 8;
/** Ako dlho svieti nápoveda „Plameň je nad prstom“. */
const FLAME_HINT_MS = 3000;
/** Plameň je asi 1,5 cm nad prstom, aby ho prst nezakrýval (CSS px). */
const FLAME_ABOVE_FINGER_PX = 56;
/** Krok sviečky šípkou (jednotky kresby). */
const KEY_STEP = 16;
/** Ako dlho po poslednej šípke ešte praská plameň. */
const KEY_LOOP_MS = 700;
/** Sviečka čaká dole v strede (poloha plameňa). */
const START = { x: 200, y: 262 };
/** Kresba svietnika: plameň je v kresbe 80 × 120 na y ≈ 22. */
const CANDLE_W = 13; // percent šírky mapy
const CANDLE_ASPECT = 120 / 80;
const FLAME_Y_IN_CANDLE = 22 / 120;

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

/**
 * Tajný atrament: mapa líce hore → obrátiť → ťahať sviečku prstom alebo šípkami.
 * Kde sa papier zohreje, objaví sa atrament; po čiare sa ukáže vzor, nakoniec
 * stred ružice. Stred s číslicou sa počas hry nekreslí – vynorí sa až pri
 * odhalení (SecretCompartment, tvar inkMap).
 */
export function SecretInkGame({ spec, values, showCenterHint, onChange, onSolved }: SecretInkGameProps) {
  const reducedMotion = useReducedMotion();
  const idPrefix = `ink-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const maskId = `${idPrefix}-heat`;
  const paperRef = useRef<HTMLDivElement>(null);
  const underRef = useRef<Set<number>>(new Set());
  const valuesRef = useRef(values);
  const stageRef = useRef<SecretInkStage>(getSecretInkStage(values));
  const keyLoopTimerRef = useRef<number | null>(null);
  const flipTimerRef = useRef<number | null>(null);
  const flameHintTimerRef = useRef<number | null>(null);
  const isSolvedRef = useRef(false);
  /** Začiatok ťahu po prednej strane (ťah mapu obráti). */
  const frontPressRef = useRef<{ pointerId: number; x: number; y: number } | null>(null);
  /** Prst, ktorý mapu obrátil ťahom: ťah pokračuje rovno na zadnej strane. */
  const carriedPointerRef = useRef<number | null>(null);
  const flameHintShownRef = useRef(false);
  const [isFlipAnimating, setIsFlipAnimating] = useState(false);
  const [showFlameHint, setShowFlameHint] = useState(false);
  const [flame, setFlame] = useState(START);
  const [isDragging, setIsDragging] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const flipped = isSecretInkFlipped(values);
  const stage = getSecretInkStage(values);
  const heat = useMemo(() => getSecretInkHeat(values), [values]);

  useEffect(() => {
    valuesRef.current = values;
  }, [values]);

  // Slučka plameňa sa vždy zastaví pri odchode z hry.
  useEffect(
    () => () => {
      soundManager.stopLoop("candle-flame");
      for (const timer of [keyLoopTimerRef, flipTimerRef, flameHintTimerRef]) {
        if (timer.current !== null) {
          window.clearTimeout(timer.current);
        }
      }
    },
    []
  );

  // Po F5 môže byť uložený stav už hotový (napríklad zatvorené okno počas odhalenia).
  useEffect(() => {
    if (getSecretInkStage(values) === 3 && !isSolvedRef.current) {
      isSolvedRef.current = true;
      onSolved();
    }
    // Iba pri prvom zobrazení.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Ink bez stredu: čiara vždy, vzor až po objavení čiary. */
  const inkSvg = useMemo(
    () =>
      getSecretInkSvg({
        idPrefix,
        digit: "",
        layers: { trail: 1, rose: stage >= 1 ? 1 : 0, center: 0 },
        maskId,
        hintGlow: showCenterHint,
      }),
    [idPrefix, maskId, stage, showCenterHint]
  );
  const candleSvg = useMemo(() => getCandleSvg(`${idPrefix}-candle`), [idPrefix]);
  const frontSvg = useMemo(() => getSecretInkFrontSvg(`${idPrefix}-front`), [idPrefix]);

  function startFlameSound() {
    // Pri vypnutých animáciách plameň nepraská (rozhodnutie Miloša 9. 12. 2026).
    if (!reducedMotion) {
      soundManager.startLoop("candle-flame");
    }
  }

  function stopFlameSound() {
    soundManager.stopLoop("candle-flame");
  }

  /**
   * Obrátenie: zadná strana je na obrazovke hneď (iba sa dotočí), takže dotyk
   * hneď po ťuknutí sa nestratí.
   */
  function flip() {
    if (isSecretInkFlipped(valuesRef.current)) {
      return;
    }

    soundManager.play("paper-flip");
    vibrate(HAPTIC.step);

    const next = flipSecretInk(valuesRef.current);
    valuesRef.current = next;
    onChange(next);
    setAnnouncement(spec.candleLabel);

    if (!reducedMotion) {
      setIsFlipAnimating(true);
      if (flipTimerRef.current !== null) {
        window.clearTimeout(flipTimerRef.current);
      }
      flipTimerRef.current = window.setTimeout(() => setIsFlipAnimating(false), FLIP_MS);
    }
  }

  /** Ťah prstom alebo myšou po prednej strane mapu rovno obráti. */
  function handleFrontPointerDown(event: PointerEvent<HTMLButtonElement>) {
    frontPressRef.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
  }

  function handleFrontPointerMove(event: PointerEvent<HTMLButtonElement>) {
    const press = frontPressRef.current;

    if (!press || press.pointerId !== event.pointerId || event.buttons === 0) {
      return;
    }

    if (Math.hypot(event.clientX - press.x, event.clientY - press.y) < FRONT_DRAG_PX) {
      return;
    }

    frontPressRef.current = null;
    carriedPointerRef.current = event.pointerId;
    flip();
  }

  function handleFrontPointerEnd() {
    frontPressRef.current = null;
  }

  /** Pri prvom dotyku prstom na zadnej strane: „Plameň je nad prstom“ na 3 s. */
  function maybeShowFlameHint(pointerType: string) {
    if (pointerType === "mouse" || flameHintShownRef.current) {
      return;
    }

    flameHintShownRef.current = true;
    setShowFlameHint(true);
    flameHintTimerRef.current = window.setTimeout(() => setShowFlameHint(false), FLAME_HINT_MS);
  }

  /** Zohreje papier pod plameňom a ohlási novú vrstvu. */
  function heatAt(x: number, y: number) {
    if (isSolvedRef.current) {
      return;
    }

    const point = {
      x: clamp(x, 0, SECRET_INK_WIDTH),
      y: clamp(y, 0, SECRET_INK_HEIGHT),
    };
    setFlame(point);

    const { state, under } = heatSecretInk(valuesRef.current, point.x, point.y, underRef.current);
    underRef.current = under;

    if (state === valuesRef.current) {
      return;
    }

    valuesRef.current = state;
    onChange(state);

    const nextStage = getSecretInkStage(state);

    if (nextStage > stageRef.current) {
      stageRef.current = nextStage;

      if (nextStage === 3) {
        isSolvedRef.current = true;
        stopFlameSound();
        setIsDragging(false);
        onSolved();
        return;
      }

      soundManager.play("minigame-correct-step");
      vibrate(HAPTIC.step);
      setAnnouncement(spec.stageTexts[nextStage - 1]);
    }
  }

  /** Poloha plameňa v jednotkách kresby z polohy prsta (plameň je nad prstom). */
  function toArt(event: PointerEvent<HTMLDivElement>) {
    const paper = paperRef.current;
    const rect = paper?.getBoundingClientRect();
    // Skutočná šírka papiera: počas dotáčania je mapa zúžená (scaleX od stredu).
    const width = paper?.offsetWidth ?? 0;

    if (!rect || width === 0) {
      return null;
    }

    const left = rect.left + rect.width / 2 - width / 2;
    const scale = SECRET_INK_WIDTH / width;
    const above = event.pointerType === "mouse" ? 0 : FLAME_ABOVE_FINGER_PX;

    return {
      x: (event.clientX - left) * scale,
      y: (event.clientY - rect.top - above) * scale,
    };
  }

  function beginDrag(event: PointerEvent<HTMLDivElement>) {
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {
      // Prst prenesený z prednej strany už nemusí byť zachytiteľný; ťah funguje aj tak.
    }
    underRef.current = new Set();
    setIsDragging(true);
    startFlameSound();
    maybeShowFlameHint(event.pointerType);

    const point = toArt(event);
    if (point) {
      heatAt(point.x, point.y);
    }
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!flipped || isSolvedRef.current) {
      return;
    }

    carriedPointerRef.current = null;
    beginDrag(event);
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!isDragging) {
      // Ťah, ktorý mapu obrátil, pokračuje na zadnej strane bez nového dotyku.
      if (carriedPointerRef.current === event.pointerId && event.buttons !== 0 && !isSolvedRef.current) {
        carriedPointerRef.current = null;
        beginDrag(event);
      }
      return;
    }

    const point = toArt(event);
    if (point) {
      heatAt(point.x, point.y);
    }
  }

  function handlePointerEnd() {
    carriedPointerRef.current = null;

    if (!isDragging) {
      return;
    }

    setIsDragging(false);
    underRef.current = new Set();
    stopFlameSound();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-KEY_STEP, 0],
      ArrowRight: [KEY_STEP, 0],
      ArrowUp: [0, -KEY_STEP],
      ArrowDown: [0, KEY_STEP],
    };
    const move = moves[event.key];

    if (!move || !flipped || isSolvedRef.current) {
      return;
    }

    event.preventDefault();
    // Každý krok šípkou je nové miesto: teplo sa pripočíta aj pri návrate.
    underRef.current = new Set();
    startFlameSound();

    if (keyLoopTimerRef.current !== null) {
      window.clearTimeout(keyLoopTimerRef.current);
    }
    keyLoopTimerRef.current = window.setTimeout(stopFlameSound, KEY_LOOP_MS);

    heatAt(flame.x + move[0], flame.y + move[1]);
  }

  const candleStyle = {
    left: `${(flame.x / SECRET_INK_WIDTH) * 100 - CANDLE_W / 2}%`,
    top: `calc(${(flame.y / SECRET_INK_HEIGHT) * 100}% - ${CANDLE_W * CANDLE_ASPECT * FLAME_Y_IN_CANDLE}cqw)`,
    width: `${CANDLE_W}%`,
  };

  return (
    <div
      data-secret-ink-game=""
      data-flipped={flipped ? "true" : "false"}
      data-stage={stage}
      className="mt-4 flex w-full flex-col items-center"
    >
      {!flipped ? (
        <>
          <button
            type="button"
            data-secret-ink-front=""
            onClick={flip}
            onPointerDown={handleFrontPointerDown}
            onPointerMove={handleFrontPointerMove}
            onPointerUp={handleFrontPointerEnd}
            onPointerCancel={handleFrontPointerEnd}
            aria-label={`${spec.frontLabel} ${spec.flipHint}.`}
            style={{ touchAction: "none" }}
            className="relative block w-full max-w-[340px] select-none rounded-xl outline-none focus-visible:ring-4 focus-visible:ring-amber-300/60"
          >
            <div
              aria-hidden="true"
              className="w-full drop-shadow-[0_12px_24px_rgba(0,0,0,0.55)] [&>svg]:h-auto [&>svg]:w-full"
              dangerouslySetInnerHTML={{ __html: frontSvg }}
            />
            {/* Nápoveda priamo na mape; čítačka ju počuje v popise tlačidla. */}
            <span
              aria-hidden="true"
              data-flip-hint=""
              className="pointer-events-none absolute top-[30%] left-1/2 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-slate-950/80 px-3 py-1.5 text-xs font-semibold text-amber-100 shadow-lg ring-1 ring-amber-300/40"
            >
              <svg
                viewBox="0 0 24 24"
                width="16"
                height="16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={reducedMotion ? undefined : "secret-ink-hint-arrow"}
              >
                <path d="M20 12a8 8 0 1 1-2.34-5.66" />
                <path d="M20 4v5h-5" />
              </svg>
              {spec.flipHint}
            </span>
          </button>
          <div className="mt-4 w-full">
            <ActionButton variant="secondary" onClick={flip}>
              {spec.flipLabel}
            </ActionButton>
          </div>
        </>
      ) : (
        <>
          <div
            ref={paperRef}
            data-secret-ink-paper=""
            role="application"
            tabIndex={0}
            aria-label={spec.candleLabel}
            aria-roledescription="mapa so sviečkou"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            onLostPointerCapture={handlePointerEnd}
            onKeyDown={handleKeyDown}
            onBlur={stopFlameSound}
            style={{ containerType: "inline-size", touchAction: "none" }}
            className={`secret-ink-art relative w-full max-w-[340px] select-none rounded-xl outline-none focus-visible:ring-4 focus-visible:ring-amber-300/60 ${
              isFlipAnimating ? "secret-ink-flip-in" : ""
            }`}
          >
            {/* Maska tepla: kreslí ju React, aby sa pri pohybe menili iba nové miesta. */}
            <svg aria-hidden="true" width="0" height="0" className="absolute">
              <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width={SECRET_INK_WIDTH} height={SECRET_INK_HEIGHT}>
                {[...heat.entries()].map(([index, level]) => {
                  const [cx, cy] = getSecretInkCellCenter(index);
                  return (
                    <circle
                      key={index}
                      data-heat-cell={index}
                      className={reducedMotion ? undefined : "secret-ink-cell"}
                      cx={cx}
                      cy={cy}
                      r={SECRET_INK_CELL * 0.85}
                      fill="white"
                      opacity={getSecretInkCellOpacity(level)}
                    />
                  );
                })}
              </mask>
            </svg>

            <div
              aria-hidden="true"
              className="w-full drop-shadow-[0_12px_24px_rgba(0,0,0,0.55)] [&>svg]:h-auto [&>svg]:w-full"
              dangerouslySetInnerHTML={{ __html: inkSvg }}
            />

            {/* Teplý kruh pod plameňom. */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute aspect-square w-[36%] -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{
                left: `${(flame.x / SECRET_INK_WIDTH) * 100}%`,
                top: `${(flame.y / SECRET_INK_HEIGHT) * 100}%`,
                background: "radial-gradient(circle, rgba(255,210,122,0.5) 0%, rgba(255,179,71,0.2) 45%, rgba(255,179,71,0) 70%)",
                opacity: isDragging ? 1 : 0.55,
              }}
            />

            <div
              aria-hidden="true"
              data-candle=""
              className={`pointer-events-none absolute ${reducedMotion ? "" : "secret-ink-flame"} [&>svg]:h-auto [&>svg]:w-full`}
              style={candleStyle}
              dangerouslySetInnerHTML={{ __html: candleSvg }}
            />

            {/* Pri prvom dotyku prstom: kde je plameň (iba pre oči, čítačke neprekáža). */}
            {showFlameHint ? (
              <span
                aria-hidden="true"
                data-flame-hint=""
                className="secret-ink-flame-hint pointer-events-none absolute left-1/2 top-[6%] -translate-x-1/2 whitespace-nowrap rounded-full bg-slate-950/80 px-3 py-1.5 text-xs font-semibold text-amber-100 shadow-lg ring-1 ring-amber-300/40"
              >
                {spec.flameHint}
              </span>
            ) : null}
          </div>
          <p className="mt-3 text-xs leading-5 text-slate-400">{spec.dragHint}</p>
        </>
      )}

      <p aria-live="polite" data-secret-ink-announcement="" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
