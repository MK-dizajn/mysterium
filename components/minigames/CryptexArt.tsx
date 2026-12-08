/**
 * Kryptex (scéna 4, SVG 320 × 240) v štýle rytiny ako obraz posuvného puzzle
 * a výklenok scény 2: sépiový papier, tuš, šrafovanie, matná stará mosadz.
 * Ležiaci valec so 4 krúžkami číslic 0–9 a dvoma koncovkami s medailónom
 * otvorenej knihy s korunou (motív „Pečate vzdelanosti“, vlastná kresba,
 * nie znak mesta ani erb). Bez roku, mena a iných nápisov.
 *
 * Stavy: closed (zatvorený), opening (otvára sa – koncovky sa rozostupujú,
 * vysúva sa zvinutý pergamen), open (pergamen rozvinutý pred krúžkami, takže
 * nastavený rok nie je čitateľný), animated (celé otvorenie, pohyb v
 * app/globals.css: iba posuny, zmena mierky a priehľadnosť).
 */

const INK = "#3a2816";
const PAPER = "#efe3c6";
const STONE = "#e6d6b3";
const PARCHMENT = "#f3e6c4";

/** Stred a polomer valca. */
const CY = 112;
const R = 32;
const TOP = CY - R;
const BOTTOM = CY + R;
/** Krúžky: ľavý okraj prvého, šírka, medzera. */
const RING_X = 88;
const RING_W = 33;
const RING_GAP = 4;
const RING_COUNT = 4;
/** Valec je zmenšený okolo stredu, aby sa rozostúpené koncovky zmestili do rámu. */
const BODY_SCALE = 0.86;
/** Posun koncoviek pri otvorení (v súradniciach valca). */
const OPEN_LEFT_SHIFT = -10;
const OPEN_RIGHT_SHIFT = 26;

/** Rozmery kresby (viewBox). */
export const CRYPTEX_VIEW = { width: 320, height: 240 } as const;

/** Poloha krúžku v kresbe (súradnice viewBoxu) – pre ťah prstom v hre. */
export function getCryptexRingBox(index: number) {
  const scale = (value: number, center: number) => center + (value - center) * BODY_SCALE;
  const x = RING_X + index * (RING_W + RING_GAP);

  return {
    x: scale(x, 160),
    y: scale(TOP, CY),
    width: RING_W * BODY_SCALE,
    height: R * 2 * BODY_SCALE,
  };
}

export type CryptexFrame = "animated" | "closed" | "opening" | "open";

type CryptexArtProps = {
  idPrefix: string;
  digit: string;
  frame: CryptexFrame;
  /** Nastavené číslice na krúžkoch (0–9); začiatok 0 · 0 · 0 · 0. */
  values?: number[];
};

/** Vrúbkovanie hrany krúžku (drobné rysky). */
function knurl(x: number, y: number, width: number) {
  let path = "";

  for (let dx = 2; dx < width - 1; dx += 3) {
    path += `M${x + dx},${y} v3 `;
  }

  return path;
}

/** Medailón otvorenej knihy s korunou na koncovke. */
function BookMedallion({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r="13" fill={STONE} stroke={INK} strokeWidth="1.1" />
      <circle cx={cx} cy={cy} r="10.6" fill="none" stroke={INK} strokeWidth="0.45" />
      {/* Koruna: tri hroty s guličkami. */}
      <path
        d={`M${cx - 5.5},${cy - 3} L${cx - 5.5},${cy - 7} L${cx - 2.8},${cy - 4.6} L${cx},${cy - 8.2} L${cx + 2.8},${cy - 4.6} L${cx + 5.5},${cy - 7} L${cx + 5.5},${cy - 3} Z`}
        fill="#b8a06a"
        stroke={INK}
        strokeWidth="0.6"
      />
      <circle cx={cx} cy={cy - 8.9} r="0.9" fill={INK} />
      {/* Otvorená kniha. */}
      <path
        d={`M${cx},${cy - 1} C${cx - 3},${cy - 2.6} ${cx - 6},${cy - 2.4} ${cx - 8},${cy - 1.2} L${cx - 8},${cy + 6} C${cx - 6},${cy + 4.8} ${cx - 3},${cy + 5} ${cx},${cy + 6.6} C${cx + 3},${cy + 5} ${cx + 6},${cy + 4.8} ${cx + 8},${cy + 6} L${cx + 8},${cy - 1.2} C${cx + 6},${cy - 2.4} ${cx + 3},${cy - 2.6} ${cx},${cy - 1} Z`}
        fill={PARCHMENT}
        stroke={INK}
        strokeWidth="0.7"
      />
      <path d={`M${cx},${cy - 1} V${cy + 6.6}`} stroke={INK} strokeWidth="0.6" />
      <path
        d={`M${cx - 6.5},${cy + 0.8} h4.5 M${cx - 6.5},${cy + 2.6} h4.5 M${cx + 2},${cy + 0.8} h4.5 M${cx + 2},${cy + 2.6} h4.5`}
        stroke={INK}
        strokeWidth="0.4"
        strokeOpacity="0.7"
      />
    </g>
  );
}

