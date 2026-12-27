"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { soundManager } from "../../lib/soundManager";
import type { ShadowPlateView } from "../../types/game";
import { ShadowPlateArt } from "../items/ShadowPlateArt";
import { getCoinObverseSvg, getSvgDataUrl } from "./coinArt";
import { CoinViewer } from "./CoinViewer";
import { useFountainCoin } from "./FountainCoinContext";
import { FountainWater } from "./FountainWater";

/** Obrázok Ganymedovej fontány (Gemini, docs/nahlady/fontana-ganymed-ilustracia.jpeg, zmenšený). */
export const FOUNTAIN_IMAGE_SRC = "/images/chapter-two/fontana-ganymed.webp";

/** Rozmery obrázka (pomer 4 : 5). */
export const FOUNTAIN_VIEW = { width: 1000, height: 1251 };

/** Kde leží minca v bazéne (súradnice obrázka; vpravo od podstavca, ďaleko od výklenku na obruči). */
const COIN_AT = { x: 690, y: 993 };

/** Okrúhly výklenok v strede hornej plochy spodnej obruče bazéna (zmestí sa doň líce mince). */
const RECESS = { x: 500, y: 1042, r: 16 };

/** Kus bočnej steny obruče priamo pod výklenkom; odsunie sa a za ním je skrýša s doskou. */
const SLAB = { x: 500, y: 1098, width: 76, height: 46 };

/** Priemer mince počas obradu (súradnice obrázka), presne do výklenku. */
const RITUAL_COIN_SIZE = RECESS.r * 2;

/**
 * Časy obradu v ms od ťuknutia (spolu asi 3 s, HistoryScreen prepne na koniec
 * po KEY_RITUAL_MS): priblíženie k obruči, let mince do výklenku, otočenie
 * mince ako kľúča, odsunutie kusu steny, záblesk dosky a návrat mince.
 */
export const KEY_RITUAL_MS = 3000;
// Priblíženie trvá 0,6 s (app/globals.css, .fountain-stage), potom let mince.
const MOVE = { delay: 600, duration: 800 };
const TURN = { delay: 1400, duration: 500 };
const SLIDE = { delay: 1900, duration: 700 };
const PLATE_GLOW = { delay: 2400, duration: 600 };
const COIN_RETURN = { delay: 2600, duration: 400 };

/** Stav obradu: čaká na mincu, prebieha, skrýša otvorená. */
export type FountainKeyPhase = "waiting" | "playing" | "open";

export type FountainKeyRitualProps = {
  phase: FountainKeyPhase;
  /** Tlačidlo na výklenku („Vložiť mincu“) pre ťuknutie, klávesnicu a čítačku. */
  buttonLabel: string;
  /** Kresba dosky v skrýši (z dát predmetu). */
  plate?: ShadowPlateView;
  onInsert: () => void;
};

type FountainArtProps = {
  /** Rozsvietená fontána s tečúcou vodou (po mini hre); inak stmavená a suchá. */
  lit: boolean;
  /**
   * Minca: „falling“ = padne z vrchnej nádrže do bazéna (mini hra),
   * „resting“ = leží v bazéne (História miesta). Bez číslice na obrázku.
   */
  coin?: "falling" | "resting";
  /** Obrad s mincou na spodnej obruči (História miesta, kapitola II, scéna 2). */
  keyRitual?: FountainKeyRitualProps;
  /** Popis pre čítačku; bez neho je obrázok skrytý (popis je inde). */
  label?: string;
  className?: string;
};

function percentX(x: number) {
  return `${(x / FOUNTAIN_VIEW.width) * 100}%`;
}

