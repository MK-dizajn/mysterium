// Test úpravy 3: útržky fotografie (tvary, kartón, efekty, útržky počas hry, dokumenty).
import { readFileSync, existsSync } from "node:fs";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "";
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const V = await import("./test-values.mjs");
const P = await import("./components/finale/photoPieces.ts");
const F = game.chapters[0].finale;

// tvary útržkov
const pieces = P.PHOTO_PIECE_POINTS;
const area = pts => Math.abs(pts.reduce((s, [x, y], i) => { const [x2, y2] = pts[(i + 1) % pts.length]; return s + x * y2 - x2 * y; }, 0)) / 2;
const inside = (pts, [px, py]) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) c = !c; } return c; };
check("4 útržky", pieces.length === 4);
const total = pieces.reduce((s, p) => s + area(p), 0);
check("útržky spolu pokryjú celú fotografiu (bez medzier a prekryvov)", Math.abs(total - 10000) < 30, total.toFixed(1));
check("útržok 1 (akt I): ľavé krídlo", inside(pieces[0], [10, 50]) && !inside(pieces[0], [50, 50]));
check("útržok 2 (akt II): strecha, sochy a nebo (hore v strede)", inside(pieces[1], [50, 15]) && !inside(pieces[1], [50, 75]));
check("útržok 3 (akt III): pravé krídlo", inside(pieces[2], [90, 50]) && !inside(pieces[2], [50, 50]));
check("útržok 4 (truhlica): stred priečelia so vstupom a fontánou", inside(pieces[3], [50, 75]) && inside(pieces[3], [50, 55]));
check("okraje sú nepravidelne roztrhnuté (veľa bodov, nie rovné zúbky)", pieces.every(p => p.length >= 30));
check("kartón okolo fotografie: obrázok 90 × 90 % kartónu, okraj 5 % a 4 %", JSON.stringify(P.PHOTO_CARD) === JSON.stringify({ imageX: 5, imageY: 4, imageWidth: 90, imageHeight: 90 }), JSON.stringify(P.PHOTO_CARD));
check("ohraničenie útržku (na zmenšeninu a 3D)", typeof P.getPieceBox === "function" && P.getPieceBox(3).width > 0);

// O3b: obrázok ďalšieho miesta (Gemini) – rozloženie útržkov podľa toho, čo je na obrázku.
// Miesta na obrázku (v % obrázka) prepočítané na kartón (obrázok leží na 5–95 % × 4–94 %).
const onCard = ([x, y]) => [P.PHOTO_CARD.imageX + (x / 100) * P.PHOTO_CARD.imageWidth, P.PHOTO_CARD.imageY + (y / 100) * P.PHOTO_CARD.imageHeight];
const SPOTS = [
  [0, "ľavá lampa", [20.1, 60.5]], [0, "ľavé stromy", [6, 66]], [0, "ľavé krídlo (okno)", [24, 47]],
  [1, "sochy na streche", [52, 15]], [1, "kupola vľavo", [40, 18]], [1, "nebo nad kupolou", [52, 4]],
  [2, "pravá lampa", [81.8, 57.5]], [2, "koleso fiakra", [92.4, 87.8]], [2, "pravé krídlo (okno)", [80, 47]],
  [3, "fontána", [52, 63.6]], [3, "vstup (stredné dvere)", [52, 72]], [3, "busty v lodžii", [52, 36.5]], [3, "orol na fontáne", [52, 50]],
];
for (const [piece, name, spot] of SPOTS) check(`obrázok miesta: ${name} je na útržku ${piece + 1}`, inside(pieces[piece], onCard(spot)), JSON.stringify(onCard(spot).map(v => +v.toFixed(1))));
const { createRequire } = await import("node:module");
const sharp = createRequire(ROOT + "package.json")("sharp");
const meta = async p => existsSync(ROOT + "public" + p) ? { ...(await sharp(ROOT + "public" + p).metadata()), bytes: readFileSync(ROOT + "public" + p).length } : null;
const big = await meta(F.photo.imageSrc), small = await meta(F.photo.thumbnailSrc ?? "");
check("veľký obrázok: WebP 1600 × 1200, najviac 450 KB", F.photo.imageSrc === "/images/finale/historicka-fotografia.webp" && big?.format === "webp" && big.width === 1600 && big.height === 1200 && big.bytes <= 450000, JSON.stringify(big && [big.format, big.width, big.height, big.bytes]));
check("malá verzia: WebP 480 × 360, najviac 60 KB", F.photo.thumbnailSrc === "/images/finale/historicka-fotografia-mala.webp" && small?.format === "webp" && small.width === 480 && small.height === 360 && small.bytes <= 60000, JSON.stringify(small && [small.format, small.width, small.height, small.bytes]));
check("dočasný obrázok JPG je odstránený", !existsSync(ROOT + "public/images/finale/historicka-fotografia.jpg"));
check("typ: malá verzia obrázka (thumbnailSrc)", /thumbnailSrc\?: string/.test(read("types/game.ts")));
check("malé zmenšeniny útržkov používajú malú verziu", /thumbnailSrc/.test(read("components/finale/PhotoFragmentPreview.tsx")));
const mediaRow = read("docs/MEDIA-LICENCIE.md");
check("MEDIA-LICENCIE: obrázok z Gemini, komerčné podmienky neoverené", /Gemini/.test(mediaRow) && /historicka-fotografia\.webp/.test(mediaRow) && /historicka-fotografia-mala\.webp/.test(mediaRow) && /NEOVERENÉ/.test(mediaRow));

