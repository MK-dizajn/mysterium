/**
 * Lekárnické váhy (scéna 3, SVG 320 × 250) v štýle rytiny ako kryptex
 * a výklenok scény 2: sépiový papier, tuš, šrafovanie, matná stará mosadz.
 * Stojan na drevenom podstavci, ramienko s jazýčkom, dve misky na retiazkach.
 * Na ľavej miske vrecúško s látkou (na štítku iba hmotnosť), na pravej
 * mosadzné závažia s vyrytou hodnotou. Na podstavci vlastný znak (M a kompas),
 * nie znak mesta. Žiadne údaje z úlohy scény.
 *
 * Misky ostávajú zvislé, iba sa posúvajú s koncami ramienka. Po vyriešení
 * (revealed) je ramienko vodorovne, misky prázdne a pravá miska je nadvihnutá
 * a naklonená k hráčovi: na jej dne je vyrytá číslica.
 */

const INK = "#3a2816";
const PAPER = "#efe3c6";
const LINEN = "#e3d2a8";

/** Os ramienka a jeho polovičná dĺžka. */
const PIVOT_X = 160;
const PIVOT_Y = 64;
const ARM = 100;
/** Dĺžka retiazok od konca ramienka po okraj misky. */
const CHAIN = 78;
const PAN_RX = 38;
/** Najväčší náklon ramienka (stupne). */
const MAX_TILT = 14;

export const SCALES_VIEW = { width: 320, height: 250 } as const;

/**
 * Náklon ramienka v stupňoch: kladný = pravá miska klesá.
 * Malý rozdiel je stále viditeľný (aspoň 5°), veľký sa zastaví na 14°.
 */
export function getScalesTilt(leftMass: number, rightMass: number) {
  const difference = rightMass - leftMass;

  if (difference === 0) {
    return 0;
  }

  return Math.sign(difference) * Math.min(MAX_TILT, 4 + Math.abs(difference) * 1.5);
}

/** Koniec ramienka po náklone (súradnice kresby). */
function getArmEnd(side: "left" | "right", tilt: number) {
  const radians = (tilt * Math.PI) / 180;
  const direction = side === "left" ? -1 : 1;

  return {
    x: PIVOT_X + direction * ARM * Math.cos(radians),
    y: PIVOT_Y + direction * ARM * Math.sin(radians),
  };
}

/** Stred otáčania ramienka (stred čapu) – pre animáciu kývania v hre. */
export const SCALES_PIVOT = { x: PIVOT_X, y: PIVOT_Y } as const;

/** Posun misky oproti vodorovnej polohe: miska ide s koncom ramienka, ostáva zvislá. */
export function getScalesPanOffset(side: "left" | "right", tilt: number) {
  const end = getArmEnd(side, tilt);
  const level = getArmEnd(side, 0);

  return { x: end.x - level.x, y: end.y - level.y };
}

/** CSS transformácie ramienka a misiek pri danom náklone (rovnaké pre kresbu aj animáciu). */
export function getScalesTransforms(tilt: number) {
  const left = getScalesPanOffset("left", tilt);
  const right = getScalesPanOffset("right", tilt);

  return {
    arm: `rotate(${tilt}deg)`,
    left: `translate(${left.x}px, ${left.y}px)`,
    right: `translate(${right.x}px, ${right.y}px)`,
  };
}

/** Rozmery závažia podľa hodnoty (ťažšie je väčšie). */
export function getWeightSize(value: number) {
  return { width: 11 + value, height: 14 + value };
}

type Url = (name: string) => string;

