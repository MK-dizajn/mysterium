import { useId } from "react";

type ShadowPlateArtProps = {
  /** Rímske číslo dosky (I až V). */
  numeral: string;
  className?: string;
  /** Malý náhľad v riadku Inventára (bez zrna, aby bol ľahký). */
  isThumb?: boolean;
};

/** Rozmery kresby (pomer strán dosky). */
export const SHADOW_PLATE_VIEW = { width: 320, height: 440 };

/**
 * Tieňová doska – zástupná kresba (krok 1c, náhľad docs/nahlady/tienova-doska-nahlad.svg):
 * mosadz so štyrmi nitmi, patina, vyrytý rámik, tmavý výrez bez čitateľného
 * tvaru a rímske číslo dole. Dekoratívna, popis má rodič (role="img").
 */
export function ShadowPlateArt({ numeral, className, isThumb = false }: ShadowPlateArtProps) {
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
      <rect x="60" y="70" width="200" height="260" rx="8" fill="none" stroke="#3a270c" strokeWidth="4" />
      <path d="M62 328 H258" stroke="#f0d08a" strokeWidth="1.5" opacity="0.5" />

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
