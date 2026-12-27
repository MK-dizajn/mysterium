"use client";

import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent } from "react";
import type { MiniGameSpec } from "../../types/game";
import {
  countStarMapLinks,
  getStarMapNameNumbers,
  getStarMapPoints,
  isStarMapSolved,
  linkStarMapPair,
} from "../../engine";
import { HAPTIC, vibrate } from "../../lib/haptics";
import { soundManager } from "../../lib/soundManager";

type StarMapSpec = Extract<MiniGameSpec, { type: "starMap" }>;

type StarMapGameProps = {
  spec: StarMapSpec;
  values: number[];
  onChange: (values: number[]) => void;
  onSolved: () => void;
};

/** Ako dlho je po vyriešení vidno text, kým hra sama pokračuje do Histórie. */
export const STAR_MAP_SOLVED_PAUSE_MS = 1800;
/** Ako dlho svieti chybná čiara, kým zhasne. */
const WRONG_LINE_MS = 700;
/** Ťuknutie vyberie najbližšiu hviezdu do tejto vzdialenosti (súradnice 0 až 100). */
const HIT_RADIUS = 9;
/** Pátračov náčrt v ľavom hornom rohu (súradnice oblohy). */
const SKETCH = { x: 3, y: 3, size: 28 };

/** Pozadie oblohy: drobné nehybné bodky (vždy rovnaké, nie sú to hviezdy na spájanie). */
const DUST = Array.from({ length: 46 }, (_, index) => {
  const a = Math.sin(index * 12.9898) * 43758.5453;
  const b = Math.sin(index * 78.233) * 12345.678;
  return {
    x: Math.round((a - Math.floor(a)) * 1000) / 10,
    y: Math.round((b - Math.floor(b)) * 1000) / 10,
    r: 0.18 + ((index * 7) % 5) * 0.05,
  };
}).filter((dot) => !(dot.x < SKETCH.x + SKETCH.size + 2 && dot.y < SKETCH.y + SKETCH.size + 2));

function fillProgress(template: string, linked: number, total: number) {
  return template.replace("{spojene}", String(linked)).replace("{spolu}", String(total));
}

/**
 * Hviezdna mapa (kapitola II, scéna 5): nočná obloha s hviezdami súhvezdia a
 * klamlivými hviezdami. V ľavom hornom rohu je pátračov náčrt (menší a
 * otočený), ktorý ukazuje, ako sa hviezdy spájajú. Hráč ťukne na hviezdu
 * (vyberie ju) a potom na druhú: správna úsečka sa rozsvieti a ostane, chybná
 * krátko zasvieti a zhasne, bez trestu. Ďalšie ťuknutie na vybranú hviezdu
 * výber zruší. Najjasnejšia hviezda pulzuje, kým hráč nezačne.
 * Ťuknutie vyberie najbližšiu hviezdu (hviezdy sú miestami blízko pri sebe).
 * Klávesnica a čítačka: zoznam hviezd „Hviezda 1“ až „Hviezda N“ v zamiešanom
 * poradí (šípky, Enter, medzerník); zameraná hviezda má na oblohe krúžok. Stav
 * „Spojené: x z y úsečiek“ je vidno aj ho čítačka oznámi, bez názvu súhvezdia.
 * Po spojení všetkých úsečiek text a asi po 1,8 s hra sama pokračuje.
 */
