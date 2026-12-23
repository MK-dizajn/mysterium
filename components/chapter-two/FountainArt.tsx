/** Obrázok Ganymedovej fontány (Gemini, docs/nahlady/fontana-ganymed-ilustracia.jpeg, zmenšený). */
export const FOUNTAIN_IMAGE_SRC = "/images/chapter-two/fontana-ganymed.webp";

/** Rozmery obrázka (pomer 4 : 5). */
export const FOUNTAIN_VIEW = { width: 1000, height: 1251 };

type FountainArtProps = {
  /** Rozsvietená fontána (po mini hre); inak stmavená. */
  lit: boolean;
  /** Popis pre čítačku; bez neho je obrázok skrytý (popis je inde). */
  label?: string;
  className?: string;
};

/**
 * Ganymedova fontána (kapitola II, scéna 2): obrázok so stmavujúcou vrstvou.
 * Stmavenie je polopriehľadný obdĺžnik cez obrázok (nie filter), aby fungoval
 * aj v Safari na iPhone. Rozsvietenie trvá 0,8 s, pri vypnutých animáciách
 * hneď (app/globals.css). Obrázok nemá text ani čísla.
 */
export function FountainArt({ lit, label, className = "" }: FountainArtProps) {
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
    </svg>
  );
}
