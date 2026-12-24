"use client";

import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import type { MiniGameSpec } from "../../types/game";
import {
  createBridgeCablesState,
  getBridgeDeck,
  getBridgeSegmentState,
  isBridgeCablesSolved,
  tightenBridgeCable,
  type BridgeSegmentState,
} from "../../engine";
import { HAPTIC, vibrate } from "../../lib/haptics";
import { soundManager } from "../../lib/soundManager";
import { BridgeArt } from "../chapter-two/BridgeArt";
import { ActionButton } from "../ui/ActionButton";

type BridgeCablesSpec = Extract<MiniGameSpec, { type: "bridgeCables" }>;

type BridgeCablesGameProps = {
  spec: BridgeCablesSpec;
  values: number[];
  onChange: (values: number[]) => void;
  onSolved: () => void;
};

/** Schéma: šírka, mostovka a pylón vpravo (súradnice kresby). */
const VIEW = { width: 360, height: 230 };
const DECK_LEFT = 12;
const DECK_RIGHT = 288;
const DECK_Y = 150;
/** O koľko sa úsek posunie na jeden stupeň odchýlky (najviac ±7 stupňov). */
const STEP_Y = 5;
const PYLON = { x: 322, top: 46, base: 206 };

/** Značka pri kontrolke (aby stav nebol iba farbou). */
const MARK: Record<BridgeSegmentState, string> = { level: "✓", sag: "▼", tight: "▲" };
const LIGHT: Record<BridgeSegmentState, { fill: string; stroke: string }> = {
  level: { fill: "#34d399", stroke: "#065f46" },
  sag: { fill: "#64748b", stroke: "#1e293b" },
  tight: { fill: "#f97316", stroke: "#7c2d12" },
};
const STATE_TEXT_CLASS: Record<BridgeSegmentState, string> = {
  level: "text-emerald-300",
  sag: "text-slate-300",
  tight: "text-orange-300",
};

/** Počet rovných úsekov slovami (pre čítačku, bez celkového počtu). */
/** Ako dlho je po vyriešení vidno „Most je vyvážený.“, kým hra sama pokračuje do Histórie. */
export const BRIDGE_SOLVED_PAUSE_MS = 1800;

function levelCountWords(count: number) {
  const words = ["žiadny úsek", "jeden úsek", "dva úseky", "tri úseky", "štyri úseky"];
  return words[count] ?? `${count} úsekov`;
}

/**
 * Napni laná (kapitola II, scéna 4): vektorová schéma mosta s pylónom a UFO
 * vpravo. Ťuknutie na lano (v schéme alebo v zozname pod ňou) ho napne o
 * stupeň: jeho úsek mostovky sa nadvihne viac, susedné menej. Napnutie je
 * cyklické, po poslednom stupni sa lano povolí. Pri každom úseku je kontrolka
 * so značkou a textom („rovno“, „prehnuté“, „príliš napnuté“), nie iba farba.
 * „Znova“ vráti všetky laná na začiatok. Keď je mostovka rovná, ukáže sa
 * obrázok mosta ešte bez svetiel a „Most je vyvážený.“ a asi po 1,8 s hra sama
 * pokračuje (bez tlačidla) do Histórie, kde sa most rozsvieti.
 * Klávesnica: šípky medzi lanami v zozname, Enter alebo medzerník napne lano.
 * Čítačka: laná majú mená bez čísel, po ťuknutí ohlási stav úseku a koľko
 * úsekov leží rovno (bez celkového počtu).
 */
