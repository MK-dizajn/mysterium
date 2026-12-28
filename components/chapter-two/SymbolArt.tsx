import type { CodeSymbol } from "../../types/game";
import { EmptyFrameArt } from "./EmptyFrameArt";
import { PixelSignArt } from "./PixelSignArt";
import { TheatreMaskArt } from "./TheatreMaskArt";

/** Kresba symbolu zo Zápisníka symbolov podľa dát (kapitola II). Pre čítačku skrytá. */
export function SymbolArt({ art, className = "" }: { art: CodeSymbol["art"]; className?: string }) {
  if (art === "emptyFrame") {
    return <EmptyFrameArt className={className} />;
  }

  if (art === "pixelSign") {
    return <PixelSignArt className={className} />;
  }

  return <TheatreMaskArt className={className} />;
}