/** Mosadzné závažie s gombíkom a vyrytou hodnotou; (x, base) = stred spodku. */
export function ScalesWeight({ x, base, value, url }: { x: number; base: number; value: number; url: Url }) {
  const { width, height } = getWeightSize(value);
  const left = x - width / 2;
  const top = base - height;
  const knobWidth = Math.max(5, width * 0.38);

  return (
    <g data-weight={value}>
      {/* Gombík na vrchu. */}
      <rect x={x - knobWidth / 2} y={top - 5} width={knobWidth} height="6" rx="1.5" fill={url("brass")} stroke={INK} strokeWidth="0.7" />
      <circle cx={x} cy={top - 6.5} r={knobWidth * 0.32} fill={url("brass")} stroke={INK} strokeWidth="0.6" />
      {/* Telo valca. */}
      <path
        d={`M${left},${top + 2} V${base - 2} Q${left},${base} ${left + 3},${base} H${left + width - 3} Q${left + width},${base} ${left + width},${base - 2} V${top + 2} Z`}
        fill={url("brass")}
        stroke={INK}
        strokeWidth="0.9"
      />
      <ellipse cx={x} cy={top + 2} rx={width / 2} ry="2.2" fill="#d6c394" stroke={INK} strokeWidth="0.8" />
      <rect x={left + width * 0.62} y={top + 4} width={width * 0.38 - 1} height={height - 6} fill={url("shade")} />
      <path d={`M${left + 2.2},${top + 5} V${base - 3}`} stroke="#fff6dc" strokeOpacity="0.6" strokeWidth="1.1" strokeLinecap="round" />
      {/* Vyrytá hodnota. */}
      <text
        x={x - 0.5}
        y={base - height * 0.28}
        textAnchor="middle"
        fontSize={value >= 10 ? 8 : 9}
        fontWeight="700"
        fontFamily="Georgia, serif"
        fill="#2a1d0c"
      >
        {value}
      </text>
    </g>
  );
}

/** Ľanové vrecúško s látkou a štítkom s hmotnosťou; (x, base) = stred spodku. */
function Sack({ x, base, mass, url }: { x: number; base: number; mass: number; url: Url }) {
  return (
    <g data-sack-mass={mass}>
      <path
        d={`M${x - 22},${base - 2} C${x - 26},${base - 22} ${x - 14},${base - 30} ${x - 6},${base - 33} L${x - 7},${base - 38} C${x - 9},${base - 44} ${x - 2},${base - 41} ${x},${base - 45} C${x + 3},${base - 41} ${x + 10},${base - 44} ${x + 7},${base - 38} L${x + 6},${base - 33} C${x + 14},${base - 30} ${x + 26},${base - 22} ${x + 22},${base - 2} Q${x},${base + 2} ${x - 22},${base - 2} Z`}
        fill={LINEN}
        stroke={INK}
        strokeWidth="1"
      />
      <path d={`M${x + 4},${base - 30} C${x + 16},${base - 24} ${x + 20},${base - 14} ${x + 19},${base - 3} Q${x + 8},${base} ${x},${base}`} fill={url("shade")} />
      {/* Šnúrka na hrdle a záhyby. */}
      <path d={`M${x - 7},${base - 35} Q${x},${base - 32} ${x + 7},${base - 35}`} fill="none" stroke={INK} strokeWidth="1.3" />
      <path d={`M${x - 12},${base - 26} q3,8 2,16 M${x + 2},${base - 28} q-2,9 1,20`} fill="none" stroke={INK} strokeWidth="0.5" strokeOpacity="0.6" />
      {/* Štítok na šnúrke s hmotnosťou (bez názvu – ten je v texte hry). */}
      <path d={`M${x + 6},${base - 34} L${x + 15},${base - 25}`} stroke={INK} strokeWidth="0.6" />
      <g transform={`rotate(-8 ${x + 20} ${base - 18})`}>
        <path
          d={`M${x + 10},${base - 25} H${x + 30} V${base - 11} H${x + 10} L${x + 7},${base - 18} Z`}
          fill="#f6ecd2"
          stroke={INK}
          strokeWidth="0.8"
        />
        <circle cx={x + 11.5} cy={base - 18} r="1" fill={INK} />
        <text x={x + 21} y={base - 14} textAnchor="middle" fontSize="10" fontWeight="700" fontStyle="italic" fontFamily="Georgia, serif" fill="#2a1d0c">
          {mass}
        </text>
      </g>
    </g>
  );
}

/** Retiazka z drobných článkov. */
function Chain({ x1, y1, x2, y2 }: { x1: number; y1: number; x2: number; y2: number }) {
  return (
    <g>
      <path d={`M${x1},${y1} L${x2},${y2}`} stroke={INK} strokeWidth="1.5" strokeDasharray="2.4 1.3" />
      <path d={`M${x1},${y1} L${x2},${y2}`} stroke="#c9b483" strokeWidth="0.5" strokeDasharray="1.2 2.5" />
    </g>
  );
}

