"use client";

import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import type { FountainTrayPieceKind, MiniGameSpec } from "../../types/game";
import {
  getFountainCell,
  getFountainFlow,
  getPipeOpenings,
  getTrayPieces,
  isFountainPipesSolved,
  isGoodPipePiece,
  placeFountainPiece,
  rotateFountainPipe,
  rotateFountainSlot,
  type FountainCell,
} from "../../engine";
import { HAPTIC, vibrate } from "../../lib/haptics";
import { soundManager } from "../../lib/soundManager";
import { FountainArt } from "../chapter-two/FountainArt";
import { ActionButton } from "../ui/ActionButton";

type FountainPipesSpec = Extract<MiniGameSpec, { type: "fountainPipes" }>;

type FountainPipesGameProps = {
  spec: FountainPipesSpec;
  values: number[];
  onChange: (values: number[]) => void;
  onSolved: () => void;
};

/** Ako dlho sa voda rozlieva po rúrach, kým sa ukáže fontána. */
const FLOW_MS = 1200;
/** Kedy minca dopadne (rozsvietenie 0,8 s + pád 1 s, app/globals.css). */
const COIN_SOUND_MS = 1700;

const ROW_NAMES = ["prvý", "druhý", "tretí", "štvrtý", "piaty", "šiesty"];
const COL_NAMES = ["prvý", "druhý", "tretí", "štvrtý", "piaty", "šiesty"];
const SIDE_NAMES = ["hore", "vpravo", "dole", "vľavo"];
const KIND_NAMES: Record<FountainTrayPieceKind, string> = {
  straight: "Rovná rúra",
  elbow: "Koleno",
  cracked: "Prasknutá rúra",
  blind: "Zaslepená rúra",
};

/** Konce ramien rúry podľa strany (kresba 100 × 100, stred 50 50). */
const ARM_END: [number, number][] = [
  [50, 0],
  [100, 50],
  [50, 100],
  [0, 50],
];

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