/** Koncovka valca (ľavá alebo zrkadlovo pravá). */
function Cap({ side, url }: { side: "left" | "right"; url: (name: string) => string }) {
  const mirror = side === "right" ? "translate(320,0) scale(-1,1)" : undefined;

  return (
    <g transform={mirror}>
      {/* Telo koncovky so zaobleným koncom. */}
      <path
        d={`M38,${TOP} H80 V${BOTTOM} H38 C26,${BOTTOM} 22,${CY + 18} 22,${CY} C22,${CY - 18} 26,${TOP} 38,${TOP} Z`}
        fill={url("brass")}
        stroke={INK}
        strokeWidth="1.3"
      />
      <path
        d={`M38,${CY + 14} H80 V${BOTTOM} H38 C29,${BOTTOM} 25,${CY + 24} 23.5,${CY + 14} Z`}
        fill={url("shade")}
      />
      {/* Prstence a lesk. */}
      <path d={`M34,${TOP + 1} V${BOTTOM - 1} M74,${TOP} V${BOTTOM} M77,${TOP} V${BOTTOM}`} stroke={INK} strokeWidth="0.8" />
      <path d={`M40,${TOP + 6} H72`} stroke="#fff6dc" strokeOpacity="0.55" strokeWidth="1.4" strokeLinecap="round" />
      <path d={knurl(34, TOP, 40)} stroke={INK} strokeWidth="0.5" />
      <path d={knurl(34, BOTTOM - 3, 40)} stroke={INK} strokeWidth="0.5" />
      <BookMedallion cx={55} cy={CY} />
    </g>
  );
}

/** Jeden krúžok: aktuálna číslica v okienku, susedné nad a pod ňou stlačené (valec). */
function Ring({
  index,
  value,
  turn,
  url,
}: {
  index: number;
  value: number;
  /** none = číslica v okienku, half = pootočený o pol číslice, animated = pootočí sa pri otvorení. */
  turn: "none" | "half" | "animated";
  url: (name: string) => string;
}) {
  const x = RING_X + index * (RING_W + RING_GAP);
  const cx = x + RING_W / 2;
  const previous = (value + 9) % 10;
  const next = (value + 1) % 10;
  // Po otvorení sú krúžky pootočené o pol číslice – rok nie je čitateľný.
  const shift = turn === "half" ? -13 : 0;

  return (
    <g data-cryptex-ring={index} data-cryptex-value={turn === "half" ? undefined : value}>
      <rect x={x} y={TOP} width={RING_W} height={R * 2} rx="2" fill={STONE} stroke={INK} strokeWidth="1.1" />
      <g clipPath={url(`ring-${index}`)}>
        <g
          className={turn === "animated" ? "cryptex-ring-turn" : undefined}
          transform={turn === "animated" ? undefined : `translate(0,${shift})`}
        >
          <text x={cx} y={CY - 18} textAnchor="middle" fontSize="20" fontWeight="700" fontFamily="Georgia, serif" fill={INK} opacity="0.4" transform={`translate(0,${CY - 18}) scale(1,0.55) translate(0,${-(CY - 18)})`}>
            {previous}
          </text>
          <text x={cx} y={CY + 8} textAnchor="middle" fontSize="22" fontWeight="700" fontFamily="Georgia, serif" fill={INK}>
            {value}
          </text>
          <text x={cx} y={CY + 36} textAnchor="middle" fontSize="20" fontWeight="700" fontFamily="Georgia, serif" fill={INK} opacity="0.4" transform={`translate(0,${CY + 36}) scale(1,0.55) translate(0,${-(CY + 36)})`}>
            {next}
          </text>
          {turn !== "none" && (
            <text className={turn === "animated" ? "cryptex-ring-next" : undefined} x={cx} y={CY + 34} textAnchor="middle" fontSize="22" fontWeight="700" fontFamily="Georgia, serif" fill={INK}>
              {next}
            </text>
          )}
        </g>
        {/* Valcové tieňovanie krúžku: lesk hore, šrafy dole. */}
        <rect x={x} y={TOP} width={RING_W} height="9" fill="#fff6dc" opacity="0.35" />
        <rect x={x} y={BOTTOM - 16} width={RING_W} height="16" fill={url("shade")} />
      </g>
      <path d={knurl(x, TOP, RING_W)} stroke={INK} strokeWidth="0.5" />
      <path d={knurl(x, BOTTOM - 3, RING_W)} stroke={INK} strokeWidth="0.5" />
    </g>
  );
}

