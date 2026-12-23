import type {
  FountainTrayPieceKind,
  MiniGameSpec,
  PipeCellPosition,
} from "../../types/game";

/**
 * Oživ fontánu (kapitola II, scéna 2): mriežka s rúrami.
 *
 * Uložený stav (values), všetko celé čísla:
 * - najprv otočenie každej rúry na mriežke (0–3), v poradí `spec.pipes`,
 * - potom pre každé prázdne pole index dielca z lišty, alebo -1 (prázdne),
 * - nakoniec otočenie dielca v každom prázdnom poli (0–3).
 *
 * Strany: 0 = hore, 1 = vpravo, 2 = dole, 3 = vľavo. Otočenie o 1 = o 90° v smere
 * hodinových ručičiek. Rovná rúra v otočení 0 spája hore a dole, koleno hore a
 * vpravo. Prasknutá a zaslepená rúra vodu neprevedú (na mriežku sa nepoložia).
 */
export type FountainPipesSpec = Extract<MiniGameSpec, { type: "fountainPipes" }>;

export type PipeSide = 0 | 1 | 2 | 3;

const BASE_OPENINGS: Record<FountainTrayPieceKind, PipeSide[]> = {
  straight: [0, 2],
  elbow: [0, 1],
  cracked: [],
  blind: [],
};

/** Môže dielec ležať na mriežke (prevedie vodu)? */
export function isGoodPipePiece(kind: FountainTrayPieceKind) {
  return kind === "straight" || kind === "elbow";
}

/** Otvory rúry podľa druhu a otočenia. */
export function getPipeOpenings(kind: FountainTrayPieceKind, rotation: number): PipeSide[] {
  return BASE_OPENINGS[kind]
    .map((side) => ((side + rotation) % 4) as PipeSide)
    .sort((a, b) => a - b);
}

/** Začiatok: rúry v začiatočnom otočení, prázdne polia prázdne. */
export function createFountainPipesState(spec: FountainPipesSpec): number[] {
  return [
    ...spec.pipes.map((pipe) => ((pipe.start % 4) + 4) % 4),
    ...spec.slots.map(() => -1),
    ...spec.slots.map(() => 0),
  ];
}

/** Platný uložený stav (dĺžka, rozsahy, každý dobrý dielec najviac raz). */
export function isValidFountainPipesState(
  saved: unknown,
  spec: FountainPipesSpec
): saved is number[] {
  const pipeCount = spec.pipes.length;
  const slotCount = spec.slots.length;

  if (!Array.isArray(saved) || saved.length !== pipeCount + slotCount * 2) {
    return false;
  }

  if (!saved.every((value) => Number.isInteger(value))) {
    return false;
  }

  const rotations = [...saved.slice(0, pipeCount), ...saved.slice(pipeCount + slotCount)];
  const placed = saved.slice(pipeCount, pipeCount + slotCount).filter((value) => value !== -1);

  return (
    rotations.every((value) => value >= 0 && value <= 3) &&
    placed.every(
      (value) =>
        value >= 0 &&
        value < spec.tray.length &&
        isGoodPipePiece(spec.tray[value])
    ) &&
    new Set(placed).size === placed.length
  );
}

/** Index dielca z lišty v prázdnom poli (alebo -1). */
export function getSlotPiece(spec: FountainPipesSpec, values: number[], slotIndex: number) {
  return values[spec.pipes.length + slotIndex] ?? -1;
}

/** Dielce z lišty, ktoré ešte neležia na mriežke (indexy do `spec.tray`). */
export function getTrayPieces(spec: FountainPipesSpec, values: number[]) {
  const placed = spec.slots.map((_, index) => getSlotPiece(spec, values, index));

  return spec.tray.map((_, index) => index).filter((index) => !placed.includes(index));
}

/** Otočí rúru na mriežke (index do `spec.pipes`) o 90°. */
export function rotateFountainPipe(spec: FountainPipesSpec, values: number[], pipeIndex: number) {
  if (pipeIndex < 0 || pipeIndex >= spec.pipes.length) {
    return values;
  }

  const next = [...values];
  next[pipeIndex] = (next[pipeIndex] + 1) % 4;
  return next;
}