function joinSides(sides: number[]) {
  const names = sides.map((side) => SIDE_NAMES[side]);
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} a ${names[names.length - 1]}` : names.join("");
}

type PipeDrawingProps = {
  kind: FountainTrayPieceKind;
  rotation: number;
  water?: "dry" | "wet" | "bright";
  delayMs?: number;
};

/** Kresba jednej rúry (bez textu). Pokazené rúry majú prasklinu alebo záslepku. */
function PipeDrawing({ kind, rotation, water = "dry", delayMs = 0 }: PipeDrawingProps) {
  const sides = kind === "cracked" ? [0, 2] : kind === "blind" ? [0, 1] : getPipeOpenings(kind, rotation);
  const path = sides.map((side) => `M50 50 L${ARM_END[side][0]} ${ARM_END[side][1]}`).join(" ");
  const waterColor = water === "bright" ? "#d6f0ff" : water === "wet" ? "#4f9fd6" : "#1b2433";

  return (
    <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
      <path d={path} stroke="#8a6a3a" strokeWidth="34" strokeLinecap="round" fill="none" />
      <path d={path} stroke="#b8904f" strokeWidth="26" strokeLinecap="round" fill="none" />
      <path
        d={path}
        className="fountain-pipe-water"
        style={{ stroke: waterColor, transitionDelay: `${delayMs}ms` }}
        strokeWidth="12"
        strokeLinecap="round"
        fill="none"
      />
      {kind === "cracked" && (
        <path d="M30 44 L44 52 L38 58 L56 64 L50 70 L70 76" stroke="#0b0f1c" strokeWidth="5" fill="none" strokeLinejoin="round" />
      )}
      {kind === "blind" && <rect x="80" y="30" width="16" height="40" rx="4" fill="#5a4220" />}
    </svg>
  );
}

/**
 * Oživ fontánu (kapitola II, scéna 2): mriežka s rúrami. Ťuknutie na rúru ju
 * otočí, dielec z lišty sa položí ťuknutím na dielec a potom na prázdne pole
 * (dielec, ktorý tam ležal, sa vráti do lišty). Pokazený dielec sa nepoloží.
 * Voda tečie od bazéna, kade sa dá (vidno ju v rúrach). Keď dotečie k výtoku,
 * rozleje sa po celej ceste (1,2 s), fontána sa rozsvieti, ožijú prúdy vody a
 * do bazéna padne minca. Pri vypnutých animáciách hneď konečný stav.
 * Klávesnica: šípky medzi poľami, Enter alebo medzerník otočí či položí dielec.
 */
export function FountainPipesGame({ spec, values, onChange, onSolved }: FountainPipesGameProps) {
  const isSolved = isFountainPipesSolved(spec, values);
  const [stage, setStage] = useState<"play" | "flow" | "fountain">(isSolved ? "fountain" : "play");
  const [selectedPiece, setSelectedPiece] = useState<number | null>(null);
  const [isWrong, setIsWrong] = useState(false);
  const [wrongCount, setWrongCount] = useState(0);
  const [status, setStatus] = useState("");
  const [focusKey, setFocusKey] = useState<string | null>(null);
  const [isLit, setIsLit] = useState(false);
  const boardRef = useRef<HTMLDivElement>(null);

  const flow = getFountainFlow(spec, values);
  const wetKeys = flow.wet.map((position) => `${position.row}-${position.col}`);
  const trayPieces = getTrayPieces(spec, values);

  // Voda dotiekla: po rozliatí sa ukáže fontána.
  useEffect(() => {
    if (stage !== "flow") {
      return;
    }

    const timer = window.setTimeout(() => setStage("fountain"), prefersReducedMotion() ? 0 : FLOW_MS);
    return () => window.clearTimeout(timer);
  }, [stage]);

  // Fontána sa rozsvieti o snímku neskôr (aby bolo vidno prechod), minca zazvoní pri dopade.
  useEffect(() => {
    if (stage !== "fountain") {
      return;
    }

    const reduced = prefersReducedMotion();
    const frame = window.requestAnimationFrame(() => setIsLit(true));
    const coinTimer = window.setTimeout(() => {
      soundManager.play("fountain-coin-drop");
      vibrate(HAPTIC.open);
    }, reduced ? 0 : COIN_SOUND_MS);

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(coinTimer);
    };
  }, [stage]);

  function commit(next: number[], message: string) {
    setIsWrong(false);
    setStatus(message);
    onChange(next);

    if (isFountainPipesSolved(spec, next)) {
      setSelectedPiece(null);
      soundManager.play("fountain-water-flow");
      vibrate(HAPTIC.step);
      setStage("flow");
    } else {
      soundManager.play("pipe-rotate");
    }
  }

  function describeOpenings(kind: FountainTrayPieceKind, rotation: number) {
    return `Otvory ${joinSides(getPipeOpenings(kind, rotation))}.`;
  }

  function tapCell(cell: FountainCell) {
    if (stage !== "play") {
      return;
    }

    if (cell.type === "pipe") {
      const next = rotateFountainPipe(spec, values, cell.pipeIndex);
      commit(next, describeOpenings(cell.kind, (cell.rotation + 1) % 4));
      return;
    }

    if (cell.type !== "slot") {
      return;
    }

    if (selectedPiece !== null) {
      const kind = spec.tray[selectedPiece];
      setSelectedPiece(null);

      if (!isGoodPipePiece(kind)) {
        setIsWrong(true);
        setWrongCount((count) => count + 1);
        setStatus("");
        soundManager.play("minigame-wrong");
        vibrate(HAPTIC.wrong);
        return;
      }

      const next = placeFountainPiece(spec, values, selectedPiece, cell.slotIndex);
      commit(next, `${KIND_NAMES[kind]} je v poli. ${describeOpenings(kind, 0)}`);
      return;
    }

    if (cell.kind) {
      const next = rotateFountainSlot(spec, values, cell.slotIndex);
      commit(next, describeOpenings(cell.kind, (cell.rotation + 1) % 4));
      return;
    }

    setIsWrong(false);
    setStatus("Najprv ťukni na dielec v lište.");
  }

  function selectPiece(index: number) {
    setIsWrong(false);
    setStatus("");
    setSelectedPiece((current) => (current === index ? null : index));
  }

  const interactiveKeys: string[] = [];
  for (let row = 0; row < spec.rows; row++) {
    for (let col = 0; col < spec.cols; col++) {
      if (getFountainCell(spec, values, row, col).type !== "stone") {
        interactiveKeys.push(`${row}-${col}`);
      }
    }
  }
  const activeKey = focusKey && interactiveKeys.includes(focusKey) ? focusKey : interactiveKeys[0];

  // Šípky: na najbližšie pole s rúrou alebo prázdne pole v danom smere.
  function onBoardKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const steps: Record<string, [number, number]> = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
    };
    const step = steps[event.key];

    if (!step || !activeKey) {
      return;
    }

    event.preventDefault();
    let [row, col] = activeKey.split("-").map(Number);

    for (;;) {
      row += step[0];
      col += step[1];

      if (row < 0 || row >= spec.rows || col < 0 || col >= spec.cols) {
        return;
      }

      const key = `${row}-${col}`;

      if (interactiveKeys.includes(key)) {
        setFocusKey(key);
        boardRef.current?.querySelector<HTMLButtonElement>(`[data-pipe-cell="${key}"]`)?.focus();
        return;
      }
    }
  }

  if (stage === "fountain") {
    return (
      <div data-pipes-game data-pipes-fountain className="mt-4 w-full">
        <div className="overflow-hidden rounded-2xl border border-amber-300/20 bg-[#0d0b08]">
          <FountainArt
            lit={isLit}
            coin="falling"
            label="Ganymedova fontána ožila, voda tečie a do bazéna padá minca"
            className="block h-auto w-full"
          />
        </div>
        <p data-pipes-solved role="status" className="mt-4 rounded-2xl border border-amber-300/30 bg-amber-400/10 px-4 py-3 text-sm leading-6 text-amber-100">
          {spec.solvedText}
        </p>
        <ActionButton onClick={onSolved} className="mt-4">
          {spec.continueLabel}
        </ActionButton>
      </div>
    );
  }

  const pathIndex = (key: string) => wetKeys.indexOf(key);
  const flowStep = FLOW_MS / Math.max(1, wetKeys.length);

  return (
    <div data-pipes-game className="mt-4 w-full">
      <div className="mx-auto w-full max-w-[17rem]">
        {/* Výtok nad mriežkou (cieľ vody). */}
        <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${spec.cols}, minmax(0, 1fr))` }} aria-hidden="true">
          {Array.from({ length: spec.cols }, (_, col) => (
            <div key={col} className="flex h-8 items-end justify-center">
              {col === spec.outlet.col && (
                <svg data-pipes-outlet viewBox="0 0 40 32" className="h-8 w-10">
                  <path d="M8 4 H32 Q30 16 20 18 Q10 16 8 4 Z" fill={flow.reachesOutlet ? "#4f9fd6" : "#3a2a12"} stroke="#c9962e" strokeWidth="2" />
                  <path d="M20 18 V26 M13 28 H27" stroke="#c9962e" strokeWidth="3" strokeLinecap="round" />
                </svg>
              )}
            </div>
          ))}
        </div>

        <div
          key={wrongCount}
          ref={boardRef}
          role="group"
          aria-label={spec.boardLabel}
          onKeyDown={onBoardKeyDown}
          className={`grid gap-1 rounded-xl border border-stone-500/40 bg-stone-800/70 p-1 ${isWrong ? "minigame-shake" : ""}`}
          style={{ gridTemplateColumns: `repeat(${spec.cols}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: spec.rows * spec.cols }, (_, index) => {
            const row = Math.floor(index / spec.cols);
            const col = index % spec.cols;
            const key = `${row}-${col}`;
            const cell = getFountainCell(spec, values, row, col);

            if (cell.type === "stone") {
              return <div key={key} data-pipe-stone={key} className="aspect-square rounded-md bg-stone-700/60" aria-hidden="true" />;
            }

            const wetIndex = pathIndex(key);
            const isWet = wetIndex !== -1;
            const water = stage === "flow" && isWet ? "bright" : isWet ? "wet" : "dry";
            const place = `${ROW_NAMES[row]} riadok zhora, ${COL_NAMES[col]} stĺpec zľava`;
            const label = cell.kind
              ? `${KIND_NAMES[cell.kind]}, ${place}. ${describeOpenings(cell.kind, cell.rotation)}${isWet ? " Tečie ňou voda." : ""}`
              : `Prázdne pole, ${place}.`;

            return (
              <button
                key={key}
                type="button"
                data-pipe-cell={key}
                data-pipe-type={cell.type}
                data-pipe-kind={cell.kind ?? "empty"}
                data-pipe-rotation={cell.rotation}
                data-pipe-wet={isWet ? "true" : "false"}
                tabIndex={key === activeKey ? 0 : -1}
                aria-label={label}
                onFocus={() => setFocusKey(key)}
                onClick={() => tapCell(cell)}
                className={`aspect-square rounded-md outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                  cell.type === "slot"
                    ? selectedPiece !== null
                      ? "border-2 border-dashed border-amber-300/80 bg-slate-900/80"
                      : "border-2 border-dashed border-stone-400/50 bg-slate-900/60"
                    : "bg-stone-600/50"
                }`}
              >
                {cell.kind && (
                  <PipeDrawing
                    kind={cell.kind}
                    rotation={cell.rotation}
                    water={water}
                    delayMs={stage === "flow" ? Math.round(wetIndex * flowStep) : 0}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Bazén pod mriežkou (odtiaľ voda vteká). */}
        <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${spec.cols}, minmax(0, 1fr))` }} aria-hidden="true">
          {Array.from({ length: spec.cols }, (_, col) => (
            <div key={col} className="flex h-8 items-start justify-center">
              {col === spec.source.col && (
                <svg data-pipes-pool viewBox="0 0 60 28" className="h-8 w-14">
                  <path d="M2 6 H58 Q56 26 30 26 Q4 26 2 6 Z" fill="#4f9fd6" stroke="#b8904f" strokeWidth="3" />
                  <path d="M30 0 V8" stroke="#8a6a3a" strokeWidth="10" />
                </svg>
              )}
            </div>
          ))}
        </div>
      </div>

      {stage === "play" && (
        <div role="group" aria-label="Lišta s dielcami" className="mt-4 flex flex-wrap justify-center gap-2">
          {trayPieces.map((index) => {
            const kind = spec.tray[index];

            return (
              <button
                key={index}
                type="button"
                data-tray-piece={index}
                data-tray-kind={kind}
                aria-label={KIND_NAMES[kind]}
                aria-pressed={selectedPiece === index}
                onClick={() => selectPiece(index)}
                className={`h-14 w-14 rounded-xl border p-1 transition motion-reduce:transition-none ${
                  selectedPiece === index
                    ? "border-amber-200 bg-amber-400/40 ring-2 ring-amber-300"
                    : "border-amber-300/40 bg-slate-900"
                }`}
              >
                <PipeDrawing kind={kind} rotation={0} />
              </button>
            );
          })}
        </div>
      )}

      <div aria-live="polite" className="w-full">
        {isWrong && (
          <p data-pipes-wrong className="mt-3 rounded-2xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm leading-6 text-red-100">
            {spec.wrongText}
          </p>
        )}
        {/* Otvory po otočení iba pre čítačku; pokyn „Najprv ťukni…“ vidno. */}
        {!isWrong && status && stage === "play" && (
          <p
            data-pipes-status
            className={status.startsWith("Najprv") ? "mt-3 text-sm leading-6 text-amber-100/90" : "sr-only"}
          >
            {status}
          </p>
        )}
      </div>
    </div>
  );
}
