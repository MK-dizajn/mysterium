"use client";

import { useEffect, useId, useLayoutEffect, useRef } from "react";
import { soundManager } from "../../lib/soundManager";
import type { ShadowPlateView } from "../../types/game";
import { ShadowPlateArt } from "../items/ShadowPlateArt";
import { CABIN_CLOSED, CABIN_DEFS, CABIN_OPEN, CABIN_VIEW, CABIN_WHEELS } from "./cabinArt";

/** Obrázok Mosta SNP (Gemini, docs/nahlady/most-snp-ilustracia.jpeg, zmenšený). */
export const BRIDGE_IMAGE_SRC = "/images/chapter-two/most-snp.webp";

/** Rozmery obrázka (pomer 4 : 5). */
export const BRIDGE_VIEW = { width: 1000, height: 1251 };

type Point = { x: number; y: number };

/**
 * UFO na vrchole pylónu (súradnice obrázka): pás okien na obruči taniera,
 * odmeraný z fotky. Vpredu (v strede) je vyšší, ku krajom sa zužuje; svetlo ho
 * vyplní celý. Pod ním slabé rozliatie svetla na spodok disku.
 */
const UFO_BAND = "M190.5 243.5 Q247.5 227.75 305.5 244 L306 251 Q247.5 244 190.5 247.5 Z";
const UFO_SPILL = { x: 247.5, y: 256, rx: 54, ry: 11 };

/** Lampy na mostovke (hlavy lámp), od najbližšej k nám po najvzdialenejšiu pri pylóne. */
const LAMPS: [number, number][] = [
  [879, 303],
  [700, 361],
  [589, 399],
  [511, 423],
  [454, 441],
  [411, 459],
  [374, 471],
  [344, 481],
  [317, 490],
];

/**
 * Vonkajšie lano od pylónu k mostovke (po ňom ide lanovka). Súradnice sú
 * odmerané z tmavých pixelov lana na obrázku (riadky 330 až 480).
 */
const CABLE_CAR_LINE: [Point, Point] = [
  { x: 268, y: 304 },
  { x: 424, y: 506 },
];

/** Horná hrana mostovky (zábradlie). */
const DECK = { from: [200, 552], to: [1000, 427] } as const;

/** Bod na lane lanovky (0 = pri pylóne, 1 = pri mostovke). */
function onCable(t: number): Point {
  const [from, to] = CABLE_CAR_LINE;
  return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
}