// ===== T3a: rub zo 4 útržkov (zrkadlovo), miesto mimo švov
check("rub: zrkadlový obrys útržku", /export function getMirroredPiecePath/.test(read("components/finale/PhotoPiece.tsx")));
check("rub: bezpečné miesto pre „Miesto: …“ (getBackPlaceBox)", typeof P.getBackPlaceBox === "function");
if (P.getBackPlaceBox) {
  const box = P.getBackPlaceBox();
  const mirrored = pieces[3].map(([x, y]) => [100 - x, y]);
  const samples = [];
  for (let y = box.top; y <= box.bottom; y += 1) for (let x = box.left; x <= box.right; x += 1) samples.push([x, y]);
  check("miesto leží celé v rube útržku z truhlice (žiadny šev ho nepretína)", samples.every(p => inside(mirrored, p)), JSON.stringify(box));
  check("miesto: dosť široké (aspoň 25 % šírky) a vysoké (aspoň 30 %)", box.right - box.left >= 25 && box.bottom - box.top >= 30, JSON.stringify(box));
  check("miesto je pod švom hore (prvé riadky poznámky nad ním)", box.top >= 34);
}
// Od 23. 11. 2026 znova rozloženie z kroku T3a (oprava 1 vrátená): ostatný text smie ísť cez roztrhnutia,
// rozdeľovanie textu po kusoch (BACK_SLOTS) sa nepoužíva.
check("rub: bez rozdeľovania textu po kusoch (oprava 1 vrátená)", !("BACK_SLOTS" in P) && !/BACK_SLOTS|data-back-line/.test(read("components/finale/FinalePhotoViewer.tsx")));
const viewerSrc = read("components/finale/FinalePhotoViewer.tsx") + read("components/finale/PhotoPiece.tsx");
check("rub: útržky s rôznym odtieňom kartónu, roztrhnutý okraj a tieň", /data-photo-back-piece/.test(viewerSrc) && /BACK_TONES/.test(viewerSrc) && /data-photo-back-torn-edge/.test(viewerSrc));
check("text poznámky v dátach bez zmeny", JSON.stringify(F.photo.backLines) === JSON.stringify(["Prešporok ukrýval viac než jeden kľúč.", `Tam, kde sa za oponou skrýva ${V.answersOf(9)[1]}, nájdeš ďalšiu stopu.`, `Miesto: ${V.place.name}`, "— pátrač"]));

