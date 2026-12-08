/**
 * Pátračova strana z denníka (scéna 3) ako SVG text – jediný zdroj kresby
 * pre 2D aj 3D. Líce: perokresba lekárnických váh a rada „Čokoľvek robíš,
 * mysli na koniec“ (bez latinskej vety a roku, 8. 12. 2026). Rub: poznámky
 * s podčiarknutou číslicou.
 */

import { escapeXml, getHandwrittenDigit, getPaperBackground } from "./paper";

export const JOURNAL_PAGE_WIDTH = 300;
export const JOURNAL_PAGE_HEIGHT = 400;

/** Stred podčiarknutej číslice na rube (v jednotkách kresby). */
export const JOURNAL_PAGE_DIGIT_X = 240;
export const JOURNAL_PAGE_DIGIT_Y = 300;

const INK = "#3b2a12";
const HAND = "Georgia, 'Times New Roman', serif";

function getRuledLines() {
  return Array.from({ length: 14 }, (_, index) => 72 + index * 22)
    .map(
      (y) =>
        `<line x1="16" y1="${y}" x2="284" y2="${y}" stroke="#b9a06a" stroke-width="1" opacity="0.35"/>`
    )
    .join("")
    + `<line x1="40" y1="20" x2="40" y2="380" stroke="#b5574a" stroke-width="1.5" opacity="0.4"/>`;
}

/** Perokresba lekárnických váh (bez čísel a nápisov). */
function getScalesSketch() {
  const line = `fill="none" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round"`;

  return `<g opacity="0.88">`
    // Podstavec, stĺpik, vidlica a čap.
    + `<path d="M112,224 H188 M118,224 Q120,214 136,212 H164 Q180,214 182,224" ${line} stroke-width="1.6"/>`
    + `<path d="M150,212 V112" ${line} stroke-width="2.2"/>`
    + `<path d="M144,118 Q144,100 150,96 Q156,100 156,118" ${line} stroke-width="1.2"/>`
    + `<circle cx="150" cy="108" r="3.2" ${line} stroke-width="1.2"/>`
    + `<path d="M150,104 L150,86" ${line} stroke-width="1.2"/>`
    // Ramienko.
    + `<path d="M88,108 Q150,104 212,108" ${line} stroke-width="1.8"/>`
    + `<circle cx="88" cy="108" r="2.6" fill="${INK}"/><circle cx="212" cy="108" r="2.6" fill="${INK}"/>`
    // Retiazky a misky.
    + `<path d="M88,110 L66,170 M88,110 L110,170 M212,110 L190,170 M212,110 L234,170" ${line} stroke-width="0.9" stroke-dasharray="3 2"/>`
    + `<path d="M62,170 Q88,192 114,170 Z M186,170 Q212,192 238,170 Z" ${line} stroke-width="1.4"/>`
    // Šrafovanie misiek.
    + `<path d="M74,176 L80,172 M82,180 L90,173 M92,180 L100,173 M198,176 L204,172 M206,180 L214,173 M216,180 L224,173" ${line} stroke-width="0.6" opacity="0.7"/>`
    + `</g>`;
}

function getFrontContent() {
  return getRuledLines()
    + `<text x="150" y="52" text-anchor="middle" font-family="${HAND}" font-size="18" font-style="italic" font-weight="700" fill="${INK}">Lekáreň U Salvátora</text>`
    + getScalesSketch()
    + `<text x="150" y="266" text-anchor="middle" font-family="${HAND}" font-size="17" font-style="italic" fill="${INK}">Čokoľvek robíš,</text>`
    + `<text x="150" y="292" text-anchor="middle" font-family="${HAND}" font-size="17" font-style="italic" fill="${INK}">mysli na koniec.</text>`
    // Atramentová škvrna
    + `<circle cx="238" cy="342" r="9" fill="${INK}" opacity="0.22"/>`
    + `<circle cx="250" cy="350" r="3" fill="${INK}" opacity="0.18"/>`;
}

function getBackContent(digit: string, isDigitFound: boolean) {
  const lines = [
    "Pri lekárni som pochopil,",
    "že každé tajomstvo má",
    "svoj začiatok aj koniec.",
    "Koniec už poznám. Začiatok",
    "si musím zapísať, aby",
    "som ho nestratil.",
  ];

  const body = lines
    .map(
      (line, index) =>
        `<text x="52" y="${108 + index * 22}" font-family="${HAND}" font-size="14" font-style="italic" fill="${INK}">${escapeXml(line)}</text>`
    )
    .join("");

  return getRuledLines()
    + `<text x="150" y="52" text-anchor="middle" font-family="${HAND}" font-size="16" font-style="italic" fill="${INK}">Poznámky</text>`
    + body
    // Poznámka na okraji s podčiarknutou číslicou
    + `<text x="196" y="${JOURNAL_PAGE_DIGIT_Y + 9}" text-anchor="end" font-family="${HAND}" font-size="14" font-style="italic" fill="${INK}">Môj prvý krok:</text>`
    + getHandwrittenDigit(digit, JOURNAL_PAGE_DIGIT_X, JOURNAL_PAGE_DIGIT_Y + 10, isDigitFound)
    + `<line x1="${JOURNAL_PAGE_DIGIT_X - 13}" y1="${JOURNAL_PAGE_DIGIT_Y + 17}" x2="${JOURNAL_PAGE_DIGIT_X + 13}" y2="${JOURNAL_PAGE_DIGIT_Y + 19}" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`;
}

export function getJournalPageSvg(
  side: "front" | "hidden",
  digit: string,
  isDigitFound: boolean
) {
  const content =
    side === "front"
      ? getFrontContent()
      : getBackContent(digit, isDigitFound);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${JOURNAL_PAGE_WIDTH} ${JOURNAL_PAGE_HEIGHT}" width="${JOURNAL_PAGE_WIDTH}" height="${JOURNAL_PAGE_HEIGHT}">`
    + getPaperBackground(`journal-paper-${side}`, JOURNAL_PAGE_WIDTH, JOURNAL_PAGE_HEIGHT)
    + content
    + `</svg>`;
}
