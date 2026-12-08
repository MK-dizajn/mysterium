"use client";

import { useEffect, useId, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import type { MiniGameSpec } from "../../types/game";
import {
  advanceScalesRound,
  getScalesBalance,
  getScalesPlaced,
  getScalesRound,
  isScalesRoundBalanced,
  placeScalesWeight,
  removeScalesWeight,
  takeBackScalesWeight,
} from "../../engine";
import { HAPTIC, vibrate } from "../../lib/haptics";
import { soundManager } from "../../lib/soundManager";
import { ActionButton } from "../ui/ActionButton";
import { useReducedMotion } from "../items/useReducedMotion";
import { SCALES_VIEW, ScalesArt, ScalesWeight, getWeightSize } from "./ScalesArt";

type ScalesSpec = Extract<MiniGameSpec, { type: "scales" }>;

type ScalesGameProps = {
  spec: ScalesSpec;
  /** Stav: poradie kola a závažia na pravej miske (engine/minigames/scales.ts). */
  values: number[];
  /** Po tretej nápovede sa závažia správneho riešenia zvýraznia. */
  showSolution: boolean;
  onChange: (values: number[]) => void;
  onSolved: () => void;
};

/** Ako dlho ostanú vyrovnané váhy viditeľné, kým príde ďalšie kolo. */
const BALANCED_SHOW_MS = 1200;
const REDUCED_BALANCED_SHOW_MS = 400;
/** Od koľkých px pohybu je to ťah závažia, nie ťuknutie. */
const DRAG_START_PX = 8;

/** Plochy misiek v kresbe (súradnice SVG): pravá prijme závažie, ľavá vysvetlí. */
const RIGHT_ZONE = { x: 208, y: 70, width: 108, height: 140 };
const LEFT_ZONE = { x: 4, y: 70, width: 108, height: 140 };

const LEFT_PAN_TEXT = "Na tejto miske je látka. Závažia patria na druhú misku.";

/** Slovo jednotky podľa počtu: 1 drachma, 2 drachmy, 5 drachiem. */
export function getScalesUnit(spec: ScalesSpec, count: number) {
  if (count === 1) {
    return spec.unit.one;
  }

  return count >= 2 && count <= 4 ? spec.unit.few : spec.unit.many;
}

/** Meno kola pre čítačku (bez poradového čísla posledného kola). */
function getRoundName(round: number, total: number) {
  if (round === total - 1) {
    return "Posledné kolo";
  }

  return round === 0 ? "Prvé kolo" : "Druhé kolo";
}

/** Čo leží na ľavej miske v danom kole (text na obrazovke aj pre čítačku). */
function describeRound(spec: ScalesSpec, index: number) {
  const item = spec.rounds[index];

  return `Na ľavej miske: ${item.substance.toLowerCase()}, ${item.mass} ${getScalesUnit(spec, item.mass)}.`;
}

function zoneStyle(zone: typeof RIGHT_ZONE) {
  return {
    left: `${(zone.x / SCALES_VIEW.width) * 100}%`,
    top: `${(zone.y / SCALES_VIEW.height) * 100}%`,
    width: `${(zone.width / SCALES_VIEW.width) * 100}%`,
    height: `${(zone.height / SCALES_VIEW.height) * 100}%`,
  };
}

/** Malé závažie na tlačidle podnosu (vlastné prechody farieb). */
function TrayWeight({ value, idPrefix }: { value: number; idPrefix: string }) {
  const id = (name: string) => `${idPrefix}-${name}`;
  const { height } = getWeightSize(value);

  return (
    <svg viewBox="0 0 40 40" className="h-9 w-9" aria-hidden="true">
      <defs>
        <linearGradient id={id("brass")} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#c9b483" />
          <stop offset="0.45" stopColor="#a68e5a" />
          <stop offset="1" stopColor="#6e5b34" />
        </linearGradient>
        <pattern id={id("shade")} patternUnits="userSpaceOnUse" width="3.2" height="3.2" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="3.2" stroke="#3a2816" strokeWidth="0.65" strokeOpacity="0.5" />
        </pattern>
      </defs>
      <ScalesWeight x={20} base={Math.min(38, 22 + height / 2 + 4)} value={value} url={(name) => `url(#${id(name)})`} />
    </svg>
  );
}

/**
 * Lekárnické váhy (scéna 3): na ľavej miske je látka so známou hmotnosťou,
 * hráč kladie závažia z podnosu na pravú misku, kým sa ramienko nevyrovná.
 * Závažie sa položí ťuknutím (aj klávesnicou) alebo ťahom na pravú misku,
 * ťuknutím na položené závažie sa vráti na podnos. Tri kolá, potom onSolved.
 */
export function ScalesGame({ spec, values, showSolution, onChange, onSolved }: ScalesGameProps) {
  const reducedMotion = useReducedMotion();
  const idPrefix = `scales-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const round = getScalesRound(values);
  const roundSpec = spec.rounds[round];
  const placed = getScalesPlaced(values);
  const balance = getScalesBalance(spec, values);
  const isBalanced = balance.difference === 0;
  const isLastRound = round === spec.rounds.length - 1;
  const [announcement, setAnnouncement] = useState("");
  const [leftNote, setLeftNote] = useState(false);
  const [drag, setDrag] = useState<{ value: number; x: number; y: number } | null>(null);
  const valuesRef = useRef(values);
  const dragRef = useRef<{ value: number; startX: number; startY: number; moved: boolean } | null>(null);
  const suppressClickRef = useRef(false);
  const rightZoneRef = useRef<HTMLDivElement>(null);
  const leftZoneRef = useRef<HTMLDivElement>(null);
  const onChangeRef = useRef(onChange);
  const onSolvedRef = useRef(onSolved);

  useEffect(() => {
    valuesRef.current = values;
  }, [values]);

  useEffect(() => {
    onChangeRef.current = onChange;
    onSolvedRef.current = onSolved;
  }, [onChange, onSolved]);

  // Vyrovnané kolo: chvíľu ostane viditeľné, potom príde ďalšie kolo alebo sa miska nadvihne.
  // Platí aj pre uložený vyrovnaný stav po F5 (vtedy bez zvuku).
  useEffect(() => {
    if (!isBalanced) {
      return;
    }

    const timer = window.setTimeout(
      () => {
        if (isLastRound) {
          onSolvedRef.current();
          return;
        }

        const next = advanceScalesRound(spec, valuesRef.current);
        valuesRef.current = next;
        setAnnouncement(`${getRoundName(getScalesRound(next), spec.rounds.length)}. ${describeRound(spec, getScalesRound(next))}`);
        onChangeRef.current(next);
      },
      reducedMotion ? REDUCED_BALANCED_SHOW_MS : BALANCED_SHOW_MS
    );

    return () => window.clearTimeout(timer);
  }, [isBalanced, isLastRound, round, reducedMotion, spec]);

  function describeBalance(next: number[]) {
    const { left, right, difference } = getScalesBalance(spec, next);
    const state =
      difference === 0 ? spec.balancedText : difference < 0 ? "Ľavá miska je ťažšia." : "Pravá miska je ťažšia.";

    return `Ľavá miska ${left} ${getScalesUnit(spec, left)}, pravá ${right} ${getScalesUnit(spec, right)}. ${state}`;
  }

  function apply(next: number[]) {
    if (next === valuesRef.current) {
      return;
    }

    valuesRef.current = next;
    setLeftNote(false);
    soundManager.play("weight-clink");
    vibrate(HAPTIC.step);

    if (isScalesRoundBalanced(spec, next)) {
      soundManager.play("minigame-correct-step");
      vibrate(HAPTIC.lock);
    }

    setAnnouncement(describeBalance(next));
    onChange(next);
  }

  function place(value: number) {
    apply(placeScalesWeight(spec, valuesRef.current, value));
  }

  function toggle(value: number) {
    const current = valuesRef.current;

    apply(
      getScalesPlaced(current).includes(value)
        ? removeScalesWeight(spec, current, value)
        : placeScalesWeight(spec, current, value)
    );
  }

  function handleTrayClick(event: MouseEvent<HTMLButtonElement>, value: number) {
    // Po ťahu prstom prehliadač pošle aj „click“ – ten sa nepočíta.
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      event.preventDefault();
      return;
    }

    toggle(value);
  }

  function handlePointerDown(event: PointerEvent<HTMLButtonElement>, value: number) {
    if (isBalanced || placed.includes(value) || (event.pointerType === "mouse" && event.button !== 0)) {
      return;
    }

    dragRef.current = { value, startX: event.clientX, startY: event.clientY, moved: false };

    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Bez zachytenia funguje aspoň ťuknutie.
    }
  }

  function handlePointerMove(event: PointerEvent<HTMLButtonElement>) {
    const current = dragRef.current;

    if (!current) {
      return;
    }

    if (
      !current.moved &&
      Math.hypot(event.clientX - current.startX, event.clientY - current.startY) < DRAG_START_PX
    ) {
      return;
    }

    current.moved = true;
    setDrag({ value: current.value, x: event.clientX, y: event.clientY });
  }

  function isInside(element: HTMLElement | null, x: number, y: number) {
    const box = element?.getBoundingClientRect();

    return Boolean(box && x >= box.left && x <= box.right && y >= box.top && y <= box.bottom);
  }

  function handlePointerUp(event: PointerEvent<HTMLButtonElement>) {
    const current = dragRef.current;
    dragRef.current = null;
    setDrag(null);

    if (!current?.moved) {
      return;
    }

    suppressClickRef.current = true;
    // Ak prehliadač po ťahu „click“ nepošle, poistka sa sama zruší.
    window.setTimeout(() => {
      suppressClickRef.current = false;
    }, 400);

    if (isInside(rightZoneRef.current, event.clientX, event.clientY)) {
      place(current.value);
    } else if (isInside(leftZoneRef.current, event.clientX, event.clientY)) {
      setLeftNote(true);
    }
  }

  function cancelDrag() {
    dragRef.current = null;
    setDrag(null);
  }

  if (!roundSpec) {
    return null;
  }

  const solution = showSolution ? roundSpec.solution : [];

  return (
    <div className="mt-4 w-full" data-scales-game data-scales-round={round} data-balanced={isBalanced ? "true" : "false"}>
      {/* Kolá: bodky (číslo posledného kola sa nikde nepíše). */}
      <div className="flex items-center justify-center gap-2 text-amber-200" data-scales-rounds>
        <span aria-hidden="true" className="tracking-[0.3em]">
          {spec.rounds.map((_, index) => (index <= round ? "●" : "○")).join("")}
        </span>
        <span className="sr-only">{getRoundName(round, spec.rounds.length)}</span>
      </div>

      <p className="mt-2 text-center text-sm leading-6 text-amber-100" data-scales-substance>
        {describeRound(spec, round)}
      </p>

      <div
        role="group"
        aria-label="Lekárnické váhy. Na ľavej miske je látka, na pravú misku kladieš závažia z podnosu."
        className="relative mx-auto mt-2 w-full max-w-[300px]"
      >
        <ScalesArt idPrefix={idPrefix} digit="" sackMass={roundSpec.mass} weights={placed} />

        <div
          ref={leftZoneRef}
          data-scales-left-zone
          aria-hidden="true"
          onClick={() => setLeftNote(true)}
          className="absolute"
          style={zoneStyle(LEFT_ZONE)}
        />
        <div
          ref={rightZoneRef}
          data-scales-right-zone
          aria-hidden="true"
          className={`absolute rounded-2xl transition-colors ${drag ? "bg-amber-300/15 ring-2 ring-amber-300/60" : ""}`}
          style={zoneStyle(RIGHT_ZONE)}
        />
      </div>

      <div aria-live="polite">
        {leftNote && (
          <p data-scales-left-note className="mt-2 rounded-2xl border border-amber-300/25 bg-amber-400/10 px-4 py-3 text-sm leading-6 text-amber-100">
            {LEFT_PAN_TEXT}
          </p>
        )}
      </div>

      <p aria-live="polite" className="sr-only" data-scales-announcement>
        {announcement}
      </p>

      {/* Podnos so závažiami. */}
      <div role="group" aria-label="Podnos so závažiami" className="mt-3 grid grid-cols-4 gap-2" data-scales-tray>
        {spec.weights.map((value) => {
          const isOnPan = placed.includes(value);
          const isHinted = solution.includes(value);
          const unit = getScalesUnit(spec, value);

          return (
            <button
              key={value}
              type="button"
              data-tray-weight={value}
              data-on-pan={isOnPan ? "true" : "false"}
              data-hinted={isHinted ? "true" : "false"}
              disabled={isBalanced}
              aria-pressed={isOnPan}
              aria-label={`Závažie ${value} ${unit}${isOnPan ? ", leží na pravej miske. Ťukni a vrátiš ho na podnos." : ", na podnose. Ťukni a položíš ho na pravú misku."}${isHinted ? " Patrí na misku." : ""}`}
              onClick={(event) => handleTrayClick(event, value)}
              onPointerDown={(event) => handlePointerDown(event, value)}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={cancelDrag}
              className={[
                "flex min-h-16 touch-none select-none flex-col items-center justify-center rounded-xl border px-1 py-1 text-xs font-bold transition",
                isOnPan
                  ? "border-slate-700 bg-slate-950 text-slate-500"
                  : "border-amber-300/40 bg-slate-900 text-amber-100 active:scale-95 motion-reduce:active:scale-100",
                isHinted ? "ring-2 ring-amber-300" : "",
                "disabled:opacity-60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300",
              ].join(" ")}
            >
              <span className={isOnPan ? "opacity-30" : ""}>
                <TrayWeight value={value} idPrefix={`${idPrefix}-t${value}`} />
              </span>
              <span>{isOnPan ? "na miske" : `${value} ${unit}`}</span>
            </button>
          );
        })}
      </div>

      {/* Závažie, ktoré hráč práve ťahá prstom. */}
      {drag && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2"
          style={{ left: drag.x, top: drag.y }}
        >
          <TrayWeight value={drag.value} idPrefix={`${idPrefix}-drag`} />
        </div>
      )}

      {isBalanced ? (
        <p role="status" className="mt-3 text-sm leading-6 text-amber-100" data-scales-balanced>
          {isLastRound ? spec.solvedText : spec.balancedText}
        </p>
      ) : (
        <ActionButton
          variant="secondary"
          className="mt-3"
          disabled={placed.length === 0}
          onClick={() => apply(takeBackScalesWeight(spec, valuesRef.current))}
        >
          Zobrať späť
        </ActionButton>
      )}
    </div>
  );
}