// dáta a výmena obrázka bez zmeny kódu
check("obrázok je iba v dátach (výmena súboru stačí)", F.photo.imageSrc.startsWith("/images/finale/historicka-fotografia"));
check("poradie útržkov: akt I, II, III, truhlica", JSON.stringify(F.photo.fragmentIds) === JSON.stringify(["torn-photo-fragment-act-1", "torn-photo-fragment-act-2", "torn-photo-fragment-act-3", "torn-photo-fragment-chest"]));
check("typ: voliteľný kartón na rub", /backImageSrc\?: string/.test(read("types/game.ts")));
const codeFiles = ["components/finale/FinalePhotoViewer.tsx", "components/finale/PhotoPiece.tsx", "components/finale/PhotoFragmentPreview.tsx", "components/screens/FinalePhotoScreen.tsx", "components/screens/ActTransitionScreen.tsx", "components/screens/InventoryScreen.tsx"].map(read).join("\n");
check("v kóde nie je cesta k obrázku (iba v dátach)", !codeFiles.includes("historicka-fotografia"));

// efekty a výkon
const piece = read("components/finale/PhotoPiece.tsx");
check("útržok: kartón, zrnitosť, stmavené rohy, škrabance, záhyb, roztrhnutý okraj", ["data-photo-card", "data-photo-grain", "data-photo-vignette", "data-photo-scratch", "data-photo-fold", "data-photo-torn-edge"].every(a => piece.includes(a)));
check("bez pohyblivých filtrov (tieň je nakreslený, nie drop-shadow)", !/drop-shadow|feTurbulence|feGaussianBlur/.test(read("components/finale/FinalePhotoViewer.tsx") + piece));
// Dávka 1 zamietnutá (23. 11. 2026): zvuk je znova tiché miesto, kým Miloš nedodá súbor.
// Od 8. 12. 2026 Miloš zvuk dodal (spracovaná verzia), je zapnutý (podrobne test O14).
check("zvuk útržku dodaný a zapnutý", /"photo-piece-snap": \{ src: "\/sounds\/photo-piece-snap\.mp3", volume: [\d.]+ \}/.test(read("lib/soundManager.ts")));
check("3D útržok v truhlici má rovnaký kartón", /PHOTO_CARD/.test(read("components/finale/chest3d/PhotoFragment3D.tsx")));
const css = read("app/globals.css");
check("skladanie: priletenie, vyvolanie, pruh svetla; pri vypnutých animáciách nič", /@keyframes photo-piece-fly/.test(css) && /@keyframes photo-develop/.test(css) && /@keyframes photo-sweep/.test(css) && /prefers-reduced-motion[\s\S]*photo-/.test(css));

// útržky počas hry
check("koniec aktu: skutočný útržok namiesto ikonky", /PhotoFragmentPreview/.test(read("components/screens/ActTransitionScreen.tsx")));
check("Inventár: útržok namiesto ikonky a prezretie", /PhotoFragmentPreview|PhotoFragmentThumb/.test(read("components/screens/InventoryScreen.tsx")) && /FinalePhotoViewer/.test(read("components/screens/InventoryScreen.tsx")));

// dokumenty
const media = read("docs/MEDIA-LICENCIE.md");
check("MEDIA-LICENCIE: nová fotografia miesta pripraví Miloš, otvorená licencia AI nástroja", media.includes(V.place.acceptedAnswers[1]) && /AI/.test(media) && /historicka-fotografia/.test(media));
check("KONTROLA: licencia obrázka miesta (AI nástroj) pred vydaním", new RegExp(`fotografi[ae] ${V.place.acceptedAnswers[1]}|obrázok ${V.place.acceptedAnswers[1]}|obrázka ${V.place.acceptedAnswers[1]}`, "i").test(read("docs/KONTROLA-PRED-VYDANIM.md")));
const navrh = read("docs/NAVRH-MINIHIER.md");
check("NAVRH-MINIHIER: pravidlo – hráč sa nikdy nezasekne", /nikdy nezasekne/i.test(navrh) && /Preskočiť \(−10 bodov\)/.test(navrh) && /strážn/i.test(navrh));

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
