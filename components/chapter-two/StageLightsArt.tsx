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
};

/**
 * Silueta priečelia divadla (kapitola II, scéna 1): tmavé pásma, rozsvietené
 * majú triedu „lit“. Prechod farby je v app/globals.css (pri vypnutých
 * animáciách bez prechodu). Kresba nemá text ani čísla.
 */
export function StageLightsArt({ lit, label, className = "" }: StageLightsArtProps) {
  const isLit = (zone: string) => lit === "all" || (lit as readonly string[]).includes(zone);
  const zoneClass = (zone: string) => `stage-zone${isLit(zone) ? " lit" : ""}`;

  return (
    <svg
      data-stage-art
      viewBox="0 0 800 560"
      className={`stage-art ${className}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <StageLightsShapes zoneClass={zoneClass} />
    </svg>
  );
}
