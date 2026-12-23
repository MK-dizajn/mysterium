"use client";

import { useEffect, useRef } from "react";
import type { CodeSymbol, Scene, SceneQuietStop } from "../../types/game";
import { SymbolArt } from "../chapter-two/SymbolArt";
import { ActionButton } from "../ui/ActionButton";
import { ScreenContainer } from "../ui/ScreenContainer";

/*
 * Tichá zastávka (kapitola II, scéna 3): tichý okamih a symbol. Žiadne zvuky,
 * vibrácie ani efekty; text sa iba pomaly objaví (app/globals.css,
 * .quiet-reveal, pri vypnutých animáciách hneď). „Pokračovať“ je dostupné
 * hneď. Čítačka dostane iba tie isté texty (kresba symbolu je skrytá).
 */

const CARD =
  "quiet-reveal mx-auto w-full max-w-md rounded-3xl border border-slate-500/30 bg-gradient-to-b from-[#10131c] to-[#07090f] px-5 py-10 text-center shadow-2xl shadow-black/60";

function useFocusOnMount() {
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, []);

  return ref;
}

type QuietMomentScreenProps = {
  scene: Scene;
  quietStop: SceneQuietStop;
  onContinue: () => void;
};

/** Tichý okamih: jedna veta a „Pokračovať“. */
export function QuietMomentScreen({ scene, quietStop, onContinue }: QuietMomentScreenProps) {
  const textRef = useFocusOnMount();

  return (
    <ScreenContainer>
      <section data-quiet-moment={scene.id} aria-label={scene.title} className={CARD}>
        <p
          ref={textRef}
          tabIndex={-1}
          className="text-[18px] italic leading-relaxed text-slate-100 outline-none"
        >
          {quietStop.momentText}
        </p>
        <div className="mt-10 flex flex-col gap-3">
          <ActionButton onClick={onContinue} className="motion-reduce:transition-none motion-reduce:active:scale-100">
            {quietStop.continueLabel}
          </ActionButton>
        </div>
      </section>
    </ScreenContainer>
  );
}

type QuietSymbolScreenProps = {
  scene: Scene;
  symbol: CodeSymbol;
  continueLabel: string;
  onContinue: () => void;
};

/** Symbol do Zápisníka symbolov po tichom okamihu: kresba, veta a „Pokračovať“. */
export function QuietSymbolScreen({ scene, symbol, continueLabel, onContinue }: QuietSymbolScreenProps) {
  const textRef = useFocusOnMount();

  return (
    <ScreenContainer>
      <section data-quiet-symbol={scene.id} aria-label={scene.title} className={CARD}>
        <div data-symbol-reward={symbol.id} className="flex flex-col items-center gap-4">
          <SymbolArt art={symbol.art} className="h-24 w-24" />
          <p
            ref={textRef}
            tabIndex={-1}
            className="text-[16px] font-bold leading-snug text-amber-100 outline-none"
          >
            {symbol.notice}
          </p>
        </div>
        <div className="mt-10 flex flex-col gap-3">
          <ActionButton onClick={onContinue} className="motion-reduce:transition-none motion-reduce:active:scale-100">
            {continueLabel}
          </ActionButton>
        </div>
      </section>
    </ScreenContainer>
  );
}
