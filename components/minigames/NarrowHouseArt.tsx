/**
 * Ilustrácia pre posuvné puzzle scény 2 (krok A): pohľad z Michalskej ulice
 * na Michalskú vežu s bránou, vpravo vtesnaný najužší dom a susedná stavba.
 * Vlastná kresba kódom v štýle starej rytiny (sépiový papier, tušové čiary,
 * šrafovanie) – žiadna fotka ani cudzí obrázok, bez znaku mesta a bez čísla domu.
 *
 * Rozvrhnutie pre mriežku 3 × 3 (dieliky po 100 × 100):
 * - ľavý stĺpec: veža (vrchol veže v ľavom hornom dieliku), brána dole,
 * - stredný stĺpec: pravá strana veže a najužší dom,
 * - pravý stĺpec: susedná stavba,
 * - spodný riadok: brána, dvere, obchod a dlažba.
 */

/** Veľkosť kresby (štvorec, delí sa na 3 × 3 dieliky). */
export const NARROW_HOUSE_VIEW = 300;

const INK = "#3a2816";
const PAPER = "#efe3c6";
const STONE = "#e6d6b3";
const STONE_SHADE = "#d7c39b";

type NarrowHouseArtProps = {
  /** Jedinečná predpona id (vzory šrafovania), keď je na stránke viac kresieb. */
  idPrefix: string;
  /** Výrez kresby (pri dieliku puzzle); bez neho celá kresba. */
  viewBox?: string;
  className?: string;
};

/** Pravidelné okno s krížom a parapetom. */
function Window({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <g>
      <rect x={x - 1.5} y={y - 2} width={w + 3} height={2} fill={INK} />
      <rect x={x} y={y} width={w} height={h} fill="#4a3620" />
      <rect x={x + 1.4} y={y + 1.4} width={w - 2.8} height={h - 2.8} fill="#6b5232" />
      <line x1={x + w / 2} y1={y} x2={x + w / 2} y2={y + h} stroke={PAPER} strokeWidth="1" />
      <line x1={x} y1={y + h * 0.42} x2={x + w} y2={y + h * 0.42} stroke={PAPER} strokeWidth="1" />
      <rect x={x - 2} y={y + h} width={w + 4} height={2.2} fill={INK} />
    </g>
  );
}

