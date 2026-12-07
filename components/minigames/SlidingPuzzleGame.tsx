"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { MiniGameSpec } from "../../types/game";
import {
  getPositionForArrow,
  getSlideDirection,
  getTileLetter,
  isSlidingSolved,
  moveSlidingTile,
  type SlideDirection,
} from "../../engine";
import { HAPTIC, vibrate } from "../../lib/haptics";
import { soundManager } from "../../lib/soundManager";
import { useReducedMotion } from "../items/useReducedMotion";
import { NARROW_HOUSE_VIEW, NarrowHouseArt } from "./NarrowHouseArt";

type SlidingPuzzleSpec = Extract<MiniGameSpec, { type: "slidingPuzzle" }>;

type SlidingPuzzleGameProps = {
  spec: SlidingPuzzleSpec;
  /** Rozloženie: values[pozícia] = číslo dielika. */
  values: number[];
  /** Po tretej nápovede sa na dielikoch ukážu písmená A, B, C… */
  showLetters: boolean;
  onChange: (values: number[]) => void;
  onSolved: () => void;
};

/** Ako dlho ostane poskladaný obraz viditeľný, kým sa otvorí výklenok. */
const SOLVED_SHOW_MS = 900;
const REDUCED_SOLVED_SHOW_MS = 300;
/** Od akej dĺžky ťahu prstom ide o posun (px). */
const SWIPE_MIN_PX = 18;

const DIRECTION_WORDS: Record<SlideDirection, string> = {
  left: "doľava",
  right: "doprava",
  up: "hore",
  down: "dole",
};

const ARROW_KEYS: Record<string, SlideDirection> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
  ArrowDown: "down",
};

/**
 * Posuvné puzzle (scéna 2): obraz najužšieho domu rozstrihaný na dieliky.
 * Dielik pri voľnom mieste sa posunie ťuknutím, potiahnutím prstom alebo
 * šípkou na klávesnici. Poskladaný obraz chvíľu ostane, potom onSolved.
 */
