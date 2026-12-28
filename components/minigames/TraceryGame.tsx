"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type { MiniGameSpec } from "../../types/game";
import {
  countTraceryAligned,
  getTraceryHistory,
  getTraceryPositions,
  isTracerySolved,
  turnTraceryRing,
  undoTraceryTurn,
} from "../../engine";
import { HAPTIC, vibrate } from "../../lib/haptics";
import { soundManager } from "../../lib/soundManager";

type TracerySpec = Extract<MiniGameSpec, { type: "tracery" }>;

type TraceryGameProps = {
  spec: TracerySpec;
  values: number[];
  onChange: (values: number[]) => void;
  onSolved: () => void;
};

/** Ako dlho je po vyriešení vidno text, kým hra sama pokračuje do Histórie. */
export const TRACERY_SOLVED_PAUSE_MS = 1800;

/** Stred okna a pásy prstencov (súradnice 0 až 100), od vonkajšieho. */
const CENTER = 50;
const RINGS = [
  { inner: 35, outer: 44 },
  { inner: 23.5, outer: 32.5 },
  { inner: 12, outer: 21 },
];
/** Hranice pre ťuknutie: vzdialenosť od stredu → prstenec. */
const HIT_LIMITS = [33.75, 22.25];
/** Štvorlístok: štyri kruhy okolo stredu a stredný kruh (polomer 10, posun 8). */
const QUATREFOIL = { radius: 10, offset: 8, extent: 18 };

function fill(template: string, values: Record<string, string | number>) {
  return Object.entries(values).reduce(
    (text, [key, value]) => text.replace(`{${key}}`, String(value)),
    template
  );
}

/** Výrez v tvare štvorlístka so stredom (x, y) a polomerom celého tvaru `size`. */
export function Quatrefoil({ x, y, size, fillColor }: { x: number; y: number; size: number; fillColor: string }) {
  const scale = size / QUATREFOIL.extent;
  const r = QUATREFOIL.radius * scale;
  const d = QUATREFOIL.offset * scale;
  return (
    <g fill={fillColor}>
      <circle cx={x} cy={y} r={r} />
      <circle cx={x + d} cy={y} r={r} />
      <circle cx={x - d} cy={y} r={r} />
      <circle cx={x} cy={y + d} r={r} />
      <circle cx={x} cy={y - d} r={r} />
    </g>
  );
}

/**
 * Jeden prstenec okna (súradnice 0 až 100): kamenný pás, výrezy v tvare
 * štvorlístka rovnomerne okolo a hlavný výrez hore so zlatým krúžkom a bodkou.
 */
function TraceryRing({ ring, steps, isFocused = false }: { ring: number; steps: number; isFocused?: boolean }) {
  const band = RINGS[ring];
  const mid = (band.inner + band.outer) / 2;
  const width = band.outer - band.inner;
  const size = width * 0.4;
  const stepAngle = 360 / steps;

  return (
    <>
      <circle cx={CENTER} cy={CENTER} r={mid} fill="none" stroke="#8b8172" strokeWidth={width} />
      <circle cx={CENTER} cy={CENTER} r={band.outer - 0.3} fill="none" stroke="#b3a893" strokeWidth="0.6" />
      <circle cx={CENTER} cy={CENTER} r={band.inner + 0.3} fill="none" stroke="#4f473d" strokeWidth="0.6" />
      {isFocused && (
        <circle cx={CENTER} cy={CENTER} r={mid} fill="none" stroke="#7dd3fc" strokeOpacity="0.55" strokeWidth={width + 1} />
      )}
      {Array.from({ length: steps }, (_, index) => {
        // Hlavný výrez (index 0) je v polohe 0 hore; ostatné rovnomerne okolo.
        const angle = ((index * stepAngle - 90) * Math.PI) / 180;
        const x = CENTER + mid * Math.cos(angle);
        const y = CENTER + mid * Math.sin(angle);
        return (
          <g key={index} data-tracery-cutout={index === 0 ? "main" : "other"}>
            <Quatrefoil x={x} y={y} size={size} fillColor="#0a0c16" />
            {index === 0 && (
              <>
                <circle cx={x} cy={y} r={size + 0.9} fill="none" stroke="#f2c14e" strokeWidth="0.7" />
                <circle
                  cx={CENTER + (band.outer - 1.4) * Math.cos(angle)}
                  cy={CENTER + (band.outer - 1.4) * Math.sin(angle)}
                  r="0.9"
                  fill="#f2c14e"
                />
              </>
            )}
          </g>
        );
      })}
    </>
  );
}

