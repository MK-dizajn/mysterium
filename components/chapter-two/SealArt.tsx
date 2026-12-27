"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { soundManager } from "../../lib/soundManager";
import {
  LETTER_BODY,
  LETTER_DEFS,
  LETTER_VIEW,
  SEAL_BODY,
  SEAL_DEFS,
  SEAL_VIEW,
  WAX_BLOB,
  WAX_CARTOUCHE,
  WAX_DEFS,
  WAX_IMPRINT,
  WAX_VIEW,
} from "./sealDrawings";

/*
 * Pečať (kapitola II, scéna 5 Sad Janka Kráľa): starý list, červený vosk,
 * bronzové pečatidlo a otlačok s číslicou. Kresby sú z modulu sealDrawings.ts
 * (Claude pre Mysterium). Číslica sa kreslí až za behu z dát ako vyvýšená vo
 * vosku a pred odhalením nie je na stránke ani ako text.
 * Bez filtrov (Safari); pohyb iba priehľadnosťou a transform (Web Animations).
 */

/** Miesto na vosk v liste (kruh „miesto-vosku“, stred 300, 680). */
const WAX_SPOT = { x: 300, y: 680 };
/** Veľkosť vosku v liste (strana štvorca kresby vosku 400 × 400). */
const WAX_SIZE = 143;
/** Mierka kresby vosku v liste. */
const WAX_SCALE = WAX_SIZE / WAX_VIEW.width;
/** Kartuša v kresbe vosku (stred 200, 310). */
export const CARTOUCHE = { x: 200, y: 310 };
/**
 * Pečatidlo: spodná plocha (šírka 204 v kresbe) prekryje kruh otlačku (polomer
 * 132 v kresbe vosku). Spodok pečatidla (y = 330) sedí tesne pod stredom vosku.
 */
const SEAL_SCALE = (2 * 132 * WAX_SCALE) / 204;
const SEAL_SIZE = { width: SEAL_VIEW.width * SEAL_SCALE, height: SEAL_VIEW.height * SEAL_SCALE };
const SEAL_BOTTOM = 330;
const SEAL_BOX = {
  x: WAX_SPOT.x - SEAL_SIZE.width / 2,
  y: WAX_SPOT.y + 8 - SEAL_BOTTOM * SEAL_SCALE,
};
/** Priblíženie na vosk na konci (aby bolo dobre vidno znak aj číslicu). */
const ZOOM = 3.8;

/**
 * Časy predstavenia v ms: tma, list, liaty vosk, pečatidlo zostúpi a pritlačí
 * sa (krátky otras), zdvihne sa, pozvoľna sa zjaví znak, obraz sa priblíži na
 * vosk a pomaly sa objaví číslica. HistoryScreen po SEAL_SHOW_MS prepne na koniec.
 */
const T = {
  letter: { delay: 600, duration: 1000 },
  stream: { delay: 1700, duration: 1200 },
  wax: { delay: 2000, duration: 900 },
  sealDown: { delay: 3000, duration: 900 },
  press: 3900,
  shake: { delay: 3900, duration: 260 },
  sealUp: { delay: 4300, duration: 800 },
  imprint: { delay: 4700, duration: 1200 },
  zoom: { delay: 5600, duration: 1000 },
  digit: 6600,
};
export const SEAL_DIGIT_REVEAL_MS = 1200;
export const SEAL_SHOW_MS = T.digit + SEAL_DIGIT_REVEAL_MS + 300;

export type SealPhase = "show" | "open";

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

function percentX(x: number) {
  return `${(x / LETTER_VIEW.width) * 100}%`;
}

function percentY(y: number) {
  return `${(y / LETTER_VIEW.height) * 100}%`;
}