function percentY(y: number) {
  return `${(y / FOUNTAIN_VIEW.height) * 100}%`;
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Ganymedova fontána (kapitola II, scéna 2): obrázok so stmavujúcou vrstvou.
 * Stmavenie je polopriehľadný obdĺžnik cez obrázok (nie filter), aby fungoval
 * aj v Safari na iPhone. Rozsvietenie trvá 0,8 s, pri vypnutých animáciách
 * hneď (app/globals.css). Voda je plátno nad obrázkom (FountainWater).
 * Na mincu sa dá ťuknúť (aj Tab a Enter), ak ju dodá FountainCoinProvider:
 * otvorí sa okno mince (CoinViewer). Obrázok nemá text ani čísla.
 *
 * Obrad s mincou (keyRitual): na hornej ploche spodnej obruče svieti okrúhly
 * výklenok (tlačidlo „Vložiť mincu“). Po ťuknutí sa obraz priblíži k obruči,
 * minca lícom navrch vletí do výklenku a otočí sa, kus bočnej steny obruče
 * pod výklenkom sa odsunie a za ním
 * zažiari doska; minca sa potom vráti do Inventára. Pohyb robí prehliadač
 * (Web Animations, iba transform a priehľadnosť), bez filtrov. Pri vypnutých
 * animáciách hneď koniec. Číslica sa nikdy neukáže – minca je vidieť iba lícom.
 */
export function FountainArt({ lit, coin, keyRitual, label, className = "" }: FountainArtProps) {
  const coinItem = useFountainCoin();
  const [isCoinOpen, setIsCoinOpen] = useState(false);
  const coinButtonId = `fountain-coin-${useId().replace(/:/g, "")}`;
  const phase = keyRitual?.phase;
  const isRitualActive = phase === "playing" || phase === "open";
  const canOpenCoin = Boolean(lit && coin && !isRitualActive && coinItem?.coinView && coinItem.secretCode);
  const moverRef = useRef<HTMLDivElement>(null);
  const ritualCoinRef = useRef<HTMLImageElement>(null);
  const slabRef = useRef<HTMLDivElement>(null);
  const plateRef = useRef<HTMLDivElement>(null);
  const hasKeyRitual = Boolean(keyRitual);
  const obverseUrl = useMemo(() => (hasKeyRitual ? getSvgDataUrl(getCoinObverseSvg()) : ""), [hasKeyRitual]);

  // Obrad: pohyb mince, kusu steny a dosky (iba počas „playing“), zvuky pri dopade a posune.
  useEffect(() => {
    if (phase !== "playing") {
      return;
    }

    if (prefersReducedMotion()) {
      soundManager.play("fountain-coin-insert");
      return;
    }

    const dx = ((RECESS.x - COIN_AT.x) / FOUNTAIN_VIEW.width) * 100;
    const dy = ((RECESS.y - COIN_AT.y) / FOUNTAIN_VIEW.height) * 100;
    const timing = (step: { delay: number; duration: number }, easing = "ease-in-out"): KeyframeAnimationOptions => ({
      ...step,
      easing,
      fill: "both",
    });
    const animations = [
      // Let z bazéna do výklenku s malým oblúkom nahor.
      moverRef.current?.animate(
        [
          { transform: "translate(0, 0)" },
          { transform: `translate(${dx / 2}%, ${dy / 2 - 3}%)` },
          { transform: `translate(${dx}%, ${dy}%)` },
        ],
        timing(MOVE)
      ),
      // Otočenie ako kľúč, potom návrat do Inventára (zmizne).
      ritualCoinRef.current?.animate(
        [{ transform: "rotate(0deg)" }, { transform: "rotate(90deg)" }],
        timing(TURN)
      ),
      ritualCoinRef.current?.animate(
        [{ opacity: 1 }, { opacity: 0 }],
        timing(COIN_RETURN, "ease-in")
      ),
      slabRef.current?.animate(
        [{ transform: "translateX(0)" }, { transform: "translateX(105%)" }],
        timing(SLIDE)
      ),
      plateRef.current?.animate(
        [{ opacity: 0.55 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }],
        timing(PLATE_GLOW)
      ),
    ];

    const insertTimer = window.setTimeout(() => soundManager.play("fountain-coin-insert"), TURN.delay);
    const slideTimer = window.setTimeout(() => soundManager.play("fountain-stone-slide"), SLIDE.delay);

    return () => {
      window.clearTimeout(insertTimer);
      window.clearTimeout(slideTimer);
      animations.forEach((animation) => animation?.cancel());
    };
  }, [phase]);

  return (
    <div data-fountain-wrap className="relative overflow-hidden">
      <div
        data-fountain-stage
        data-fountain-zoomed={phase === "playing" ? "true" : "false"}
        className={`fountain-stage${phase === "playing" ? " is-zoomed" : ""}`}
        style={{ transformOrigin: `${percentX((RECESS.x + COIN_AT.x) / 2)} ${percentY(RECESS.y + 10)}` }}
      >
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
          {coin && !isRitualActive && (
            <g
              data-fountain-coin={coin}
              className={`fountain-coin${coin === "resting" ? " is-resting" : ""}`}
            >
              <ellipse cx={COIN_AT.x} cy={COIN_AT.y} rx="17" ry="15" fill="#c9962e" stroke="#7a5512" strokeWidth="3" />
              <ellipse cx={COIN_AT.x - 6} cy={COIN_AT.y - 5} rx="7" ry="5" fill="#f3d58a" opacity="0.8" />
            </g>
          )}
        </svg>

        {lit && <FountainWater paused={isCoinOpen} />}

        {keyRitual && (
          <div data-fountain-key={keyRitual.phase} aria-hidden="true" className="pointer-events-none absolute inset-0">
            {/* Skrýša za kusom steny: tmavý otvor a doska (po obrade je doska v Inventári). */}
            <div
              className="absolute -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[2px] bg-[#1a140c] shadow-[inset_0_2px_4px_rgba(0,0,0,0.8)]"
              style={{
                left: percentX(SLAB.x),
                top: percentY(SLAB.y),
                width: percentX(SLAB.width),
                height: percentY(SLAB.height),
              }}
            >
              {keyRitual.plate && keyRitual.phase === "playing" && (
                <div ref={plateRef} data-fountain-plate className="flex h-full w-full items-center justify-center p-[8%]">
                  <ShadowPlateArt
                    numeral={keyRitual.plate.numeral}
                    cutout={keyRitual.plate.cutout}
                    rimSymbol={keyRitual.plate.rimSymbol}
                    isThumb
                    className="h-full w-auto"
                  />
                </div>
              )}
              {/* Kus bočnej steny obruče: pred obradom zakrýva skrýšu, potom je odsunutý. */}
              <div
                ref={slabRef}
                data-fountain-slab
                className="absolute inset-0 rounded-[2px] border border-[#6f6350]/60 bg-gradient-to-b from-[#d2c4aa] via-[#bcac90] to-[#a29378]"
                style={keyRitual.phase === "open" ? { transform: "translateX(105%)" } : undefined}
              />
            </div>

            {/* Výklenok: tmavý kruh s okrajom; kým čaká na mincu, jemne žiari. */}
            <div
              data-fountain-recess
              className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#f3dca0]/70 bg-[radial-gradient(circle_at_45%_40%,#3a2a14,#120c05)] shadow-[inset_0_2px_3px_rgba(0,0,0,0.9)]"
              style={{
                left: percentX(RECESS.x),
                top: percentY(RECESS.y),
                width: percentX(RECESS.r * 2),
                aspectRatio: "1 / 1",
              }}
            >
              {keyRitual.phase === "waiting" && (
                <span className="fountain-recess-glow absolute -inset-[35%] rounded-full border-2 border-amber-200/80 shadow-[0_0_10px_rgba(253,230,138,0.8)]" />
              )}
            </div>

            {/* Minca počas obradu (iba líce, bez číslice). */}
            {keyRitual.phase === "playing" && (
              <div ref={moverRef} data-fountain-ritual-coin className="absolute inset-0">
                {/* eslint-disable-next-line @next/next/no-img-element -- kresba z kódu (SVG), nie fotografia */}
                <img
                  ref={ritualCoinRef}
                  src={obverseUrl}
                  alt=""
                  className="absolute rounded-full shadow-[0_2px_4px_rgba(0,0,0,0.6)]"
                  // Stred mince na COIN_AT cez okraje (transform patrí otáčaniu); okraje v % sú zo šírky.
                  style={{
                    left: percentX(COIN_AT.x),
                    top: percentY(COIN_AT.y),
                    width: percentX(RITUAL_COIN_SIZE),
                    marginLeft: `-${percentX(RITUAL_COIN_SIZE / 2)}`,
                    marginTop: `-${percentX(RITUAL_COIN_SIZE / 2)}`,
                    aspectRatio: "1 / 1",
                  }}
                />
              </div>
            )}
          </div>
        )}

        {canOpenCoin && coinItem && (
          <button
            id={coinButtonId}
            type="button"
            data-fountain-coin-button
            onClick={() => setIsCoinOpen(true)}
            aria-label={`Prezrieť: ${coinItem.title}`}
            style={{ left: percentX(COIN_AT.x), top: percentY(COIN_AT.y) }}
            className="absolute h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
          />
        )}

        {keyRitual?.phase === "waiting" && (
          <button
            type="button"
            data-fountain-recess-button
            onClick={keyRitual.onInsert}
            aria-label={keyRitual.buttonLabel}
            style={{ left: percentX(RECESS.x), top: percentY(RECESS.y) }}
            className="absolute h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
          />
        )}
      </div>

      {isCoinOpen && coinItem && (
        <CoinViewer
          item={coinItem}
          returnFocusId={coinButtonId}
          onClose={() => setIsCoinOpen(false)}
        />
      )}
    </div>
  );
}
