/** Obrázok Ganymedovej fontány (Gemini, docs/nahlady/fontana-ganymed-ilustracia.jpeg, zmenšený). */
export const FOUNTAIN_IMAGE_SRC = "/images/chapter-two/fontana-ganymed.webp";

/** Rozmery obrázka (pomer 4 : 5). */
export const FOUNTAIN_VIEW = { width: 1000, height: 1251 };

/**
 * Prúdy vody nakreslené cez obrázok (súradnice obrázka 1000 × 1251): dva
 * oblúky z Ganymedovej ruky dolu na vrchnú nádrž a štyri prúdy z jej okraja
 * do bazéna.
 */
const STREAMS: { d: string; width: number }[] = [
  { d: "M533 62 C 430 18, 300 210, 302 560", width: 9 },
  { d: "M533 62 C 636 18, 712 210, 700 560", width: 9 },
  { d: "M292 588 C 280 700, 286 850, 300 975", width: 14 },
  { d: "M708 588 C 720 700, 714 850, 700 975", width: 14 },
  { d: "M345 640 C 338 760, 346 880, 352 972", width: 10 },
  { d: "M655 640 C 662 760, 654 880, 648 972", width: 10 },
];

type FountainArtProps = {
  /** Rozsvietená fontána s prúdmi vody (po mini hre); inak stmavená a suchá. */
  lit: boolean;
  /** Minca padne z vrchnej nádrže do bazéna (iba v mini hre, bez číslice). */
  coin?: boolean;
  /** Popis pre čítačku; bez neho je obrázok skrytý (popis je inde). */
  label?: string;
  className?: string;
};

/**
 * Ganymedova fontána (kapitola II, scéna 2): obrázok so stmavujúcou vrstvou.
 * Stmavenie je polopriehľadný obdĺžnik cez obrázok (nie filter), aby fungoval
 * aj v Safari na iPhone. Rozsvietenie trvá 0,8 s, prúdy vody sa objavia s ním,
 * pri vypnutých animáciách všetko hneď a prúdy stoja (app/globals.css).
 * Obrázok nemá text ani čísla.
 */
export function FountainArt({ lit, coin = false, label, className = "" }: FountainArtProps) {
  return (
    <svg
      data-fountain-art
      data-fountain-lit={lit ? "true" : "false"}
      viewBox={`0 0 ${FOUNTAIN_VIEW.width} ${FOUNTAIN_VIEW.height}`}
      className={`fountain-art${lit ? " is-lit" : ""} ${className}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <image
        href={FOUNTAIN_IMAGE_SRC}
        x="0"
        y="0"
        width={FOUNTAIN_VIEW.width}
        height={FOUNTAIN_VIEW.height}
        preserveAspectRatio="xMidYMid slice"
      />
      <rect
        data-fountain-shade
        className="fountain-shade"
        x="0"
        y="0"
        width={FOUNTAIN_VIEW.width}
        height={FOUNTAIN_VIEW.height}
      />
      {lit && (
        <g data-fountain-streams className="fountain-streams">
          {/* Modrý lem pod každým prúdom, aby bol vidieť aj na svetlom kameni. */}
          {STREAMS.map((stream) => (
            <path
              key={`lem-${stream.d}`}
              className="fountain-stream-edge"
              d={stream.d}
              strokeWidth={stream.width + 8}
            />
          ))}
          {STREAMS.map((stream) => (
            <path
              key={stream.d}
              className="fountain-stream"
              d={stream.d}
              strokeWidth={stream.width}
            />
          ))}
        </g>
      )}
      {coin && (
        <g data-fountain-coin className="fountain-coin">
          <ellipse cx="520" cy="985" rx="17" ry="15" fill="#c9962e" stroke="#7a5512" strokeWidth="3" />
          <ellipse cx="514" cy="980" rx="7" ry="5" fill="#f3d58a" opacity="0.8" />
        </g>
      )}
    </svg>
  );
}