export function SlidingPuzzleGame({ spec, values, showLetters, onChange, onSolved }: SlidingPuzzleGameProps) {
  const reducedMotion = useReducedMotion();
  const idPrefix = `slide-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const size = spec.size;
  const tileView = NARROW_HOUSE_VIEW / size;
  const emptyTile = size * size - 1;
  const isSolved = isSlidingSolved(values);
  const [announcement, setAnnouncement] = useState("");
  const swipeRef = useRef<{ x: number; y: number; position: number } | null>(null);
  const suppressClickRef = useRef(false);
  const onSolvedRef = useRef(onSolved);

  useEffect(() => {
    onSolvedRef.current = onSolved;
  }, [onSolved]);

  // Poskladané (aj po F5 uprostred otvárania): chvíľu ukáž celý obraz, potom ďalej.
  useEffect(() => {
    if (!isSolved) {
      return;
    }

    const timer = window.setTimeout(
      () => onSolvedRef.current(),
      reducedMotion ? REDUCED_SOLVED_SHOW_MS : SOLVED_SHOW_MS
    );

    return () => window.clearTimeout(timer);
  }, [isSolved, reducedMotion]);

  function move(position: number) {
    if (isSolved) {
      return;
    }

    const direction = getSlideDirection(values, size, position);

    if (direction === null) {
      return;
    }

    const tile = values[position];
    const next = moveSlidingTile(values, size, position);
    const solvedNow = isSlidingSolved(next);
    const landedHome = next[tile] === tile;

    if (solvedNow) {
      soundManager.play("puzzle-success");
      vibrate(HAPTIC.open);
    } else {
      soundManager.play(landedHome ? "minigame-correct-step" : "tile-slide");
      vibrate(HAPTIC.step);
    }

    // Po poskladaní ohlási text role="status" nižšie, tu iba posun.
    setAnnouncement(`Dielik ${getTileLetter(tile)} posunutý ${DIRECTION_WORDS[direction]}.`);
    onChange(next);
  }

  function handlePointerDown(event: PointerEvent<HTMLButtonElement>, position: number) {
    suppressClickRef.current = false;
    swipeRef.current = { x: event.clientX, y: event.clientY, position };

    // Koniec ťahu príde k tomu istému dieliku, aj keď prst skončí mimo neho.
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Niektoré prehliadače zachytenie nepodporujú – ťuknutie funguje aj tak.
    }
  }

  function handlePointerUp(event: PointerEvent<HTMLButtonElement>) {
    const start = swipeRef.current;
    swipeRef.current = null;

    if (!start) {
      return;
    }

    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;

    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_MIN_PX) {
      return; // Ťuknutie – vybaví ho onClick.
    }

    // Ťah prstom: posun iba vtedy, keď ide smerom k voľnému miestu.
    suppressClickRef.current = true;
    const swiped: SlideDirection =
      Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "left" : "right") : dy < 0 ? "up" : "down";

    if (getSlideDirection(values, size, start.position) === swiped) {
      move(start.position);
    }
  }

  function handleClick(position: number) {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }

    move(position);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const direction = ARROW_KEYS[event.key];

    if (!direction) {
      return;
    }

    event.preventDefault();
    const position = getPositionForArrow(values, size, direction);

    if (position !== null) {
      move(position);
    }
  }

  return (
    <div className="mt-4 w-full">
      <div
        role="group"
        aria-label={`${spec.artLabel} Posuň dielik k voľnému miestu ťuknutím, potiahnutím alebo šípkou.`}
        data-sliding-puzzle
        data-solved={isSolved ? "true" : "false"}
        onKeyDown={handleKeyDown}
        className="relative mx-auto aspect-square w-full max-w-[300px] overflow-hidden rounded-xl border-2 border-[#3a2816] bg-[#2a1d10] shadow-lg"
      >
        {/* Poskladaný obraz: prelínaním prekryje švy medzi dielikmi. */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 z-10 transition-opacity duration-300 ${
            isSolved ? "opacity-100" : "opacity-0"
          }`}
        >
          {isSolved && <NarrowHouseArt idPrefix={`${idPrefix}-full`} className="block h-full w-full" />}
        </div>

        {values.map((tile, position) => {
          if (tile === emptyTile) {
            return null;
          }

          const row = Math.floor(position / size);
          const col = position % size;
          const homeRow = Math.floor(tile / size);
          const homeCol = tile % size;
          const direction = getSlideDirection(values, size, position);
          const letter = getTileLetter(tile);

          return (
            <button
              key={tile}
              type="button"
              data-tile={letter}
              data-pos={position}
              aria-label={`Dielik ${letter}, riadok ${row + 1}, stĺpec ${col + 1}${
                direction ? ` – posunúť ${DIRECTION_WORDS[direction]}` : ""
              }`}
              onPointerDown={(event) => handlePointerDown(event, position)}
              onPointerUp={handlePointerUp}
              onPointerCancel={() => {
                swipeRef.current = null;
              }}
              onClick={() => handleClick(position)}
              className={`absolute touch-none select-none p-px outline-none focus-visible:z-20 focus-visible:ring-4 focus-visible:ring-amber-300 ${
                reducedMotion ? "" : "transition-transform duration-150 ease-out"
              }`}
              style={{
                width: `${100 / size}%`,
                height: `${100 / size}%`,
                left: 0,
                top: 0,
                transform: `translate(${col * 100}%, ${row * 100}%)`,
              }}
            >
              <NarrowHouseArt
                idPrefix={`${idPrefix}-${tile}`}
                viewBox={`${homeCol * tileView} ${homeRow * tileView} ${tileView} ${tileView}`}
                className="block h-full w-full rounded-[3px]"
              />
              {showLetters && (
                <span
                  aria-hidden="true"
                  className="absolute left-1 top-1 flex h-6 min-w-6 items-center justify-center rounded-md bg-[#3a2816]/85 px-1 font-serif text-sm font-black text-amber-100"
                >
                  {letter}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
      {isSolved && (
        <p role="status" className="mt-3 text-sm leading-6 text-amber-100">
          {spec.solvedText}
        </p>
      )}
    </div>
  );
}