/** Posun a zväčšenie javiska tak, aby bol vosk v strede (okraje listu nevidno). */
function focusOnWax() {
  const clamp = (value: number) => Math.min(0, Math.max(1 - ZOOM, value));
  const tx = clamp(0.5 - (ZOOM * WAX_SPOT.x) / LETTER_VIEW.width) * 100;
  const ty = clamp(0.5 - (ZOOM * WAX_SPOT.y) / LETTER_VIEW.height) * 100;
  return `translate(${tx.toFixed(3)}%, ${ty.toFixed(3)}%) scale(${ZOOM})`;
}

/**
 * Číslica vyvýšená vo vosku: tmavý tieň vpravo dole, svetlý okraj vľavo hore a
 * telo vo farbách otlačku (súradnice kresby vosku). Kreslí sa iba po odhalení.
 */
function RaisedDigit({ digit, reveal }: { digit: string; reveal?: boolean }) {
  const common = {
    x: CARTOUCHE.x,
    y: CARTOUCHE.y + 1,
    textAnchor: "middle" as const,
    dominantBaseline: "central" as const,
    fontSize: 34,
    fontWeight: 700,
    fontFamily: "Georgia, 'Times New Roman', serif",
  };

  return (
    <g data-seal-digit className={reveal ? "seal-digit-reveal" : undefined}>
      <text {...common} fill="#35060a" fillOpacity="0.9" transform="translate(1.8 1.8)">
        {digit}
      </text>
      <text {...common} fill="#e0635c" fillOpacity="0.7" transform="translate(-1.3 -1.3)">
        {digit}
      </text>
      <text {...common} fill="#a02228" stroke="#5a0e12" strokeWidth="1">
        {digit}
      </text>
    </g>
  );
}

/** Vosk s otlačkom (štvorec 400 × 400): na prezretie v Inventári aj v karte predmetu. */
export function SealImprintArt({ digit, label, className = "" }: { digit?: string; label?: string; className?: string }) {
  return (
    <svg
      viewBox={`0 0 ${WAX_VIEW.width} ${WAX_VIEW.height}`}
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-seal-imprint-art
    >
      <defs dangerouslySetInnerHTML={{ __html: WAX_DEFS }} />
      <g dangerouslySetInnerHTML={{ __html: WAX_BLOB }} />
      <g dangerouslySetInnerHTML={{ __html: WAX_IMPRINT }} />
      <g dangerouslySetInnerHTML={{ __html: WAX_CARTOUCHE }} />
      {digit && <RaisedDigit digit={digit} />}
    </svg>
  );
}

/** Bronzové pečatidlo s drevenou rukoväťou (z boku). */
export function SealStampArt({ label, className = "" }: { label?: string; className?: string }) {
  return (
    <svg
      viewBox={`0 0 ${SEAL_VIEW.width} ${SEAL_VIEW.height}`}
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-seal-stamp-art
    >
      <defs dangerouslySetInnerHTML={{ __html: SEAL_DEFS }} />
      <g dangerouslySetInnerHTML={{ __html: SEAL_BODY }} />
    </svg>
  );
}

type SealShowProps = {
  phase: SealPhase;
  /** Číslica z dát (kreslí sa až pri odhalení). */
  digit: string;
  /** Popis pre čítačku (bez číslice). */
  label: string;
  /** Popis ťuknutia, ktoré skočí na koniec predstavenia. */
  skipLabel?: string;
  onSkip: () => void;
};

/**
 * Predstavenie pečate v Histórii miesta (samo, bez tlačidla):
 * tma → starý list → liaty vosk → pečatidlo zostúpi a pritlačí sa (krátky otras)
 * → zdvihne sa → pozvoľna sa zjaví znak → priblíženie na vosk → pomaly číslica.
 * „open“: konečný stav (priblížený vosk so znakom a číslicou); tak vyzerá aj po
 * F5, pri vypnutých animáciách a po ťuknutí na obrázok.
 */
