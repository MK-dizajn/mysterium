/**
 * Kresba mini hry „Tajný atrament“ (scéna 5, Kus mapy: námestie) ako SVG text.
 * Zadná strana mapy: starý papier s prehybmi, škvrnami a natrhnutým okrajom.
 * Neviditeľný atrament má tri vrstvy: hnedá prerušovaná čiara (pátračova trasa),
 * veterná ružica s ôsmimi lúčmi a stred ružice s číslicou. Číslica je iba v strede
 * ružice, nikde inde. Sviečka v mosadznom svietniku je samostatná kresba.
 *
 * Kresba schválená 9. 12. 2026 (krok A). Rozmery, ružica a trasa sú v logike hry
 * (engine/minigames/secretInk.ts), aby kresba a mriežka tepla sedeli presne.
 * Počas hry sa stred s číslicou nekreslí vôbec; objaví sa až pri odhalení.
 */

import {
  SECRET_INK_CELL,
  SECRET_INK_CENTER_R,
  SECRET_INK_HEIGHT,
  SECRET_INK_ROSE,
  SECRET_INK_WIDTH,
  getSecretInkCellCenter,
  getSecretInkTrailPath,
} from "../../engine/minigames/secretInk";
import { getSquareMapFrontContent } from "../items/art/mapArt";
import { escapeXml } from "../items/art/paper";

export { SECRET_INK_CENTER_R, SECRET_INK_HEIGHT, SECRET_INK_ROSE, SECRET_INK_WIDTH };

/** Pátračova trasa: od ľavého okraja cez prehyb k ružici. */
export const SECRET_INK_TRAIL = getSecretInkTrailPath();

const PAPER_LIGHT = "#efe0bd";
const PAPER_MID = "#e0cb9c";
const PAPER_EDGE = "#c4a46b";
/** Atrament po zohriatí: svetlohnedý a pri dlhšom teple tmavohnedý. */
const INK_WARM = "#a8692e";
const INK_DARK = "#5e3414";
/** Stopa tepla na papieri: jemné zhnednutie, oveľa svetlejšie ako atrament. */
export const HEAT_TRACE = "#a0703a";
export const HEAT_TRACE_OPACITY = 0.2;

export type SecretInkLayers = {
  /** Viditeľnosť čiary, ružice a stredu s číslicou (0 až 1). */
  trail: number;
  rose: number;
  center: number;
};

export type SecretInkOptions = {
  idPrefix: string;
  digit: string;
  layers: SecretInkLayers;
  /**
   * Zohriate bunky mriežky (index → teplo 1 alebo 2). Bez nich je atrament
   * viditeľný všade podľa vrstiev (odhalenie a pokojný obrázok).
   */
  heat?: ReadonlyMap<number, number>;
  /** Maska tepla nakreslená mimo tejto kresby (id prvku mask v dokumente). */
  maskId?: string;
  /** Stred ružice sa práve vynára (animácia pri odhalení). */
  centerAnimated?: boolean;
  /** Teplý svetelný kruh pod plameňom (poloha v jednotkách kresby). */
  glow?: { x: number; y: number };
  /** Rozžiarené miesto pre 3. nápovedu (stred ružice). */
  hintGlow?: boolean;
  /** Pokojný obrázok po hre: tmavší atrament, číslica zvýraznená, bez sviečky. */
  still?: boolean;
};

/** Natrhnutý pravý a dolný okraj zadnej strany (body obrysu). */
const BACK_OUTLINE: [number, number][] = (() => {
  const W = SECRET_INK_WIDTH;
  const H = SECRET_INK_HEIGHT;
  return [
    [4, 6], [W - 10, 4], [W - 6, 40], [W - 12, 58], [W - 5, 92], [W - 9, 130], [W - 4, 168], [W - 11, 204], [W - 6, 246], [W - 8, H - 6],
    [W - 44, H - 9], [W - 70, H - 4], [W - 120, H - 8], [W - 168, H - 3], [190, H - 9], [140, H - 5], [92, H - 8], [46, H - 4], [6, H - 7],
  ];
})();

/**
 * Obrys papiera. Predná strana je zrkadlom zadnej (mapa sa obracia okolo zvislej
 * osi), preto má natrhnutý ľavý a dolný okraj a po obrátení okraje sedia.
 */
function getPaperOutline(side: "back" | "front" = "back") {
  const points = side === "back" ? BACK_OUTLINE : BACK_OUTLINE.map(([x, y]) => [SECRET_INK_WIDTH - x, y]);
  return `M${points.map(([x, y]) => `${x} ${y}`).join(" L")} Z`;
}

