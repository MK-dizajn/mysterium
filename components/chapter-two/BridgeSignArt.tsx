"use client";

import { useLayoutEffect, useRef } from "react";
import { soundManager } from "../../lib/soundManager";
import {
  PIXEL_SIGN_GRID,
  PIXEL_SIGN_VIEW,
  PixelSignCells,
  PixelSignPlate,
  getPixelSignCells,
} from "./PixelSignArt";

/*
 * Znak na Starom moste (kapitola II, scéna 7): súmrak, zelená oceľová
 * priehradová konštrukcia mosta a v nej kosoštvorcová oceľová výplň. Políčka
 * dokončeného pixelového znaku sa na nej jedno po druhom rozsvietia, znak
 * zažiari, potom sa jeho kópia zmenší a vtlačí do Zápisníka symbolov dole.
 * Bez filtrov (Safari); pohyb iba priehľadnosťou a transform (Web Animations).
 */

/** Rozmery javiska. */
export const BRIDGE_SIGN_VIEW = { width: 300, height: 360 };
/** Oceľová výplň so znakom: stred a veľkosť (štvorec kresby 0 až 240). */
const PLATE = { cx: 150, cy: 138, size: 196 };
/** Zápisník symbolov dole: stred miesta pre symbol a jeho veľkosť. */
const NOTE = { cx: 150, cy: 300, size: 64 };

/**
 * Časy predstavenia v ms: tma, zjaví sa most s výplňou, políčka sa rozsvecujú,
 * znak zažiari, kópia sa vtlačí do Zápisníka. HistoryScreen po BRIDGE_SIGN_SHOW_MS
 * prepne na koniec.
 */
const CELL_STEP_MS = 110;
const CELL_COUNT = getPixelSignCells().length;
const T = {
  plate: { delay: 300, duration: 1000 },
  cells: { delay: 1500, duration: 350 },
  glow: { delay: 1500 + CELL_COUNT * CELL_STEP_MS + 300, duration: 900 },
  stamp: { delay: 1500 + CELL_COUNT * CELL_STEP_MS + 1300, duration: 1200 },
  note: { delay: 1500 + CELL_COUNT * CELL_STEP_MS + 2300, duration: 500 },
};
export const BRIDGE_SIGN_SHOW_MS = T.note.delay + T.note.duration + 400;

export type BridgeSignPhase = "show" | "open";

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

const plateScale = PLATE.size / PIXEL_SIGN_VIEW;
const plateTransform = `translate(${PLATE.cx - PLATE.size / 2} ${PLATE.cy - PLATE.size / 2}) scale(${plateScale})`;
const noteScale = NOTE.size / PIXEL_SIGN_VIEW;
const noteTransform = `translate(${NOTE.cx - NOTE.size / 2} ${NOTE.cy - NOTE.size / 2}) scale(${noteScale})`;
/** Kópia znaku: z výplne mosta do Zápisníka (CSS transform v súradniciach javiska). */
const stampEnd = `translate(${NOTE.cx - PLATE.cx}px, ${NOTE.cy - PLATE.cy}px) scale(${NOTE.size / PLATE.size})`;

/** Zelená priehradová konštrukcia mosta (vždy rovnaká). */
function SteelTruss() {
  const panels = Array.from({ length: 6 }, (_, index) => index * 60 - 30);
  return (
    <g aria-hidden="true" stroke="#2c6b40" strokeWidth="7" strokeLinecap="square" fill="none">
      <line x1="0" y1="34" x2={BRIDGE_SIGN_VIEW.width} y2="34" />
      <line x1="0" y1="244" x2={BRIDGE_SIGN_VIEW.width} y2="244" />
      {panels.map((x) => (
        <g key={x}>
          <line x1={x} y1="34" x2={x + 60} y2="244" opacity="0.75" />
          <line x1={x + 60} y1="34" x2={x} y2="244" opacity="0.75" />
        </g>
      ))}
      <line x1="0" y1="252" x2={BRIDGE_SIGN_VIEW.width} y2="252" stroke="#1d3b28" strokeWidth="5" />
    </g>
  );
}

/** Zápisník symbolov dole: otvorená stránka s miestom pre symbol. */
function NotebookPage() {
  return (
    <g aria-hidden="true">
      <rect x="92" y="266" width="116" height="78" rx="6" fill="#e9dcc0" stroke="#8a6a3a" strokeWidth="2" />
      <line x1="150" y1="268" x2="150" y2="342" stroke="#b49a6e" strokeWidth="1.5" />
      <rect
        x={NOTE.cx - NOTE.size / 2 - 3}
        y={NOTE.cy - NOTE.size / 2 - 3}
        width={NOTE.size + 6}
        height={NOTE.size + 6}
        rx="4"
        fill="none"
        stroke="#b49a6e"
        strokeWidth="1.2"
        strokeDasharray="3 3"
      />
    </g>
  );
}

type BridgeSignShowProps = {
  phase: BridgeSignPhase;
  /** Popis pre čítačku. */
  label: string;
  /** Popis ťuknutia, ktoré skočí na koniec predstavenia. */
  skipLabel?: string;
  onSkip: () => void;
};

/**
 * Predstavenie so znakom v Histórii miesta (samo, bez tlačidla):
 * tma → most s oceľovou výplňou → políčka znaku sa rozsvecujú → znak zažiari →
 * kópia sa vtlačí do Zápisníka symbolov. „open“: konečný stav (rozsvietený znak
 * na moste a symbol v Zápisníku); tak vyzerá aj po F5, pri vypnutých animáciách
 * a po ťuknutí na obrázok.
 */
