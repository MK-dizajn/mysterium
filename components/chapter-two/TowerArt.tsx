"use client";

import { useLayoutEffect, useRef } from "react";
import type { ShadowPlateView } from "../../types/game";
import { soundManager } from "../../lib/soundManager";
import { ShadowPlateArt, SHADOW_PLATE_VIEW } from "../items/ShadowPlateArt";
import { Quatrefoil, TraceryWindowArt } from "../minigames/TraceryGame";

/*
 * Lúč v Gotickej veži (kapitola II, scéna 6): tmavá kamenná stena s kruhovým
 * gotickým oknom (zarovnané prstence z mini hry Kružba). Lúč svetla prejde
 * oknom a dopadne na stenu ako svetlý štvorlístok; pod ním sa v kameni otvorí
 * vodorovná škára a vysunie sa Tieňová doska IV; obraz sa pomaly priblíži na
 * dosku. Bez filtrov (Safari); pohyb iba priehľadnosťou a transform (Web Animations).
 */

/** Rozmery javiska (na výšku). */
export const TOWER_VIEW = { width: 300, height: 400 };
/** Okno (štvorec kresby 0 až 100 vpísaný do tohto rámu). */
const WINDOW = { x: 84, y: 22, size: 132 };
/** Svetlý štvorlístok na stene. */
const SPOT = { x: 150, y: 202, size: 26 };
/** Škára v kameni (vodorovná) a doska, ktorá sa z nej vysunie nahor. */
const SLIT = { x: 150, y: 374, width: 120, height: 7 };
const PLATE_WIDTH = 92;
const PLATE_HEIGHT = (PLATE_WIDTH * SHADOW_PLATE_VIEW.height) / SHADOW_PLATE_VIEW.width;
const PLATE = { x: SLIT.x - PLATE_WIDTH / 2, y: SLIT.y - PLATE_HEIGHT };
/** Priblíženie na dosku na konci. */
const ZOOM = 2.3;

/**
 * Časy predstavenia v ms: tma, zjaví sa okno, lúč prejde oknom, na stene sa
 * rozsvieti štvorlístok, otvorí sa škára, vysunie sa doska a obraz sa priblíži.
 * HistoryScreen po TOWER_SHOW_MS prepne na koniec.
 */
const T = {
  window: { delay: 300, duration: 1200 },
  beam: { delay: 1700, duration: 1300 },
  spot: { delay: 2800, duration: 900 },
  slit: { delay: 3900, duration: 800 },
  plate: { delay: 4800, duration: 1400 },
  zoom: { delay: 6100, duration: 1800 },
};
export const TOWER_SHOW_MS = T.zoom.delay + T.zoom.duration + 300;

export type TowerPhase = "show" | "open";

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

function percentX(x: number) {
  return `${(x / TOWER_VIEW.width) * 100}%`;
}

function percentY(y: number) {
  return `${(y / TOWER_VIEW.height) * 100}%`;
}

/** Posun a zväčšenie javiska tak, aby bola doska v strede (okraje javiska nevidno). */
function focusOnPlate() {
  const center = { x: SLIT.x, y: PLATE.y + PLATE_HEIGHT / 2 };
  const clamp = (value: number) => Math.min(0, Math.max(1 - ZOOM, value));
  const tx = clamp(0.5 - (ZOOM * center.x) / TOWER_VIEW.width) * 100;
  const ty = clamp(0.5 - (ZOOM * center.y) / TOWER_VIEW.height) * 100;
  return `translate(${tx.toFixed(3)}%, ${ty.toFixed(3)}%) scale(${ZOOM})`;
}

