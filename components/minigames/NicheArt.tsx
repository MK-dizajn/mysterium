/**
 * Výklenok v múre (scéna 2, SVG 320 × 270) v štýle rytiny ako obraz posuvného
 * puzzle: sépiový papier, tušové čiary, šrafovanie. Jedinou výraznou farbou je
 * teplé svetlo vo výklenku a matná stará mosadz žetónu (variant B, 8. 12. 2026).
 *
 * Pohyb (globals.css, .niche--animated): uvoľnený kameň sa zachveje, vytiahne
 * sa dopredu a odsunie nabok, zvnútra vyjde svetlo, žetón vystúpi a jemne sa
 * rozžiari. Pohybujú sa iba posuny, otočenia a priehľadnosť.
 */

const INK = "#3a2816";
const PAPER = "#efe3c6";
const STONE = "#e6d6b3";
const STONE_SHADE = "#d7c39b";

/** Malý deterministický generátor (kresba je na každom zariadení rovnaká). */
function createRandom(seed: number) {
  let state = seed >>> 0;

  return () => {
    state = (Math.imul(state, 1103515245) + 12345) >>> 0;
    return state / 4294967296;
  };
}

type Stone = { path: string; shade: string; marks: string[] };

const toPath = (points: number[][]) =>
  "M" + points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" L") + " Z";

/**
 * Nepravidelné kvádre múru v radoch (pevné, vypočítané raz). Múr ide celou
 * plochou; oblúk, ostenia a otvor výklenku sa kreslia navrch, takže kamene
 * siahajú až k oblúku a okolo neho neostanú prázdne miesta.
 */
function createWallStones(): Stone[] {
  const random = createRandom(11);
  const rows = [[4, 30], [36, 30], [68, 34], [104, 30], [136, 32], [170, 34], [206, 30], [238, 30]];
  const stones: Stone[] = [];

  rows.forEach(([y, h], rowIndex) => {
    let x = rowIndex % 2 ? -18 : -6;

    while (x < 330) {
      const w = 42 + Math.floor(random() * 46);
      const left = x + 2.5;
      const top = y + 2.5;
      const right = x + w - 2.5;
      const bottom = y + h - 2.5;
      const jitter = () => (random() - 0.5) * 2.6;

      stones.push({
        path: toPath([
          [left + jitter(), top + jitter()],
          [left + w * 0.45 + jitter(), top + jitter() * 0.5],
          [right + jitter(), top + jitter()],
          [right + jitter() * 0.6, top + h * 0.5],
          [right + jitter(), bottom + jitter()],
          [left + w * 0.55 + jitter(), bottom + jitter() * 0.5],
          [left + jitter(), bottom + jitter()],
          [left + jitter() * 0.6, top + h * 0.5],
        ]),
        // Tieň pri spodnej hrane (svetlo zhora zľava).
        shade: `M${(left + 2).toFixed(1)},${(bottom - 6).toFixed(1)} H${(right - 2).toFixed(1)} V${(bottom - 1).toFixed(1)} H${(left + 2).toFixed(1)} Z`,
        // Drobné odštiepky a ryhy.
        marks: Array.from({ length: 2 }, () => {
          const mx = left + 6 + random() * (w - 18);
          const my = top + 5 + random() * (h - 16);
          return `M${mx.toFixed(1)},${my.toFixed(1)} q2.5,-1.8 5,0`;
        }),
      });

      x += w;
    }
  });

  return stones;
}

/** Klinové kamene oblúka okolo stredu (160, 104), väčší vrcholový kameň. */
function createVoussoirs() {
  const cx = 160;
  const cy = 104;
  const inner = 50;
  const outer = 68;
  const count = 11;

  return Array.from({ length: count }, (_, index) => {
    const from = Math.PI - (index / count) * Math.PI + 0.012;
    const to = Math.PI - ((index + 1) / count) * Math.PI - 0.012;
    const isKey = index === (count - 1) / 2;
    const radius = isKey ? outer + 7 : outer;
    const point = (angle: number, r: number) => [cx + Math.cos(angle) * r, cy - Math.sin(angle) * r];

    return {
      isKey,
      // Pravá polovica oblúka je v tieni.
      isShaded: index > (count - 1) / 2,
      path: toPath([point(from, inner), point(from, radius), point(to, radius), point(to, inner)]),
    };
  });
}

