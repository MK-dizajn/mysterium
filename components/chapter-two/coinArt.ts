import { COIN_OBVERSE_SOURCE, COIN_REVERSE_SOURCE } from "./coinFaces";

/**
 * Kresba mince z fontány (kapitola II, scéna 2) ako SVG text: rovnaká kresba
 * pre 3D textúry aj pre obrázky bez 3D.
 * - Líce: Ganymedova fontána (coinFaces.ts), bez textu a čísel.
 * - Rub: priečelie divadla a pod ním krúžok s vyrytou číslicou (číslica
 *   prichádza za behu z dát hry, nikde inde nie je napísaná).
 * - Hrana: jemné ryhy.
 * Kresby majú pevne zadané farby, bez filtrov (Safari). Štvorcová kresba:
 * kruhová plocha 3D mince z nej použije vpísaný kruh.
 */

/** Rozmer kresby (viewBox) – súradnice krúžku na číslicu sú v ňom. */
const COIN_VIEW_SIZE = 512;

/** Rozlíšenie 3D textúry: dvojnásobok kresby, aby číslica bola ostrá aj pri priblížení. */
export const COIN_TEXTURE_SIZE = 1024;

/** Krúžok na číslicu na rube (pod priečelím divadla). */
const DIGIT_SLOT = { x: 256, y: 402 };
const DIGIT_FONT_SIZE = 34;

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Kresba v danom rozmere (viewBox ostáva, mení sa iba šírka a výška). */
function withSize(svg: string, size: number) {
  return svg.replace(
    `width="${COIN_VIEW_SIZE}" height="${COIN_VIEW_SIZE}"`,
    `width="${size}" height="${size}"`
  );
}

/** Pridá obsah na koniec kresby (pred posledné uzavretie </svg>). */
function appendToSvg(svg: string, content: string) {
  const end = svg.lastIndexOf("</svg>");

  return `${svg.slice(0, end)}${content}${svg.slice(end)}`;
}

/** Líce: fontána (bez textu a čísel). */
export function getCoinObverseSvg(size = COIN_VIEW_SIZE) {
  return withSize(COIN_OBVERSE_SOURCE, size);
}

/**
 * Rub: priečelie divadla a v krúžku pod ním vyrytá číslica (z dát hry, za
 * behu). Vyrytie bez filtrov: tmavá drážka hore vľavo, svetlá hrana dole
 * vpravo a samotná číslica vo farbe mince – nenápadná, čitateľná zblízka.
 */
export function getCoinReverseSvg(digit: string, size = COIN_VIEW_SIZE) {
  const safeDigit = escapeXml(digit);
  const { x, y } = DIGIT_SLOT;
  const baseline = y + DIGIT_FONT_SIZE * 0.35;
  const font = `font-family="Georgia, 'Times New Roman', serif" font-size="${DIGIT_FONT_SIZE}" font-weight="700" text-anchor="middle"`;

  return withSize(
    appendToSvg(
      COIN_REVERSE_SOURCE,
      // Kresba musí byť platné XML (atribút s hodnotou), inak sa obrázok rubu nenačíta.
      `<g data-coin-digit="">`
        + `<text x="${x - 1}" y="${baseline - 1}" ${font} fill="#2e1f0b" fill-opacity="0.75">${safeDigit}</text>`
        + `<text x="${x + 1}" y="${baseline + 1}" ${font} fill="#f3dca0" fill-opacity="0.45">${safeDigit}</text>`
        + `<text x="${x}" y="${baseline}" ${font} fill="#c49a4e">${safeDigit}</text>`
        + `</g>`
    ),
    size
  );
}

/** Hrana: jemné zvislé ryhy (opakovaná dlaždica). */
export function getCoinEdgeSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 64" width="16" height="64"><rect width="16" height="64" fill="#b8862c"/><rect x="0" width="5" height="64" fill="#7a5512"/><rect x="6" width="3" height="64" fill="#e8c46e" opacity="0.8"/></svg>`;
}

/** SVG ako adresa obrázka (pre obrázky bez 3D a pre obrad s mincou). */
export function getSvgDataUrl(svg: string) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