/** Prechody papiera; na líci je prehyb hrebeň, vzadu údolie (svetlo a tieň prehodené). */
function getPaperDefs(id: string, side: "back" | "front") {
  const dark = `stop-color="#8f6d3a"`;
  const light = `stop-color="#fff6dc"`;
  const [first, second] = side === "back" ? [`${dark} stop-opacity="0.22"`, `${light} stop-opacity="0.45"`] : [`${light} stop-opacity="0.45"`, `${dark} stop-opacity="0.22"`];
  const [firstColor, secondColor] = side === "back" ? [dark, light] : [light, dark];

  return `<radialGradient id="${id}-paper" cx="${side === "back" ? 0.45 : 0.55}" cy="0.42" r="0.75"><stop offset="0" stop-color="${PAPER_LIGHT}"/><stop offset="0.7" stop-color="${PAPER_MID}"/><stop offset="1" stop-color="${PAPER_EDGE}"/></radialGradient>`
    + `<radialGradient id="${id}-stain"><stop offset="0" stop-color="#b58a4a" stop-opacity="0"/><stop offset="0.72" stop-color="#b58a4a" stop-opacity="0.08"/><stop offset="0.9" stop-color="#9c6f33" stop-opacity="0.32"/><stop offset="1" stop-color="#9c6f33" stop-opacity="0"/></radialGradient>`
    + `<radialGradient id="${id}-blot"><stop offset="0" stop-color="#a77c40" stop-opacity="0.28"/><stop offset="1" stop-color="#a77c40" stop-opacity="0"/></radialGradient>`
    + `<linearGradient id="${id}-foldv" x1="0" x2="1"><stop offset="0" ${firstColor} stop-opacity="0"/><stop offset="0.45" ${first}/><stop offset="0.55" ${second}/><stop offset="1" ${secondColor} stop-opacity="0"/></linearGradient>`
    + `<linearGradient id="${id}-foldh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8f6d3a" stop-opacity="0"/><stop offset="0.45" stop-color="#8f6d3a" stop-opacity="0.2"/><stop offset="0.55" stop-color="#fff6dc" stop-opacity="0.4"/><stop offset="1" stop-color="#fff6dc" stop-opacity="0"/></linearGradient>`
    + `<clipPath id="${id}-sheet"><path d="${getPaperOutline(side)}"/></clipPath>`;
}

/** Prehyby: papier bol zložený na štvrtiny (rovnaké miesta na oboch stranách). */
function getFolds(id: string) {
  const W = SECRET_INK_WIDTH;
  const H = SECRET_INK_HEIGHT;
  return `<rect x="${W / 2 - 7}" y="0" width="14" height="${H}" fill="url(#${id}-foldv)"/>`
    + `<rect x="0" y="${H / 2 - 7}" width="${W}" height="14" fill="url(#${id}-foldh)"/>`;
}

function getPaper(id: string) {
  return `<defs>${getPaperDefs(id, "back")}</defs>`
    + `<path d="${getPaperOutline()}" fill="url(#${id}-paper)" stroke="#a8884f" stroke-width="1.2"/>`
    + `<g clip-path="url(#${id}-sheet)">`
    + getFolds(id)
    // Škvrny: krúžok od šálky, vodný fľak a drobné bodky.
    + `<circle cx="78" cy="226" r="34" fill="url(#${id}-stain)"/>`
    + `<ellipse cx="338" cy="58" rx="46" ry="30" fill="url(#${id}-blot)"/>`
    + `<ellipse cx="128" cy="40" rx="22" ry="14" fill="url(#${id}-blot)"/>`
    + `<circle cx="244" cy="34" r="2.2" fill="#8f6d3a" opacity="0.35"/><circle cx="252" cy="40" r="1.4" fill="#8f6d3a" opacity="0.3"/>`
    + `<circle cx="40" cy="150" r="1.8" fill="#8f6d3a" opacity="0.3"/><circle cx="360" cy="268" r="2.4" fill="#8f6d3a" opacity="0.3"/>`
    + `</g>`;
}

/**
 * Predná strana mapy (náhľad schválený 9. 12. 2026): rovnaký papier ako vzadu,
 * zrkadlový natrhnutý okraj, prehyby na rovnakých miestach (aj cez kresbu),
 * škvrny zo zadnej strany jemne presvitajú, vlastné fľaky, odreté okraje,
 * kresba mierne vybledla. Obsah je pôdorys námestia bez číslic.
 */
