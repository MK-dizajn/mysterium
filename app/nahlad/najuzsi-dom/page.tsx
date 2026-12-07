import { NARROW_HOUSE_VIEW, NarrowHouseArt } from "../../../components/minigames/NarrowHouseArt";

/**
 * Náhľad ilustrácie pre posuvné puzzle scény 2 (krok A, na schválenie).
 * Samostatná stránka /nahlad/najuzsi-dom – hra ju nepoužíva ani na ňu neodkazuje.
 */
export default function NarrowHousePreviewPage() {
  const tile = NARROW_HOUSE_VIEW / 3;

  return (
    <main className="min-h-screen bg-[#03050a] px-4 py-8 text-white">
      <div className="mx-auto w-full max-w-[360px]">
        <p className="text-xs font-black uppercase tracking-[0.3em] text-amber-400/80">
          Náhľad – krok A
        </p>
        <h1 className="mt-2 text-2xl font-black text-amber-100">Najužší dom pri Michalskej bráne</h1>
        <p className="mt-2 text-sm leading-6 text-slate-300">
          Ilustrácia pre posuvné puzzle scény 2 (vlastná kresba v štýle starej rytiny). Hra ju zatiaľ nepoužíva.
        </p>

        <h2 className="mt-6 text-sm font-bold uppercase tracking-[0.2em] text-amber-300/80">Celý obrázok</h2>
        <div data-preview="full" className="mt-2 overflow-hidden rounded-xl border border-amber-300/30">
          <NarrowHouseArt idPrefix="nahlad-cely" className="block h-auto w-full" />
        </div>

        <h2 className="mt-6 text-sm font-bold uppercase tracking-[0.2em] text-amber-300/80">Ako dieliky 3 × 3</h2>
        <p className="mt-1 text-sm leading-6 text-slate-400">
          Poskladaný stav, voľné miesto vpravo dole. V hre budú dieliky zamiešané.
        </p>
        <div data-preview="tiles" className="mt-2 grid grid-cols-3 gap-1 rounded-xl bg-slate-900 p-1">
          {Array.from({ length: 9 }, (_, index) => {
            const col = index % 3;
            const row = Math.floor(index / 3);

            return index === 8 ? (
              <div key={index} className="aspect-square rounded-md bg-black/60" aria-label="Voľné miesto" />
            ) : (
              <div key={index} className="aspect-square overflow-hidden rounded-md border border-amber-300/20">
                <NarrowHouseArt
                  idPrefix={`nahlad-dielik-${index}`}
                  viewBox={`${col * tile} ${row * tile} ${tile} ${tile}`}
                  className="block h-full w-full"
                />
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}