const WALL_STONES = createWallStones();
const VOUSSOIRS = createVoussoirs();
const OPENING = "M112,196 V104 A48,48 0 0 1 208,104 V196 Z";
const LOOSE_STONE = "M114,195 V105 A46,46 0 0 1 206,105 V195 Z";
const TOKEN = { cx: 160, cy: 154, r: 28 };
/** Perličkový okraj žetónu (36 drobných rýh). */
const BEADING = Array.from({ length: 36 }, (_, index) => {
  const angle = (index / 36) * Math.PI * 2;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);

  return `M${(TOKEN.cx + cos * 24.8).toFixed(1)},${(TOKEN.cy + sin * 24.8).toFixed(1)} L${(TOKEN.cx + cos * 27.2).toFixed(1)},${(TOKEN.cy + sin * 27.2).toFixed(1)}`;
}).join(" ");
/** Prach z malty: [x, y, polomer, oneskorenie v s]. */
const DUST = [
  [116, 118, 1.2, 0],
  [204, 132, 1, 0.15],
  [122, 176, 1.3, 0.1],
  [198, 170, 1.1, 0.3],
  [160, 66, 1, 0.2],
  [140, 92, 0.9, 0.35],
] as const;

type NicheArtProps = {
  idPrefix: string;
  digit: string;
  /** animated = celé otvorenie; closed a open = pokojné obrázky (vypnuté animácie, po hre). */
  frame: "animated" | "closed" | "open";
};