export function NarrowHouseArt({ idPrefix, viewBox, className = "" }: NarrowHouseArtProps) {
  const id = (name: string) => `${idPrefix}-${name}`;
  const url = (name: string) => `url(#${id(name)})`;
  const v = NARROW_HOUSE_VIEW;

  // Rady kameňov na základni veže a dlažba (pevné, kresba sa nemení).
  const towerCourses = [166, 178, 190, 202, 214, 226, 238, 250, 262];
  const cobbleRows = [274, 281, 288, 295];

  return (
    <svg
      data-art="narrow-house"
      viewBox={viewBox ?? `0 0 ${v} ${v}`}
      className={className}
      aria-hidden="true"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        {/* Jemné vodorovné šrafovanie oblohy (rytina). */}
        <pattern id={id("sky")} patternUnits="userSpaceOnUse" width="6" height="4">
          <line x1="0" y1="2" x2="6" y2="2" stroke={INK} strokeWidth="0.35" strokeOpacity="0.35" />
        </pattern>
        {/* Šikmé šrafovanie tieňa. */}
        <pattern id={id("shade")} patternUnits="userSpaceOnUse" width="3.2" height="3.2" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="3.2" stroke={INK} strokeWidth="0.7" strokeOpacity="0.55" />
        </pattern>
        {/* Krížové šrafovanie hlbokého tieňa (priechod brány). */}
        <pattern id={id("dark")} patternUnits="userSpaceOnUse" width="3" height="3">
          <path d="M0,0 L3,3 M3,0 L0,3" stroke={INK} strokeWidth="0.8" />
        </pattern>
        {/* Strešná krytina. */}
        <pattern id={id("tiles")} patternUnits="userSpaceOnUse" width="5" height="4">
          <path d="M0,4 Q2.5,1 5,4" fill="none" stroke={INK} strokeWidth="0.6" strokeOpacity="0.7" />
        </pattern>
        {/* Starnutie papiera na okrajoch. */}
        <radialGradient id={id("vignette")} cx="50%" cy="48%" r="72%">
          <stop offset="0.6" stopColor="#7a5a2c" stopOpacity="0" />
          <stop offset="1" stopColor="#7a5a2c" stopOpacity="0.35" />
        </radialGradient>
      </defs>

      {/* Papier a obloha. */}
      <rect width={v} height={v} fill={PAPER} />
      <rect width={v} height="200" fill={url("sky")} />
      {/* Oblaky a vtáky, aby horné dieliky neboli prázdne. */}
      <g fill="none" stroke={INK} strokeWidth="0.9" strokeLinecap="round">
        <path d="M108,48 q8,-9 18,-3 q7,-8 16,-1 q8,-2 10,6" />
        <path d="M112,54 q20,4 40,-1" strokeOpacity="0.6" />
        <path d="M196,24 q9,-8 19,-2 q8,-7 17,1 q9,-1 11,7" />
        <path d="M200,30 q22,4 44,-1" strokeOpacity="0.6" />
        <path d="M128,22 q3,-3 6,0 q3,-3 6,0" />
        <path d="M150,30 q2.5,-2.5 5,0 q2.5,-2.5 5,0" />
        <path d="M258,14 q3,-3 6,0 q3,-3 6,0" />
        <path d="M12,40 q2.5,-2.5 5,0 q2.5,-2.5 5,0" />
      </g>

      {/* ===== Susedná stavba (pravý stĺpec) ===== */}
      <g data-part="neighbour">
        <path d="M184,74 L238,40 L298,74 Z" fill={STONE_SHADE} />
        <path d="M184,74 L238,40 L298,74 Z" fill={url("tiles")} />
        <path d="M184,74 L238,40 L298,74" fill="none" stroke={INK} strokeWidth="1.4" />
        {/* Vikier a komín. */}
        <path d="M228,64 L228,52 L238,46 L248,52 L248,64 Z" fill={STONE} stroke={INK} strokeWidth="1" />
        <rect x="233" y="54" width="10" height="9" fill="#4a3620" />
        <rect x="272" y="40" width="10" height="24" fill={STONE} stroke={INK} strokeWidth="1" />
        <rect x="270" y="37" width="14" height="4" fill={INK} />
        <path d="M277,34 q-4,-8 2,-14 q6,-6 1,-14" fill="none" stroke={INK} strokeWidth="0.8" strokeOpacity="0.55" />
        {/* Priečelie. */}
        <rect x="186" y="74" width="112" height="194" fill={STONE} stroke={INK} strokeWidth="1.2" />
        <rect x="186" y="74" width="14" height="194" fill={url("shade")} />
        <line x1="186" y1="112" x2="298" y2="112" stroke={INK} strokeWidth="1" />
        <line x1="186" y1="152" x2="298" y2="152" stroke={INK} strokeWidth="1" />
        <line x1="186" y1="192" x2="298" y2="192" stroke={INK} strokeWidth="1" />
        <line x1="186" y1="232" x2="298" y2="232" stroke={INK} strokeWidth="1.6" />
        {[202, 234, 266].map((x) =>
          [84, 122, 162, 200].map((y) => <Window key={`${x}-${y}`} x={x} y={y} w={18} h={24} />)
        )}
        {/* Prízemie: oblúkový vchod do obchodu a výklad. */}
        <path d="M204,268 V246 A13,13 0 0 1 230,246 V268 Z" fill={url("dark")} stroke={INK} strokeWidth="1.2" />
        <rect x="246" y="240" width="40" height="22" fill="#4a3620" stroke={INK} strokeWidth="1.2" />
        <line x1="266" y1="240" x2="266" y2="262" stroke={PAPER} strokeWidth="1" />
        <path d="M242,238 h48 l-4,-6 h-40 Z" fill={STONE_SHADE} stroke={INK} strokeWidth="0.9" />
      </g>

      {/* ===== Najužší dom (stredný stĺpec, vpravo od veže) ===== */}
      <g data-part="narrow-house">
        <path d="M146,104 L165,80 L184,104 Z" fill={STONE_SHADE} />
        <path d="M146,104 L165,80 L184,104 Z" fill={url("tiles")} />
        <path d="M146,104 L165,80 L184,104" fill="none" stroke={INK} strokeWidth="1.4" />
        <rect x="147" y="104" width="37" height="164" fill={STONE} stroke={INK} strokeWidth="1.2" />
        {/* Je vtesnaný v tieni medzi vežou a susedom. */}
        <rect x="147" y="104" width="37" height="164" fill={url("shade")} opacity="0.55" />
        {[114, 152, 190].map((y) => (
          <g key={y}>
            <Window x={157} y={y} w={17} h={24} />
            <line x1="147" y1={y + 33} x2="184" y2={y + 33} stroke={INK} strokeWidth="0.9" />
          </g>
        ))}
        {/* Úzke dvere s oblúkom (bez čísla domu). */}
        <path d="M157,268 V242 A8,8 0 0 1 173,242 V268 Z" fill="#4a3620" stroke={INK} strokeWidth="1.2" />
        <line x1="165" y1="236" x2="165" y2="268" stroke={PAPER} strokeWidth="0.8" />
        <circle cx="170" cy="256" r="1" fill={PAPER} />
      </g>

      {/* ===== Michalská veža s bránou (ľavý a stredný stĺpec) ===== */}
      <g data-part="tower">
        {/* Socha na vrchole a malá kupola s lucernou. */}
        <line x1="87.5" y1="6" x2="87.5" y2="16" stroke={INK} strokeWidth="1.2" />
        <circle cx="87.5" cy="8" r="2" fill={INK} />
        <path d="M84,12 L91,12 L89.5,16 L85.5,16 Z" fill={INK} />
        <path d="M79,25 Q87.5,13 96,25 Z" fill={STONE_SHADE} stroke={INK} strokeWidth="1" />
        <rect x="81" y="25" width="13" height="12" fill={STONE} stroke={INK} strokeWidth="1" />
        <rect x="85" y="27" width="5" height="8" fill="#4a3620" />
        {/* Cibuľová strecha. */}
        <path d="M58,66 C54,52 72,44 81,37 L94,37 C103,44 121,52 117,66 Z" fill={STONE_SHADE} stroke={INK} strokeWidth="1.3" />
        <path d="M87.5,37 C98,46 113,53 117,66 L87.5,66 Z" fill={url("shade")} />
        <path d="M62,58 Q87.5,52 113,58" fill="none" stroke={INK} strokeWidth="0.7" />
        {/* Ochodza so zábradlím. */}
        <rect x="52" y="66" width="71" height="5" fill={STONE} stroke={INK} strokeWidth="1" />
        {[56, 62, 68, 74, 80, 86, 92, 98, 104, 110, 116].map((x) => (
          <line key={x} x1={x} y1="66" x2={x} y2="71" stroke={INK} strokeWidth="0.8" />
        ))}
        {/* Osemboká časť s oknami. */}
        <rect x="56" y="71" width="63" height="27" fill={STONE} stroke={INK} strokeWidth="1.2" />
        <rect x="98" y="71" width="21" height="27" fill={url("shade")} />
        <line x1="77" y1="71" x2="77" y2="98" stroke={INK} strokeWidth="0.8" />
        <line x1="98" y1="71" x2="98" y2="98" stroke={INK} strokeWidth="0.8" />
        <path d="M63,94 V82 A4,4 0 0 1 71,82 V94 Z" fill="#4a3620" />
        <path d="M83.5,94 V82 A4,4 0 0 1 91.5,82 V94 Z" fill="#4a3620" />
        <path d="M104,94 V82 A4,4 0 0 1 112,82 V94 Z" fill="#4a3620" />
        {/* Stredná časť veže. */}
        <rect x="44" y="98" width="87" height="52" fill={STONE} stroke={INK} strokeWidth="1.3" />
        <rect x="102" y="98" width="29" height="52" fill={url("shade")} />
        <path d="M60,142 V118 A7,7 0 0 1 74,118 V142 Z" fill="#4a3620" stroke={INK} strokeWidth="1" />
        <path d="M101,142 V118 A7,7 0 0 1 115,118 V142 Z" fill="#4a3620" stroke={INK} strokeWidth="1" />
        <line x1="44" y1="108" x2="131" y2="108" stroke={INK} strokeWidth="0.8" />
        {/* Rímsa. */}
        <rect x="38" y="148" width="99" height="7" fill={STONE_SHADE} stroke={INK} strokeWidth="1.2" />
        {/* Kamenná základňa s bránou. */}
        <rect x="30" y="155" width="115" height="113" fill={STONE} stroke={INK} strokeWidth="1.4" />
        <rect x="112" y="155" width="33" height="113" fill={url("shade")} />
        {towerCourses.map((y) => (
          <line key={y} x1="30" y1={y} x2="145" y2={y} stroke={INK} strokeWidth="0.55" strokeOpacity="0.7" />
        ))}
        {/* Nárožné kvádre. */}
        {[155, 179, 203, 227, 251].map((y) => (
          <g key={y}>
            <rect x="30" y={y} width="9" height="12" fill={STONE_SHADE} stroke={INK} strokeWidth="0.6" />
            <rect x="136" y={y + 12} width="9" height="12" fill={STONE_SHADE} stroke={INK} strokeWidth="0.6" />
          </g>
        ))}
        {/* Priechod brány. */}
        <path d="M63,268 V222 A24.5,24.5 0 0 1 112,222 V268 Z" fill={url("dark")} stroke={INK} strokeWidth="1.6" />
        <path d="M59,268 V222 A28.5,28.5 0 0 1 116,222 V268" fill="none" stroke={INK} strokeWidth="1.1" />
        <path d="M84,194 L87.5,190 L91,194 L91,201 L84,201 Z" fill={STONE_SHADE} stroke={INK} strokeWidth="0.9" />
      </g>

      {/* ===== Dlažba (spodný riadok) ===== */}
      <rect x="0" y="268" width={v} height="32" fill={STONE_SHADE} />
      <line x1="0" y1="268" x2={v} y2="268" stroke={INK} strokeWidth="1.6" />
      {cobbleRows.map((y, row) => (
        <g key={y}>
          {Array.from({ length: 24 }, (_, i) => (
            <path
              key={i}
              d={`M${i * 13 + (row % 2) * 6.5 - 6},${y + 4} q6.5,-5 13,0`}
              fill="none"
              stroke={INK}
              strokeWidth="0.7"
              strokeOpacity="0.75"
            />
          ))}
        </g>
      ))}
      {/* Zbiehavé čiary dlažby k bráne (hĺbka priestoru). */}
      <g stroke={INK} strokeWidth="0.6" strokeOpacity="0.45">
        <line x1="20" y1="300" x2="70" y2="268" />
        <line x1="150" y1="300" x2="105" y2="268" />
        <line x1="250" y1="300" x2="160" y2="268" />
      </g>

      {/* Starnutie papiera a rám rytiny. */}
      <rect width={v} height={v} fill={url("vignette")} />
      <rect x="3" y="3" width={v - 6} height={v - 6} fill="none" stroke={INK} strokeWidth="1.6" />
      <rect x="6.5" y="6.5" width={v - 13} height={v - 13} fill="none" stroke={INK} strokeWidth="0.6" />
    </svg>
  );
}
