/**
 * Tajný atrament (scéna 5, Kus mapy: námestie). Hráč obráti mapu a ťahá sviečku
 * po zadnej strane. Papier je rozdelený na mriežku; kde plameň prejde, bunka sa
 * zohreje (1 = prvé teplo, 2 = dlhšie teplo, atrament tmavší). Atrament má tri
 * vrstvy v poradí: čiara (pátračova trasa) → vzor (veterná ružica) → stred ružice.
 *
 * Stav (ukladá sa ako hodnoty mini hry): na prvom mieste 0/1 = mapa obrátená,
 * za ním zohriate bunky ako index × 4 + teplo (1 až 2), zoradené.
 */

/** Rozmery zadnej strany mapy (rovnaké ako kresba, 400 × 300). */
export const SECRET_INK_WIDTH = 400;
export const SECRET_INK_HEIGHT = 300;

/** Mriežka tepla: 20 × 15 buniek po 20 jednotkách. */
export const SECRET_INK_CELL = 20;
export const SECRET_INK_COLS = SECRET_INK_WIDTH / SECRET_INK_CELL;
export const SECRET_INK_ROWS = SECRET_INK_HEIGHT / SECRET_INK_CELL;
const CELL_COUNT = SECRET_INK_COLS * SECRET_INK_ROWS;

/**
 * Polomer tepla plameňa (jednotky kresby). Zvýšený o 20 % (26 → 31, 9. 12. 2026),
 * aby sa atrament pri pomalšom ťahaní ukazoval spoľahlivo.
 */
export const SECRET_INK_HEAT_RADIUS = 31;
const MAX_HEAT = 2;

/** Stred veternej ružice (pravá dolná štvrtina), polomer ružice a jej stredu. */
export const SECRET_INK_ROSE = { x: 286, y: 196, r: 64 };
export const SECRET_INK_CENTER_R = 19;

type Point = [number, number];

/** Pátračova trasa: začiatok a kubické úseky [riadiaci 1, riadiaci 2, koniec]. */
export const SECRET_INK_TRAIL_START: Point = [22, 92];
export const SECRET_INK_TRAIL_SEGMENTS: [Point, Point, Point][] = [
  [[62, 70], [96, 120], [128, 104]],
  [[160, 88], [176, 58], [204, 96]],
  [[232, 134], [214, 176], [170, 198]],
  [[126, 220], [150, 262], [204, 260]],
  [[258, 258], [236, 222], [226, 196]],
];

/** Cesta trasy pre SVG (rovnaký tvar ako v schválenom náhľade). */
export function getSecretInkTrailPath() {
  const [sx, sy] = SECRET_INK_TRAIL_START;
  return `M${sx} ${sy} ` + SECRET_INK_TRAIL_SEGMENTS
    .map(([a, b, c]) => `C ${a[0]} ${a[1]}, ${b[0]} ${b[1]}, ${c[0]} ${c[1]}`)
    .join(" ");
}

/** Body trasy (na výpočet buniek, cez ktoré čiara ide). */
function sampleTrail(stepsPerSegment = 60): Point[] {
  const points: Point[] = [];
  let start = SECRET_INK_TRAIL_START;

  for (const [a, b, c] of SECRET_INK_TRAIL_SEGMENTS) {
    for (let k = 0; k <= stepsPerSegment; k++) {
      const t = k / stepsPerSegment;
      const u = 1 - t;
      points.push([
        u * u * u * start[0] + 3 * u * u * t * a[0] + 3 * u * t * t * b[0] + t * t * t * c[0],
        u * u * u * start[1] + 3 * u * u * t * a[1] + 3 * u * t * t * b[1] + t * t * t * c[1],
      ]);
    }
    start = c;
  }

  return points;
}

function cellOf(x: number, y: number) {
  const col = Math.min(SECRET_INK_COLS - 1, Math.max(0, Math.floor(x / SECRET_INK_CELL)));
  const row = Math.min(SECRET_INK_ROWS - 1, Math.max(0, Math.floor(y / SECRET_INK_CELL)));
  return row * SECRET_INK_COLS + col;
}

export function getSecretInkCellCenter(index: number): Point {
  const col = index % SECRET_INK_COLS;
  const row = Math.floor(index / SECRET_INK_COLS);
  return [(col + 0.5) * SECRET_INK_CELL, (row + 0.5) * SECRET_INK_CELL];
}

function cellsWithin(cx: number, cy: number, radius: number) {
  const cells: number[] = [];
  for (let index = 0; index < CELL_COUNT; index++) {
    const [x, y] = getSecretInkCellCenter(index);
    if (Math.hypot(x - cx, y - cy) <= radius) {
      cells.push(index);
    }
  }
  return cells;
}