export function NicheArt({ idPrefix, digit, frame }: NicheArtProps) {
  const id = (name: string) => `${idPrefix}-${name}`;
  const url = (name: string) => `url(#${id(name)})`;

  return (
    <svg
      viewBox="0 0 320 270"
      className={`niche niche--${frame} block h-auto w-full max-w-[300px]`}
      aria-hidden="true"
    >
      <defs>
        <pattern id={id("shade")} patternUnits="userSpaceOnUse" width="3.2" height="3.2" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="3.2" stroke={INK} strokeWidth="0.65" strokeOpacity="0.5" />
        </pattern>
        <pattern id={id("dark")} patternUnits="userSpaceOnUse" width="3" height="3">
          <path d="M0,0 L3,3 M3,0 L0,3" stroke={INK} strokeWidth="0.85" />
        </pattern>
        <pattern id={id("fine")} patternUnits="userSpaceOnUse" width="2.2" height="2.2" patternTransform="rotate(-35)">
          <line x1="0" y1="0" x2="0" y2="2.2" stroke={INK} strokeWidth="0.4" strokeOpacity="0.55" />
        </pattern>
        <radialGradient id={id("vignette")} cx="50%" cy="48%" r="72%">
          <stop offset="0.6" stopColor="#7a5a2c" stopOpacity="0" />
          <stop offset="1" stopColor="#7a5a2c" stopOpacity="0.35" />
        </radialGradient>
        <radialGradient id={id("glow")} cx="50%" cy="58%" r="55%">
          <stop offset="0" stopColor="#ffcf73" stopOpacity="0.8" />
          <stop offset="0.5" stopColor="#e9982f" stopOpacity="0.28" />
          <stop offset="1" stopColor="#e9982f" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id("halo")} cx="50%" cy="50%" r="50%">
          <stop offset="0.55" stopColor="#ffd98a" stopOpacity="0.5" />
          <stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
        </radialGradient>
        {/* Matná stará mosadz: tlmené olivovo-zlaté tóny, žiadna jasná žltá. */}
        <radialGradient id={id("brass")} cx="38%" cy="32%" r="80%">
          <stop offset="0" stopColor="#b09a66" />
          <stop offset="0.55" stopColor="#8a7546" />
          <stop offset="1" stopColor="#5a4a2a" />
        </radialGradient>
        <clipPath id={id("opening")}>
          <path d={OPENING} />
        </clipPath>
        <clipPath id={id("token")}>
          <circle cx={TOKEN.cx} cy={TOKEN.cy} r={TOKEN.r} />
        </clipPath>
      </defs>

      {/* Papier a múr. */}
      <rect width="320" height="270" fill={PAPER} />
      {WALL_STONES.map((stone) => (
        <g key={stone.path}>
          <path d={stone.path} fill={STONE} stroke={INK} strokeWidth="1" />
          <path d={stone.shade} fill={url("shade")} />
          {stone.marks.map((mark) => (
            <path key={mark} d={mark} fill="none" stroke={INK} strokeWidth="0.55" strokeOpacity="0.65" />
          ))}
        </g>
      ))}

      {/* Ostenia, oblúk z klinových kameňov a parapet (pod nimi pás malty). */}
      <path
        d="M90,198 V104 A70,70 0 0 1 230,104 V198 Z"
        fill={PAPER}
        stroke={PAPER}
        strokeWidth="3"
      />
      <path d="M92,104 H112 V150 H92 Z M92,152 H112 V196 H92 Z M208,104 H228 V148 H208 Z M208,150 H228 V196 H208 Z" fill={STONE} stroke={INK} strokeWidth="1.1" />
      <path d="M219,104 H228 V196 H219 Z" fill={url("shade")} />
      {VOUSSOIRS.map((stone) => (
        <g key={stone.path}>
          <path d={stone.path} fill={stone.isKey ? STONE_SHADE : STONE} stroke={INK} strokeWidth="1.1" />
          {stone.isShaded && <path d={stone.path} fill={url("shade")} />}
        </g>
      ))}
      <path d="M82,196 H238 V206 H82 Z" fill={STONE} stroke={INK} strokeWidth="1.3" />
      <path d="M82,202 H238 V206 H82 Z" fill={url("shade")} />

      {/* Dutina výklenku: hĺbka krížovým šrafovaním, bočné steny v perspektíve. */}
      <path data-compartment-lining d={OPENING} fill="#4a3620" />
      <path d={OPENING} fill={url("dark")} />
      <g clipPath={url("opening")}>
        <path d="M112,104 L128,112 L128,188 L112,196 Z M208,104 L192,112 L192,188 L208,196 Z" fill={url("dark")} />
        <path d="M128,188 H192 M128,112 V188 M192,112 V188" fill="none" stroke={INK} strokeWidth="0.8" />
        <ellipse data-compartment-glow className="niche-glow" cx="160" cy="156" rx="64" ry="58" fill={url("glow")} />

        {/* Mosadzný žetón s očkom: stojí opretý o zadnú stenu. */}
        <g data-compartment-contents="digit" className="niche-token">
          <circle className="niche-halo" cx={TOKEN.cx} cy={TOKEN.cy} r="40" fill={url("halo")} />
          <ellipse cx="160" cy="189" rx="23" ry="3.2" fill={INK} opacity="0.55" />
          <circle cx="160" cy="121.5" r="4.4" fill="none" stroke="#5a4a2a" strokeWidth="2.2" />
          <circle cx="160" cy="121.5" r="4.4" fill="none" stroke={INK} strokeWidth="0.6" />
          <circle cx={TOKEN.cx} cy={TOKEN.cy} r={TOKEN.r} fill={url("brass")} />
          {/* Tieňová strana šrafovaná ako na rytine. */}
          <g clipPath={url("token")}>
            <path d="M160,126 A28,28 0 0 1 160,182 L190,182 L190,126 Z" fill={url("fine")} />
          </g>
          {/* Patina a ošúchané miesta. */}
          <circle cx="179" cy="168" r="2.4" fill="#6f7f5f" opacity="0.45" />
          <circle cx="175" cy="174" r="1.5" fill="#6f7f5f" opacity="0.4" />
          <circle cx="142" cy="170" r="1.7" fill="#6f7f5f" opacity="0.35" />
          <path d="M146,176 A26,26 0 0 0 156,180" fill="none" stroke="#d6c493" strokeOpacity="0.35" strokeWidth="1" />
          <path d={BEADING} stroke={INK} strokeWidth="0.6" strokeOpacity="0.85" />
          <circle cx={TOKEN.cx} cy={TOKEN.cy} r={TOKEN.r} fill="none" stroke={INK} strokeWidth="1.5" />
          <circle cx={TOKEN.cx} cy={TOKEN.cy} r="23.4" fill="none" stroke={INK} strokeWidth="0.55" />
          <circle cx={TOKEN.cx} cy={TOKEN.cy} r="20.6" fill="none" stroke={INK} strokeWidth="0.35" strokeOpacity="0.8" />
          {/* Jediný jemný lesk. */}
          <path d="M142.5,141 A21,21 0 0 1 155,133.5" fill="none" stroke="#efe2bc" strokeOpacity="0.55" strokeWidth="1.3" strokeLinecap="round" />
          {/* Vyrytá číslica: tmavá ryha so svetlou spodnou hranou. */}
          <text x="160" y="166.6" textAnchor="middle" fontSize="30" fontWeight="700" fontFamily="Georgia, serif" fill="#d6c493" opacity="0.5">
            {digit}
          </text>
          <text data-engraved-digit className="niche-digit" x="160" y="165.4" textAnchor="middle" fontSize="30" fontWeight="700" fontFamily="Georgia, serif" fill="#2a1d0c">
            {digit}
          </text>
        </g>
      </g>

      {/* Uvoľnený kameň: zachveje sa (vnútorná skupina), potom sa vytiahne a odsunie nabok. */}
      <g data-compartment-lid className="niche-stone">
        <g className="niche-wobble">
          <path d={LOOSE_STONE} fill={STONE} stroke={INK} strokeWidth="1.4" />
          <path d="M178,105 A46,46 0 0 1 206,105 V195 H178 Z" fill={url("shade")} />
          <path d="M114,189 H206 V195 H114 Z" fill={url("shade")} />
          <path d="M122,140 l9,5 l-2,10 l7,6 M196,118 l-7,9 l3,8 M150,178 l6,-4 l5,3" fill="none" stroke={INK} strokeWidth="0.8" />
          <path d="M120,112 A42,42 0 0 1 150,66" fill="none" stroke="#fff8e4" strokeOpacity="0.6" strokeWidth="1" />
        </g>
      </g>

      {/* Drobné čiarky chvenia okolo kameňa (iba pred otvorením). */}
      <path
        className="niche-ticks"
        d="M108,150 l-6,-3 M108,172 l-7,2 M212,130 l7,-3 M212,178 l6,3 M160,52 v-6 M128,64 l-4,-4 M192,64 l4,-4"
        stroke={INK}
        strokeWidth="0.9"
        strokeLinecap="round"
      />

      {/* Prach z malty. */}
      {DUST.map(([x, y, r, delay]) => (
        <circle
          key={`${x}-${y}`}
          data-dust
          className="niche-dust"
          cx={x}
          cy={y}
          r={r}
          fill={INK}
          style={{ animationDelay: `${0.85 + delay}s` }}
        />
      ))}

      {/* Starnutie papiera a dvojitý rám rytiny. */}
      <rect width="320" height="270" fill={url("vignette")} pointerEvents="none" />
      <rect x="3" y="3" width="314" height="264" fill="none" stroke={INK} strokeWidth="1.6" />
      <rect x="6.5" y="6.5" width="307" height="257" fill="none" stroke={INK} strokeWidth="0.6" />
    </svg>
  );
}