/** Sklon lana v stupňoch (kolesá kabínky sa otočia rovnako, kabínka ostane zvislá). */
const CABLE_ANGLE = (() => {
  const [from, to] = CABLE_CAR_LINE;
  return (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
})();

/** Kolesá na lane: hore pod UFO a dole tesne nad zábradlím. */
const PULLEY_TOP = onCable(0.2);
const PULLEY_END = onCable(0.68);

/**
 * Kabínka (kresba cabinArt.ts, 320 × 430): mierka v bodoch obrázka na jednotku
 * kresby. Skupina kolies sa otáča okolo (160, 70); spodok kolies (160, 76) po
 * otočení sedí na lane.
 */
const CABIN_SCALE = 0.27;
const WHEEL_PIVOT = { x: 160, y: 70 };
const CABIN_CONTACT = (() => {
  const angle = (CABLE_ANGLE * Math.PI) / 180;
  const drop = 76 - WHEEL_PIVOT.y;
  return { x: WHEEL_PIVOT.x - drop * Math.sin(angle), y: WHEEL_PIVOT.y + drop * Math.cos(angle) };
})();
/** Bod kresby kabínky (v jej súradniciach) v obrázku, keď kolesá sedia na lane v bode p. */
const cabinPoint = (p: Point, local: Point): Point => ({
  x: p.x + (local.x - CABIN_CONTACT.x) * CABIN_SCALE,
  y: p.y + (local.y - CABIN_CONTACT.y) * CABIN_SCALE,
});
/** Stred tela kabínky (priblíženie) a západka „zapadka“. */
const cabinCenter = (p: Point): Point => cabinPoint(p, { x: 160, y: 300 });
const LATCH_LOCAL = { x: 160, y: 336 };
/** Tmavý obdĺžnik „doska-miesto“ v otvorenej kabínke (súradnice kresby). */
const PLATE_SLOT = { x: 108, y: 236, width: 104, height: 128 };

/** Priblíženie počas lanovky: obraz sleduje kabínku (koľkokrát väčší). */
const ZOOM = 2.6;
/** Priblíženie na dosku v otvorenej kabínke (doska zaberie asi tretinu obrazu). */
const PLATE_ZOOM = 12;
/** Plynulé priblíženie na dosku po otvorení (ms). */
const PLATE_ZOOM_MS = 1200;

/**
 * Rozsvietenie mosta v Histórii (ms od začiatku): tmavý záber, potom sa lampy
 * jedna po druhej rozblikajú (od nás k pylónu) a ostanú svietiť, potom žltý pás
 * pozdĺž hrany mostovky a nakoniec svetelný pás na obruči UFO; pod UFO sa
 * objaví kabínka. Každá lampa blikne nanajvýš trikrát za sekundu a je to malá plocha.
 */
const DARK_MS = 1500;
const LAMP_STEP_MS = 250;
const LAMP_FLICKER_MS = 1000;
const CABLES_AT = 3800;
const CABLES_FADE_MS = 700;
const UFO_AT = DARK_MS + (LAMPS.length - 1) * LAMP_STEP_MS + LAMP_FLICKER_MS;
const UFO_FADE_MS = 800;
/** Celé rozsvietenie aj s krátkou pauzou pred spustením kabínky. HistoryScreen prepne fázu po tomto čase. */
export const CABLE_CAR_SHOW_MS = UFO_AT + UFO_FADE_MS + 600;

/**
 * Prvých 1,5 s predstavenia sa ťuknutia a klávesy nepočítajú (ťuknutie, ktorým
 * hráč práve dokončil mini hru, nesmie predstavenie hneď preskočiť).
 */
export const CABLE_CAR_INPUT_GUARD_MS = 1500;

/**
 * Časy lanovky v ms: kabínka sa z UFO spúšťa po lane k mostovke a obraz ju
 * sleduje a pomaly sa približuje (asi 3 s); potom čaká na západku. Otvorenie
 * kabínky: výmena kresby, doska zažiari a obraz sa plynulo priblíži na dosku.
 * HistoryScreen prepína fázy po týchto časoch.
 */
const DESCEND = { delay: 200, duration: 3000 };
export const CABLE_CAR_DESCEND_MS = DESCEND.delay + DESCEND.duration;
export const CABLE_CAR_OPEN_MS = PLATE_ZOOM_MS + 200;
/** Počet medzibodov priblíženia (obraz sleduje kabínku po lane). */
const DESCEND_SAMPLES = 12;
/** Doska v otvorenej kabínke: objaví sa po výmene kresby a jemne zažiari; žiara potom slabo ostane. */
const PLATE_SHOW = { delay: 300, duration: 500 };
const PLATE_GLOW = { delay: 300, duration: 900 };
const PLATE_GLOW_REST = 0.4;

/**
 * Fázy lanovky: most sa rozsvecuje, kabínka sa spúšťa, čaká na západku,
 * otvára sa, otvorená.
 */
export type CableCarPhase = "show" | "playing" | "latch" | "opening" | "open";

export type BridgeCableCarProps = {
  phase: CableCarPhase;
  /** Západka („Otvoriť kapsulu“) – iba ťuknutím (čítačka má jedno tlačidlo). */
  latchLabel: string;
  /** Ťuknutie na obrázok počas rozsvecovania a spúšťania: hneď koniec (kabínka pri západke). */
  skipLabel?: string;
  /** Kresba dosky v kabínke (z dát predmetu). */
  plate?: ShadowPlateView;
  onLatch: () => void;
  onSkip: () => void;
};

type BridgeArtProps = {
  /** Rozsvietený most: svetlo na UFO, hrane mostovky a lampách; inak stmavený. */
  lit: boolean;
  /** Lanovka s Tieňovou doskou III (História miesta). */
  cableCar?: BridgeCableCarProps;
  /** Popis pre čítačku; bez neho je obrázok skrytý. */
  label?: string;
  className?: string;
};

function percentX(x: number) {
  return `${(x / BRIDGE_VIEW.width) * 100}%`;
}

function percentY(y: number) {
  return `${(y / BRIDGE_VIEW.height) * 100}%`;
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/** Posun a zväčšenie javiska tak, aby bod p bol v strede (okraje obrázka nevidno). */
function focusOn(p: Point, zoom = ZOOM) {
  const clamp = (value: number) => Math.min(0, Math.max(1 - zoom, value));
  const tx = clamp(0.5 - (zoom * p.x) / BRIDGE_VIEW.width) * 100;
  const ty = clamp(0.5 - (zoom * p.y) / BRIDGE_VIEW.height) * 100;
  return `translate(${tx.toFixed(3)}%, ${ty.toFixed(3)}%) scale(${zoom.toFixed(3)})`;
}

/** Bod na lane medzi hornou a dolnou polohou kabínky (0 hore, 1 dole). */
function pulleyAt(f: number): Point {
  return {
    x: PULLEY_TOP.x + (PULLEY_END.x - PULLEY_TOP.x) * f,
    y: PULLEY_TOP.y + (PULLEY_END.y - PULLEY_TOP.y) * f,
  };
}

/** Priehľadnosť od 0 po 1 v časoch at až at + fade (pomer k celku). */
function fadeInFrames(at: number, fade: number, total: number): Keyframe[] {
  return [
    { opacity: 0, offset: 0 },
    { opacity: 0, offset: at / total },
    { opacity: 1, offset: (at + fade) / total },
    { opacity: 1, offset: 1 },
  ];
}

/** Blikanie lampy: tri záblesky za sekundu, potom svieti stále. */
const LAMP_FLICKER: Keyframe[] = [
  { opacity: 0, offset: 0 },
  { opacity: 1, offset: 0.1 },
  { opacity: 0.15, offset: 0.3 },
  { opacity: 1, offset: 0.5 },
  { opacity: 0.35, offset: 0.65 },
  { opacity: 1, offset: 1 },
];

/**
 * Kabínka lanovky z Milošových kresieb (cabinArt.ts): kolesá sa otočia podľa
 * sklonu lana okolo (160, 70), kabínka ostane zvislá. Po otvorení sa zatvorená
 * kresba plynulo vymení za otvorenú (0,4 s, pri vypnutých animáciách hneď) a v
 * obdĺžniku „doska-miesto“ sa ukáže Tieňová doska III.
 */
function CableCabin({ open }: { open: boolean }) {
  return (
    <svg
      viewBox={`0 0 ${CABIN_VIEW.width} ${CABIN_VIEW.height}`}
      className="absolute inset-0 h-full w-full overflow-visible"
      aria-hidden="true"
    >
      <defs dangerouslySetInnerHTML={{ __html: CABIN_DEFS }} />
      <g
        data-bridge-pulley
        transform={`rotate(${CABLE_ANGLE.toFixed(2)} ${WHEEL_PIVOT.x} ${WHEEL_PIVOT.y})`}
        dangerouslySetInnerHTML={{ __html: CABIN_WHEELS }}
      />
      <g
        data-bridge-cabin-closed
        className="transition-opacity duration-[400ms] motion-reduce:transition-none"
        style={{ opacity: open ? 0 : 1 }}
        dangerouslySetInnerHTML={{ __html: CABIN_CLOSED }}
      />
      <g
        data-bridge-cabin-open
        className="transition-opacity duration-[400ms] motion-reduce:transition-none"
        style={{ opacity: open ? 1 : 0 }}
        dangerouslySetInnerHTML={{ __html: CABIN_OPEN }}
      />
    </svg>
  );
}

/**
 * Most SNP (kapitola II, scéna 4): obrázok so stmavujúcou vrstvou a svetlami.
 * Stmavenie je polopriehľadný obdĺžnik (nie filter); svetlá sú čiary a kruhy s
 * priehľadnosťou a radiálnym prechodom, aby to fungovalo aj v Safari na iPhone.
 * UFO má po obruči jeden súvislý, takmer biely pás s veľmi jemnou žiarou
 * (bez farieb a blikania); laná sú bez svetla. Obrázok sa ukáže až po vyriešení
 * úlohy (je na ňom tvar pylónu); v mini hre je ešte bez svetiel.
 *
 * Lanovka (cableCar, História miesta):
 * - „show“: tmavý záber, lampy sa od nás k pylónu rozblikajú a ostanú svietiť,
 *   potom hrana mostovky a UFO; pod UFO sa objaví kabínka (Web Animations, iba
 *   priehľadnosť).
 * - „playing“: obraz sa priblíži ku kabínke a sleduje ju, ako ide sama po lane
 *   k mostovke (iba transform).
 * - „latch“: kabínka visí pri západke; ťuknutie na západku vymení zatvorenú
 *   kabínku za otvorenú a v nej sa ukáže doska a jemne zažiari („opening“).
 * Ťuknutie na obrázok počas „show“ a „playing“ skočí hneď na „latch“.
 * Pri vypnutých animáciách sa „show“ ani „playing“ nepoužijú (HistoryScreen).
 */
export function BridgeArt({ lit, cableCar, label, className = "" }: BridgeArtProps) {
  const id = useId().replace(/:/g, "");
  const phase = cableCar?.phase;
  const isZoomed = phase === "playing" || phase === "latch" || phase === "opening" || phase === "open";
  const isDown = phase === "latch" || phase === "opening" || phase === "open";
  const isOpen = phase === "opening" || phase === "open";
  const stageRef = useRef<HTMLDivElement>(null);
  const shadeRef = useRef<SVGRectElement>(null);
  const lampRefs = useRef<(SVGCircleElement | null)[]>([]);
  const cableLightsRef = useRef<SVGGElement>(null);
  const ufoRef = useRef<SVGGElement>(null);
  const moverRef = useRef<HTMLDivElement>(null);
  const plateRef = useRef<HTMLDivElement>(null);
  const plateGlowRef = useRef<HTMLSpanElement>(null);

  // Rozsvecovanie mosta (iba počas „show“). Spustí sa pred prvým vykreslením,
  // aby svetlá nezablikali naraz. Na konci sú hodnoty rovnaké ako pri
  // rozsvietenom moste, takže zrušenie animácií nič neposunie.
  useLayoutEffect(() => {
    if (phase !== "show" || prefersReducedMotion()) {
      return;
    }

    const total = CABLE_CAR_SHOW_MS;
    const animations = [
      shadeRef.current?.animate(
        [
          { opacity: 0.62, offset: 0 },
          { opacity: 0.62, offset: DARK_MS / total },
          { opacity: 0.22, offset: (UFO_AT + UFO_FADE_MS) / total },
          { opacity: 0.22, offset: 1 },
        ],
        { duration: total, fill: "both" }
      ),
      ...lampRefs.current.map((lamp, index) =>
        lamp?.animate(LAMP_FLICKER, {
          delay: DARK_MS + index * LAMP_STEP_MS,
          duration: LAMP_FLICKER_MS,
          fill: "both",
        })
      ),
      cableLightsRef.current?.animate(fadeInFrames(CABLES_AT, CABLES_FADE_MS, total), { duration: total, fill: "both" }),
      ufoRef.current?.animate(fadeInFrames(UFO_AT, UFO_FADE_MS, total), { duration: total, fill: "both" }),
      moverRef.current?.animate(fadeInFrames(UFO_AT, UFO_FADE_MS, total), { duration: total, fill: "both" }),
    ];

    return () => animations.forEach((animation) => animation?.cancel());
  }, [phase]);

  // Spúšťanie kabínky po lane (iba počas „playing“): priblíženie ku kabínke,
  // potom kabínka ide po lane a obraz ju sleduje. Zvuk uvoľnenia a spúšťania.
  useEffect(() => {
    if (phase !== "playing") {
      return;
    }

    soundManager.play("cable-car-lever");

    if (prefersReducedMotion()) {
      return;
    }

    const dx = ((PULLEY_END.x - PULLEY_TOP.x) / BRIDGE_VIEW.width) * 100;
    const dy = ((PULLEY_END.y - PULLEY_TOP.y) / BRIDGE_VIEW.height) * 100;
    // Kabínka aj obraz majú rovnaký priebeh (ease-in-out na celej animácii),
    // takže medzibody priblíženia sedia s polohou kabínky na lane.
    const zoomFrames: Keyframe[] = Array.from({ length: DESCEND_SAMPLES + 1 }, (_, index) => {
      const f = index / DESCEND_SAMPLES;
      return { transform: focusOn(cabinCenter(pulleyAt(f)), 1 + (ZOOM - 1) * f) };
    });
    const timing: KeyframeAnimationOptions = { ...DESCEND, easing: "ease-in-out", fill: "both" };
    const animations = [
      moverRef.current?.animate(
        [{ transform: "translate(0, 0)" }, { transform: `translate(${dx}%, ${dy}%)` }],
        timing
      ),
      stageRef.current?.animate(zoomFrames, timing),
    ];
    const soundTimer = window.setTimeout(() => soundManager.play("cable-car-descend"), DESCEND.delay);

    return () => {
      window.clearTimeout(soundTimer);
      animations.forEach((animation) => animation?.cancel());
    };
  }, [phase]);

  // Otvorenie kabínky: po výmene kresby sa v nej ukáže doska a jemne zažiari
  // (ostane v kabínke, nevysúva sa). Iba priehľadnosť.
  useEffect(() => {
    if (phase !== "opening" || prefersReducedMotion()) {
      return;
    }

    const animations = [
      plateRef.current?.animate([{ opacity: 0 }, { opacity: 1 }], { ...PLATE_SHOW, easing: "ease-out", fill: "both" }),
      plateGlowRef.current?.animate(
        [
          { opacity: 0, offset: 0 },
          { opacity: 1, offset: 0.5 },
          { opacity: PLATE_GLOW_REST, offset: 1 },
        ],
        { ...PLATE_GLOW, easing: "ease-in-out", fill: "both" }
      ),
    ];

    return () => animations.forEach((animation) => animation?.cancel());
  }, [phase]);

  const pulley = isDown ? PULLEY_END : PULLEY_TOP;
  const cabinBox = cabinPoint(pulley, { x: 0, y: 0 });
  const latch = cabinPoint(PULLEY_END, LATCH_LOCAL);
  const canSkip = phase === "show" || phase === "playing";

  return (
    <div data-bridge-wrap className="relative overflow-hidden">
      <div
        ref={stageRef}
        data-bridge-stage
        data-bridge-zoomed={isZoomed ? "true" : "false"}
        className="bridge-stage"
        style={{
          transformOrigin: "0 0",
          transform: isOpen
            ? focusOn(cabinCenter(PULLEY_END), PLATE_ZOOM)
            : isZoomed
              ? focusOn(cabinCenter(PULLEY_END))
              : "none",
          transition: isOpen ? `transform ${PLATE_ZOOM_MS}ms ease-in-out` : undefined,
        }}
      >
        <svg
          data-bridge-art
          data-bridge-lit={lit ? "true" : "false"}
          viewBox={`0 0 ${BRIDGE_VIEW.width} ${BRIDGE_VIEW.height}`}
          className={`bridge-art${lit ? " is-lit" : ""} ${className}`}
          role={label ? "img" : undefined}
          aria-label={label}
          aria-hidden={label ? undefined : true}
        >
          <defs>
            <radialGradient id={`${id}-lamp`}>
              <stop offset="0" stopColor="#fff6d8" stopOpacity="1" />
              <stop offset="0.25" stopColor="#ffd98a" stopOpacity="0.85" />
              <stop offset="1" stopColor="#ffb547" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={`${id}-ufo-spill`} cy="0.35">
              <stop offset="0" stopColor="#fff4e2" stopOpacity="0.16" />
              <stop offset="1" stopColor="#fff4e2" stopOpacity="0" />
            </radialGradient>
          </defs>
          <image
            href={BRIDGE_IMAGE_SRC}
            x="0"
            y="0"
            width={BRIDGE_VIEW.width}
            height={BRIDGE_VIEW.height}
            preserveAspectRatio="xMidYMid slice"
          />
          <rect
            ref={shadeRef}
            data-bridge-shade
            className="bridge-shade"
            x="0"
            y="0"
            width={BRIDGE_VIEW.width}
            height={BRIDGE_VIEW.height}
          />
          {/* Svetlá: pás na obruči UFO, hrana mostovky a lampy. */}
          <g data-bridge-lights className="bridge-lights">
            {/* UFO (podľa vzoru docs/nahlady/ufo-svetlo-vzor): veľmi jemná žiara (rozliatie na spodok disku a dve priesvitné vrstvy) a jeden súvislý takmer biely pás po oknách obruče. */}
            <g ref={ufoRef} data-bridge-ufo-led fill="none" strokeLinejoin="round">
              <ellipse
                data-bridge-ufo-glow
                cx={UFO_SPILL.x}
                cy={UFO_SPILL.y}
                rx={UFO_SPILL.rx}
                ry={UFO_SPILL.ry}
                fill={`url(#${id}-ufo-spill)`}
              />
              <path data-bridge-ufo-glow d={UFO_BAND} stroke="#fff4e2" strokeOpacity="0.05" strokeWidth="12" />
              <path data-bridge-ufo-glow d={UFO_BAND} stroke="#fff4e2" strokeOpacity="0.12" strokeWidth="5" />
              <path data-bridge-ufo-band d={UFO_BAND} fill="#fff6e8" fillOpacity="0.9" stroke="#fff6e8" strokeOpacity="0.9" strokeWidth="0.8" />
            </g>
            {/* Žltý pás pozdĺž hrany mostovky (laná sú bez svetla). */}
            <g ref={cableLightsRef} data-bridge-cable-lights>
              <line
                x1={DECK.from[0]}
                y1={DECK.from[1]}
                x2={DECK.to[0]}
                y2={DECK.to[1]}
                stroke="#ffd98a"
                strokeOpacity="0.45"
                strokeWidth="3"
              />
            </g>
            {LAMPS.map(([x, y], index) => (
              <circle
                key={`l${index}`}
                ref={(element) => {
                  lampRefs.current[index] = element;
                }}
                data-bridge-lamp={index}
                cx={x}
                cy={y}
                r={Math.max(10, 26 - index * 1.8)}
                fill={`url(#${id}-lamp)`}
              />
            ))}
          </g>
        </svg>

        {cableCar && (
          <div data-bridge-cable-car={cableCar.phase} aria-hidden="true" className="pointer-events-none absolute inset-0">
            {/* Kabínka s kolesami na lane; ide rovnobežne s lanom. */}
            <div ref={moverRef} data-bridge-capsule-mover className="absolute inset-0">
              <div
                data-bridge-capsule={isDown ? "down" : "top"}
                data-bridge-cabin={isOpen ? "open" : "closed"}
                className="absolute"
                style={{
                  left: percentX(cabinBox.x),
                  top: percentY(cabinBox.y),
                  width: percentX(CABIN_VIEW.width * CABIN_SCALE),
                  height: percentY(CABIN_VIEW.height * CABIN_SCALE),
                }}
              >
                <CableCabin open={isOpen} />
                {/* Tieňová doska III v obdĺžniku „doska-miesto“ otvorenej kabínky, s jemnou žiarou. */}
                {cableCar.plate && isOpen && (
                  <div
                    ref={plateRef}
                    data-bridge-plate
                    className="absolute flex items-center justify-center"
                    style={{
                      left: `${(PLATE_SLOT.x / CABIN_VIEW.width) * 100}%`,
                      top: `${(PLATE_SLOT.y / CABIN_VIEW.height) * 100}%`,
                      width: `${(PLATE_SLOT.width / CABIN_VIEW.width) * 100}%`,
                      height: `${(PLATE_SLOT.height / CABIN_VIEW.height) * 100}%`,
                    }}
                  >
                    <span
                      ref={plateGlowRef}
                      data-bridge-plate-glow
                      className="absolute -inset-[25%] rounded-full bg-[radial-gradient(circle,rgba(253,230,138,0.7),rgba(253,230,138,0)_70%)]"
                      style={{ opacity: PLATE_GLOW_REST }}
                    />
                    <ShadowPlateArt
                      numeral={cableCar.plate.numeral}
                      cutout={cableCar.plate.cutout}
                      rimSymbol={cableCar.plate.rimSymbol}
                      isThumb
                      className="relative h-[92%] w-auto"
                    />
                  </div>
                )}
                {/* Západka „zapadka“: kým kabínka čaká dole, jemne žiari. */}
                {phase === "latch" && (
                  <span
                    className="bridge-glow absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-amber-200/80 shadow-[0_0_10px_rgba(253,230,138,0.8)]"
                    style={{
                      left: `${(LATCH_LOCAL.x / CABIN_VIEW.width) * 100}%`,
                      top: `${(LATCH_LOCAL.y / CABIN_VIEW.height) * 100}%`,
                      width: "18%",
                      aspectRatio: "1 / 1",
                    }}
                  />
                )}
              </div>
            </div>
          </div>
        )}

        {cableCar?.phase === "latch" && (
          <button
            type="button"
            data-bridge-latch-button
            onClick={cableCar.onLatch}
            aria-hidden="true"
            tabIndex={-1}
            title={cableCar.latchLabel}
            style={{ left: percentX(latch.x), top: percentY(latch.y) }}
            className="absolute h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full outline-none"
          />
        )}
      </div>

      {/* Ťuknutie kdekoľvek na obrázok: rozsvietenie aj lanovka hneď na koniec. */}
      {cableCar && canSkip && (
        <button
          type="button"
          data-bridge-skip
          onClick={cableCar.onSkip}
          aria-hidden="true"
          tabIndex={-1}
          title={cableCar.skipLabel}
          className="absolute inset-0 h-full w-full cursor-pointer outline-none"
        />
      )}
    </div>
  );
}