/** Kameň okna a stredná ružica (súradnice 0 až 100, bez steny okolo). */
function TraceryFrame({ glassId }: { glassId: string }) {
  return (
    <>
      <circle cx={CENTER} cy={CENTER} r="48" fill="#3b352d" />
      <circle cx={CENTER} cy={CENTER} r="45.5" fill={`url(#${glassId})`} />
      <circle cx={CENTER} cy={CENTER} r="7.5" fill="#6f6556" stroke="#4a4238" strokeWidth="0.6" />
      <circle cx={CENTER} cy={CENTER} r="3" fill="#4a4238" />
    </>
  );
}

/**
 * Okno so zarovnanými prstencami (všetky hlavné výrezy hore), bez ovládania:
 * pre predstavenie s lúčom v Histórii miesta. Kreslí sa do štvorca 0 až 100.
 */
export function TraceryWindowArt({ steps, rings = RINGS.length, glow = false }: { steps: number; rings?: number; glow?: boolean }) {
  return (
    <g>
      <defs>
        <radialGradient id="tracery-show-glass" cx="0.5" cy="0.4" r="0.6">
          <stop offset="0" stopColor={glow ? "#3a3a52" : "#1c2440"} />
          <stop offset="1" stopColor="#070912" />
        </radialGradient>
      </defs>
      <TraceryFrame glassId="tracery-show-glass" />
      {Array.from({ length: Math.min(rings, RINGS.length) }, (_, ring) => (
        <TraceryRing key={ring} ring={ring} steps={steps} />
      ))}
    </g>
  );
}

/** Ktorý prstenec je pod bodom (súradnice 0 až 100)? */
function ringAt(x: number, y: number) {
  const distance = Math.hypot(x - CENTER, y - CENTER);
  if (distance >= HIT_LIMITS[0]) {
    return distance <= 49 ? 0 : -1;
  }
  return distance >= HIT_LIMITS[1] ? 1 : 2;
}

/**
 * Kružba (kapitola II, scéna 6): kruhové gotické okno so sústrednými kamennými
 * prstencami. Na každom prstenci sú výrezy v tvare štvorlístka; hlavný výrez má
 * zlatý krúžok a zlatú bodku na okraji (nielen farba). Hore je pevná značka lúča.
 * Ťuknutie (aj ťah) na prstenec ho otočí o krok v smere hodinových ručičiek a s
 * ním aj najbližší vnútornejší prstenec. „Späť o krok“ vráti posledné otočenie.
 * Klávesnica a čítačka: tlačidlá prstencov so stavom („Prstenec 1, poloha 3 z 6,
 * výrez nie je pod značkou“), šípky vyberú prstenec, medzerník ho otočí. Stav
 * „Zarovnané: x z y prstencov“ je vidno aj ho čítačka oznámi. Po zarovnaní
 * krátka veta a asi po 1,8 s hra sama pokračuje.
 */