const { x: RX, y: RY, r: RR } = SECRET_INK_ROSE;
/**
 * Stred: iba bunka priamo v strede ružice. Hráč ju musí zohriať zámerne;
 * krúženie po ružici (aj tesne pri strede) ju nezohreje.
 */
const CENTER_CELLS = cellsWithin(RX, RY, 12);
/** Bunky vrstiev: čiara (bez ružice), vzor (ružica bez stredu), stred. */
export const SECRET_INK_LAYER_CELLS = {
  trail: [...new Set(sampleTrail().map(([x, y]) => cellOf(x, y)))]
    .filter((index) => {
      const [x, y] = getSecretInkCellCenter(index);
      return Math.hypot(x - RX, y - RY) > RR;
    }),
  rose: cellsWithin(RX, RY, RR).filter((index) => !CENTER_CELLS.includes(index)),
  center: CENTER_CELLS,
};

/** Koľko z vrstvy musí byť zohriate, aby sa počítala za objavenú. */
export const SECRET_INK_THRESHOLDS = { trail: 0.85, rose: 0.8, center: 1 };

export type SecretInkStage = 0 | 1 | 2 | 3;

/** Začiatok: mapa líce hore, nič zohriate. */
export function createSecretInkState(): number[] {
  return [0];
}

export function isSecretInkFlipped(state: number[]) {
  return state[0] === 1;
}

export function flipSecretInk(state: number[]): number[] {
  return [1, ...state.slice(1)];
}

/** Teplo buniek: mapa index → 1 alebo 2. */
export function getSecretInkHeat(state: number[]) {
  const heat = new Map<number, number>();
  for (const value of state.slice(1)) {
    heat.set(Math.floor(value / 4), value % 4);
  }
  return heat;
}

function encode(flipped: boolean, heat: Map<number, number>) {
  return [
    flipped ? 1 : 0,
    ...[...heat.entries()].sort((a, b) => a[0] - b[0]).map(([index, level]) => index * 4 + level),
  ];
}

/**
 * Zohreje papier okolo plameňa (x, y v jednotkách kresby). Bunky, ktoré
 * plameň práve nezohrieval (previous), dostanú o stupeň viac tepla – dlhšie
 * pohybovanie na jednom mieste atrament neprepáli, iba raz stmavne.
 */
export function heatSecretInk(
  state: number[],
  x: number,
  y: number,
  previous: ReadonlySet<number> = new Set()
): { state: number[]; under: Set<number> } {
  if (!isSecretInkFlipped(state)) {
    return { state, under: new Set() };
  }

  const heat = getSecretInkHeat(state);
  const under = new Set(cellsWithin(x, y, SECRET_INK_HEAT_RADIUS + SECRET_INK_CELL / 2));
  let changed = false;

  for (const index of under) {
    if (previous.has(index)) {
      continue;
    }
    const level = heat.get(index) ?? 0;
    if (level < MAX_HEAT) {
      heat.set(index, level + 1);
      changed = true;
    }
  }

  return { state: changed ? encode(true, heat) : state, under };
}

/** Podiel zohriatych buniek vrstvy (0 až 1). */
export function getSecretInkLayerProgress(state: number[], layer: keyof typeof SECRET_INK_LAYER_CELLS) {
  const heat = getSecretInkHeat(state);
  const cells = SECRET_INK_LAYER_CELLS[layer];
  return cells.filter((index) => heat.has(index)).length / cells.length;
}

/**
 * Doteraz objavené vrstvy v poradí: 0 nič, 1 čiara, 2 aj vzor, 3 aj stred
 * (hotovo). Vzor sa ráta až po čiare a stred až po vzore.
 */
export function getSecretInkStage(state: number[]): SecretInkStage {
  if (getSecretInkLayerProgress(state, "trail") < SECRET_INK_THRESHOLDS.trail) {
    return 0;
  }
  if (getSecretInkLayerProgress(state, "rose") < SECRET_INK_THRESHOLDS.rose) {
    return 1;
  }
  if (getSecretInkLayerProgress(state, "center") < SECRET_INK_THRESHOLDS.center) {
    return 2;
  }
  return 3;
}

export function isSecretInkSolved(state: number[]) {
  return getSecretInkStage(state) === 3;
}

/** Platný uložený stav (po F5); poškodený sa nahradí novým začiatkom. */
export function isValidSecretInkState(state: unknown): state is number[] {
  if (!Array.isArray(state) || state.length < 1 || (state[0] !== 0 && state[0] !== 1)) {
    return false;
  }

  const seen = new Set<number>();
  for (const value of state.slice(1)) {
    if (!Number.isInteger(value) || value < 0) {
      return false;
    }
    const index = Math.floor(value / 4);
    const level = value % 4;
    if (index >= CELL_COUNT || level < 1 || level > MAX_HEAT || seen.has(index)) {
      return false;
    }
    seen.add(index);
  }

  return state[0] === 1 || state.length === 1;
}
