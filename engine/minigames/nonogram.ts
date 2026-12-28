import type { MiniGameSpec } from "../../types/game";

/**
 * Pixelový znak (kapitola II, scéna 7 Starý most): maľovaná krížovka
 * (nonogram). Čísla pri riadku a stĺpci hovoria, koľko políčok za sebou je
 * vyfarbených, v poradí zľava doprava a zhora nadol.
 *
 * Riešenie v dátach (`solution`) je zoznam riadkov, „#“ = vyfarbené, „.“ =
 * prázdne. Čísla sa počítajú z riešenia (test kap2s7 overí, že sedia s kartou
 * a že riešenie je jediné).
 *
 * Uložený stav (values) = políčka po riadkoch (0 prázdne, 1 vyfarbené, 2 krížik)
 * a na konci jedno číslo: 1 = hráč dal „Skontrolovať“ a vzor sedel (po F5 hra
 * pokračuje do Histórie), inak 0. Krížiky sa pri kontrole nerátajú.
 */
export type NonogramSpec = Extract<MiniGameSpec, { type: "nonogram" }>;

export const NONOGRAM_EMPTY = 0;
export const NONOGRAM_FILLED = 1;
export const NONOGRAM_CROSS = 2;

export type NonogramMode = "fill" | "cross";

export function getNonogramSize(spec: NonogramSpec) {
  return { rows: spec.solution.length, cols: spec.solution[0]?.length ?? 0 };
}

/** Čísla jedného radu (riadka alebo stĺpca) z hodnôt vyfarbené/nevyfarbené. */
export function getLineClue(line: boolean[]): number[] {
  const clue: number[] = [];
  let run = 0;

  for (const isFilled of line) {
    if (isFilled) {
      run += 1;
    } else if (run > 0) {
      clue.push(run);
      run = 0;
    }
  }

  if (run > 0) {
    clue.push(run);
  }

  return clue;
}

function solutionGrid(spec: NonogramSpec): boolean[][] {
  return spec.solution.map((row) => Array.from(row, (cell) => cell === "#"));
}

/** Čísla riadkov a stĺpcov z riešenia (prázdny rad = prázdny zoznam). */
export function getNonogramClues(spec: NonogramSpec): { rows: number[][]; cols: number[][] } {
  const grid = solutionGrid(spec);
  const { cols } = getNonogramSize(spec);

  return {
    rows: grid.map((row) => getLineClue(row)),
    cols: Array.from({ length: cols }, (_, col) => getLineClue(grid.map((row) => row[col]))),
  };
}

/** Začiatok: prázdna mriežka, neskontrolované. */
export function createNonogramState(spec: NonogramSpec): number[] {
  const { rows, cols } = getNonogramSize(spec);
  return [...Array.from({ length: rows * cols }, () => NONOGRAM_EMPTY), 0];
}

export function isValidNonogramState(saved: unknown, spec: NonogramSpec): saved is number[] {
  const { rows, cols } = getNonogramSize(spec);
  const cells = rows * cols;

  return (
    Array.isArray(saved) &&
    saved.length === cells + 1 &&
    saved.every((value, index) =>
      Number.isInteger(value) && value >= 0 && value <= (index < cells ? NONOGRAM_CROSS : 1)
    )
  );
}

export function getNonogramCells(spec: NonogramSpec, values: number[]): number[] {
  const { rows, cols } = getNonogramSize(spec);
  return values.slice(0, rows * cols);
}

/**
 * Ťuknutie na políčko. Režim „Vyfarbiť“: prázdne → vyfarbené → krížik →
 * prázdne. Režim „Krížik“: krížik → prázdne, inak krížik. Po zmene sa
 * kontrola zruší (hráč musí znova dať „Skontrolovať“).
 */
export function tapNonogramCell(
  spec: NonogramSpec,
  values: number[],
  index: number,
  mode: NonogramMode
): number[] {
  const cells = getNonogramCells(spec, values);

  if (index < 0 || index >= cells.length || isNonogramSolved(spec, values)) {
    return values;
  }

  const current = cells[index];
  const next =
    mode === "cross"
      ? current === NONOGRAM_CROSS
        ? NONOGRAM_EMPTY
        : NONOGRAM_CROSS
      : (current + 1) % 3;

  return [...cells.map((cell, cellIndex) => (cellIndex === index ? next : cell)), 0];
}

/** Mriežka bez vyfarbených políčok aj bez krížikov („Začať odznova“ je vtedy neaktívne). */
export function isNonogramGridEmpty(spec: NonogramSpec, values: number[]): boolean {
  return getNonogramCells(spec, values).every((cell) => cell === NONOGRAM_EMPTY);
}

/**
 * „Začať odznova“: vymaže vyfarbené políčka aj krížiky (bez trestu, nápovedy
 * sa nemenia). Vyriešenú hru nemení.
 */
export function clearNonogram(spec: NonogramSpec, values: number[]): number[] {
  if (isNonogramSolved(spec, values)) {
    return values;
  }

  return createNonogramState(spec);
}

/** Vyfarbené políčka hráča presne zodpovedajú riešeniu (krížiky = prázdne). */
export function isNonogramPatternCorrect(spec: NonogramSpec, values: number[]): boolean {
  const cells = getNonogramCells(spec, values);
  const target = solutionGrid(spec).flat();

  return target.length === cells.length && target.every((isFilled, index) => isFilled === (cells[index] === NONOGRAM_FILLED));
}

/** „Skontrolovať“: pri správnom vzore označí hru za vyriešenú, inak nič nemení. */
export function checkNonogram(spec: NonogramSpec, values: number[]): number[] {
  if (!isNonogramPatternCorrect(spec, values)) {
    return values;
  }

  return [...getNonogramCells(spec, values), 1];
}

/** Vyriešené = skontrolované a vzor sedí. */
export function isNonogramSolved(spec: NonogramSpec, values: number[]): boolean {
  const { rows, cols } = getNonogramSize(spec);
  return values[rows * cols] === 1 && isNonogramPatternCorrect(spec, values);
}

/** Rad hráča (riadok alebo stĺpec) má rovnaké čísla ako riešenie (pomôcka pri číslach). */
export function isNonogramLineSatisfied(
  spec: NonogramSpec,
  values: number[],
  kind: "row" | "col",
  line: number
): boolean {
  const { cols } = getNonogramSize(spec);
  const cells = getNonogramCells(spec, values);
  const clues = getNonogramClues(spec);
  const filled =
    kind === "row"
      ? cells.slice(line * cols, line * cols + cols).map((cell) => cell === NONOGRAM_FILLED)
      : spec.solution.map((_, row) => cells[row * cols + line] === NONOGRAM_FILLED);
  const target = kind === "row" ? clues.rows[line] : clues.cols[line];
  const own = getLineClue(filled);

  return own.length === target.length && own.every((value, index) => value === target[index]);
}