export function getSecretInkFrontSvg(idPrefix: string) {
  const id = idPrefix;
  const W = SECRET_INK_WIDTH;
  const H = SECRET_INK_HEIGHT;
  const outline = getPaperOutline("front");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-hidden="true">`
    + `<defs>${getPaperDefs(id, "front")}<filter id="${id}-soft" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="4"/></filter></defs>`
    + `<path d="${outline}" fill="url(#${id}-paper)" stroke="#a8884f" stroke-width="1.2"/>`
    + `<g clip-path="url(#${id}-sheet)">`
    // Škvrny zo zadnej strany presvitajú zrkadlovo, k tomu vlastné fľaky a bodky.
    + `<circle cx="${W - 78}" cy="226" r="34" fill="url(#${id}-stain)" opacity="0.35"/>`
    + `<ellipse cx="${W - 338}" cy="58" rx="46" ry="30" fill="url(#${id}-blot)" opacity="0.45"/>`
    + `<ellipse cx="200" cy="150" rx="60" ry="38" fill="url(#${id}-blot)" opacity="0.55"/>`
    + `<ellipse cx="330" cy="30" rx="26" ry="16" fill="url(#${id}-blot)"/>`
    + `<circle cx="96" cy="250" r="2" fill="#8f6d3a" opacity="0.32"/><circle cx="104" cy="256" r="1.3" fill="#8f6d3a" opacity="0.28"/>`
    + `<circle cx="262" cy="96" r="1.6" fill="#8f6d3a" opacity="0.3"/><circle cx="372" cy="118" r="2.2" fill="#8f6d3a" opacity="0.3"/>`
    // Kresba mapy: atrament trochu vybledol.
    + `<g opacity="0.9">${getSquareMapFrontContent()}</g>`
    // Prehyby cez kresbu a tieň v záhyboch.
    + getFolds(id)
    + `<line x1="${W / 2}" y1="0" x2="${W / 2}" y2="${H}" stroke="#7a5a2c" stroke-width="0.8" opacity="0.25"/>`
    + `<line x1="0" y1="${H / 2}" x2="${W}" y2="${H / 2}" stroke="#7a5a2c" stroke-width="0.8" opacity="0.25"/>`
    // Odreté okraje a odretý roh v strede prehybov.
    + `<path d="${outline}" fill="none" stroke="#8f6d3a" stroke-width="16" opacity="0.28" filter="url(#${id}-soft)"/>`
    + `<circle cx="${W / 2}" cy="${H / 2}" r="9" fill="#fff6dc" opacity="0.35" filter="url(#${id}-soft)"/>`
    + `</g></svg>`;
}

/** Veterná ružica: kruhy, 4 dlhé a 4 krátke lúče, rysky a svetové strany. */
function getRose(color: string) {
  const { x, y, r } = SECRET_INK_ROSE;
  const rays: string[] = [];

  for (let k = 0; k < 8; k++) {
    const angle = (Math.PI / 4) * k - Math.PI / 2;
    const long = k % 2 === 0;
    const len = long ? r - 4 : r * 0.62;
    const side = long ? 9 : 6;
    const tip = [x + Math.cos(angle) * len, y + Math.sin(angle) * len];
    const left = [x + Math.cos(angle - Math.PI / 2) * side, y + Math.sin(angle - Math.PI / 2) * side];
    const right = [x + Math.cos(angle + Math.PI / 2) * side, y + Math.sin(angle + Math.PI / 2) * side];
    const fmt = (p: number[]) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
    // Ľavá polovica lúča plná, pravá iba obrys (klasická ružica).
    rays.push(`<polygon points="${fmt([x, y])} ${fmt(left)} ${fmt(tip)}" fill="${color}" opacity="${long ? 0.85 : 0.6}"/>`);
    rays.push(`<polygon points="${fmt([x, y])} ${fmt(right)} ${fmt(tip)}" fill="none" stroke="${color}" stroke-width="1.1"/>`);
  }

  const ticks: string[] = [];
  for (let k = 0; k < 32; k++) {
    const angle = (Math.PI / 16) * k;
    const inner = r - (k % 4 === 0 ? 7 : 4);
    ticks.push(`<line x1="${(x + Math.cos(angle) * inner).toFixed(1)}" y1="${(y + Math.sin(angle) * inner).toFixed(1)}" x2="${(x + Math.cos(angle) * r).toFixed(1)}" y2="${(y + Math.sin(angle) * r).toFixed(1)}" stroke="${color}" stroke-width="1"/>`);
  }

  const letter = (t: string, lx: number, ly: number) =>
    `<text x="${lx}" y="${ly}" text-anchor="middle" font-family="Georgia, serif" font-size="12" font-style="italic" fill="${color}">${t}</text>`;

  return `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${color}" stroke-width="1.6"/>`
    + `<circle cx="${x}" cy="${y}" r="${r - 9}" fill="none" stroke="${color}" stroke-width="0.8" stroke-dasharray="2 3"/>`
    + ticks.join("")
    + rays.join("")
    + letter("S", x, y - r - 6)
    + letter("J", x, y + r + 15)
    + letter("V", x + r + 10, y + 4)
    + letter("Z", x - r - 10, y + 4);
}