export function BridgeSignShow({ phase, label, skipLabel, onSkip }: BridgeSignShowProps) {
  const isShow = phase === "show";
  const plateRef = useRef<SVGGElement>(null);
  const cellsRef = useRef<SVGGElement>(null);
  const glowRef = useRef<SVGGElement>(null);
  const stampRef = useRef<SVGGElement>(null);
  const noteRef = useRef<SVGGElement>(null);

  // Animácie predstavenia (pred prvým vykreslením, aby nič neprebliklo).
  useLayoutEffect(() => {
    if (!isShow || prefersReducedMotion()) {
      return;
    }

    const both = { fill: "both" as const };
    const cells = Array.from(cellsRef.current?.querySelectorAll("rect") ?? []);
    const animations = [
      plateRef.current?.animate([{ opacity: 0 }, { opacity: 1 }], { ...T.plate, easing: "ease-out", ...both }),
      ...cells.map((cell, index) =>
        cell.animate([{ opacity: 0 }, { opacity: 1 }], {
          delay: T.cells.delay + index * CELL_STEP_MS,
          duration: T.cells.duration,
          easing: "ease-out",
          ...both,
        })
      ),
      glowRef.current?.animate(
        [{ opacity: 0 }, { opacity: 1, offset: 0.5 }, { opacity: 0.55 }],
        { ...T.glow, easing: "ease-in-out", ...both }
      ),
      stampRef.current?.animate(
        [
          { opacity: 0, transform: "none" },
          { opacity: 0.95, transform: "none", offset: 0.15 },
          { opacity: 0.95, transform: stampEnd, offset: 0.85 },
          { opacity: 0, transform: stampEnd },
        ],
        { ...T.stamp, easing: "ease-in-out", ...both }
      ),
      noteRef.current?.animate(
        [
          { opacity: 0, transform: "scale(1.25)" },
          { opacity: 1, transform: "scale(1)" },
        ],
        { ...T.note, easing: "ease-out", ...both }
      ),
    ];
    const sounds: [number, Parameters<typeof soundManager.play>[0]][] = [
      [T.cells.delay, "pixel-sign-glow"],
      [T.note.delay, "symbol-stamp"],
    ];
    const timers = sounds.map(([at, id]) => window.setTimeout(() => soundManager.play(id), at));

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      animations.forEach((animation) => animation?.cancel());
    };
  }, [isShow]);

  return (
    <div data-bridge-sign-wrap className="relative overflow-hidden bg-[#0b1220]" role="img" aria-label={label}>
      <div
        data-bridge-sign-stage
        data-bridge-sign-done={isShow ? "false" : "true"}
        className="relative"
        style={{ aspectRatio: `${BRIDGE_SIGN_VIEW.width} / ${BRIDGE_SIGN_VIEW.height}` }}
      >
        <svg
          viewBox={`0 0 ${BRIDGE_SIGN_VIEW.width} ${BRIDGE_SIGN_VIEW.height}`}
          className="absolute inset-0 block h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="bridge-sign-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#1a2547" />
              <stop offset="0.7" stopColor="#3b3352" />
              <stop offset="1" stopColor="#151a2a" />
            </linearGradient>
          </defs>
          <rect width={BRIDGE_SIGN_VIEW.width} height={BRIDGE_SIGN_VIEW.height} fill="url(#bridge-sign-sky)" />

          <g ref={plateRef} data-bridge-sign-plate>
            <SteelTruss />
            <g transform={plateTransform}>
              <PixelSignPlate />
              {/* Zhasnuté políčka (tmavé), kým sa nerozsvietia. */}
              <PixelSignCells />
            </g>
          </g>

          {/* Rozsvietené políčka znaku (každé sa rozsvieti samo, v poradí čítania). */}
          <g transform={plateTransform}>
            <g ref={cellsRef} data-bridge-sign-cells>
              <PixelSignCells color="#d9ffb8" />
            </g>
          </g>

          {/* Žiara znaku: širší svetlý obrys okolo mriežky. */}
          <g ref={glowRef} data-bridge-sign-glow opacity={isShow ? 0 : 0.55}>
            <g transform={plateTransform}>
              <rect
                x={PIXEL_SIGN_GRID.x - 10}
                y={PIXEL_SIGN_GRID.y - 10}
                width={7 * PIXEL_SIGN_GRID.cell + 20}
                height={6 * PIXEL_SIGN_GRID.cell + 20}
                rx="10"
                fill="#d9ffb8"
                opacity="0.18"
              />
            </g>
          </g>

          <NotebookPage />

          {/* Symbol v Zápisníku (na konci vtlačený). */}
          <g
            ref={noteRef}
            data-bridge-sign-note
            style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
          >
            <g transform={noteTransform}>
              <PixelSignPlate />
              <PixelSignCells />
            </g>
          </g>

          {/* Kópia znaku, ktorá letí z mosta do Zápisníka (iba počas predstavenia). */}
          {isShow && (
            <g
              ref={stampRef}
              data-bridge-sign-stamp
              opacity="0"
              style={{ transformBox: "view-box", transformOrigin: `${PLATE.cx}px ${PLATE.cy}px` }}
            >
              <g transform={plateTransform}>
                <PixelSignPlate />
                <PixelSignCells color="#d9ffb8" />
              </g>
            </g>
          )}
        </svg>
      </div>

      {/* Ťuknutie kdekoľvek na obrázok: hneď koniec predstavenia (prvých 1,5 s sa nepočíta). */}
      {isShow && (
        <button
          type="button"
          data-bridge-sign-skip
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
