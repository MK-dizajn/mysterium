"use client";

import { useId, useState } from "react";
import { CoinViewer } from "./CoinViewer";
import { useFountainCoin } from "./FountainCoinContext";
import { FountainWater } from "./FountainWater";

/** Obrázok Ganymedovej fontány (Gemini, docs/nahlady/fontana-ganymed-ilustracia.jpeg, zmenšený). */
export const FOUNTAIN_IMAGE_SRC = "/images/chapter-two/fontana-ganymed.webp";

/** Rozmery obrázka (pomer 4 : 5). */
export const FOUNTAIN_VIEW = { width: 1000, height: 1251 };

/** Kde leží minca v bazéne (súradnice obrázka). */
const COIN_AT = { x: 520, y: 985 };

type FountainArtProps = {
  /** Rozsvietená fontána s tečúcou vodou (po mini hre); inak stmavená a suchá. */
  lit: boolean;
  /**
   * Minca: „falling“ = padne z vrchnej nádrže do bazéna (mini hra),
   * „resting“ = leží v bazéne (História miesta). Bez číslice na obrázku.
   */
  coin?: "falling" | "resting";
  /** Popis pre čítačku; bez neho je obrázok skrytý (popis je inde). */
  label?: string;
  className?: string;
};

/**
 * Ganymedova fontána (kapitola II, scéna 2): obrázok so stmavujúcou vrstvou.
 * Stmavenie je polopriehľadný obdĺžnik cez obrázok (nie filter), aby fungoval
 * aj v Safari na iPhone. Rozsvietenie trvá 0,8 s, pri vypnutých animáciách
 * hneď (app/globals.css). Voda je plátno nad obrázkom (FountainWater).
 * Na mincu sa dá ťuknúť (aj Tab a Enter), ak ju dodá FountainCoinProvider:
 * otvorí sa okno mince (CoinViewer). Obrázok nemá text ani čísla.
 */
export function FountainArt({ lit, coin, label, className = "" }: FountainArtProps) {
  const coinItem = useFountainCoin();
  const [isCoinOpen, setIsCoinOpen] = useState(false);
  const coinButtonId = `fountain-coin-${useId().replace(/:/g, "")}`;
  const canOpenCoin = Boolean(lit && coin && coinItem?.coinView && coinItem.secretCode);

  return (
    <div data-fountain-wrap className="relative">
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
        {coin && (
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

      {canOpenCoin && coinItem && (
        <button
          id={coinButtonId}
          type="button"
          data-fountain-coin-button
          onClick={() => setIsCoinOpen(true)}
          aria-label={`Prezrieť: ${coinItem.title}`}
          style={{
            left: `${(COIN_AT.x / FOUNTAIN_VIEW.width) * 100}%`,
            top: `${(COIN_AT.y / FOUNTAIN_VIEW.height) * 100}%`,
          }}
          className="absolute h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
        />
      )}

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
