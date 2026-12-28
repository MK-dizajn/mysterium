/**
 * Symbol „Pixelový znak mosta“ pre Zápisník symbolov (kapitola II, Starý most):
 * zelená kosoštvorcová oceľová doska s pixelovým znakom. Kresba podľa
 * docs/nahlady/znak-mosta.svg (vyrobil Claude (Anthropic) pre Mysterium, bez
 * C2PA); políčka znaku sú rovnaké ako riešenie mini hry (test kap2s7).
 */

/** Pixelový znak po riadkoch („#“ = políčko znaku). */
export const PIXEL_SIGN_PATTERN = [
  "#...#.#",
  "#######",
  ".......",
  "#.#.#.#",
  ".......",
  "#.#.#.#",
];

/** Kresba v štvorci 240 × 240 (ako v pôvodnom SVG). */
export const PIXEL_SIGN_VIEW = 240;
/** Ľavý horný roh mriežky znaku a veľkosť políčka. */
export const PIXEL_SIGN_GRID = { x: 64, y: 72, cell: 16 };

/** Políčka znaku (stĺpec, riadok) v poradí čítania. */
export function getPixelSignCells() {
  return PIXEL_SIGN_PATTERN.flatMap((row, rowIndex) =>
    Array.from(row).flatMap((cell, col) => (cell === "#" ? [{ col, row: rowIndex }] : []))
  );
}

/** Kosoštvorcová oceľová doska (bez znaku), súradnice 0 až 240. */
export function PixelSignPlate() {
  return (
    <>
      <path d="M120 12 L228 120 L120 228 L12 120 Z" fill="#2f7d46" stroke="#1f5a31" strokeWidth="6" strokeLinejoin="round" />
      <path d="M120 30 L210 120 L120 210 L30 120 Z" fill="none" stroke="#4a9a61" strokeWidth="2" strokeLinejoin="round" />
    </>
  );
}

/** Políčka znaku (tmavé ako v pôvodnej kresbe, alebo vlastnou farbou). */
export function PixelSignCells({ color = "#14201a" }: { color?: string }) {
  return (
    <>
      {getPixelSignCells().map(({ col, row }) => (
        <rect
          key={`${col}-${row}`}
          x={PIXEL_SIGN_GRID.x + col * PIXEL_SIGN_GRID.cell}
          y={PIXEL_SIGN_GRID.y + row * PIXEL_SIGN_GRID.cell}
          width={PIXEL_SIGN_GRID.cell}
          height={PIXEL_SIGN_GRID.cell}
          fill={color}
        />
      ))}
    </>
  );
}

/** Symbol do Zápisníka symbolov a karty v Histórii. Pre čítačku skrytý. */
export function PixelSignArt({ className = "" }: { className?: string }) {
  return (
    <svg
      data-symbol-art="pixelSign"
      viewBox={`0 0 ${PIXEL_SIGN_VIEW} ${PIXEL_SIGN_VIEW}`}
      className={className}
      aria-hidden="true"
    >
      <PixelSignPlate />
      <PixelSignCells />
    </svg>
  );
}
