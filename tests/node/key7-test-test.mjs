// Test kroku (7): kresba Zlatého kľúča – tri časti brady a zložený kľúč.
import { readFileSync } from "node:fs";
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };

const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const V = await import("./test-values.mjs");
const chapter = game.chapters[0];
const R = await import("./components/items/art/itemArtRegistry.ts");
const K = await import("./components/items/art/keyToothArt.ts");
const itemOf = i => (chapter.scenes[i].events ?? []).flatMap(e => e.actions).find(a => a.type === "addInventoryItem" && a.item.secretCode)?.item;
const svgOf = (art, opts) => {
  try { return R.ITEM_ARTS[art].getSvg(opts); } catch (e) { return `CHYBA ${e.message}`; }
};

// Číslice zubov sa berú z dát (v teste nie sú zapísané); stráž nezmenených číslic je odtlačok.
check("číslice predmetov bez zmeny (odtlačok)", await V.digitsUnchanged());
const teeth = [[6, "Prvý", 1], [7, "Druhý", 2], [8, "Tretí", 3]].map(([i, name, part]) => [i, name, itemOf(i)?.secretCode ?? "?", part]);
const def = R.ITEM_ARTS.keyTooth;
check("kresba časti brady má rozmery 320 × 240", def.width === 320 && def.height === 240, `${def.width} × ${def.height}`);
const has = n => typeof K[n] === "function" || typeof K[n] === "object";
for (const n of ["getKeyBitOutline", "getGoldenKeySvg", "getGoldenKeyLayout", "KEY_BIT", "isBottomSlot"]) check(`keyToothArt má ${n}`, has(n));
if (!has("getKeyBitOutline")) { console.log(`TEST: ${failed} chýb (nová kresba zatiaľ neexistuje)`); process.exit(0); }
const B = K.KEY_BIT;

for (const [i, name, digit, part] of teeth) {
  const item = itemOf(i); const ins = item?.inspect; const pts = ins?.countPoints ?? [];
  const label = `${name} zub (časť ${part})`;
  check(`${label}: číslica z dát, počítanie, poradie časti ${part}`, /^\d$/.test(digit) && ins?.kind === "count" && ins?.art === "keyTooth" && ins?.artPart === part, `artPart ${ins?.artPart}`);
  check(`${label}: počet prvkov = číslica`, pts.length === Number(digit));
  const slots = pts.filter(K.isBottomSlot), windows = pts.filter(p => !K.isBottomSlot(p));
  check(`${label}: zárezy sú v spodnej hrane brady, pod spojmi`, B.bitBottom - B.slotDepth > B.jointNeckBottom + B.jointFlare && slots.every(p => p.x * B.width - B.wardHalfWidth > B.bitLeft + 8 && p.x * B.width + B.wardHalfWidth < B.bitRight - 8 && p.y * B.height > B.bitBottom - B.slotDepth && p.y * B.height < B.bitBottom));
  // v 3D je zub v okne menší asi o 6 % (WORLD 2,15 z viditeľných 2,4 a perspektíva) – rezerva pre 280 px
  const w3 = 280 * 0.9, h3 = w3 * def.height / def.width;
  let min3 = Infinity; for (let a = 0; a < pts.length; a++) for (let b = a + 1; b < pts.length; b++) min3 = Math.min(min3, Math.hypot((pts[a].x - pts[b].x) * w3, (pts[a].y - pts[b].y) * h3));
  check(`${label}: aj pri 3D zmenšení na 90 % sú plochy od seba aspoň 44 px`, pts.length < 2 || min3 >= 44, `${Math.round(min3)} px`);
  check(`${label}: okienká sú vnútri brady, mimo spojov`, windows.every(p => p.x * B.width - B.wardHalfWidth > B.bitLeft + B.jointDepth + 4 && p.x * B.width + B.wardHalfWidth < B.bitRight - B.jointDepth - 4 && p.y * B.height - B.windowHalfHeight > B.bitTop + 8 && p.y * B.height + B.windowHalfHeight < B.bitBottom - B.slotDepth - 8));
  // ťukacie plochy pri šírke 280 px (mobil)
  const w = 280, h = 280 * def.height / def.width;
  let min = Infinity; for (let a = 0; a < pts.length; a++) for (let b = a + 1; b < pts.length; b++) min = Math.min(min, Math.hypot((pts[a].x - pts[b].x) * w, (pts[a].y - pts[b].y) * h));
  check(`${label}: ťukacie plochy sú od seba aspoň 44 px pri šírke 280 px`, pts.length < 2 || min >= 44, `${Math.round(min)} px`);
  const front = svgOf("keyTooth", { side: "front", digit, isDigitFound: false, idPrefix: "t", countPoints: pts, artPart: part });
  check(`${label}: kresba líca vykreslí presne toľko prvkov, aká je číslica`, (front.match(/data-count-element/g) ?? []).length === Number(digit), front.slice(0, 60));
  check(`${label}: na líci je valček drieku`, /data-key-part="rod"/.test(front));
  const back = svgOf("keyTooth", { side: "hidden", digit, isDigitFound: false, idPrefix: "t", countPoints: pts, artPart: part });
  check(`${label}: rub nemá prvky na ťuknutie`, (back.match(/data-count-element/g) ?? []).length === 0);
  const outline = K.getKeyBitOutline(pts, part);
  const xs = outline.outline.map(p => p.x * B.width);
  const hasTab = Math.max(...xs) > B.bitRight + 1;
  const hasSlot = outline.outline.some(p => Math.abs(p.x * B.width - (B.bitLeft + B.jointDepth)) < 0.01 && p.y * B.height >= B.jointNeckTop - B.jointFlare - 0.01 && p.y * B.height <= B.jointNeckBottom + B.jointFlare + 0.01);
  check(`${label}: spoje – vľavo ${part > 1 ? "výrez" : "rovno"}, vpravo ${part < 3 ? "výstupok" : "rovno"}`, hasTab === (part < 3) && hasSlot === (part > 1), `výstupok ${hasTab}, výrez ${hasSlot}`);
  check(`${label}: 3D obrys má ${windows.length} otvorov (okienka)`, outline.holes.length === windows.length);
  const outlineSlots = outline.outline.filter(p => Math.abs(p.y * B.height - (B.bitBottom - B.slotDepth)) < 0.01).length / 2;
  check(`${label}: 3D obrys má ${slots.length} zárezov`, outlineSlots === slots.length, String(outlineSlots));
}

