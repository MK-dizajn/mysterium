"use client";

import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import type { MiniGameSpec } from "../../types/game";
import {
  NONOGRAM_CROSS,
  NONOGRAM_FILLED,
  checkNonogram,
  clearNonogram,
  getNonogramCells,
  getNonogramClues,
  getNonogramSize,
  isNonogramGridEmpty,
  isNonogramLineSatisfied,
  isNonogramSolved,
  tapNonogramCell,
  type NonogramMode,
} from "../../engine";
import { HAPTIC, vibrate } from "../../lib/haptics";
import { soundManager } from "../../lib/soundManager";

type NonogramSpec = Extract<MiniGameSpec, { type: "nonogram" }>;

type NonogramGameProps = {
  spec: NonogramSpec;
  values: number[];
  onChange: (values: number[]) => void;
  onSolved: () => void;
};

/** Ako dlho je po vyriešení vidno text, kým hra sama pokračuje do Histórie. */
export const NONOGRAM_SOLVED_PAUSE_MS = 1800;
/** Políčko mriežky a stĺpec s číslami riadkov (px). Spolu 316 px: zmestí sa aj na 320 px. */
export const NONOGRAM_CELL_PX = 40;
const ROW_CLUE_PX = 36;

function fill(template: string, values: Record<string, string | number>) {
  return Object.entries(values).reduce(
    (text, [key, value]) => text.replace(`{${key}}`, String(value)),
    template
  );
}

/**
 * Pixelový znak (kapitola II, scéna 7): maľovaná krížovka 7 × 6. Čísla vľavo
 * patria riadkom, čísla hore stĺpcom; keď rad sedí so svojimi číslami, čísla
 * zosvetlejú. Ťuknutie podľa prepínača: „Vyfarbiť“ (prázdne → vyfarbené →
 * krížik → prázdne) alebo „Krížik“. „Skontrolovať“ bez trestu; po správnom
 * vzore krátka veta a asi po 1,8 s hra sama pokračuje. „Začať odznova“ vymaže
 * políčka aj krížiky bez trestu (pri prázdnej mriežke je neaktívne).
 *
 * Na úzkom mobile je mriežka širšia ako karta (316 px, políčka 40 px), preto
 * je vycentrovaná na šírku obrazovky; stránka sa do strán neposúva.
 * Klávesnica a čítačka: políčka sú tlačidlá so stavom („Riadok 2, stĺpec 3,
 * prázdne“), šípky sa pohybujú po mriežke, medzerník vyfarbí, X dá krížik.
 */
