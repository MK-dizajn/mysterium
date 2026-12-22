import { StageLightsShapes } from "./StageLightsShapes";

/**
 * Pásma priečelia zhora nadol (id skupín v siluete docs/nahlady/snd-priecelie-silueta.svg).
 * Kresba (aj s medailónmi) sa ukáže až po vyriešení úlohy.
 */
export const STAGE_ZONES = ["sudosie", "napis", "medailony", "balkon", "vchody"] as const;

export type StageZone = (typeof STAGE_ZONES)[number];

type StageLightsArtProps = {
  /** Rozsvietené pásma, alebo „all“ (pokojný obrázok po vyriešení). */
  lit: readonly StageZone[] | "all";
  /** Popis pre čítačku; bez neho je kresba skrytá (popis je inde). */
  label?: string;
  className?: string;
  /** Iba stredná budova (mini hra: vyššie pásma, väčšie ciele na ťuknutie). */
  cropped?: boolean;
};

/** Výrez strednej budovy pre mini hru (x 240–560, celá výška). */
export const STAGE_CROPPED_VIEWBOX = "240 0 320 560";

/**
 * Silueta priečelia divadla (kapitola II, scéna 1): tmavé pásma, rozsvietené
 * majú triedu „lit“; keď svietia všetky, koreň dostane „all-lit“ a rozsvieti sa
 * aj zvyšok budovy. Farby a prechod (0,8 s, pri vypnutých animáciách bez
 * prechodu) sú v components/chapter-two/stage-lights.css, vygenerovanom zo SVG.
 * Kresba nemá text ani čísla.
 */
export function StageLightsArt({ lit, label, className = "", cropped = false }: StageLightsArtProps) {
  const isLit = (zone: string) => lit === "all" || (lit as readonly string[]).includes(zone);
  const zoneClass = (zone: string) => `stage-zone${isLit(zone) ? " lit" : ""}`;
  const isAllLit = STAGE_ZONES.every(isLit);

  return (
    <svg
      data-stage-art
      viewBox={cropped ? STAGE_CROPPED_VIEWBOX : "0 0 800 560"}
      className={`stage-art${isAllLit ? " all-lit" : ""} ${className}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <StageLightsShapes zoneClass={zoneClass} />
    </svg>
  );
}
