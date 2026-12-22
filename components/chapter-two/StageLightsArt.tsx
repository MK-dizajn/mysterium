import { StageLightsShapes } from "./StageLightsShapes";

/**
 * Pásma priečelia zhora nadol (id skupín v siluete docs/nahlady/snd-priecelie-silueta.svg).
 * Pásmo medailónov je zámerne iba pás – počet sa z kresby vyčítať nedá.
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
 * majú triedu „lit“. Prechod farby je v app/globals.css (pri vypnutých
 * animáciách bez prechodu). Kresba nemá text ani čísla.
 */
export function StageLightsArt({ lit, label, className = "", cropped = false }: StageLightsArtProps) {
  const isLit = (zone: string) => lit === "all" || (lit as readonly string[]).includes(zone);
  const zoneClass = (zone: string) => `stage-zone${isLit(zone) ? " lit" : ""}`;

  return (
    <svg
      data-stage-art
      viewBox={cropped ? STAGE_CROPPED_VIEWBOX : "0 0 800 560"}
      className={`stage-art ${className}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <StageLightsShapes zoneClass={zoneClass} />
    </svg>
  );
}