// --- zložený kľúč ---
const L = K.getGoldenKeyLayout();
check("driek zloženého kľúča má rovnakú hrúbku ako valček na zube", Math.abs(L.shankHeight - B.rodHeight * L.pieceScale) < 1e-9, `driek ${L.shankHeight}, valček ${B.rodHeight} × ${L.pieceScale}`);
check("časti brady na seba nadväzujú (bez medzery)", L.pieceX.every((x, n) => n === 0 || Math.abs(x - (L.pieceX[n - 1] + (B.bitRight - B.bitLeft) * L.pieceScale)) < 1e-9), JSON.stringify(L.pieceX));
check("valček časti leží presne na drieku", Math.abs(L.pieceY + B.rodTop * L.pieceScale - L.shankY) < 1e-9);
const allNotches = teeth.map(([i]) => itemOf(i).inspect.countPoints);
const full = K.getGoldenKeySvg({ idPrefix: "k", pieceNotches: allNotches });
check("zložený kľúč: ozdobná hlava, driek a 3 časti brady", /data-key-part="bow"/.test(full) && /data-key-part="shank"/.test(full) && [1, 2, 3].every(n => full.includes(`data-key-part="bit-${n}"`)));
const wardsTotal = V.codeOf("act-3").reduce((sum, d) => sum + Number(d), 0);
check("zložený kľúč: zárezov a okienok je súčet číslic zubov (z dát)", (full.match(/data-key-ward/g) ?? []).length === wardsTotal, String((full.match(/data-key-ward/g) ?? []).length));
check("zložený kľúč nemá prvky na ťuknutie", !/data-count-element/.test(full));
const outlineSvg = K.getGoldenKeySvg({ idPrefix: "o", pieceNotches: [undefined, allNotches[1], undefined], highlightPart: 2, variant: "silhouette" });
check("tieňový obrys: zvýraznená časť 2", /data-key-highlight="2"/.test(outlineSvg) && !/data-key-highlight="1"/.test(outlineSvg));
check("tieňový obrys: ostatné časti sú tieň", (outlineSvg.match(/data-key-shadow/g) ?? []).length >= 3);

const inspector = readFileSync(new URL("./components/items/ItemInspector.tsx", import.meta.url), "utf8");
check("okno Prezrieť ukáže obrys kľúča po nájdení číslice", /getGoldenKeySvg/.test(inspector) && /artPart/.test(inspector));

// ostatné počítacie predmety po zmene podpisu getSvg
for (const [i, art] of [[1, "oldTownMap"], [3, "educationSeal"]]) { const digit = itemOf(i)?.secretCode ?? "?";
  const pts = itemOf(i).inspect.countPoints;
  const svg = svgOf(art, { side: "front", digit, isDigitFound: false, idPrefix: "t", countPoints: pts });
  check(`${art}: kresba stále vykreslí toľko prvkov, aká je číslica`, (svg.match(/data-count-element/g) ?? []).length === Number(digit));
}
const token = svgOf("token", { side: "front", digit: "3", isDigitFound: false, idPrefix: "t" });
check("žetón a list sa kreslia ako predtým", token.startsWith("<svg") && svgOf("journalPage", { side: "hidden", digit: "1", isDigitFound: true, idPrefix: "j" }).startsWith("<svg"));

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