export function StarMapGame({ spec, values, onChange, onSolved }: StarMapGameProps) {
  const points = getStarMapPoints(spec);
  const nameNumbers = getStarMapNameNumbers(spec);
  const isSolved = isStarMapSolved(spec, values);
  const [stage, setStage] = useState<"play" | "solved">(isSolved ? "solved" : "play");
  const [selected, setSelected] = useState<number | null>(null);
  const [focused, setFocused] = useState<number | null>(null);
  const [wrongPair, setWrongPair] = useState<{ from: number; to: number; key: number } | null>(null);
  const [status, setStatus] = useState("");
  const onSolvedRef = useRef(onSolved);
  const listRef = useRef<HTMLDivElement>(null);
  const linked = countStarMapLinks(values);
  const total = spec.edges.length;
  // Zoznam pre klávesnicu a čítačku v poradí mien (Hviezda 1, 2, …).
  const listOrder = points.map((point) => point.index).sort((a, b) => nameNumbers[a] - nameNumbers[b]);

  useEffect(() => {
    onSolvedRef.current = onSolved;
  }, [onSolved]);

  // Po vyriešení sa text ukáže iba krátko a hra sama pokračuje (aj po F5).
  useEffect(() => {
    if (stage !== "solved") {
      return;
    }

    const timer = window.setTimeout(() => onSolvedRef.current(), STAR_MAP_SOLVED_PAUSE_MS);
    return () => window.clearTimeout(timer);
  }, [stage]);

  // Chybná čiara krátko zasvieti a zhasne.
  useEffect(() => {
    if (!wrongPair) {
      return;
    }

    const timer = window.setTimeout(() => setWrongPair(null), WRONG_LINE_MS);
    return () => window.clearTimeout(timer);
  }, [wrongPair]);

  function starName(index: number) {
    return `Hviezda ${nameNumbers[index]}`;
  }

  function choose(index: number) {
    if (stage !== "play") {
      return;
    }

    if (selected === null) {
      setSelected(index);
      setStatus(`${starName(index)}. ${spec.selectedText}`);
      return;
    }

    if (selected === index) {
      setSelected(null);
      setStatus(fillProgress(spec.progressText, linked, total));
      return;
    }

    const { values: next, result } = linkStarMapPair(spec, values, selected, index);
    setSelected(null);

    if (result === "wrong") {
      soundManager.play("star-wrong");
      setWrongPair({ from: selected, to: index, key: Date.now() });
      setStatus(`${spec.wrongText} ${fillProgress(spec.progressText, linked, total)}`);
      return;
    }

    if (result === "repeat") {
      setStatus(`${spec.repeatText} ${fillProgress(spec.progressText, linked, total)}`);
      return;
    }

    onChange(next);

    if (isStarMapSolved(spec, next)) {
      soundManager.play("star-map-done");
      vibrate(HAPTIC.step);
      setStatus("");
      setStage("solved");
      return;
    }

    soundManager.play("star-link");
    setStatus(fillProgress(spec.progressText, countStarMapLinks(next), total));
  }

  // Ťuknutie na oblohu: najbližšia hviezda (do HIT_RADIUS).
  function onSkyClick(event: ReactMouseEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * 100;
    const y = ((event.clientY - box.top) / box.height) * 100;
    let best: { index: number; distance: number } | null = null;

    for (const point of points) {
      const distance = Math.hypot(point.x - x, point.y - y);
      if (distance <= HIT_RADIUS && (!best || distance < best.distance)) {
        best = { index: point.index, distance };
      }
    }

    if (best) {
      choose(best.index);
    }
  }

  // Šípky v zozname hviezd (hore a vľavo predchádzajúca, dole a vpravo ďalšia).
  function onListKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const step = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[event.key];

    if (!step) {
      return;
    }

    event.preventDefault();
    const at = Math.max(0, listOrder.indexOf(focused ?? listOrder[0]));
    const next = listOrder[Math.min(listOrder.length - 1, Math.max(0, at + step))];
    setFocused(next);
    listRef.current?.querySelector<HTMLButtonElement>(`[data-star-button="${next}"]`)?.focus();
  }

  // Náčrt: hviezdy súhvezdia zmenšené do rohu a otočené.
  const xs = spec.stars.map((star) => star.x);
  const ys = spec.stars.map((star) => star.y);
  const center = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
  const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const sketchScale = (SKETCH.size * 0.72) / span;
  const sketchCenter = { x: SKETCH.x + SKETCH.size / 2, y: SKETCH.y + SKETCH.size / 2 };
  const sketchPoint = (star: { x: number; y: number }) => ({
    x: (star.x - center.x) * sketchScale,
    y: (star.y - center.y) * sketchScale,
  });
  const brightest = spec.stars[0];

  return (
    <div data-star-game data-star-stage={stage} className="mt-4 w-full">
      <svg
        data-star-board
        viewBox="0 0 100 100"
        role="img"
        aria-label={spec.boardLabel}
        onClick={onSkyClick}
        className="mx-auto block aspect-square h-auto w-full max-w-[24rem] cursor-pointer touch-manipulation select-none rounded-2xl border border-slate-700/60"
      >
        <defs>
          <radialGradient id="star-sky" cx="0.55" cy="0.35" r="0.9">
            <stop offset="0" stopColor="#16244a" />
            <stop offset="0.6" stopColor="#0b1430" />
            <stop offset="1" stopColor="#050916" />
          </radialGradient>
          <radialGradient id="star-glow" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#fff7d6" stopOpacity="0.9" />
            <stop offset="1" stopColor="#fff7d6" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="100" height="100" fill="url(#star-sky)" />
        {DUST.map((dot, index) => (
          <circle key={index} cx={dot.x} cy={dot.y} r={dot.r} fill="#cbd5e1" fillOpacity="0.35" />
        ))}

        {/* Pátračov náčrt (menší, otočený): čiary a bodky, bez mien. */}
        <g data-star-sketch aria-hidden="true">
          <rect x={SKETCH.x} y={SKETCH.y} width={SKETCH.size} height={SKETCH.size} rx="2" fill="#e8d8b0" fillOpacity="0.1" stroke="#e8d8b0" strokeOpacity="0.45" strokeWidth="0.4" strokeDasharray="1.4 1" />
          <g transform={`translate(${sketchCenter.x} ${sketchCenter.y}) rotate(${spec.sketchRotation})`}>
            {spec.edges.map(([a, b]) => {
              const from = sketchPoint(spec.stars[a]);
              const to = sketchPoint(spec.stars[b]);
              return <line key={`${a}-${b}`} x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke="#e8d8b0" strokeOpacity="0.8" strokeWidth="0.55" strokeLinecap="round" />;
            })}
            {spec.stars.map((star, index) => {
              const point = sketchPoint(star);
              return <circle key={index} cx={point.x} cy={point.y} r={index === 0 ? 0.95 : 0.7} fill="#f5e9c8" />;
            })}
          </g>
        </g>

        {/* Rozsvietené úsečky */}
        {spec.edges.map(([a, b], edge) =>
          values[edge] === 1 ? (
            <line
              key={`${a}-${b}`}
              data-star-edge={edge}
              x1={spec.stars[a].x}
              y1={spec.stars[a].y}
              x2={spec.stars[b].x}
              y2={spec.stars[b].y}
              stroke="#fde68a"
              strokeOpacity="0.9"
              strokeWidth="0.8"
              strokeLinecap="round"
            />
          ) : null
        )}

        {/* Chybná čiara: krátko zasvieti a zhasne (bez trestu). */}
        {wrongPair && (
          <line
            key={wrongPair.key}
            data-star-wrong
            className="star-wrong-line"
            x1={points[wrongPair.from].x}
            y1={points[wrongPair.from].y}
            x2={points[wrongPair.to].x}
            y2={points[wrongPair.to].y}
            stroke="#94a3b8"
            strokeWidth="0.6"
            strokeDasharray="1.6 1.2"
            strokeLinecap="round"
          />
        )}

        {/* Najjasnejšia hviezda pulzuje, kým hráč nezačne. */}
        {linked === 0 && selected === null && (
          <circle data-star-pulse className="star-pulse" cx={brightest.x} cy={brightest.y} r="4.5" fill="url(#star-glow)" />
        )}

        {points.map((point) => {
          const isBright = !point.isDecoy && point.index === 0;
          const isSelected = selected === point.index;
          const isFocused = focused === point.index;
          return (
            <g key={point.index} data-star={point.index} data-star-selected={isSelected ? "true" : "false"}>
              <circle cx={point.x} cy={point.y} r={isBright ? 3.2 : 2.4} fill="url(#star-glow)" fillOpacity={isBright ? 0.9 : 0.55} />
              <circle cx={point.x} cy={point.y} r={isBright ? 1.25 : 0.9} fill="#fffbea" />
              {(isSelected || isFocused) && (
                <circle cx={point.x} cy={point.y} r="3.4" fill="none" stroke={isSelected ? "#fbbf24" : "#7dd3fc"} strokeWidth="0.55" />
              )}
            </g>
          );
        })}
      </svg>

      <p data-star-progress className="mt-3 text-center text-sm font-bold text-amber-100">
        {stage === "solved" ? spec.solvedText : fillProgress(spec.progressText, linked, total)}
      </p>

      {/* Klávesnica a čítačka: hviezdy ako tlačidlá (zameraná hviezda má na oblohe krúžok). */}
      <div
        ref={listRef}
        role="group"
        aria-label={spec.sketchLabel}
        onKeyDown={onListKeyDown}
        className="sr-only"
      >
        {listOrder.map((index) => (
          <button
            key={index}
            type="button"
            data-star-button={index}
            tabIndex={(focused ?? listOrder[0]) === index ? 0 : -1}
            aria-pressed={selected === index}
            onFocus={() => setFocused(index)}
            onBlur={() => setFocused((current) => (current === index ? null : current))}
            onClick={() => choose(index)}
            disabled={stage !== "play"}
          >
            {starName(index)}
          </button>
        ))}
      </div>

      <p data-star-status role="status" aria-live="polite" className="sr-only">
        {stage === "solved" ? spec.solvedText : status}
      </p>
    </div>
  );
}