/** Kamenná stena: rady kvádrov so špárami (vždy rovnaké). */
function StoneWall() {
  const rows = Array.from({ length: 14 }, (_, row) => row * 30);
  return (
    <g aria-hidden="true">
      <rect width={TOWER_VIEW.width} height={TOWER_VIEW.height} fill="#1b1814" />
      {rows.map((y, row) => (
        <g key={y}>
          <line x1="0" y1={y} x2={TOWER_VIEW.width} y2={y} stroke="#0d0b09" strokeWidth="1.6" />
          {Array.from({ length: 6 }, (_, column) => {
            const x = column * 60 + (row % 2 === 0 ? 0 : 30);
            return <line key={x} x1={x} y1={y} x2={x} y2={y + 30} stroke="#0d0b09" strokeWidth="1.4" />;
          })}
          <rect x="0" y={y + 1} width={TOWER_VIEW.width} height="2" fill="#2a251f" opacity="0.6" />
        </g>
      ))}
    </g>
  );
}

type TowerBeamShowProps = {
  phase: TowerPhase;
  /** Počet polôh prstenca (výrezy v kresbe okna, rovnako ako v mini hre). */
  steps: number;
  /** Doska IV (kresba z dát predmetu). */
  plate?: ShadowPlateView;
  /** Popis pre čítačku. */
  label: string;
  /** Popis ťuknutia, ktoré skočí na koniec predstavenia. */
  skipLabel?: string;
  onSkip: () => void;
};

/**
 * Predstavenie s lúčom v Histórii miesta (samo, bez tlačidla):
 * tma → okno s prstencami → lúč prejde oknom → svetlý štvorlístok na stene →
 * škára sa otvorí → doska IV sa vysunie → pomalé priblíženie na dosku.
 * „open“: konečný stav (priblížená doska pod svetlým štvorlístkom); tak vyzerá aj
 * po F5, pri vypnutých animáciách a po ťuknutí na obrázok.
 */