/** Miska z boku (visí) s obsahom; (x, y) = háčik na konci ramienka. */
function HangingPan({ x, y, url, children }: { x: number; y: number; url: Url; children?: React.ReactNode }) {
  const rim = y + CHAIN;

  return (
    <g>
      <Chain x1={x} y1={y + 2} x2={x - PAN_RX + 3} y2={rim} />
      <Chain x1={x} y1={y + 2} x2={x + PAN_RX - 3} y2={rim} />
      <circle cx={x} cy={y} r="2.8" fill="none" stroke={INK} strokeWidth="1.2" />
      {/* Vnútro misky (zadný okraj). */}
      <ellipse cx={x} cy={rim} rx={PAN_RX} ry="6" fill="#6e5b34" stroke={INK} strokeWidth="0.9" />
      <ellipse cx={x} cy={rim + 1} rx={PAN_RX - 4} ry="4" fill={url("dark")} opacity="0.5" />
      {children}
      {/* Predná stena misky prekryje spodok obsahu. */}
      <path
        d={`M${x - PAN_RX},${rim} Q${x - PAN_RX + 4},${rim + 20} ${x},${rim + 21} Q${x + PAN_RX - 4},${rim + 20} ${x + PAN_RX},${rim} Q${x},${rim + 8} ${x - PAN_RX},${rim} Z`}
        fill={url("brass")}
        stroke={INK}
        strokeWidth="1.1"
      />
      <path d={`M${x + 6},${rim + 6} Q${x + PAN_RX - 8},${rim + 6} ${x + PAN_RX - 3},${rim + 2} Q${x + PAN_RX - 6},${rim + 16} ${x + 4},${rim + 19} Z`} fill={url("shade")} />
      <path d={`M${x - PAN_RX + 7},${rim + 6} Q${x - 18},${rim + 13} ${x - 4},${rim + 14}`} fill="none" stroke="#fff6dc" strokeOpacity="0.55" strokeWidth="1.2" strokeLinecap="round" />
    </g>
  );
}

/** Pravá miska po vyriešení: nadvihnutá a naklonená k hráčovi, na dne číslica. */
function RevealedPan({ x, y, digit, url }: { x: number; y: number; digit: string; url: Url }) {
  const rim = y + CHAIN - 12;

  return (
    <g data-compartment-contents="digit">
      <Chain x1={x} y1={y + 2} x2={x - PAN_RX + 2} y2={rim - 4} />
      <Chain x1={x} y1={y + 2} x2={x + PAN_RX - 2} y2={rim - 4} />
      <circle cx={x} cy={y} r="2.8" fill="none" stroke={INK} strokeWidth="1.2" />
      <ellipse className="scales-digit-glow" cx={x} cy={rim + 6} rx="58" ry="40" fill={url("glow")} />
      {/* Miska zhora: okraj a dno. */}
      <ellipse cx={x} cy={rim + 6} rx={PAN_RX + 2} ry="24" fill={url("brass")} stroke={INK} strokeWidth="1.2" />
      <ellipse cx={x} cy={rim + 7} rx={PAN_RX - 4} ry="19" fill="#8a7546" stroke={INK} strokeWidth="0.7" />
      <path d={`M${x - PAN_RX + 6},${rim + 2} Q${x},${rim - 14} ${x + PAN_RX - 6},${rim + 2} Q${x},${rim - 6} ${x - PAN_RX + 6},${rim + 2} Z`} fill={url("shade")} />
      <ellipse cx={x} cy={rim + 9} rx="20" ry="11" fill="none" stroke={INK} strokeWidth="0.5" strokeOpacity="0.7" />
      <path d={`M${x + 12},${rim + 23} Q${x + 28},${rim + 20} ${x + 36},${rim + 10}`} fill="none" stroke="#fff6dc" strokeOpacity="0.6" strokeWidth="1.3" strokeLinecap="round" />
      {/* Vyrytá číslica (sploštená ako na naklonenom dne). */}
      <g transform={`translate(${x},${rim + 9}) scale(1,0.72)`}>
        <text data-engraved-digit className="scales-digit" x="0" y="10" textAnchor="middle" fontSize="30" fontWeight="700" fontStyle="italic" fontFamily="Georgia, serif" fill="#2a1d0c">
          {digit}
        </text>
      </g>
    </g>
  );
}

/** Vlastný znak hry na podstavci: kompas s písmenom M. */
function Emblem({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r="8.5" fill="#d6c394" stroke={INK} strokeWidth="0.9" />
      <path d={`M${cx},${cy - 7} L${cx + 1.6},${cy - 1.6} L${cx + 7},${cy} L${cx + 1.6},${cy + 1.6} L${cx},${cy + 7} L${cx - 1.6},${cy + 1.6} L${cx - 7},${cy} L${cx - 1.6},${cy - 1.6} Z`} fill="none" stroke={INK} strokeWidth="0.45" strokeOpacity="0.8" />
      <text x={cx} y={cy + 3.2} textAnchor="middle" fontSize="8.5" fontWeight="700" fontFamily="Georgia, serif" fill="#2a1d0c">
        M
      </text>
    </g>
  );
}

