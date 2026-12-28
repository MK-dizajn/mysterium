import { useId } from "react";
import { TOWER_SILHOUETTE_PATH, TOWER_SILHOUETTE_VIEW } from "./towerSilhouette";

/** Silueta veže vpísaná do výrezu dosky (60, 70, 200 × 260), na stred. */
const TOWER_SCALE = Math.min(200 / TOWER_SILHOUETTE_VIEW.width, 260 / TOWER_SILHOUETTE_VIEW.height);
const TOWER_BOX = {
  scale: TOWER_SCALE,
  x: 60 + (200 - TOWER_SILHOUETTE_VIEW.width * TOWER_SCALE) / 2,
  y: 70 + (260 - TOWER_SILHOUETTE_VIEW.height * TOWER_SCALE) / 2,
};

type ShadowPlateArtProps = {
  /** Rímske číslo dosky (I až V). */
  numeral: string;
  className?: string;
  /** Malý náhľad v riadku Inventára (bez zrna, aby bol ľahký). */
  isThumb?: boolean;
  /** Silueta vo výreze (zástupná kresba; pri doske IV silueta veže). */
  cutout?: "fountain" | "bridge" | "tower";
  /** Symbol vyrytý na hornom okraji dosky. */
  rimSymbol?: "fish";
};

/** Rozmery kresby (pomer strán dosky). */
export const SHADOW_PLATE_VIEW = { width: 320, height: 440 };

/**
 * Tieňová doska – zástupná kresba (krok 1c, náhľad docs/nahlady/tienova-doska-nahlad.svg):
 * mosadz so štyrmi nitmi, patina, vyrytý rámik, tmavý výrez bez čitateľného
 * tvaru a rímske číslo dole. Dekoratívna, popis má rodič (role="img").
 */
