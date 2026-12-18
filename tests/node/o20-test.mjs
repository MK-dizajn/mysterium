// Test O20 (9. 12. 2026): scéna 5 – mini hra „Tajný atrament“ (dáta, logika tepla a vrstiev,
// kresba bez číslice mimo stredu ružice, zvuky candle-flame a paper-flip, dokumenty).
// Dáta a logika z kópie projektu, zdrojáky a dokumenty zo skutočného projektu.
// Skutočná číslica sa nikde nevypisuje; kresba sa skúša s testovacou číslicou 7.
import { readFileSync, existsSync, statSync } from "node:fs";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "";
const norm = t => String(t ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const wordsOf = t => norm(t).replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const E = await import("./engine/minigames/secretInk.ts");
const A = await import("./components/minigames/secretInkArt.ts");
const s5 = game.chapters[0].scenes.find(s => s.id === "mirbachov-palac");
const item = s5.events.flatMap(e => e.actions).find(a => a.item?.id === "evidence-nyary-crest-seal")?.item;
const mg = item?.minigame;

// ---------- 1) Dáta ----------
check("Kus mapy: námestie má mini hru secretInk", item?.title === "Kus mapy: námestie" && mg?.type === "secretInk");
check("úvod", mg?.intro === "Pátrač na zadnú stranu mapy písal neviditeľným atramentom. Obráť mapu a zohrej papier plameňom sviečky.");
check("nápovedy (schválené)", JSON.stringify(mg?.hints) === JSON.stringify([
  "Pátrač písal správy, ktoré oko nevidí. Teplo ich vráti na papier.",
  "Obráť mapu a pomaly veď plameň po prázdnej strane. Keď sa ukáže hnedá čiara, pokračuj po nej.",
  "Čiara vedie k veternej ružici v pravej dolnej štvrtine. Zohrej jej stred.",
]));
check("oznámenia čiary a vzoru", mg?.stageTexts?.[0] === "Na papieri sa objavila hnedá čiara." && mg.stageTexts[1] === "Čiary sa spájajú do vzoru.");
check("obrátenie, sviečka, pokyn", mg?.flipLabel === "Obrátiť mapu" && /šípkami/.test(mg.candleLabel) && /prstom/.test(mg.candleLabel) && mg.dragHint === "Ťahaj sviečku prstom po papieri.");
check("schránka: mapa s atramentom, číslica (pokojný obrázok po hre)", mg?.compartment?.look?.shape === "inkMap" && mg.compartment.look.contents === "digit" && mg.accessibleFreeSkip === true);
check("nápovedy na mape: „Ťukni a obráť mapu“ a „Plameň je nad prstom“", mg?.flipHint === "Ťukni a obráť mapu" && mg?.flameHint === "Plameň je nad prstom");
const texts = [mg?.intro, mg?.frontLabel, mg?.flipLabel, mg?.flipHint, mg?.flameHint, mg?.candleLabel, mg?.dragHint, ...(mg?.stageTexts ?? []), ...(mg?.hints ?? []), mg?.compartment?.openText];
check("žiadna číslica v textoch mini hry", texts.every(t => t && !/\d/.test(t)));
const task = [s5.puzzle.question, s5.puzzle.answerLabel, s5.investigation.objective, s5.investigation.detectiveHint];
const grams = new Set(task.flatMap(t => { const w = wordsOf(t); return w.slice(0, -3).map((_, k) => w.slice(k, k + 4).join(" ")); }));
const rep = texts.filter(t => { const w = wordsOf(t); return w.slice(0, -3).some((_, k) => grams.has(w.slice(k, k + 4).join(" "))); });
check("texty mini hry neopakujú 4 po sebe idúce slová z úlohy", rep.length === 0, rep.join(" | "));
check("odpoveď úlohy nie je v textoch mini hry", texts.every(t => !wordsOf(t).some(w => s5.puzzle.acceptedAnswers.map(norm).includes(w))));

// ---------- 2) Logika ----------
const L = E.SECRET_INK_LAYER_CELLS;
check("vrstvy majú bunky (čiara, vzor, stred) a neprekrývajú sa", L.trail.length >= 20 && L.rose.length >= 20 && L.center.length >= 1 && L.trail.every(i => !L.rose.includes(i) && !L.center.includes(i)) && L.rose.every(i => !L.center.includes(i)), `${L.trail.length}/${L.rose.length}/${L.center.length}`);
let st = E.createSecretInkState();
check("začiatok: mapa líce hore, nič zohriate, platný stav", JSON.stringify(st) === "[0]" && E.isValidSecretInkState(st) && E.getSecretInkStage(st) === 0);
check("pred obrátením sa nič nezohreje", E.heatSecretInk(st, 100, 100).state === st);
st = E.flipSecretInk(st);
check("obrátenie", E.isSecretInkFlipped(st));
// sviečku vedieme do stredu skôr než po čiare: stred sa ráta až po vzore
const C = E.SECRET_INK_ROSE;
let r = E.heatSecretInk(st, C.x, C.y); st = r.state;
check("zohriaty stred bez čiary a vzoru: ešte nič objavené", E.getSecretInkStage(st) === 0);
const drag = (points) => { let under = new Set(); for (const [x, y] of points) { const out = E.heatSecretInk(st, x, y, under); st = out.state; under = out.under; } };
const trailPts = [];
let prev = E.SECRET_INK_TRAIL_START;
for (const [a, b, c] of E.SECRET_INK_TRAIL_SEGMENTS) { for (let k = 0; k <= 30; k++) { const t = k / 30, u = 1 - t; trailPts.push([u*u*u*prev[0] + 3*u*u*t*a[0] + 3*u*t*t*b[0] + t*t*t*c[0], u*u*u*prev[1] + 3*u*u*t*a[1] + 3*u*t*t*b[1] + t*t*t*c[1]]); } prev = c; }
drag(trailPts);
check("ťahanie po čiare: objavená čiara (1)", E.getSecretInkStage(st) === 1, String(E.getSecretInkLayerProgress(st, "trail")));
const ring = []; for (let k = 0; k <= 48; k++) { const a = k / 48 * Math.PI * 2; ring.push([C.x + Math.cos(a) * 40, C.y + Math.sin(a) * 40]); }
drag(ring);
check("krúženie po ružici: vzor (2), stred bol zohriaty skôr → hneď hotovo (3)", E.getSecretInkStage(st) === 3 && E.isSecretInkSolved(st));
// iné poradie: čiara, ružica a stred až nakoniec
let st2 = E.flipSecretInk(E.createSecretInkState());
st = st2; drag(trailPts); const ringFar = []; for (let k = 0; k <= 48; k++) { const a = k / 48 * Math.PI * 2; ringFar.push([C.x + Math.cos(a) * 54, C.y + Math.sin(a) * 54]); } drag(ringFar);
const stageBeforeCenter = E.getSecretInkStage(st);
drag([[C.x, C.y]]);
check("čiara → vzor → stred v poradí", stageBeforeCenter === 2 && E.getSecretInkStage(st) === 3, String(stageBeforeCenter));
const heat = E.getSecretInkHeat(st);
check("teplo najviac 2 (dlhšie teplo iba raz stmavne)", [...heat.values()].every(v => v === 1 || v === 2) && [...heat.values()].some(v => v === 2));
let same = E.flipSecretInk(E.createSecretInkState()); const once = E.heatSecretInk(same, 100, 100); const stay = E.heatSecretInk(once.state, 101, 101, once.under);
check("plameň na tom istom mieste teplo nezvyšuje (pohyb v rámci tých istých buniek)", stay.state === once.state);
check("stav po F5: platný, poškodený odmietnutý", E.isValidSecretInkState(st) && !E.isValidSecretInkState([2]) && !E.isValidSecretInkState([1, 3]) && !E.isValidSecretInkState([1, 5, 5]) && !E.isValidSecretInkState([0, 5]) && !E.isValidSecretInkState("x") && !E.isValidSecretInkState([1, 300 * 4 + 1]));
check("dosah tepla zvýšený o 20 % (26 → 31)", E.SECRET_INK_HEAT_RADIUS === 31);
// Pomalé ťahanie plameňom po čiare (malé kroky): čiara sa objaví spoľahlivo.
{ let s = E.flipSecretInk(E.createSecretInkState()); let under = new Set(); const fine = []; let p = E.SECRET_INK_TRAIL_START; for (const [a, b, c] of E.SECRET_INK_TRAIL_SEGMENTS) { for (let k = 0; k <= 120; k++) { const t = k / 120, u = 1 - t; fine.push([u*u*u*p[0] + 3*u*u*t*a[0] + 3*u*t*t*b[0] + t*t*t*c[0], u*u*u*p[1] + 3*u*u*t*a[1] + 3*u*t*t*b[1] + t*t*t*c[1]]); } p = c; }
  for (const [x, y] of fine) { const o = E.heatSecretInk(s, x, y, under); s = o.state; under = o.under; }
  check("pomalé ťahanie plameňom po čiare: čiara objavená celá", E.getSecretInkLayerProgress(s, "trail") === 1 && E.getSecretInkStage(s) >= 1); }
// Krúženie po ružici tesne pri okraji stred ružice nezohreje ani s väčším dosahom.
{ let s = E.flipSecretInk(E.createSecretInkState()); let under = new Set(); for (let k = 0; k <= 96; k++) { const a = k / 96 * Math.PI * 2; const o = E.heatSecretInk(s, C.x + Math.cos(a) * 54, C.y + Math.sin(a) * 54, under); s = o.state; under = o.under; }
  check("väčší dosah: krúženie po ružici stred nezohreje", E.getSecretInkLayerProgress(s, "center") === 0); }
check("trasa v kresbe = trasa logiky (rovnaký tvar ako schválený náhľad)", A.SECRET_INK_TRAIL === E.getSecretInkTrailPath() && A.SECRET_INK_TRAIL.startsWith("M22 92 C 62 70, 96 120, 128 104 C 160 88, 176 58, 204 96"));

// ---------- 3) Kresba: číslica iba v strede ružice ----------
const T = "7";
const svgPlay = A.getSecretInkSvg({ idPrefix: "t", digit: T, layers: { trail: 1, rose: 1, center: 0 }, maskId: "m" });
const textsIn = s => [...s.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map(m => m[1]);
check("počas hry: stred s číslicou sa nekreslí, žiadna číslica v kresbe", !/data-secret-ink-digit/.test(svgPlay) && textsIn(svgPlay).every(t => !/\d/.test(t)));
const svgOpen = A.getSecretInkSvg({ idPrefix: "t", digit: T, layers: { trail: 1, rose: 1, center: 1 }, still: true });
const withDigit = textsIn(svgOpen).filter(t => /\d/.test(t));
check("pokojný obrázok: číslica práve raz, v strede ružice", withDigit.length === 1 && withDigit[0] === T && new RegExp(`data-secret-ink-digit="" x="${C.x}"`).test(svgOpen));
check("stopa tepla: celý papier rovnako cez masku tepla, svetlejšia ako atrament", /<g data-heat-trace="" mask="url\(#m\)"><rect width="400" height="300" fill="#a0703a" opacity="0\.2"\/><\/g>/.test(svgPlay) && A.HEAT_TRACE_OPACITY < A.getSecretInkCellOpacity(1));
check("pokojný obrázok bez stopy tepla", !/data-heat-trace/.test(svgOpen));
const front = A.getSecretInkFrontSvg("f");
const pathOf = s => s.match(/<path d="(M[^"]+Z)"/)?.[1] ?? "";
const mirror = d => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, y) => `${400 - Number(x)} ${y}`);
check("predná strana: pôdorys, bez číslic v texte", /FRANTIŠKÁNSKE NÁMESTIE/.test(front) && textsIn(front).every(t => !/\d/.test(t)));
check("predná strana: natrhnutý okraj je zrkadlom zadnej, prehyby na rovnakých miestach", pathOf(front) === mirror(pathOf(svgPlay)) && /<rect x="193" y="0" width="14" height="300"/.test(front) && /<rect x="0" y="143" width="400" height="14"/.test(front) && /<rect x="193" y="0" width="14" height="300"/.test(svgPlay));
const candle = A.getCandleSvg("c");
check("sviečka bez číslic a textu", !/<text/.test(candle));
const sc = read("components/minigames/SecretCompartment.tsx");
check("schránka inkMap: zatvorená bez číslice, otvorená so stredom, bez zvuku compartment-open", /look\.shape === "inkMap"/.test(sc) && /digit: frame === "closed" \? "" : digit/.test(sc) && /look\.shape !== "scales" && look\.shape !== "inkMap"/.test(sc));
const game2 = read("components/minigames/SecretInkGame.tsx");
check("hra: kresba počas hry bez číslice (digit prázdny, center 0)", /digit: "",\s*layers: \{ trail: 1, rose: stage >= 1 \? 1 : 0, center: 0 \}/.test(game2) && !/\{digit\}|digit=\{/.test(game2));

// ---------- 4) Zvuky ----------
const sm = read("lib/soundManager.ts");
const size = f => existsSync(ROOT + f) ? statSync(ROOT + f).size : 0;
check("súbory candle-flame.mp3 a paper-flip.mp3 sú v public/sounds (platné mp3)", size("public/sounds/candle-flame.mp3") === 42675 && size("public/sounds/paper-flip.mp3") === 7567 && ["candle-flame", "paper-flip"].every(n => /^(ID3|\xff[\xe0-\xff])/.test(readFileSync(`${ROOT}public/sounds/${n}.mp3`).subarray(0, 3).toString("latin1"))));
check("soundManager: candle-flame slučka 0,3 a paper-flip 0,4, oba zapnuté (bez ready: false)", /"candle-flame": \{ src: "\/sounds\/candle-flame\.mp3", volume: 0\.3, loop: true \}/.test(sm) && /"paper-flip": \{ src: "\/sounds\/paper-flip\.mp3", volume: 0\.4 \}/.test(sm));
check("slučka: startLoop/stopLoop, stíši ju hlas aj video, rešpektuje prepínač zvuku", /startLoop\(soundId: SoundId\)/.test(sm) && /stopLoop\(soundId: SoundId\)/.test(sm) && /setQuiet[\s\S]{0,400}this\.updateLoops\(\)/.test(sm) && /updateLoops\(\)[\s\S]{0,200}quietReasons\.size > 0 \|\| isVoicePlaying\(\)[\s\S]{0,120}!this\.canPlay\(soundId\)/.test(sm));
check("hra: plameň iba bez vypnutých animácií, zastaví sa po pustení a pri odchode", /if \(!reducedMotion\) \{\s*soundManager\.startLoop\("candle-flame"\)/.test(game2) && /handlePointerEnd[\s\S]{0,300}stopFlameSound\(\)/.test(game2) && /\(\) => \(\) => \{\s*soundManager\.stopLoop\("candle-flame"\)/.test(game2));
check("hra: predná strana s novou kresbou, ťah po nej mapu obráti, nápovedy čítačke neprekážajú", /getSecretInkFrontSvg\(/.test(game2) && /handleFrontPointerMove[\s\S]{0,500}flip\(\)/.test(game2) && /aria-label=\{`\$\{spec\.frontLabel\} \$\{spec\.flipHint\}\.`\}/.test(game2) && /aria-hidden="true"\s*data-flip-hint=""/.test(game2) && /aria-hidden="true"\s*data-flame-hint=""/.test(game2));
check("hra: paper-flip pri obrátení, minigame-correct-step a vibrácia pri čiare a vzore", /soundManager\.play\("paper-flip"\)/.test(game2) && /soundManager\.play\("minigame-correct-step"\);\s*vibrate\(HAPTIC\.step\)/.test(game2));

// ---------- 5) Dokumenty ----------
const z = read("docs/ZOZNAM-ZVUKOV.md"), lic = read("docs/MEDIA-LICENCIE.md"), k = read("docs/KONTROLA-PRED-VYDANIM.md"), mech = read("docs/MECHANIKY-SUPIS.md");
const rowOf = (doc, f) => doc.split("\n").find(l => l.includes(f)) ?? "";
check("ZOZNAM-ZVUKOV: oba zvuky hotové a zapojené, ElevenLabs 9. 12. 2026, spracované Claudom", /hotový \(2,59 s\)/.test(rowOf(z, "`candle-flame.mp3`")) && /hotový \(0,39 s\)/.test(rowOf(z, "`paper-flip.mp3`")) && /ElevenLabs Sound Effects \(9\. 12\. 2026\), spracované Claudom/.test(z));
check("MEDIA-LICENCIE: ElevenLabs Sound Effects, spracoval Claude, 9. 12. 2026", ["candle-flame", "paper-flip"].every(n => { const row = rowOf(lic, `public/sounds/${n}.mp3`); return /ElevenLabs Sound Effects, spracoval Claude/.test(row) && /9\. 12\. 2026/.test(row) && /NEOVERENÉ/.test(row); }));
check("KONTROLA: 24 zvukov, ElevenLabs 9. 12. 2026 spracované Claudom, riadok tajného atramentu na mobile", /Všetkých 24 zvukov/.test(k) && /`candle-flame` a `paper-flip` vytvorené v ElevenLabs Sound Effects 9\. 12\. 2026 a spracované Claudom/.test(k) && /Tajný atrament \(mini hra scény 5\) na skutočnom mobile/.test(k));
const m5 = mech.slice(mech.indexOf("### Scéna 5"), mech.indexOf("### Scéna 6"));
check("MECHANIKY-SUPIS scéna 5: tajný atrament, bez číslice", /Tajný atrament/.test(m5) && /číslica \(v kóde\)/.test(m5));
check("NAVRH-MINIHIER: krok M11 hotový", /\| M11 \| Scéna 5: \*\*tajný atrament\*\*[^\n]*hotové 9\. 12\. 2026/.test(read("docs/NAVRH-MINIHIER.md")));

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