export function TowerBeamShow({ phase, steps, plate, label, skipLabel, onSkip }: TowerBeamShowProps) {
  const isShow = phase === "show";
  const stageRef = useRef<HTMLDivElement>(null);
  const windowRef = useRef<SVGGElement>(null);
  const beamRef = useRef<SVGGElement>(null);
  const spotRef = useRef<SVGGElement>(null);
  const slitRef = useRef<SVGGElement>(null);
  const plateRef = useRef<HTMLDivElement>(null);

  // Animácie predstavenia (pred prvým vykreslením, aby nič neprebliklo).
  useLayoutEffect(() => {
    if (!isShow || prefersReducedMotion()) {
      return;
    }

    const both = { fill: "both" as const };
    const animations = [
      windowRef.current?.animate([{ opacity: 0 }, { opacity: 1 }], { ...T.window, easing: "ease-out", ...both }),
      beamRef.current?.animate(
        [
          { opacity: 0, transform: "scaleY(0)" },
          { opacity: 1, transform: "scaleY(1)" },
        ],
        { ...T.beam, easing: "ease-in-out", ...both }
      ),
      spotRef.current?.animate(
        [
          { opacity: 0, transform: "scale(0.4)" },
          { opacity: 1, transform: "scale(1.08)", offset: 0.75 },
          { opacity: 1, transform: "scale(1)" },
        ],
        { ...T.spot, easing: "ease-out", ...both }
      ),
      slitRef.current?.animate(
        [
          { opacity: 0, transform: "scale(0, 0.2)" },
          { opacity: 1, transform: "scale(1, 0.2)", offset: 0.6 },
          { opacity: 1, transform: "scale(1, 1)" },
        ],
        { ...T.slit, easing: "ease-out", ...both }
      ),
      plateRef.current?.animate(
        [{ transform: "translateY(100%)" }, { transform: "translateY(0)" }],
        { ...T.plate, easing: "cubic-bezier(0.3, 0, 0.2, 1)", ...both }
      ),
      stageRef.current?.animate([{ transform: "none" }, { transform: focusOnPlate() }], {
        ...T.zoom,
        easing: "ease-in-out",
        ...both,
      }),
    ];
    const sounds: [number, Parameters<typeof soundManager.play>[0]][] = [
      [T.beam.delay, "tower-beam"],
      [T.slit.delay, "tower-slit-open"],
      [T.plate.delay, "tower-plate-slide"],
    ];
    const timers = sounds.map(([at, id]) => window.setTimeout(() => soundManager.play(id), at));

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      animations.forEach((animation) => animation?.cancel());
    };
  }, [isShow]);

  const windowScale = WINDOW.size / 100;

  return (
    <div data-tower-wrap className="relative overflow-hidden bg-[#0b0a08]" role="img" aria-label={label}>
      <div
        ref={stageRef}
        data-tower-stage
        data-tower-zoomed={isShow ? "false" : "true"}
        className="relative"
        style={{
          aspectRatio: `${TOWER_VIEW.width} / ${TOWER_VIEW.height}`,
          transformOrigin: "0 0",
          transform: isShow ? "none" : focusOnPlate(),
        }}
      >
        <svg
          viewBox={`0 0 ${TOWER_VIEW.width} ${TOWER_VIEW.height}`}
          className="absolute inset-0 block h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="tower-beam-light" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff4c4" stopOpacity="0.05" />
              <stop offset="0.35" stopColor="#fff1b8" stopOpacity="0.4" />
              <stop offset="1" stopColor="#fde68a" stopOpacity="0.28" />
            </linearGradient>
          </defs>
          <StoneWall />

          {/* Okno s prstencami (zarovnané, hlavné výrezy hore). */}
          <g ref={windowRef} data-tower-window>
            <g transform={`translate(${WINDOW.x} ${WINDOW.y}) scale(${windowScale})`}>
              <TraceryWindowArt steps={steps} glow />
            </g>
          </g>

          {/* Lúč: zhora cez okno na stenu (rastie od okna nadol). */}
          <g
            ref={beamRef}
            data-tower-beam
            style={{ transformBox: "fill-box", transformOrigin: "50% 0%" }}
          >
            <path
              d={`M136 ${WINDOW.y + 6} L164 ${WINDOW.y + 6} L${SPOT.x + SPOT.size * 0.9} ${SPOT.y} L${SPOT.x - SPOT.size * 0.9} ${SPOT.y} Z`}
              fill="url(#tower-beam-light)"
            />
          </g>

          {/* Svetlý štvorlístok na stene: žiara (sústredné kruhy) a jasný tvar. */}
          <g
            ref={spotRef}
            data-tower-spot
            style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
          >
            {[2.4, 1.9, 1.5].map((factor, index) => (
              <circle key={factor} cx={SPOT.x} cy={SPOT.y} r={SPOT.size * factor} fill="#fde68a" opacity={0.06 + index * 0.04} />
            ))}
            <Quatrefoil x={SPOT.x} y={SPOT.y} size={SPOT.size} fillColor="#fff3c2" />
          </g>

          {/* Vodorovná škára v kameni pod štvorlístkom. */}
          <g
            ref={slitRef}
            data-tower-slit
            style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
          >
            <rect
              x={SLIT.x - SLIT.width / 2}
              y={SLIT.y - SLIT.height / 2}
              width={SLIT.width}
              height={SLIT.height}
              rx="2"
              fill="#030303"
              stroke="#3a332b"
              strokeWidth="1"
            />
          </g>
        </svg>

        {/* Doska IV sa vysúva zo škáry nahor (pod škárou ju nevidno). */}
        <div
          className="absolute overflow-hidden"
          style={{
            left: percentX(PLATE.x),
            top: percentY(PLATE.y),
            width: percentX(PLATE_WIDTH),
            height: percentY(PLATE_HEIGHT),
          }}
        >
          <div ref={plateRef} data-tower-plate className="h-full w-full">
            <ShadowPlateArt
              numeral={plate?.numeral ?? "IV"}
              cutout={plate?.cutout}
              rimSymbol={plate?.rimSymbol}
              className="block h-full w-full"
            />
          </div>
        </div>
      </div>

      {/* Ťuknutie kdekoľvek na obrázok: hneď koniec predstavenia (prvých 1,5 s sa nepočíta). */}
      {isShow && (
        <button
          type="button"
          data-tower-skip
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
