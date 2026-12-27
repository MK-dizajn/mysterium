import type { ItemView } from "../../types/game";
import { SealImprintArt, SealStampArt } from "../chapter-two/SealArt";
import { SEAL_VIEW, WAX_VIEW } from "../chapter-two/sealDrawings";
import { SHADOW_PLATE_VIEW, ShadowPlateArt } from "./ShadowPlateArt";

type ItemViewArtProps = {
  view: ItemView;
  /** Číslica predmetu (otlačok pečate ju má vo vosku); inde sa nepoužije. */
  digit?: string;
  /** Malá kresba v riadku Inventára alebo v karte predmetu. */
  isThumb?: boolean;
  className?: string;
};

/** Pomer strán kresby predmetu (na zväčšenie v Inventári). */
export function getItemViewAspect(view: ItemView) {
  if (view.art === "sealStamp") {
    return SEAL_VIEW.width / SEAL_VIEW.height;
  }

  if (view.art === "sealImprint") {
    return WAX_VIEW.width / WAX_VIEW.height;
  }

  return SHADOW_PLATE_VIEW.width / SHADOW_PLATE_VIEW.height;
}

/** Popis kresby pre čítačku: pri otlačku aj veta s číslicou (z dát). */
export function getItemViewLabel(view: ItemView, digit?: string) {
  if (view.art === "sealImprint" && digit) {
    return `${view.alt} ${view.digitText.replace("{cislica}", digit)}`;
  }

  return view.alt;
}

/** Kreslený predmet: tieňová doska, bronzové pečatidlo, alebo otlačok pečate s číslicou. */
export function ItemViewArt({ view, digit, isThumb = false, className = "" }: ItemViewArtProps) {
  if (view.art === "sealStamp") {
    return <SealStampArt className={className} />;
  }

  if (view.art === "sealImprint") {
    return <SealImprintArt digit={digit} className={className} />;
  }

  return (
    <ShadowPlateArt
      numeral={view.numeral}
      cutout={view.cutout}
      rimSymbol={view.rimSymbol}
      isThumb={isThumb}
      className={className}
    />
  );
}