/** Otočí dielec v prázdnom poli o 90° (prázdne pole sa nemení). */
export function rotateFountainSlot(spec: FountainPipesSpec, values: number[], slotIndex: number) {
  if (getSlotPiece(spec, values, slotIndex) === -1) {
    return values;
  }

  const next = [...values];
  const at = spec.pipes.length + spec.slots.length + slotIndex;
  next[at] = (next[at] + 1) % 4;
  return next;
}

/**
 * Položí dielec z lišty do prázdneho poľa. Dielec, ktorý tam ležal, sa vráti do
 * lišty. Pokazený dielec sa nepoloží (stav sa nemení).
 */
export function placeFountainPiece(
  spec: FountainPipesSpec,
  values: number[],
  trayIndex: number,
  slotIndex: number
) {
  const kind = spec.tray[trayIndex];

  if (!kind || !isGoodPipePiece(kind) || slotIndex < 0 || slotIndex >= spec.slots.length) {
    return values;
  }

  const next = [...values];
  const pipeCount = spec.pipes.length;

  // Ak už dielec leží v inom poli, presunie sa.
  spec.slots.forEach((_, index) => {
    if (next[pipeCount + index] === trayIndex) {
      next[pipeCount + index] = -1;
      next[pipeCount + spec.slots.length + index] = 0;
    }
  });

  next[pipeCount + slotIndex] = trayIndex;
  next[pipeCount + spec.slots.length + slotIndex] = 0;
  return next;
}

export type FountainCell =
  | { type: "stone" }
  | { type: "pipe"; pipeIndex: number; kind: FountainTrayPieceKind; rotation: number }
  | { type: "slot"; slotIndex: number; kind: FountainTrayPieceKind | null; rotation: number };

const samePosition = (a: PipeCellPosition, row: number, col: number) =>
  a.row === row && a.col === col;

/** Čo leží v poli mriežky. */
export function getFountainCell(
  spec: FountainPipesSpec,
  values: number[],
  row: number,
  col: number
): FountainCell {
  const pipeIndex = spec.pipes.findIndex((pipe) => samePosition(pipe, row, col));

  if (pipeIndex !== -1) {
    return {
      type: "pipe",
      pipeIndex,
      kind: spec.pipes[pipeIndex].kind,
      rotation: values[pipeIndex] ?? 0,
    };
  }

  const slotIndex = spec.slots.findIndex((slot) => samePosition(slot, row, col));

  if (slotIndex !== -1) {
    const piece = getSlotPiece(spec, values, slotIndex);

    return {
      type: "slot",
      slotIndex,
      kind: piece === -1 ? null : spec.tray[piece],
      rotation: values[spec.pipes.length + spec.slots.length + slotIndex] ?? 0,
    };
  }

  return { type: "stone" };
}

const STEP: Record<PipeSide, [number, number]> = {
  0: [-1, 0],
  1: [0, 1],
  2: [1, 0],
  3: [0, -1],
};

/**
 * Kade tečie voda: od poľa nad bazénom (vteká zdola) po rúrach, kým sa cesta
 * nepreruší. Vráti polia s vodou v poradí a či voda vyteká hore z výtoku.
 */
export function getFountainFlow(spec: FountainPipesSpec, values: number[]) {
  const wet: PipeCellPosition[] = [];
  let row = spec.source.row;
  let col = spec.source.col;
  let entry: PipeSide = 2;

  for (let step = 0; step < spec.rows * spec.cols; step++) {
    if (row < 0 || row >= spec.rows || col < 0 || col >= spec.cols) {
      break;
    }

    const cell = getFountainCell(spec, values, row, col);

    if (cell.type === "stone" || !cell.kind) {
      break;
    }

    const openings = getPipeOpenings(cell.kind, cell.rotation);

    if (!openings.includes(entry) || wet.some((position) => samePosition(position, row, col))) {
      break;
    }

    wet.push({ row, col });
    const exit = openings.find((side) => side !== entry) as PipeSide;

    if (samePosition(spec.outlet, row, col) && exit === 0) {
      return { wet, reachesOutlet: true };
    }

    const [dRow, dCol] = STEP[exit];
    row += dRow;
    col += dCol;
    entry = ((exit + 2) % 4) as PipeSide;
  }

  return { wet, reachesOutlet: false };
}

/** Dotiekla voda až k výtoku? */
export function isFountainPipesSolved(spec: FountainPipesSpec, values: number[]) {
  return getFountainFlow(spec, values).reachesOutlet;
}