type ScalesArtProps = {
  idPrefix: string;
  /** Číslica predmetu (ukáže sa iba po vyriešení). */
  digit: string;
  /** Hmotnosť látky na ľavej miske; null = prázdna miska. */
  sackMass: number | null;
  /** Závažia na pravej miske v poradí položenia. */
  weights: number[];
  /** Po vyriešení: misky prázdne, ramienko vodorovne, číslica na dne pravej misky. */
  revealed?: boolean;
  /** Odhalenie s animáciou (miska sa nadvihne, číslica sa rozžiari); inak pokojný obrázok. */
  animated?: boolean;
};

export function ScalesArt({ idPrefix, digit, sackMass, weights, revealed = false, animated = false }: ScalesArtProps) {
  const id = (name: string) => `${idPrefix}-${name}`;
  const url = (name: string) => `url(#${id(name)})`;
  const rightMass = weights.reduce((sum, value) => sum + value, 0);
  const tilt = revealed ? 0 : getScalesTilt(sackMass ?? 0, rightMass);
  // Misky sa kreslia vo vodorovnej polohe a posúvajú sa štýlom (aby sa dali plynulo animovať).
  const left = getArmEnd("left", 0);
  const right = getArmEnd("right", 0);
  const rightRim = right.y + CHAIN;
  const transforms = getScalesTransforms(tilt);
  const armStyle = { transform: transforms.arm, transformOrigin: `${PIVOT_X}px ${PIVOT_Y}px` };

  // Závažia vedľa seba v strede misky.
  const sizes = weights.map((value) => getWeightSize(value).width);
  const rowWidth = sizes.reduce((sum, width) => sum + width, 0) + Math.max(0, weights.length - 1) * 2;
  const rowStart = right.x - rowWidth / 2;
  const placed = weights.map((value, index) => {
    const before = sizes.slice(0, index).reduce((sum, width) => sum + width + 2, 0);
    return { value, x: rowStart + before + sizes[index] / 2 };
  });

  return (
    <svg
      viewBox="0 0 320 250"
      className={`scales ${revealed ? "scales--revealed" : ""} ${revealed && animated ? "scales--animated" : ""} block h-auto w-full max-w-[300px]`}
      aria-hidden="true"
      data-scales-tilt={tilt}
    >
      <defs>
        <pattern id={id("shade")} patternUnits="userSpaceOnUse" width="3.2" height="3.2" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="3.2" stroke={INK} strokeWidth="0.65" strokeOpacity="0.5" />
        </pattern>
        <pattern id={id("dark")} patternUnits="userSpaceOnUse" width="3" height="3">
          <path d="M0,0 L3,3 M3,0 L0,3" stroke={INK} strokeWidth="0.85" />
        </pattern>
        <pattern id={id("wood")} patternUnits="userSpaceOnUse" width="14" height="4">
          <path d="M0,2 C4,0.6 9,3.4 14,2" fill="none" stroke={INK} strokeWidth="0.5" strokeOpacity="0.55" />
        </pattern>
        <radialGradient id={id("vignette")} cx="50%" cy="48%" r="72%">
          <stop offset="0.6" stopColor="#7a5a2c" stopOpacity="0" />
          <stop offset="1" stopColor="#7a5a2c" stopOpacity="0.35" />
        </radialGradient>
        {/* Matná stará mosadz (tlmené tóny, nie jasne žltá). */}
        <linearGradient id={id("brass")} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#c9b483" />
          <stop offset="0.45" stopColor="#a68e5a" />
          <stop offset="1" stopColor="#6e5b34" />
        </linearGradient>
        <linearGradient id={id("column")} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#c9b483" />
          <stop offset="0.5" stopColor="#a68e5a" />
          <stop offset="1" stopColor="#5e4d2b" />
        </linearGradient>
        <radialGradient id={id("glow")} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#ffcf73" stopOpacity="0.75" />
          <stop offset="0.55" stopColor="#e9982f" stopOpacity="0.22" />
          <stop offset="1" stopColor="#e9982f" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Papier a tieň pod podstavcom. */}
      <rect width="320" height="250" fill={PAPER} />
      <ellipse cx="160" cy="231" rx="108" ry="5" fill={INK} opacity="0.18" />

      {/* Drevený podstavec so znakom. */}
      <g>
        <rect x="96" y="208" width="128" height="20" rx="1.5" fill="#9b7a4a" stroke={INK} strokeWidth="1.1" />
        <rect x="96" y="208" width="128" height="20" fill={url("wood")} />
        <rect x="178" y="210" width="44" height="17" fill={url("shade")} />
        <rect x="90" y="202" width="140" height="7" rx="1.5" fill="#b08d58" stroke={INK} strokeWidth="1" />
        <path d="M94,204 H226" stroke="#fff6dc" strokeOpacity="0.45" strokeWidth="1" />
        <Emblem cx={160} cy={218} />
      </g>

      {/* Stĺpik s hlavicou a pätkou. */}
      <g>
        <path d="M148,202 Q150,192 156,190 H164 Q170,192 172,202 Z" fill={url("column")} stroke={INK} strokeWidth="0.9" />
        <rect x="156" y="86" width="8" height="105" fill={url("column")} stroke={INK} strokeWidth="0.9" />
        <path d="M156,118 H164 M156,154 H164" stroke={INK} strokeWidth="0.6" />
        <rect x="161" y="88" width="3" height="102" fill={url("shade")} />
        {/* Hlavica stĺpika, z ktorej vychádza vidlica s ramienkom. */}
        <path d="M151,92 Q151,86 156,86 H164 Q169,86 169,92 Z" fill={url("column")} stroke={INK} strokeWidth="0.8" />
      </g>

      {/* Misky (zostávajú zvislé, posúvajú sa s koncami ramienka). */}
      <g className="scales-pan scales-pan-left" style={{ transform: transforms.left }}>
        <HangingPan x={left.x} y={left.y} url={url}>
          {!revealed && sackMass !== null && <Sack x={left.x} base={left.y + CHAIN + 2} mass={sackMass} url={url} />}
        </HangingPan>
      </g>
      <g className="scales-pan scales-pan-right" style={{ transform: transforms.right }}>
        {revealed && animated ? (
          <>
            {/* Prázdna miska zmizne a na jej mieste sa nadvihne miska s číslicou. */}
            <g className="scales-reveal-old">
              <HangingPan x={right.x} y={right.y} url={url} />
            </g>
            <g className="scales-reveal-new">
              <RevealedPan x={right.x} y={right.y} digit={digit} url={url} />
            </g>
          </>
        ) : revealed ? (
          <RevealedPan x={right.x} y={right.y} digit={digit} url={url} />
        ) : (
          <HangingPan x={right.x} y={right.y} url={url}>
            {placed.map(({ value, x }, index) => (
              <ScalesWeight key={`${value}-${index}`} x={x} base={rightRim - 1} value={value} url={url} />
            ))}
          </HangingPan>
        )}
      </g>

      {/* Ramienko s jazýčkom (otáča sa okolo osi). */}
      <g className="scales-arm" style={armStyle}>
        <path
          d={`M${PIVOT_X - ARM},${PIVOT_Y - 1.6} Q${PIVOT_X},${PIVOT_Y - 5} ${PIVOT_X + ARM},${PIVOT_Y - 1.6} V${PIVOT_Y + 1.6} Q${PIVOT_X},${PIVOT_Y + 7} ${PIVOT_X - ARM},${PIVOT_Y + 1.6} Z`}
          fill={url("brass")}
          stroke={INK}
          strokeWidth="1"
        />
        <path d={`M${PIVOT_X - ARM + 6},${PIVOT_Y - 1.2} Q${PIVOT_X},${PIVOT_Y - 4} ${PIVOT_X + ARM - 6},${PIVOT_Y - 1.2}`} fill="none" stroke="#fff6dc" strokeOpacity="0.55" strokeWidth="0.9" />
        <circle cx={PIVOT_X - ARM} cy={PIVOT_Y} r="4" fill={url("brass")} stroke={INK} strokeWidth="0.9" />
        <circle cx={PIVOT_X + ARM} cy={PIVOT_Y} r="4" fill={url("brass")} stroke={INK} strokeWidth="0.9" />
        {/* Zosilnený stred ramienka okolo čapu. */}
        <ellipse cx={PIVOT_X} cy={PIVOT_Y} rx="13" ry="6" fill={url("brass")} stroke={INK} strokeWidth="0.9" />
      </g>

      {/* Vidlica stĺpika (predná príložka) so stupnicou: drží ramienko na čape. */}
      <g data-scales-fork>
        <path
          d={`M${PIVOT_X - 7},${PIVOT_Y + 28} V${PIVOT_Y + 6} Q${PIVOT_X - 9},${PIVOT_Y - 6} ${PIVOT_X - 6},${PIVOT_Y - 12} L${PIVOT_X - 15},${PIVOT_Y - 24} A30,30 0 0 1 ${PIVOT_X + 15},${PIVOT_Y - 24} L${PIVOT_X + 6},${PIVOT_Y - 12} Q${PIVOT_X + 9},${PIVOT_Y - 6} ${PIVOT_X + 7},${PIVOT_Y + 6} V${PIVOT_Y + 28} Z`}
          fill={url("column")}
          stroke={INK}
          strokeWidth="0.9"
        />
        <path d={`M${PIVOT_X + 3},${PIVOT_Y + 8} V${PIVOT_Y + 27}`} stroke={INK} strokeWidth="0.5" strokeOpacity="0.6" />
        {/* Nity, ktorými je príložka pripevnená k hlavici stĺpika. */}
        <circle cx={PIVOT_X} cy={PIVOT_Y + 15} r="1.6" fill="#d6c394" stroke={INK} strokeWidth="0.6" />
        <circle cx={PIVOT_X} cy={PIVOT_Y + 23} r="1.6" fill="#d6c394" stroke={INK} strokeWidth="0.6" />
        {/* Stupnica na vrchu vidlice. */}
        <path
          d={`M${PIVOT_X - 15},${PIVOT_Y - 24} A30,30 0 0 1 ${PIVOT_X + 15},${PIVOT_Y - 24} L${PIVOT_X + 9},${PIVOT_Y - 15} A18,18 0 0 0 ${PIVOT_X - 9},${PIVOT_Y - 15} Z`}
          fill="#d6c394"
          stroke={INK}
          strokeWidth="0.7"
        />
        {[-24, -16, -8, 0, 8, 16, 24].map((angle) => {
          const radians = ((angle - 90) * Math.PI) / 180;
          const inner = angle === 0 ? 19 : 22;
          return (
            <path
              key={angle}
              d={`M${PIVOT_X + inner * Math.cos(radians)},${PIVOT_Y + inner * Math.sin(radians)} L${PIVOT_X + 28 * Math.cos(radians)},${PIVOT_Y + 28 * Math.sin(radians)}`}
              stroke={INK}
              strokeWidth={angle === 0 ? 1.1 : 0.6}
            />
          );
        })}
      </g>

      {/* Jazýček je súčasťou ramienka: otáča sa s ním okolo toho istého čapu. */}
      <g className="scales-arm scales-arm-pointer" style={armStyle}>
        <path d={`M${PIVOT_X - 2.2},${PIVOT_Y - 6} L${PIVOT_X},${PIVOT_Y - 27} L${PIVOT_X + 2.2},${PIVOT_Y - 6} Z`} fill="#5e4d2b" stroke={INK} strokeWidth="0.6" />
      </g>

      {/* Čap (os otáčania) s podložkou a hlavičkou v strede ramienka. */}
      <g data-scales-pivot>
        <circle cx={PIVOT_X} cy={PIVOT_Y} r="7.2" fill="#b8a06a" stroke={INK} strokeWidth="0.9" />
        <circle cx={PIVOT_X} cy={PIVOT_Y} r="4.6" fill={url("column")} stroke={INK} strokeWidth="0.9" />
        <path d={`M${PIVOT_X - 2.6},${PIVOT_Y - 1.4} Q${PIVOT_X},${PIVOT_Y - 3.6} ${PIVOT_X + 2.6},${PIVOT_Y - 1.4}`} fill="none" stroke="#fff6dc" strokeOpacity="0.7" strokeWidth="0.8" />
        <circle cx={PIVOT_X} cy={PIVOT_Y} r="1.3" fill={INK} />
      </g>

      {/* Starnutie papiera a dvojitý rám rytiny. */}
      <rect width="320" height="250" fill={url("vignette")} pointerEvents="none" />
      <rect x="3" y="3" width="314" height="244" fill="none" stroke={INK} strokeWidth="1.6" />
      <rect x="6.5" y="6.5" width="307" height="237" fill="none" stroke={INK} strokeWidth="0.6" />
    </svg>
  );
}