export function NonogramGame({ spec, values, onChange, onSolved }: NonogramGameProps) {
  const { rows, cols } = getNonogramSize(spec);
  const clues = getNonogramClues(spec);
  const cells = getNonogramCells(spec, values);
  const [mode, setMode] = useState<NonogramMode>("fill");
  const [stage, setStage] = useState<"play" | "solved">(isNonogramSolved(spec, values) ? "solved" : "play");
  const [focused, setFocused] = useState(0);
  const [message, setMessage] = useState("");
  const onSolvedRef = useRef(onSolved);
  const gridRef = useRef<HTMLDivElement>(null);
  const isSolved = stage === "solved";
  const isEmpty = isNonogramGridEmpty(spec, values);
  const boardWidth = ROW_CLUE_PX + cols * NONOGRAM_CELL_PX;

  useEffect(() => {
    onSolvedRef.current = onSolved;
  }, [onSolved]);

  // Po vyriešení sa text ukáže iba krátko a hra sama pokračuje (aj po F5).
  useEffect(() => {
    if (stage !== "solved") {
      return;
    }

    const timer = window.setTimeout(() => onSolvedRef.current(), NONOGRAM_SOLVED_PAUSE_MS);
    return () => window.clearTimeout(timer);
  }, [stage]);

  function clueNumbers(clue: number[]) {
    return clue.length > 0 ? clue.join(" ") : spec.emptyClueText;
  }

  function cellLabel(index: number, cellValues = cells) {
    const value = cellValues[index];
    return fill(spec.cellText, {
      riadok: Math.floor(index / cols) + 1,
      stlpec: (index % cols) + 1,
      stav:
        value === NONOGRAM_FILLED
          ? spec.stateLabels.filled
          : value === NONOGRAM_CROSS
            ? spec.stateLabels.cross
            : spec.stateLabels.empty,
    });
  }

  function tap(index: number, tapMode: NonogramMode = mode) {
    if (isSolved) {
      return;
    }

    const next = tapNonogramCell(spec, values, index, tapMode);
    const nextValue = next[index];
    onChange(next);
    setMessage(cellLabel(index, getNonogramCells(spec, next)));
    soundManager.play(nextValue === NONOGRAM_CROSS ? "nonogram-cross" : "nonogram-fill");
  }

  function check() {
    if (isSolved) {
      return;
    }

    const next = checkNonogram(spec, values);

    if (isNonogramSolved(spec, next)) {
      onChange(next);
      soundManager.play("nonogram-solved");
      vibrate(HAPTIC.step);
      setMessage("");
      setStage("solved");
      return;
    }

    soundManager.play("nonogram-wrong");
    setMessage(spec.wrongText);
  }

  // „Začať odznova“: bez trestu, nápovedy sa nemenia. Tlačidlo sa potom vypne,
  // preto výber prejde na prvé políčko (klávesnica a čítačka ho nestratia).
  function reset() {
    if (isSolved || isEmpty) {
      return;
    }

    onChange(clearNonogram(spec, values));
    setMessage(spec.resetDoneText);
    focusCell(0);
  }

  function focusCell(index: number) {
    setFocused(index);
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-nonogram-cell="${index}"]`)?.focus();
  }

  function onCellKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>, index: number) {
    const row = Math.floor(index / cols);
    const col = index % cols;
    const moves: Record<string, [number, number]> = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
    };
    const move = moves[event.key];

    if (move) {
      event.preventDefault();
      const nextRow = Math.min(rows - 1, Math.max(0, row + move[0]));
      const nextCol = Math.min(cols - 1, Math.max(0, col + move[1]));
      focusCell(nextRow * cols + nextCol);
      return;
    }

    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      tap(index, "fill");
      return;
    }

    if (event.key === "x" || event.key === "X") {
      event.preventDefault();
      tap(index, "cross");
    }
  }

  const modeButton = (value: NonogramMode, label: string) => (
    <button
      type="button"
      data-nonogram-mode={value}
      aria-pressed={mode === value}
      onClick={() => setMode(value)}
      disabled={isSolved}
      className={[
        "min-h-11 flex-1 rounded-xl px-3 text-sm font-black uppercase tracking-[0.08em] outline-none transition focus-visible:ring-2 focus-visible:ring-amber-300",
        mode === value ? "bg-amber-300 text-slate-950" : "bg-transparent text-slate-200",
      ].join(" ")}
    >
      {label}
    </button>
  );

  return (
    <div data-nonogram-game data-nonogram-stage={stage} className="mt-4 w-full">
      {/* Prepínač režimu ťuknutia (aj na počítači, aby bolo ovládanie všade rovnaké). */}
      <div
        role="group"
        aria-label={spec.modeLabel}
        className="mx-auto flex w-full max-w-xs gap-1 rounded-2xl border border-slate-600/60 bg-slate-900 p-1"
      >
        {modeButton("fill", spec.fillLabel)}
        {modeButton("cross", spec.crossLabel)}
      </div>

      {/* Čísla pre čítačku (na obrazovke sú pri mriežke). */}
      <div className="sr-only">
        <ul>
          {clues.rows.map((clue, row) => (
            <li key={`r${row}`}>{fill(spec.rowClueText, { riadok: row + 1, cisla: clueNumbers(clue) })}</li>
          ))}
        </ul>
        <ul>
          {clues.cols.map((clue, col) => (
            <li key={`c${col}`}>{fill(spec.colClueText, { stlpec: col + 1, cisla: clueNumbers(clue) })}</li>
          ))}
        </ul>
      </div>

      {/* Mriežka s číslami: 316 px, vycentrovaná aj vtedy, keď je širšia ako karta. */}
      <div
        data-nonogram-board
        className="mt-4 select-none"
        style={{ width: boardWidth, marginLeft: `calc((100% - ${boardWidth}px) / 2)` }}
      >
        {/* Čísla stĺpcov (nad stĺpcami, zhora nadol). */}
        <div aria-hidden="true" className="flex" style={{ paddingLeft: ROW_CLUE_PX }}>
          {clues.cols.map((clue, col) => (
            <div
              key={col}
              data-nonogram-col-clue={col}
              data-nonogram-satisfied={isNonogramLineSatisfied(spec, values, "col", col) ? "true" : "false"}
              className={[
                "flex flex-col items-center justify-end pb-1 text-[13px] font-bold leading-[15px]",
                isNonogramLineSatisfied(spec, values, "col", col) ? "text-slate-500" : "text-amber-100",
              ].join(" ")}
              style={{ width: NONOGRAM_CELL_PX, minHeight: 50 }}
            >
              {clue.length > 0 ? clue.map((value, index) => <span key={index}>{value}</span>) : <span>–</span>}
            </div>
          ))}
        </div>

        <div ref={gridRef} role="group" aria-label={spec.boardLabel}>
          {Array.from({ length: rows }, (_, row) => (
            <div key={row} className="flex">
              <div
                aria-hidden="true"
                data-nonogram-row-clue={row}
                data-nonogram-satisfied={isNonogramLineSatisfied(spec, values, "row", row) ? "true" : "false"}
                className={[
                  "flex items-center justify-end gap-[3px] pr-1 text-[12px] font-bold tracking-tight",
                  isNonogramLineSatisfied(spec, values, "row", row) ? "text-slate-500" : "text-amber-100",
                ].join(" ")}
                style={{ width: ROW_CLUE_PX, height: NONOGRAM_CELL_PX }}
              >
                {clues.rows[row].length > 0
                  ? clues.rows[row].map((value, index) => <span key={index}>{value}</span>)
                  : <span>–</span>}
              </div>
              {Array.from({ length: cols }, (_, col) => {
                const index = row * cols + col;
                const value = cells[index];
                return (
                  <button
                    key={col}
                    type="button"
                    data-nonogram-cell={index}
                    data-nonogram-value={value}
                    aria-label={cellLabel(index)}
                    tabIndex={focused === index ? 0 : -1}
                    onFocus={() => setFocused(index)}
                    onClick={() => tap(index)}
                    onKeyDown={(event) => onCellKeyDown(event, index)}
                    disabled={isSolved}
                    className={[
                      "flex touch-manipulation items-center justify-center border border-slate-600/70 text-lg font-black outline-none focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-amber-300",
                      value === NONOGRAM_FILLED ? "bg-emerald-400" : "bg-slate-900",
                      value === NONOGRAM_CROSS ? "text-slate-400" : "",
                    ].join(" ")}
                    style={{ width: NONOGRAM_CELL_PX, height: NONOGRAM_CELL_PX }}
                  >
                    <span aria-hidden="true">{value === NONOGRAM_CROSS ? "×" : ""}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {(isSolved || message === spec.wrongText) && (
        <p
          data-nonogram-result={isSolved ? "solved" : "wrong"}
          className={[
            "mt-3 text-center text-sm font-bold",
            isSolved ? "text-emerald-200" : "text-amber-100",
          ].join(" ")}
        >
          {isSolved ? spec.solvedText : spec.wrongText}
        </p>
      )}

      {/* Vedľa seba; keď sa nezmestia (úzky mobil), „Začať odznova“ sa zalomí pod „Skontrolovať“. */}
      {!isSolved && (
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            data-nonogram-check
            onClick={check}
            className="min-h-12 flex-[3_1_9.5rem] rounded-2xl border border-amber-300/60 bg-amber-300/15 px-3 py-3 text-sm font-black uppercase tracking-[0.06em] text-amber-100 outline-none transition focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            {spec.checkLabel}
          </button>
          <button
            type="button"
            data-nonogram-reset
            onClick={reset}
            disabled={isEmpty}
            className="min-h-11 flex-[1_1_7.5rem] rounded-2xl border border-slate-600/60 bg-transparent px-2.5 text-[13px] font-bold text-slate-300 outline-none transition focus-visible:ring-2 focus-visible:ring-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {spec.resetLabel}
          </button>
        </div>
      )}

      <p data-nonogram-status role="status" aria-live="polite" className="sr-only">
        {isSolved ? spec.solvedText : message}
      </p>
    </div>
  );
}