export function TraceryGame({ spec, values, onChange, onSolved }: TraceryGameProps) {
  const positions = getTraceryPositions(spec, values);
  const history = getTraceryHistory(spec, values);
  const aligned = countTraceryAligned(spec, values);
  const total = spec.start.length;
  const stepAngle = 360 / spec.steps;
  const [stage, setStage] = useState<"play" | "solved">(isTracerySolved(spec, values) ? "solved" : "play");
  // Uhly kreslenia (rastú aj cez celú otáčku, aby sa prstenec netočil späť).
  const [angles, setAngles] = useState(() => positions.map((position) => position * stepAngle));
  const [focused, setFocused] = useState<number | null>(null);
  const [status, setStatus] = useState("");
  const onSolvedRef = useRef(onSolved);
  const listRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef<{ id: number; ring: number } | null>(null);

  useEffect(() => {
    onSolvedRef.current = onSolved;
  }, [onSolved]);

  // Po vyriešení sa text ukáže iba krátko a hra sama pokračuje (aj po F5).
  useEffect(() => {
    if (stage !== "solved") {
      return;
    }

    const timer = window.setTimeout(() => onSolvedRef.current(), TRACERY_SOLVED_PAUSE_MS);
    return () => window.clearTimeout(timer);
  }, [stage]);

  function ringLabel(ring: number, ringPositions = positions) {
    return fill(spec.ringText, {
      prstenec: ring + 1,
      poloha: ringPositions[ring] + 1,
      polohy: spec.steps,
      stav: ringPositions[ring] === 0 ? spec.stateLabels.aligned : spec.stateLabels.notAligned,
    });
  }

  function progress(count: number) {
    return fill(spec.progressText, { zarovnane: count, spolu: total });
  }

  function apply(next: number[], ring: number, direction: 1 | -1) {
    onChange(next);
    setAngles((current) =>
      current.map((angle, index) => (index === ring || index === ring + 1 ? angle + direction * stepAngle : angle))
    );

    if (isTracerySolved(spec, next)) {
      soundManager.play("tracery-aligned");
      vibrate(HAPTIC.step);
      setStatus("");
      setStage("solved");
      return;
    }

    soundManager.play("tracery-turn");
    const nextPositions = getTraceryPositions(spec, next);
    setStatus(`${ringLabel(ring, nextPositions)}. ${progress(countTraceryAligned(spec, next))}`);
  }

  function turn(ring: number) {
    if (stage !== "play" || ring < 0 || ring >= total) {
      return;
    }

    apply(turnTraceryRing(spec, values, ring), ring, 1);
  }

  function undo() {
    if (stage !== "play" || history.length === 0) {
      return;
    }

    apply(undoTraceryTurn(spec, values), history[history.length - 1], -1);
  }

  function boardPoint(event: ReactPointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    return {
      x: ((event.clientX - box.left) / box.width) * 100,
      y: ((event.clientY - box.top) / box.height) * 100,
    };
  }

  // Ťuknutie aj ťah: prstenec pod prstom pri dotyku sa otočí o jeden krok. Okno má
  // touch-action: none, aby ťah po prstenci neposúval stránku (inak by ho prehliadač zrušil).
  function onBoardPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    const point = boardPoint(event);
    const ring = ringAt(point.x, point.y);
    pointerRef.current = ring >= 0 ? { id: event.pointerId, ring } : null;
  }

  function onBoardPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    const down = pointerRef.current;
    pointerRef.current = null;

    if (down && down.id === event.pointerId) {
      turn(down.ring);
    }
  }

  // Šípky medzi prstencami (hore a vľavo vonkajší, dole a vpravo vnútornejší).
  function onListKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const step = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[event.key];

    if (!step) {
      return;
    }

    event.preventDefault();
    const next = Math.min(total - 1, Math.max(0, (focused ?? 0) + step));
    setFocused(next);
    listRef.current?.querySelector<HTMLButtonElement>(`[data-tracery-button="${next}"]`)?.focus();
  }

  const isSolved = stage === "solved";

  return (
    <div data-tracery-game data-tracery-stage={stage} className="mt-4 w-full">
      <div
        data-tracery-board
        role="img"
        aria-label={spec.boardLabel}
        onPointerDown={onBoardPointerDown}
        onPointerUp={onBoardPointerUp}
        onPointerCancel={() => {
          pointerRef.current = null;
        }}
        className="relative mx-auto aspect-square w-full max-w-[24rem] cursor-pointer touch-none select-none overflow-hidden rounded-2xl border border-slate-700/60 bg-[#0b0a09]"
      >
        {/* Tmavý kameň a sklo okna (pevné). */}
        <svg viewBox="0 0 100 100" className="absolute inset-0 block h-full w-full" aria-hidden="true">
          <defs>
            <radialGradient id="tracery-glass" cx="0.5" cy="0.4" r="0.6">
              <stop offset="0" stopColor="#1c2440" />
              <stop offset="1" stopColor="#070912" />
            </radialGradient>
            <radialGradient id="tracery-wall" cx="0.5" cy="0.5" r="0.75">
              <stop offset="0" stopColor="#2a2621" />
              <stop offset="1" stopColor="#100e0c" />
            </radialGradient>
          </defs>
          <rect width="100" height="100" fill="url(#tracery-wall)" />
          <TraceryFrame glassId="tracery-glass" />
        </svg>

        {/* Prstence: každý vo vlastnej vrstve, otáča sa celá vrstva okolo stredu. */}
        {RINGS.map((_, ring) => (
          <div
            key={ring}
            data-tracery-ring={ring}
            data-tracery-position={positions[ring]}
            data-tracery-angle={angles[ring]}
            className="absolute inset-0 transition-transform duration-300 ease-out motion-reduce:transition-none"
            style={{ transform: `rotate(${angles[ring]}deg)` }}
          >
            <svg viewBox="0 0 100 100" className="block h-full w-full" aria-hidden="true">
              <TraceryRing ring={ring} steps={spec.steps} isFocused={focused === ring && !isSolved} />
            </svg>
          </div>
        ))}

        {/* Pevná značka lúča hore (zlatý trojuholník) a slabá čiara k stredu. */}
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 block h-full w-full" aria-hidden="true">
          <line x1={CENTER} y1="3.5" x2={CENTER} y2={CENTER - 8} stroke="#fde68a" strokeOpacity={isSolved ? 0.75 : 0.22} strokeWidth={isSolved ? 1.6 : 0.5} strokeDasharray={isSolved ? undefined : "1.2 1.2"} />
          <path data-tracery-mark d={`M${CENTER - 3} 0.8 L${CENTER + 3} 0.8 L${CENTER} 4.8 Z`} fill="#fbbf24" stroke="#78350f" strokeWidth="0.4" />
        </svg>
      </div>

      <p data-tracery-progress className="mt-3 text-center text-sm font-bold text-amber-100">
        {isSolved ? spec.solvedText : progress(aligned)}
      </p>

      {!isSolved && (
        <button
          type="button"
          data-tracery-undo
          onClick={undo}
          disabled={history.length === 0}
          className="mt-3 min-h-12 w-full rounded-2xl border border-slate-500/50 bg-slate-900 px-5 py-3 text-sm font-black uppercase tracking-[0.1em] text-slate-100 outline-none transition focus-visible:ring-2 focus-visible:ring-amber-300 disabled:opacity-40"
        >
          {spec.undoLabel}
        </button>
      )}

      {/* Klávesnica a čítačka: prstence ako tlačidlá (zameraný prstenec má na okne obrys). */}
      <div ref={listRef} role="group" aria-label={spec.boardLabel} onKeyDown={onListKeyDown} className="sr-only">
        {RINGS.map((_, ring) => (
          <button
            key={ring}
            type="button"
            data-tracery-button={ring}
            tabIndex={(focused ?? 0) === ring ? 0 : -1}
            onFocus={() => setFocused(ring)}
            onBlur={() => setFocused((current) => (current === ring ? null : current))}
            onClick={() => turn(ring)}
            disabled={isSolved}
          >
            {ringLabel(ring)}
          </button>
        ))}
      </div>

      <p data-tracery-status role="status" aria-live="polite" className="sr-only">
        {isSolved ? spec.solvedText : status}
      </p>
    </div>
  );
}