/** Stred ružice: kruh s číslicou, ktorú pátrač napísal atramentom. */
function getCenter(color: string, digit: string, still: boolean) {
  const { x, y } = SECRET_INK_ROSE;
  return `<circle cx="${x}" cy="${y}" r="${SECRET_INK_CENTER_R}" fill="${PAPER_LIGHT}" stroke="${color}" stroke-width="2"/>`
    + `<circle cx="${x}" cy="${y}" r="${SECRET_INK_CENTER_R - 4}" fill="none" stroke="${color}" stroke-width="0.8"/>`
    + `<text data-secret-ink-digit="" x="${x}" y="${y + 9}" text-anchor="middle" font-family="'Times New Roman', Times, serif" font-size="26" font-weight="700" font-style="italic" fill="${still ? INK_DARK : color}" style="font-variant-numeric: lining-nums">${escapeXml(digit)}</text>`;
}

/** Teplo bunky → priehľadnosť atramentu (prvé teplo svetlejšie, dlhšie teplo plný). */
export function getSecretInkCellOpacity(level: number) {
  return level >= 2 ? 1 : 0.62;
}

/** Biele kruhy zohriatych buniek pre masku (v hre ich kreslí React, tu ako text). */
export function getSecretInkMaskCells(heat: ReadonlyMap<number, number>) {
  return [...heat.entries()]
    .map(([index, level]) => {
      const [cx, cy] = getSecretInkCellCenter(index);
      return `<circle cx="${cx}" cy="${cy}" r="${SECRET_INK_CELL * 0.85}" fill="white" opacity="${getSecretInkCellOpacity(level)}"/>`;
    })
    .join("");
}