export function ShadowPlateArt({
  numeral,
  className,
  isThumb = false,
  cutout,
  rimSymbol,
}: ShadowPlateArtProps) {
  const id = useId().replace(/:/g, "");
  const ref = (name: string) => `url(#${id}-${name})`;

  return (
    <svg
      viewBox="0 0 320 440"
      className={className}
      aria-hidden="true"
      focusable="false"
      data-shadow-plate={numeral}
    >
      <defs>
        <linearGradient id={`${id}-brass`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e9c77a" />
          <stop offset="0.35" stopColor="#b8893a" />
          <stop offset="0.6" stopColor="#d6ac5c" />
          <stop offset="1" stopColor="#7a5520" />
        </linearGradient>
        <linearGradient id={`${id}-edge`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f5dc9c" />
          <stop offset="1" stopColor="#5c3e14" />
        </linearGradient>
        <radialGradient id={`${id}-patina`} cx="0.75" cy="0.8" r="0.5">
          <stop offset="0" stopColor="#4f6b4a" stopOpacity="0.45" />
          <stop offset="1" stopColor="#4f6b4a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-patina2`} cx="0.15" cy="0.2" r="0.35">
          <stop offset="0" stopColor="#3f2a10" stopOpacity="0.35" />
          <stop offset="1" stopColor="#3f2a10" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-hole`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#050403" />
          <stop offset="1" stopColor="#1a130a" />
        </linearGradient>
        {!isThumb && (
          <>
            <filter id={`${id}-grain`} x="0" y="0" width="100%" height="100%">
              <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={7} result="n" />
              <feColorMatrix type="saturate" values="0" in="n" result="g" />
              <feComponentTransfer in="g" result="a">
                <feFuncA type="linear" slope={0.18} />
              </feComponentTransfer>
              <feComposite in="a" in2="SourceGraphic" operator="in" />
            </filter>
            <filter id={`${id}-brushed`} x="0" y="0" width="100%" height="100%">
              <feTurbulence type="fractalNoise" baseFrequency="0.004 0.6" numOctaves={2} seed={3} result="n" />
              <feColorMatrix type="saturate" values="0" in="n" result="g" />
              <feComponentTransfer in="g" result="a">
                <feFuncA type="linear" slope={0.22} />
              </feComponentTransfer>
              <feComposite in="a" in2="SourceGraphic" operator="in" />
            </filter>
          </>
        )}
      </defs>

      {/* doska */}
      <rect x="0" y="0" width="320" height="440" rx="22" fill={ref("edge")} />
      <rect x="8" y="8" width="304" height="424" rx="17" fill={ref("brass")} />
      {!isThumb && (
        <rect x="8" y="8" width="304" height="424" rx="17" fill="#c9a050" filter={ref("brushed")} />
      )}
      <rect x="8" y="8" width="304" height="424" rx="17" fill={ref("patina")} />
      <rect x="8" y="8" width="304" height="424" rx="17" fill={ref("patina2")} />

      {/* vyrytý rámik */}
      <rect x="30" y="30" width="260" height="380" rx="10" fill="none" stroke="#5c3e14" strokeWidth="2" opacity="0.7" />
      <rect x="32" y="32" width="260" height="380" rx="10" fill="none" stroke="#f3d894" strokeWidth="1" opacity="0.5" />

      {/* výrez: tmavý, zatiaľ bez čitateľného tvaru */}
      <rect data-plate-cutout x="60" y="70" width="200" height="260" rx="8" fill={ref("hole")} />
      {!isThumb && (
        <rect x="60" y="70" width="200" height="260" rx="8" fill="#2a1d0c" filter={ref("grain")} />
      )}
      {/* Silueta fontány vo výreze (doska II) – zástupná kresba, bez čísel a textu. */}
      {cutout === "fountain" && (
        <g data-plate-cutout-art="fountain" fill="#5a4220" opacity="0.85">
          {/* Zástupná silueta: postava na vrchole a orol */}
          <circle cx="160" cy="104" r="7" />
          <path d="M156 111 L150 140 L170 140 L164 111 Z" />
          <path d="M163 114 L176 94 L180 96 L169 117 Z" />
          <path d="M172 88 h14 l-3 6 h-8 Z" />
          <path d="M126 146 Q140 132 160 142 Q180 132 194 146 Q178 150 160 152 Q142 150 126 146 Z" />
          {/* stĺp a vrchná nádrž */}
          <path d="M154 152 h12 l3 40 h-18 Z" />
          <path d="M112 196 Q160 214 208 196 L202 206 Q160 222 118 206 Z" />
          {/* podstavec s deťmi */}
          <path d="M146 214 h28 l6 64 h-40 Z" />
          <circle cx="128" cy="258" r="6" />
          <path d="M122 264 h12 l2 18 h-16 Z" />
          <circle cx="192" cy="258" r="6" />
          <path d="M186 264 h12 l2 18 h-16 Z" />
          {/* bazén */}
          <path d="M74 286 Q160 274 246 286 L246 304 Q160 316 74 304 Z" />
        </g>
      )}
      {/* Silueta mosta vo výreze (doska III) – zástupná kresba: pylón s UFO, laná a mostovka. */}
      {cutout === "bridge" && (
        <g data-plate-cutout-art="bridge" fill="#5a4220" stroke="#5a4220" opacity="0.85">
          {/* UFO na vrchole pylónu */}
          <ellipse cx="110" cy="104" rx="28" ry="7" stroke="none" />
          <ellipse cx="110" cy="97" rx="13" ry="6" stroke="none" />
          <path d="M104 110 h12 v6 h-12 Z" stroke="none" />
          {/* dve šikmé nohy pylónu */}
          <path d="M105 114 L80 300 L91 300 L111 118 Z" stroke="none" />
          <path d="M115 114 L140 300 L129 300 L109 118 Z" stroke="none" />
          {/* laná od pylónu k mostovke */}
          <path d="M114 132 L170 254 M116 140 L206 249 M118 148 L242 244" fill="none" strokeWidth="2.5" />
          {/* mostovka */}
          <path d="M64 262 L256 236 L256 245 L64 271 Z" stroke="none" />
          {/* hladina rieky */}
          <path d="M64 306 Q110 300 160 306 T256 306" fill="none" strokeWidth="3" />
        </g>
      )}
      {/* Silueta veže vo výreze (doska IV) – kresba docs/nahlady/doska-iv-silueta.svg, oblúky sú otvory. */}
      {cutout === "tower" && (
        <g data-plate-cutout-art="tower" fill="#5a4220" opacity="0.85">
          <path
            transform={`translate(${TOWER_BOX.x} ${TOWER_BOX.y}) scale(${TOWER_BOX.scale})`}
            fillRule="nonzero"
            d={TOWER_SILHOUETTE_PATH}
          />
        </g>
      )}
      <rect x="60" y="70" width="200" height="260" rx="8" fill="none" stroke="#3a270c" strokeWidth="4" />
      <path d="M62 328 H258" stroke="#f0d08a" strokeWidth="1.5" opacity="0.5" />

      {/* Vyrytá ryba na hornom okraji (doska II). */}
      {rimSymbol === "fish" && (
        <g data-plate-rim-symbol="fish" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M138 50 Q156 36 174 50 Q156 64 138 50 Z M174 50 L186 42 L186 58 Z" stroke="#5c3e14" strokeWidth="2.5" opacity="0.8" />
          <path d="M139 51 Q157 37 175 51 Q157 65 139 51 Z M175 51 L187 43 L187 59 Z" stroke="#f3d894" strokeWidth="1" opacity="0.45" />
          <circle cx="146" cy="48" r="1.8" fill="#5c3e14" opacity="0.8" />
        </g>
      )}

      {/* rímske číslo */}
      <text x="160" y="380" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontSize="30" fontWeight="700" fill="#5c3e14" opacity="0.8">
        {numeral}
      </text>
      <text x="161" y="381" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontSize="30" fontWeight="700" fill="#f3d894" opacity="0.35">
        {numeral}
      </text>

      {/* nity */}
      {[
        [34, 34],
        [286, 34],
        [34, 406],
        [286, 406],
      ].map(([cx, cy]) => (
        <g key={`${cx}-${cy}`}>
          <circle cx={cx} cy={cy} r="9" fill="#6b4a1a" />
          <circle cx={cx - 2} cy={cy - 2} r="6" fill="#e6c57a" />
        </g>
      ))}

      {/* odlesk */}
      <path d="M20 20 L140 20 L20 160 Z" fill="#fff" opacity="0.08" />
    </svg>
  );
}
