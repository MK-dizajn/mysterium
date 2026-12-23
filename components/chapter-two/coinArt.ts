/**
 * Kresba mince z fontány (kapitola II, scéna 2) ako SVG text: rovnaká kresba
 * pre 3D textúry aj pre obrázok bez 3D.
 * - Líce: osemcípa hviezda a bodkovaný okraj, bez textu a čísel.
 * - Rub: vyrytá číslica (prichádza za behu z dát hry) a bodkovaný okraj.
 * - Hrana: jemné ryhy.
 * Štvorcová kresba: kruhová plocha 3D mince z nej použije vpísaný kruh.
 */

export const COIN_TEXTURE_SIZE = 512;

const C = COIN_TEXTURE_SIZE / 2;

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function point(radius: number, angle: number) {
  return `${(C + radius * Math.cos(angle)).toFixed(1)},${(C + radius * Math.sin(angle)).toFixed(1)}`;
}

/** Spoločný podklad: mosadzný kruh, okraje a bodkovaný prstenec. */
function getCoinBase(idPrefix: string) {
  const dots = Array.from({ length: 48 }, (_, index) => {
    const angle = (index / 48) * Math.PI * 2;
    const [x, y] = point(206, angle).split(",");

    return `<circle cx="${x}" cy="${y}" r="5" fill="#7a5512"/><circle cx="${(Number(x) - 1.5).toFixed(1)}" cy="${(Number(y) - 1.5).toFixed(1)}" r="2" fill="#f6e1a6" opacity="0.6"/>`;
  }).join("");

  return `<defs><radialGradient id="${idPrefix}-g" cx="38%" cy="32%" r="78%"><stop offset="0" stop-color="#f4dc9a"/><stop offset="0.5" stop-color="#cf9d36"/><stop offset="1" stop-color="#86601a"/></radialGradient></defs>`
    + `<rect width="${COIN_TEXTURE_SIZE}" height="${COIN_TEXTURE_SIZE}" fill="#9c7020"/>`
    + `<circle cx="${C}" cy="${C}" r="${C}" fill="url(#${idPrefix}-g)"/>`
    + `<circle cx="${C}" cy="${C}" r="236" fill="none" stroke="#6e4c10" stroke-width="7"/>`
    + `<circle cx="${C}" cy="${C}" r="228" fill="none" stroke="#f6e1a6" stroke-width="2" opacity="0.5"/>`
    + dots
    + `<circle cx="${C}" cy="${C}" r="186" fill="none" stroke="#7a5512" stroke-width="3" opacity="0.8"/>`;
}

function wrapSvg(content: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${COIN_TEXTURE_SIZE} ${COIN_TEXTURE_SIZE}" width="${COIN_TEXTURE_SIZE}" height="${COIN_TEXTURE_SIZE}">${content}</svg>`;
}

/** Osemcípa hviezda (8 dlhých lúčov striedaných s krátkymi zárezmi). */
function getStarPoints(outer: number, inner: number) {
  return Array.from({ length: 16 }, (_, index) => {
    const angle = -Math.PI / 2 + (index / 16) * Math.PI * 2;

    return point(index % 2 === 0 ? outer : inner, angle);
  }).join(" ");
}

/** Líce: osemcípa hviezda s plastickým tieňom, bez textu a čísel. */
export function getCoinObverseSvg(idPrefix = "coin-front") {
  return wrapSvg(
    getCoinBase(idPrefix)
      + `<polygon points="${getStarPoints(158, 62)}" transform="translate(4 5)" fill="#6e4c10" opacity="0.55"/>`
      + `<polygon points="${getStarPoints(158, 62)}" fill="#e2b85a" stroke="#7a5512" stroke-width="4" stroke-linejoin="round"/>`
      + `<polygon points="${getStarPoints(150, 58)}" fill="none" stroke="#f8e7b4" stroke-width="2" opacity="0.6"/>`
      + `<circle cx="${C}" cy="${C}" r="26" fill="#c99332" stroke="#7a5512" stroke-width="4"/>`
  );
}

/** Rub: vyrytá číslica v strede (číslica z dát hry, za behu). */
export function getCoinReverseSvg(digit: string, idPrefix = "coin-back") {
  const fontSize = 250;
  const y = C + fontSize * 0.35;
  const safeDigit = escapeXml(digit);
  const font = `font-family="Georgia, 'Times New Roman', serif" font-size="${fontSize}" font-weight="700" text-anchor="middle"`;

  return wrapSvg(
    getCoinBase(idPrefix)
      // Vyrytie: svetlý okraj dole vpravo, tmavá drážka navrchu.
      + `<text x="${C + 4}" y="${y + 5}" ${font} fill="#f6e1a6" opacity="0.7">${safeDigit}</text>`
      + `<text x="${C}" y="${y}" ${font} fill="#5e400c">${safeDigit}</text>`
  );
}

/** Hrana: jemné zvislé ryhy (opakovaná dlaždica). */
export function getCoinEdgeSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 64" width="16" height="64"><rect width="16" height="64" fill="#b8862c"/><rect x="0" width="5" height="64" fill="#7a5512"/><rect x="6" width="3" height="64" fill="#e8c46e" opacity="0.8"/></svg>`;
}

/** SVG ako adresa obrázka (pre obrázok bez 3D). */
export function getSvgDataUrl(svg: string) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