/** Zadná strana mapy s atramentom (podľa vrstiev a zohriateho miesta). */
export function getSecretInkSvg({
  idPrefix: id,
  digit,
  layers,
  glow,
  hintGlow = false,
  still = false,
  heat,
  maskId,
  centerAnimated = false,
}: SecretInkOptions) {
  const W = SECRET_INK_WIDTH;
  const H = SECRET_INK_HEIGHT;
  const ink = still ? INK_DARK : INK_WARM;
  const { x, y } = SECRET_INK_ROSE;

  // Maska tepla: bunky mriežky (biela = atrament viditeľný), rozmazané do mäkkých okrajov.
  // V hre sa maska kreslí zvlášť (maskId), aby sa pri každom pohybe nemenila celá kresba.
  const heatMask = heat
    ? `<mask id="${id}-heat" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}">`
      + getSecretInkMaskCells(heat)
      + `</mask>`
    : "";
  const maskRef = maskId ? `url(#${maskId})` : heat ? `url(#${id}-heat)` : "";

  const inkLayers =
    (layers.trail > 0
      ? `<g opacity="${layers.trail}"><path d="${SECRET_INK_TRAIL}" fill="none" stroke="${ink}" stroke-width="2.6" stroke-dasharray="9 6" stroke-linecap="round"/>`
        + `<path d="M14 84 L26 92 L14 100" fill="none" stroke="${ink}" stroke-width="2.2" stroke-linecap="round"/></g>`
      : "")
    + (layers.rose > 0 ? `<g opacity="${layers.rose}">${getRose(ink)}</g>` : "")
    + (layers.center > 0
      ? `<g opacity="${layers.center}"${centerAnimated ? ` class="secret-ink-center--animated"` : ""}>${getCenter(ink, digit, still)}</g>`
      : "");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-hidden="true">`
    + getPaper(id)
    + `<defs>${heatMask}`
    + `<radialGradient id="${id}-glow"><stop offset="0" stop-color="#ffd27a" stop-opacity="0.55"/><stop offset="0.5" stop-color="#ffb347" stop-opacity="0.22"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>`
    + `<filter id="${id}-ink" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="7"/><feDisplacementMap in="SourceGraphic" scale="1.6"/></filter>`
    + `</defs>`
    + `<g clip-path="url(#${id}-sheet)">`
    + (glow ? `<circle cx="${glow.x}" cy="${glow.y}" r="70" fill="url(#${id}-glow)"/>` : "")
    // Stopa tepla v hre: zohriaty papier jemne zhnedne všade rovnako (neprezradí čiaru);
    // atrament je vždy tmavší.
    + (maskId ? `<g data-heat-trace="" mask="url(#${maskId})"><rect width="${W}" height="${H}" fill="${HEAT_TRACE}" opacity="${HEAT_TRACE_OPACITY}"/></g>` : "")
    + `<g${maskRef ? ` mask="${maskRef}"` : ""}><g filter="url(#${id}-ink)">${inkLayers}</g></g>`
    + (hintGlow ? `<circle cx="${x}" cy="${y}" r="${SECRET_INK_CENTER_R + 10}" fill="none" stroke="#ffcf5a" stroke-width="5" opacity="0.7"/>` : "")
    + (still ? `<text x="34" y="276" font-family="Georgia, serif" font-size="12" font-style="italic" fill="${INK_DARK}" opacity="0.75">— odkaz pátrača, napísaný neviditeľne</text>` : "")
    + `</g></svg>`;
}

/** Mosadzný svietnik so sviečkou a plameňom (samostatná kresba, 80 × 120). */
export function getCandleSvg(idPrefix: string, flame = true) {
  const id = idPrefix;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 120" role="img" aria-hidden="true">`
    + `<defs>`
    + `<linearGradient id="${id}-brass" x1="0" x2="1"><stop offset="0" stop-color="#7a5a22"/><stop offset="0.35" stop-color="#e2bd62"/><stop offset="0.6" stop-color="#b8892f"/><stop offset="1" stop-color="#6b4c1a"/></linearGradient>`
    + `<linearGradient id="${id}-wax" x1="0" x2="1"><stop offset="0" stop-color="#d9c79a"/><stop offset="0.4" stop-color="#f7ecd0"/><stop offset="1" stop-color="#cdb98a"/></linearGradient>`
    + `<radialGradient id="${id}-flame" cx="0.5" cy="0.7" r="0.6"><stop offset="0" stop-color="#fffbe6"/><stop offset="0.35" stop-color="#ffd85a"/><stop offset="0.75" stop-color="#ff9a1f"/><stop offset="1" stop-color="#e2541a" stop-opacity="0.2"/></radialGradient>`
    + `<radialGradient id="${id}-halo"><stop offset="0" stop-color="#ffcf6a" stop-opacity="0.5"/><stop offset="1" stop-color="#ffcf6a" stop-opacity="0"/></radialGradient>`
    + `</defs>`
    + (flame ? `<circle cx="40" cy="22" r="22" fill="url(#${id}-halo)"/>` : "")
    // Miska svietnika s uškom
    + `<path d="M62 100 C 76 98, 78 112, 64 111" fill="none" stroke="url(#${id}-brass)" stroke-width="4"/>`
    + `<ellipse cx="40" cy="104" rx="30" ry="9" fill="url(#${id}-brass)" stroke="#5a3f14" stroke-width="1"/>`
    + `<ellipse cx="40" cy="101" rx="24" ry="5.5" fill="#caa04a" opacity="0.8"/>`
    + `<rect x="31" y="92" width="18" height="10" rx="2" fill="url(#${id}-brass)" stroke="#5a3f14" stroke-width="0.8"/>`
    // Sviečka s kvapkou vosku
    + `<rect x="33" y="46" width="14" height="48" rx="2" fill="url(#${id}-wax)" stroke="#b8a273" stroke-width="0.8"/>`
    + `<path d="M44 46 C 45 52, 46 54, 44.5 58 C 43.5 60, 42.5 57, 43 52 Z" fill="#f4e7c6" stroke="#c8b386" stroke-width="0.5"/>`
    + `<line x1="40" y1="46" x2="40" y2="39" stroke="#2b2014" stroke-width="1.4" stroke-linecap="round"/>`
    + (flame
      ? `<path data-candle-flame="" d="M40 8 C 46 18, 48 26, 44 33 C 42 37, 38 37, 36 33 C 32 26, 34 18, 40 8 Z" fill="url(#${id}-flame)"/>`
        + `<ellipse cx="40" cy="33" rx="2.6" ry="3.6" fill="#6fa8ff" opacity="0.55"/>`
      : "")
    + `</svg>`;
}