export function SealShow({ phase, digit, label, skipLabel, onSkip }: SealShowProps) {
  const isShow = phase === "show";
  const [isDigitMounted, setIsDigitMounted] = useState(!isShow);
  const shakeRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const letterRef = useRef<HTMLDivElement>(null);
  const streamRef = useRef<HTMLDivElement>(null);
  const waxRef = useRef<HTMLDivElement>(null);
  const imprintRef = useRef<SVGGElement>(null);
  const sealRef = useRef<HTMLDivElement>(null);

  // Číslica sa na stránku dostane až v čase odhalenia (pred ním nie je ani ako text).
  useEffect(() => {
    if (!isShow) {
      return;
    }

    const timer = window.setTimeout(() => setIsDigitMounted(true), prefersReducedMotion() ? 0 : T.digit);
    return () => window.clearTimeout(timer);
  }, [isShow]);

  // Animácie predstavenia (pred prvým vykreslením, aby nič neprebliklo).
  useLayoutEffect(() => {
    if (!isShow || prefersReducedMotion()) {
      return;
    }

    const both = { fill: "both" as const };
    const animations = [
      letterRef.current?.animate(
        [
          { opacity: 0, transform: "scale(0.96)" },
          { opacity: 1, transform: "scale(1)" },
        ],
        { ...T.letter, easing: "ease-out", ...both }
      ),
      streamRef.current?.animate(
        [
          { opacity: 0, transform: "scaleY(0)", offset: 0 },
          { opacity: 1, transform: "scaleY(1)", offset: 0.3 },
          { opacity: 1, transform: "scaleY(1)", offset: 0.7 },
          { opacity: 0, transform: "scaleY(0.2) translateY(380%)", offset: 1 },
        ],
        { ...T.stream, easing: "ease-in-out", ...both }
      ),
      waxRef.current?.animate(
        [
          { opacity: 0, transform: "scale(0.15)", offset: 0 },
          { opacity: 1, transform: "scale(1.06)", offset: 0.75 },
          { opacity: 1, transform: "scale(1)", offset: 1 },
        ],
        { ...T.wax, easing: "ease-out", ...both }
      ),
      imprintRef.current?.animate([{ opacity: 0 }, { opacity: 1 }], { ...T.imprint, easing: "ease-in-out", ...both }),
      sealRef.current?.animate(
        [
          { opacity: 0, transform: "translateY(-160%)", offset: 0 },
          { opacity: 1, transform: "translateY(-40%)", offset: (T.sealDown.duration * 0.5) / (T.sealUp.delay + T.sealUp.duration - T.sealDown.delay) },
          { opacity: 1, transform: "translateY(0) scaleY(1)", offset: T.sealDown.duration / (T.sealUp.delay + T.sealUp.duration - T.sealDown.delay) },
          { opacity: 1, transform: "translateY(1%) scaleY(0.97)", offset: (T.press + 150 - T.sealDown.delay) / (T.sealUp.delay + T.sealUp.duration - T.sealDown.delay) },
          { opacity: 1, transform: "translateY(0) scaleY(1)", offset: (T.sealUp.delay - T.sealDown.delay) / (T.sealUp.delay + T.sealUp.duration - T.sealDown.delay) },
          { opacity: 0, transform: "translateY(-160%)", offset: 1 },
        ],
        { delay: T.sealDown.delay, duration: T.sealUp.delay + T.sealUp.duration - T.sealDown.delay, easing: "ease-in-out", ...both }
      ),
      shakeRef.current?.animate(
        [
          { transform: "translate(0, 0)" },
          { transform: "translate(-2px, 1px)" },
          { transform: "translate(2px, -1px)" },
          { transform: "translate(-1px, 0)" },
          { transform: "translate(0, 0)" },
        ],
        { ...T.shake, easing: "linear" }
      ),
      stageRef.current?.animate([{ transform: "none" }, { transform: focusOnWax() }], {
        ...T.zoom,
        easing: "ease-in-out",
        ...both,
      }),
    ];
    const sounds: [number, Parameters<typeof soundManager.play>[0]][] = [
      [T.letter.delay, "seal-letter"],
      [T.stream.delay, "seal-wax-pour"],
      [T.press, "seal-press"],
      [T.sealUp.delay, "seal-lift"],
    ];
    const timers = sounds.map(([at, id]) => window.setTimeout(() => soundManager.play(id), at));

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      animations.forEach((animation) => animation?.cancel());
    };
  }, [isShow]);

  return (
    <div data-seal-wrap className="relative overflow-hidden bg-[#07060a]" role="img" aria-label={label}>
      <div ref={shakeRef}>
        <div
          ref={stageRef}
          data-seal-stage
          data-seal-zoomed={isShow ? "false" : "true"}
          className="relative"
          style={{
            aspectRatio: `${LETTER_VIEW.width} / ${LETTER_VIEW.height}`,
            transformOrigin: "0 0",
            transform: isShow ? "none" : focusOnWax(),
          }}
        >
          <div ref={letterRef} data-seal-letter className="absolute inset-0">
            <svg viewBox={`0 0 ${LETTER_VIEW.width} ${LETTER_VIEW.height}`} className="block h-full w-full" aria-hidden="true">
              <defs dangerouslySetInnerHTML={{ __html: LETTER_DEFS }} />
              <g dangerouslySetInnerHTML={{ __html: LETTER_BODY }} />
            </svg>
          </div>

          {/* Pramienok liateho vosku (iba počas predstavenia). */}
          {isShow && (
            <div
              ref={streamRef}
              data-seal-stream
              className="absolute rounded-full bg-gradient-to-b from-[#c22a30] to-[#7a1418]"
              style={{
                left: percentX(WAX_SPOT.x - 4),
                top: percentY(WAX_SPOT.y - 200),
                width: percentX(8),
                height: percentY(200),
                transformOrigin: "50% 0",
                opacity: 0,
              }}
            />
          )}

          <div
            ref={waxRef}
            data-seal-wax
            className="absolute"
            style={{
              left: percentX(WAX_SPOT.x - WAX_SIZE / 2),
              top: percentY(WAX_SPOT.y - WAX_SIZE / 2),
              width: percentX(WAX_SIZE),
              height: percentY(WAX_SIZE),
            }}
          >
            <svg viewBox={`0 0 ${WAX_VIEW.width} ${WAX_VIEW.height}`} className="block h-full w-full overflow-visible" aria-hidden="true">
              <defs dangerouslySetInnerHTML={{ __html: WAX_DEFS }} />
              <g dangerouslySetInnerHTML={{ __html: WAX_BLOB }} />
              <g ref={imprintRef} data-seal-imprint>
                <g dangerouslySetInnerHTML={{ __html: WAX_IMPRINT }} />
                <g dangerouslySetInnerHTML={{ __html: WAX_CARTOUCHE }} />
              </g>
              {isDigitMounted && <RaisedDigit digit={digit} reveal={isShow} />}
            </svg>
          </div>

          {/* Pečatidlo (iba počas predstavenia: zostúpi, pritlačí sa a zdvihne). */}
          {isShow && (
            <div
              ref={sealRef}
              data-seal-stamp
              className="absolute"
              style={{
                left: percentX(SEAL_BOX.x),
                top: percentY(SEAL_BOX.y),
                width: percentX(SEAL_SIZE.width),
                height: percentY(SEAL_SIZE.height),
                transformOrigin: "50% 100%",
                opacity: 0,
              }}
            >
              <SealStampArt className="block h-full w-full" />
            </div>
          )}
        </div>
      </div>

      {/* Ťuknutie kdekoľvek na obrázok: hneď koniec predstavenia (prvých 1,5 s sa nepočíta). */}
      {isShow && (
        <button
          type="button"
          data-seal-skip
          onClick={onSkip}
          aria-hidden="true"
          tabIndex={-1}
          title={skipLabel}
          className="absolute inset-0 h-full w-full cursor-pointer outline-none"
        />
      )}
    </div>
  );
}
