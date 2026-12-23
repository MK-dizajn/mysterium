"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { InventoryItem } from "../../types/game";
import { InspectErrorBoundary } from "../items/InspectErrorBoundary";
import { canUse3D } from "../items/supportsWebGL";
import { useReducedMotion } from "../items/useReducedMotion";
import { ActionButton } from "../ui/ActionButton";
import { getCoinObverseSvg, getCoinReverseSvg, getSvgDataUrl } from "./coinArt";

function Loading3D() {
  return (
    <div
      aria-hidden="true"
      className="h-full w-full rounded-2xl bg-amber-200/5 motion-safe:animate-pulse"
    />
  );
}

/** 3D časť sa stiahne až pri prvom otvorení mince. */
const Coin3DView = dynamic(() => import("./coin3d/Coin3DView"), {
  ssr: false,
  loading: Loading3D,
});

const DIGIT_TEXT_ID = "coin-viewer-digit";

type CoinViewerProps = {
  /** Minca z dát hry (číslica v `secretCode`). */
  item: InventoryItem;
  /** Prvok, na ktorý sa po zatvorení vráti zameranie. */
  returnFocusId: string;
  onClose: () => void;
};

/**
 * Okno mince z fontány (kapitola II, scéna 2): rovnaký vzhľad ako „Prezrieť
 * predmet“ v kapitole I.
 * - 3D minca otočená lícom (fontánou) k hráčovi; číslicu na rube nájde, keď
 *   mincu otočí (prstom aj šípkami).
 * - Bez 3D (?bez3d, bez WebGL, pri chybe) a pri vypnutých animáciách obrázky
 *   líca a rubu (rub s vyrytou číslicou) a veta s číslicou.
 * - Čítačka dostane vetu s číslicou v každom režime (3D kresba je pre ňu iba
 *   skupina na otáčanie s popisom).
 * Číslica sa číta za behu z dát (`secretCode`); okno nemá zvuky ani vibrácie.
 */
export function CoinViewer({ item, returnFocusId, onClose }: CoinViewerProps) {
  const digit = item.secretCode ?? "";
  const reducedMotion = useReducedMotion();
  const [can3D] = useState(() => canUse3D());
  const [has3DFailed, setHas3DFailed] = useState(false);
  const use3D = can3D && !reducedMotion && !has3DFailed;
  const textRef = useRef<HTMLParagraphElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onCloseRef.current();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.getElementById(returnFocusId)?.focus({ preventScroll: true });
    };
  }, [returnFocusId]);

  // Bez 3D sa zameria veta s číslicou (v 3D sa zameria minca).
  useEffect(() => {
    if (!use3D) {
      textRef.current?.focus({ preventScroll: true });
    }
  }, [use3D]);

  const digitText = `Na rube mince je vyrytá číslica: ${digit}`;

  return createPortal(
    <div
      data-coin-viewer={item.id}
      data-coin-mode={use3D ? "3d" : "2d"}
      className="fixed inset-0 z-[100] overflow-y-auto bg-black/90 px-4 py-6 backdrop-blur-sm"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="coin-viewer-title"
        className="mx-auto flex w-full max-w-md flex-col items-center rounded-3xl border border-amber-300/25 bg-slate-950 p-5 text-center shadow-2xl shadow-black/70"
      >
        <p className="text-[0.65rem] font-bold uppercase tracking-[0.35em] text-amber-400/80">
          Prezrieť predmet
        </p>
        <h2 id="coin-viewer-title" className="mt-2 text-xl font-black text-amber-100">
          {item.icon} {item.title}
        </h2>
        <p className="mt-3 text-sm leading-6 text-slate-300">{item.description}</p>

        {use3D ? (
          <div className="relative mt-5 aspect-square w-full max-w-[18rem]">
            <InspectErrorBoundary onError={() => setHas3DFailed(true)}>
              <Coin3DView
                digit={digit}
                describedBy={DIGIT_TEXT_ID}
                onFailure={() => setHas3DFailed(true)}
              />
            </InspectErrorBoundary>
          </div>
        ) : (
          // Bez 3D: líce a rub vedľa seba (obrázky sú pre čítačku skryté, číslicu dostane vo vete).
          <div aria-hidden="true" className="mt-5 grid w-full grid-cols-2 gap-3">
            {(
              [
                ["obverse", "Líce", getCoinObverseSvg()],
                ["reverse", "Rub", getCoinReverseSvg(digit)],
              ] as const
            ).map(([side, caption, svg]) => (
              <figure key={side} className="flex flex-col items-center">
                {/* eslint-disable-next-line @next/next/no-img-element -- kresba z kódu (SVG), nie fotografia */}
                <img
                  data-coin-image={side}
                  src={getSvgDataUrl(svg)}
                  alt=""
                  className="aspect-square w-full rounded-full shadow-[0_10px_30px_rgba(0,0,0,0.6)]"
                />
                <figcaption className="mt-2 text-xs font-bold uppercase tracking-[0.2em] text-amber-300/80">
                  {caption}
                </figcaption>
              </figure>
            ))}
          </div>
        )}

        {use3D && (
          <p className="mt-3 text-xs leading-5 text-slate-400">Ťahaj a otáčaj mincu. Prezri si aj rub.</p>
        )}

        <p
          ref={textRef}
          id={DIGIT_TEXT_ID}
          data-coin-digit-text
          tabIndex={-1}
          className={
            use3D
              ? "sr-only"
              : "mt-4 rounded-2xl border border-amber-300/30 bg-amber-400/10 px-4 py-3 text-sm font-bold leading-6 text-amber-100 outline-none"
          }
        >
          {digitText}
        </p>

        <div className="mt-5 w-full">
          <ActionButton onClick={onClose} className="motion-reduce:transition-none motion-reduce:active:scale-100">
            Zavrieť
          </ActionButton>
        </div>
      </div>
    </div>,
    document.body
  );
}