export function BridgeCablesGame({ spec, values, onChange, onSolved }: BridgeCablesGameProps) {
  const isSolved = isBridgeCablesSolved(spec, values);
  const [stage, setStage] = useState<"play" | "solved">(isSolved ? "solved" : "play");
  const [status, setStatus] = useState("");
  const [focusIndex, setFocusIndex] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const deck = getBridgeDeck(spec, values);
  const states = deck.map(getBridgeSegmentState);
  const count = spec.cableNames.length;
  const segmentWidth = (DECK_RIGHT - DECK_LEFT) / count;
  const onSolvedRef = useRef(onSolved);

  useEffect(() => {
    onSolvedRef.current = onSolved;
  }, [onSolved]);

  // Po vyriešení sa „Most je vyvážený.“ ukáže iba krátko a hra sama pokračuje
  // do Histórie (predstavenie s lanovkou), bez tlačidla. Aj po F5.
  useEffect(() => {
    if (stage !== "solved") {
      return;
    }

    const timer = window.setTimeout(() => onSolvedRef.current(), BRIDGE_SOLVED_PAUSE_MS);
    return () => window.clearTimeout(timer);
  }, [stage]);

  function stateLabel(state: BridgeSegmentState) {
    return spec.stateLabels[state];
  }

  function tighten(index: number) {
    if (stage !== "play") {
      return;
    }

    const next = tightenBridgeCable(spec, values, index);
    const nextStates = getBridgeDeck(spec, next).map(getBridgeSegmentState);
    const levelCount = nextStates.filter((state) => state === "level").length;
    const newlyLevel = nextStates.some((state, at) => state === "level" && states[at] !== "level");
    onChange(next);

    if (isBridgeCablesSolved(spec, next)) {
      soundManager.play("bridge-solved");
      vibrate(HAPTIC.step);
      setStatus("");
      setStage("solved");
      return;
    }

    soundManager.play(newlyLevel ? "bridge-deck-level" : "bridge-cable-tighten");
    setStatus(
      `${spec.cableNames[index]}: úsek ${stateLabel(nextStates[index])}. Rovno: ${levelCountWords(levelCount)}.`
    );
  }

  function reset() {
    const next = createBridgeCablesState(spec);
    onChange(next);
    setStatus("Všetky laná sú povolené.");
  }

  // Šípky medzi lanami v zozname (hore a vľavo k brehu, dole a vpravo k pylónu).
  function onListKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const step = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[event.key];

    if (!step) {
      return;
    }

    event.preventDefault();
    const next = Math.min(count - 1, Math.max(0, focusIndex + step));
    setFocusIndex(next);
    listRef.current?.querySelector<HTMLButtonElement>(`[data-bridge-cable="${next}"]`)?.focus();
  }

  // Po vyriešení: obrázok mosta ešte bez svetiel (rozsvieti sa až v Histórii).
  if (stage === "solved") {
    return (
      <div data-bridge-game data-bridge-solved-stage className="mt-4 w-full">
        <div className="overflow-hidden rounded-2xl border border-amber-300/20 bg-[#0d0b08]">
          <BridgeArt
            lit={false}
            label="Most SNP za súmraku, svetlá ešte nesvietia"
            className="block h-auto w-full"
          />
        </div>
        <p data-bridge-solved role="status" className="mt-4 rounded-2xl border border-amber-300/30 bg-amber-400/10 px-4 py-3 text-sm leading-6 text-amber-100">
          {spec.solvedText}
        </p>
      </div>
    );
  }

  return (
    <div data-bridge-game className="mt-4 w-full">
      <svg
        data-bridge-board
        viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
        className="mx-auto block h-auto w-full max-w-[22rem] rounded-2xl border border-slate-700/60 bg-[#0a1020]"
        role="img"
        aria-label={spec.boardLabel}
      >
        {/* rieka */}
        <path d={`M0 ${VIEW.height - 14} Q90 ${VIEW.height - 22} 180 ${VIEW.height - 14} T360 ${VIEW.height - 14}`} stroke="#1e3a5f" strokeWidth="6" fill="none" />
        {/* pylón s UFO */}
        <g data-bridge-pylon>
          <path d={`M${PYLON.x - 3} ${PYLON.top} L${PYLON.x - 22} ${PYLON.base} L${PYLON.x - 14} ${PYLON.base} L${PYLON.x + 1} ${PYLON.top + 8} Z`} fill="#94a3b8" />
          <path d={`M${PYLON.x + 3} ${PYLON.top} L${PYLON.x + 22} ${PYLON.base} L${PYLON.x + 14} ${PYLON.base} L${PYLON.x - 1} ${PYLON.top + 8} Z`} fill="#94a3b8" />
          <ellipse cx={PYLON.x} cy={PYLON.top - 6} rx="24" ry="6" fill="#cbd5e1" />
          <ellipse cx={PYLON.x} cy={PYLON.top - 11} rx="11" ry="5" fill="#94a3b8" />
        </g>

        {spec.cableNames.map((name, index) => {
          const state = states[index];
          const offset = Math.max(-7, Math.min(7, deck[index]));
          const x = DECK_LEFT + segmentWidth * index;
          const centerX = x + segmentWidth / 2;
          const y = DECK_Y - offset * STEP_Y;
          const tension = values[index] ?? 0;

          return (
            <g key={name} data-bridge-segment={index} data-bridge-state={state}>
              {/* lano od pylónu k úseku (napätejšie = jasnejšie a hrubšie) */}
              <line
                x1={PYLON.x - 4}
                y1={PYLON.top + 14 + index * 4}
                x2={centerX}
                y2={y}
                stroke={tension === 0 ? "#475569" : "#e2c27a"}
                strokeOpacity={0.45 + tension * 0.18}
                strokeWidth={1.5 + tension * 0.6}
              />
              {/* úsek mostovky */}
              <g className="bridge-segment" style={{ transform: `translateY(${y - DECK_Y}px)` }}>
                <rect x={x + 1} y={DECK_Y - 4} width={segmentWidth - 2} height="8" rx="2" fill={state === "level" ? "#cbd5e1" : "#94a3b8"} />
              </g>
              {/* kontrolka so značkou */}
              <circle cx={centerX} cy={VIEW.height - 34} r="9" fill={LIGHT[state].fill} stroke={LIGHT[state].stroke} strokeWidth="2" />
              <text x={centerX} y={VIEW.height - 30} textAnchor="middle" fontSize="11" fontWeight="700" fill="#0b0f1c" aria-hidden="true">
                {MARK[state]}
              </text>
              {/* plocha na ťuknutie (myš a prst; klávesnica a čítačka majú zoznam) */}
              <rect
                data-bridge-hit={index}
                x={x}
                y={PYLON.top}
                width={segmentWidth}
                height={VIEW.height - PYLON.top - 20}
                fill="transparent"
                className="cursor-pointer"
                onClick={() => tighten(index)}
              />
            </g>
          );
        })}
        {/* rovná čiara mostovky (cieľ) */}
        <line x1={DECK_LEFT} y1={DECK_Y} x2={DECK_RIGHT} y2={DECK_Y} stroke="#34d399" strokeOpacity="0.35" strokeDasharray="4 4" strokeWidth="1" pointerEvents="none" />
      </svg>

      <div
        ref={listRef}
        role="group"
        aria-label="Laná mosta"
        onKeyDown={onListKeyDown}
        className="mt-4 flex flex-col gap-2"
      >
        {spec.cableNames.map((name, index) => {
          const state = states[index];

          return (
            <button
              key={name}
              type="button"
              data-bridge-cable={index}
              data-bridge-cable-state={state}
              tabIndex={index === focusIndex ? 0 : -1}
              aria-label={`${name}, úsek ${stateLabel(state)}`}
              onFocus={() => setFocusIndex(index)}
              onClick={() => tighten(index)}
              className="flex min-h-[48px] w-full flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl border border-slate-600 bg-slate-900 px-4 py-2 text-left outline-none transition hover:border-amber-300/40 focus-visible:ring-2 focus-visible:ring-amber-300 active:scale-[0.99] motion-reduce:transition-none motion-reduce:active:scale-100"
            >
              <span className="text-[15px] font-bold text-slate-100">{name}</span>
              <span data-bridge-cable-label className={`text-sm font-bold ${STATE_TEXT_CLASS[state]}`}>
                <span aria-hidden="true">{MARK[state]} </span>
                {stateLabel(state)}
              </span>
            </button>
          );
        })}
      </div>

      <ActionButton variant="secondary" onClick={reset} className="mt-3" data-bridge-reset>
        {spec.resetLabel}
      </ActionButton>

      <p data-bridge-status aria-live="polite" className="sr-only">
        {status}
      </p>
    </div>
  );
}
