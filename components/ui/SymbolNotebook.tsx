import type { CodeSymbol } from "../../types/game";
import { TheatreMaskArt } from "../chapter-two/TheatreMaskArt";
import { SectionCard } from "./SectionCard";

type SymbolNotebookProps = {
  /** Iba nájdené symboly (bez prázdnych miest). */
  symbols: CodeSymbol[];
};

/** Zápisník symbolov (kapitola II): nájdené symboly na finále kapitoly. */
export function SymbolNotebook({ symbols }: SymbolNotebookProps) {
  return (
    <div data-symbol-notebook>
      <SectionCard
        icon={
          <span className="text-3xl" aria-hidden="true">
            🎭
          </span>
        }
        title="Zápisník symbolov"
        variant="gold"
      >
        <ul className="flex flex-wrap gap-3">
          {symbols.map((symbol) => (
            <li
              key={symbol.id}
              data-symbol={symbol.id}
              className="flex w-24 flex-col items-center gap-1.5 rounded-xl border border-amber-300/25 bg-amber-400/5 p-2 text-center"
            >
              {symbol.art === "theatreMask" && <TheatreMaskArt className="h-14 w-14" />}
              <span className="text-xs font-bold leading-snug text-amber-100">
                {symbol.title}
              </span>
            </li>
          ))}
        </ul>
      </SectionCard>
    </div>
  );
}