export function CryptexArt({ idPrefix, digit, frame, values = [0, 0, 0, 0] }: CryptexArtProps) {
  const id = (name: string) => `${idPrefix}-${name}`;
  const url = (name: string) => `url(#${id(name)})`;
  const isOpening = frame === "opening";
  const isAnimated = frame === "animated";
  // „animated“ kreslí koncový (otvorený) stav; pohyb k nemu riadi CSS.
  const isOpen = frame === "open" || isAnimated;
  const hasOpenParts = isOpening || isOpen;
  const leftShift = isOpen ? OPEN_LEFT_SHIFT : isOpening ? -6 : 0;
  const rightShift = isOpen ? OPEN_RIGHT_SHIFT : isOpening ? 22 : 0;
  const ringsEnd = RING_X + RING_COUNT * (RING_W + RING_GAP) - RING_GAP;
  const ringTurn = isAnimated ? "animated" : frame === "open" ? "half" : "none";
  const capTransform = (shift: number) => (isAnimated ? undefined : `translate(${shift},0)`);

  return (
    <svg
      viewBox="0 0 320 240"
      className={`cryptex cryptex--${frame} block h-auto w-full max-w-[300px]`}
      aria-hidden="true"
    >
      <defs>
        <pattern id={id("shade")} patternUnits="userSpaceOnUse" width="3.2" height="3.2" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="3.2" stroke={INK} strokeWidth="0.65" strokeOpacity="0.5" />
        </pattern>
        <pattern id={id("dark")} patternUnits="userSpaceOnUse" width="3" height="3">
          <path d="M0,0 L3,3 M3,0 L0,3" stroke={INK} strokeWidth="0.85" />
        </pattern>
        <radialGradient id={id("vignette")} cx="50%" cy="48%" r="72%">
          <stop offset="0.6" stopColor="#7a5a2c" stopOpacity="0" />
          <stop offset="1" stopColor="#7a5a2c" stopOpacity="0.35" />
        </radialGradient>
        {/* Matná stará mosadz koncoviek (tlmené tóny, nie jasne žltá). */}
        <linearGradient id={id("brass")} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#c9b483" />
          <stop offset="0.45" stopColor="#a68e5a" />
          <stop offset="1" stopColor="#6e5b34" />
        </linearGradient>
        <radialGradient id={id("glow")} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#ffcf73" stopOpacity="0.75" />
          <stop offset="0.55" stopColor="#e9982f" stopOpacity="0.22" />
          <stop offset="1" stopColor="#e9982f" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id("roll")} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#d9c49a" />
          <stop offset="0.5" stopColor={PARCHMENT} />
          <stop offset="1" stopColor="#bfa77a" />
        </linearGradient>
        {Array.from({ length: RING_COUNT }, (_, index) => (
          <clipPath key={index} id={id(`ring-${index}`)}>
            <rect x={RING_X + index * (RING_W + RING_GAP)} y={TOP} width={RING_W} height={R * 2} rx="2" />
          </clipPath>
        ))}
        {/* Zvinutý pergamen je vidieť až za krúžkami (vychádza zo štrbiny). */}
        <clipPath id={id("roll-clip")}>
          <rect x={ringsEnd} y="0" width="200" height="240" />
        </clipPath>
      </defs>

      {/* Papier a tieň pod valcom. */}
      <rect width="320" height="240" fill={PAPER} />
      <ellipse cx="160" cy="160" rx="118" ry="6" fill={INK} opacity="0.18" />
      <path d="M36,160 H284" stroke={INK} strokeWidth="0.5" strokeOpacity="0.35" strokeDasharray="2 3" />

      {/* Svetlo z otvoreného valca. */}
      {hasOpenParts && (
        <ellipse data-compartment-glow className="cryptex-glow" cx={isOpen ? 168 : 250} cy={isOpen ? 112 : 100} rx={isOpen ? 120 : 70} ry={isOpen ? 92 : 56} fill={url("glow")} />
      )}

      {/* Celý valec je o niečo menší, aby sa rozostúpené koncovky zmestili do rámu. */}
      <g transform={`translate(160,${CY}) scale(${BODY_SCALE}) translate(-160,${-CY})`}>
      {/* Vnútorná rúrka, ktorá sa ukáže, keď sa pravá koncovka odsunie. */}
      {hasOpenParts && (
        <g className="cryptex-tube">
          <rect x={ringsEnd} y={CY - 20} width={rightShift + 8} height="40" fill="#4a3620" />
          <rect x={ringsEnd} y={CY - 20} width={rightShift + 8} height="40" fill={url("dark")} />
          <path d={`M${ringsEnd},${CY - 20} h${rightShift + 8} M${ringsEnd},${CY + 20} h${rightShift + 8}`} stroke={INK} strokeWidth="0.9" />
        </g>
      )}

      {/* Krúžky s číslicami. */}
      <g className="cryptex-rings">
        {/* Kovová os medzi krúžkami. */}
        <rect x={RING_X - 6} y={CY - 26} width={ringsEnd - RING_X + 12} height="52" fill="#8a7546" stroke={INK} strokeWidth="0.8" />
        {Array.from({ length: RING_COUNT }, (_, index) => (
          <Ring key={index} index={index} value={values[index] ?? 0} turn={ringTurn} url={url} />
        ))}
        {/* Čítacie okienko: tenké rysky a šípky po stranách. */}
        <path d={`M${RING_X - 4},${CY - 12} H${ringsEnd + 4} M${RING_X - 4},${CY + 14} H${ringsEnd + 4}`} stroke={INK} strokeWidth="0.55" strokeOpacity="0.7" />
        <path d={`M${RING_X - 6},${CY + 1} l-5,-4 v8 Z M${ringsEnd + 6},${CY + 1} l5,-4 v8 Z`} fill={INK} />
      </g>

      {/* Zvinutý pergamen vysúvajúci sa šikmo zo štrbiny medzi krúžkami a koncovkou. */}
      {(isOpening || isAnimated) && (
        <g clipPath={url("roll-clip")}>
          <g transform={`translate(${ringsEnd + 4},${CY + 6}) rotate(-38)`}>
            <g className="cryptex-roll">
              <rect x="0" y="-9" width="84" height="18" rx="9" fill={url("roll")} stroke={INK} strokeWidth="1" />
              <ellipse cx="84" cy="0" rx="4" ry="9" fill={PARCHMENT} stroke={INK} strokeWidth="0.9" />
              <path d="M81,0 a3,5.4 0 1 0 6,0" fill="none" stroke={INK} strokeWidth="0.6" />
              <path d="M8,4.5 H74" stroke={INK} strokeWidth="0.45" strokeOpacity="0.5" />
              <path d="M12,-5 H66" stroke="#fff6dc" strokeOpacity="0.7" strokeWidth="1.1" />
            </g>
          </g>
        </g>
      )}

      {/* Koncovky (pri otvorení sa rozostúpia). */}
      <g data-compartment-lid className="cryptex-cap cryptex-cap-left" transform={capTransform(leftShift)}>
        <Cap side="left" url={url} />
      </g>
      <g data-compartment-lid className="cryptex-cap cryptex-cap-right" transform={capTransform(rightShift)}>
        <Cap side="right" url={url} />
      </g>

      </g>

      {/* Rozvinutý pergamen pred krúžkami s jedinou napísanou číslicou. */}
      {isOpen && (
        <g data-compartment-contents="digit" className="cryptex-parchment">
          <path
            d="M96,58 C130,54 190,62 232,56 L236,168 C200,172 140,164 100,170 Z"
            fill={PARCHMENT}
            stroke={INK}
            strokeWidth="1.1"
          />
          <path d="M96,58 C130,54 190,62 232,56 L233,72 C196,78 132,70 97,74 Z" fill={url("shade")} opacity="0.45" />
          {/* Zvinuté okraje hore a dole. */}
          <rect x="90" y="48" width="150" height="14" rx="7" fill={url("roll")} stroke={INK} strokeWidth="1" />
          <rect x="94" y="163" width="146" height="13" rx="6.5" fill={url("roll")} stroke={INK} strokeWidth="1" />
          {/* Ozdobné ťahy pera (bez písmen) a číslica. */}
          <path d="M124,90 c10,-6 22,6 34,0 c10,-5 20,4 30,0 M126,146 c14,6 28,-6 42,0 c12,5 22,-4 32,0" fill="none" stroke={INK} strokeWidth="0.8" strokeOpacity="0.6" />
          <circle className="cryptex-digit-glow" cx="166" cy="120" r="26" fill={url("glow")} />
          <text data-engraved-digit className="cryptex-digit" x="166" y="136" textAnchor="middle" fontSize="46" fontWeight="700" fontStyle="italic" fontFamily="Georgia, serif" fill="#2a1d0c">
            {digit}
          </text>
        </g>
      )}

      {/* Starnutie papiera a dvojitý rám rytiny. */}
      <rect width="320" height="240" fill={url("vignette")} pointerEvents="none" />
      <rect x="3" y="3" width="314" height="234" fill="none" stroke={INK} strokeWidth="1.6" />
      <rect x="6.5" y="6.5" width="307" height="227" fill="none" stroke={INK} strokeWidth="0.6" />
    </svg>
  );
}
