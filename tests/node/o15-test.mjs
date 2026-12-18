// Krok M2 (scéna 2): posuvné puzzle 3 × 3 s kresbou najužšieho domu, výklenok v múre so žetónom.
import { readFileSync, existsSync } from "node:fs";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "";
const E = await import("./engine/index.ts");
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const ch = game.chapters[0];
const s2 = ch.scenes.find(s => s.id === "tajna-stopa-michalska");
const item = (s2?.events ?? []).flatMap(e => e.actions).find(a => a.type === "addInventoryItem" && a.item.secretCode)?.item;
const mg = item?.minigame;

// ===== Logika
const solved = E.createSolvedSlidingState(3);
check("poskladaný stav: 0…8, voľné miesto vpravo dole", JSON.stringify(solved) === "[0,1,2,3,4,5,6,7,8]" && E.getEmptyPosition(solved) === 8 && E.isSlidingSolved(solved));
check("susedný dielik ide do voľného miesta (smer doľava / dole)", E.getSlideDirection(solved, 3, 7) === "right" && E.getSlideDirection(solved, 3, 5) === "down");
check("nesusedný dielik sa nepohne (ten istý stav)", E.getSlideDirection(solved, 3, 0) === null && E.moveSlidingTile(solved, 3, 0) === solved);
const moved = E.moveSlidingTile(solved, 3, 7);
check("posun vymení dielik s voľným miestom", JSON.stringify(moved) === "[0,1,2,3,4,5,6,8,7]" && !E.isSlidingSolved(moved));
check("šípky: doľava pri voľnom vpravo dole nič, doprava vezme dielik zľava", E.getPositionForArrow(solved, 3, "left") === null && E.getPositionForArrow(solved, 3, "right") === 7 && E.getPositionForArrow(solved, 3, "down") === 5 && E.getPositionForArrow(solved, 3, "up") === null);
check("kontrola uloženého stavu", E.isValidSlidingState(moved, 3) && !E.isValidSlidingState([0, 1, 2], 3) && !E.isValidSlidingState([0, 0, 2, 3, 4, 5, 6, 7, 8], 3) && !E.isValidSlidingState("x", 3) && !E.isValidSlidingState([0, 1, 2, 3, 4, 5, 6, 7, 9], 3));
check("písmená dielikov A až H", E.getTileLetter(0) === "A" && E.getTileLetter(7) === "H");

// ===== Dáta scény 2
check("scéna 2: predmet má mini hru posuvné puzzle 3 × 3 s kresbou najužšieho domu", mg?.type === "slidingPuzzle" && mg.art === "narrowHouse" && mg.size === 3);
const start = mg ? E.createSlidingPuzzleState(mg) : [];
check("zamiešanie je vždy rovnaké (rovnaké semienko)", mg && JSON.stringify(start) === JSON.stringify(E.createSlidingPuzzleState(mg)));
check("začiatok je platný a nie poskladaný", E.isValidSlidingState(start, 3) && !E.isSlidingSolved(start));
// Najkratšie riešenie (prehľadávanie do šírky): riešiteľné a nie príliš ľahké.
const bfs = s => { const goal = "0,1,2,3,4,5,6,7,8"; const seen = new Map([[s.join(), 0]]); const q = [s]; while (q.length) { const cur = q.shift(); const d = seen.get(cur.join()); if (cur.join() === goal) return d; for (let p = 0; p < 9; p++) { if (E.getSlideDirection(cur, 3, p) === null) continue; const nx = E.moveSlidingTile(cur, 3, p); if (!seen.has(nx.join())) { seen.set(nx.join(), d + 1); q.push(nx); } } } return -1; };
const dist = bfs(start);
check("začiatok je riešiteľný, najkratšie riešenie 12 až 24 ťahov", dist >= 12 && dist <= 24, `${dist} ťahov`);
check("nápovedy zadarmo: 3, iba „Preskočiť (−10)“; bez pokuty pre čítačku", mg?.hints?.length === 3 && mg.accessibleFreeSkip === true);
check("výklenok v múre s mosadzným žetónom a číslicou", mg?.compartment?.look?.shape === "niche" && mg.compartment.look.contents === "digit" && /mosadzný žetón/.test(mg.compartment.openText));
const texts = mg ? [mg.intro, mg.solvedText, mg.artLabel, mg.compartment.openText, ...mg.hints] : [];
check("v textoch mini hry nie je žiadna číslica (ani číslo domu, ani číslica kódu)", texts.length === 7 && texts.every(t => !/[0-9]/.test(t)));
const words = t => t.toLowerCase().replace(/[^\p{L}\s]/gu, " ").split(/\s+/).filter(Boolean);
const grams = t => { const w = words(t); return new Set(w.slice(0, -3).map((_, i) => w.slice(i, i + 4).join(" "))); };
const puzzle = s2?.puzzle;
const objective = [s2?.investigation?.objective, s2?.investigation?.detectiveHint, puzzle?.answerLabel, ...(puzzle?.hints ?? []).map(h => typeof h === "string" ? h : h?.text)].filter(Boolean).join(" ");
const shared = texts.flatMap(t => [...grams(t)]).filter(g => grams(objective).has(g));
check("texty mini hry neopakujú úlohu scény (žiadne 4 rovnaké slová za sebou)", objective.length > 0 && shared.length === 0, shared.join(" | "));
check("tretia nápoveda: písmená A až H po riadkoch zľava doprava, voľné vpravo dole", /A až H/.test(mg?.hints?.[2] ?? "") && /zľava doprava/.test(mg.hints[2]) && /vpravo dole/.test(mg.hints[2]));

// ===== Obrazovka
const game2 = read("components/minigames/SlidingPuzzleGame.tsx");
const frame = read("components/minigames/MiniGame.tsx");
check("rámec: posuvné puzzle, uložený stav sa overí, písmená po tretej nápovede", /spec\.type === "slidingPuzzle"/.test(frame) && /isValidSlidingState\(saved/.test(frame) && /showLetters=\{hintsRead >= 3\}/.test(frame));
check("ovládanie: ťuknutie, potiahnutie prstom, šípky", /onClick=\{\(\) => handleClick/.test(game2) && /onPointerUp/.test(game2) && /SWIPE_MIN_PX = 18/.test(game2) && /ArrowLeft/.test(game2) && /getPositionForArrow/.test(game2));
check("čítačka: popis dielika (písmeno, riadok, stĺpec, smer) a ohlásenie posunu", /aria-label=\{`Dielik \$\{letter\}, riadok/.test(game2) && /aria-live="polite"/.test(game2) && /role="status"/.test(game2));
check("zvuky: posun, dielik na svojom mieste, poskladané", /play\(landedHome \? "minigame-correct-step" : "tile-slide"\)/.test(game2) && /play\("puzzle-success"\)/.test(game2));
check("poskladaný obraz chvíľu ostane (0,9 s, pri vypnutých animáciách 0,3 s)", /SOLVED_SHOW_MS = 900/.test(game2) && /REDUCED_SOLVED_SHOW_MS = 300/.test(game2));
check("pohyb dielika 150 ms, pri vypnutých animáciách bez pohybu", /reducedMotion \? "" : "transition-transform duration-150/.test(game2));
const sc = read("components/minigames/SecretCompartment.tsx");
const css = read("app/globals.css");
const niche = read("components/minigames/NicheArt.tsx");
check("schránka: výklenok v múre pri shape „niche“ (vlastný súbor NicheArt.tsx)", /look\.shape === "niche"/.test(sc) && /import \{ NicheArt \} from "\.\/NicheArt"/.test(sc) && /export function NicheArt/.test(niche) && /data-engraved-digit/.test(niche));
check("výklenok: animácie a pri vypnutých animáciách bez pohybu", /\.niche--animated \.niche-stone/.test(css) && /\.niche \*/.test(css) && /\.niche--open \.niche-stone/.test(css));
// 8. 12. 2026: variant B (rytina) a matná stará mosadz.
check("výklenok v štýle rytiny (papier, tuš, šrafovanie, dvojitý rám)", /const PAPER = "#efe3c6"/.test(niche) && /const INK = "#3a2816"/.test(niche) && /id\("shade"\)/.test(niche) && /id\("dark"\)/.test(niche) && /strokeWidth="0\.6" \/>\s*<\/svg>/.test(niche));
const brass = (niche.match(/id=\{id\("brass"\)\}[\s\S]*?<\/radialGradient>/) ?? [""])[0];
const stops = [...brass.matchAll(/stopColor="#([0-9a-f]{6})"/g)].map(m => m[1]);
// Matná mosadz: žiadna farba nesmie byť jasne žltá (vysoký jas aj sýtosť spolu).
const isBrightYellow = hex => { const [r, g, b] = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255); const max = Math.max(r, g, b), min = Math.min(r, g, b); return max > 0.8 && (max - min) / max > 0.45; };
check("žetón: matná stará mosadz (tlmené tóny, nie jasne žltá), patina, jemný lesk", stops.length === 3 && stops.every(h => !isBrightYellow(h)) && /#6f7f5f/.test(niche), stops.join(", "));
check("kameň: chvenie a plynulé vytiahnutie a odsunutie nabok (oddelené skupiny)", /className="niche-wobble"/.test(niche) && /@keyframes niche-slide-out[\s\S]{0,400}25%[\s\S]{0,300}75%/.test(css) && /\.niche--animated \.niche-wobble/.test(css));

// ===== Po mini hre: schránka s číslicou ostane, predmet sa ukáže, iba ak bol v schránke
const inspector = read("components/items/ItemInspector.tsx");
check("pravidlo: po mini hre ostane schránka, iba ak v nej bola číslica", /export function isCompartmentKeptAfterGame\(look\?: CompartmentLook\) \{\s*return look\?\.contents === "digit";/.test(sc));
check("okno „Prezrieť“: po mini hre pokojná otvorená schránka namiesto obrázka predmetu", /isCompartmentStill =[\s\S]{0,200}isCompartmentKeptAfterGame/.test(inspector) && /<CompartmentStill/.test(inspector) && /!isMinigameActive && !isCompartmentStill && definition && inspect\.art/.test(inspector));
check("pokojná schránka: obrázok „open“, bez zvuku a vibrácie", /export function CompartmentStill[\s\S]{0,500}frame="open"/.test(sc) && !/export function CompartmentStill[\s\S]{0,500}(soundManager|vibrate)/.test(sc));
check("scéna 2 nechá výklenok, scéna 9 ukáže zub kľúča", mg?.compartment?.look?.contents === "digit" && (() => { const s9 = ch.scenes[8]; const it9 = (s9.events ?? []).flatMap(e => e.actions).find(a => a.type === "addInventoryItem" && a.item.secretCode)?.item; return it9?.minigame?.compartment?.look?.contents === "keyTooth"; })());

// ===== Číslo domu (odpoveď úlohy scény 2) nie je v žiadnej kresbe ani v texte predmetu a mini hry
const houseNumber = (puzzle?.acceptedAnswers?.[0] ?? "").replace(/\D/g, "");
const { readdirSync } = await import("node:fs");
const artFiles = [...readdirSync(ROOT + "components/items/art").map(f => "components/items/art/" + f), "components/minigames/NarrowHouseArt.tsx", "components/minigames/NicheArt.tsx", "components/minigames/SecretCompartment.tsx"];
// Všetky nápisy v kresbách (obsah prvkov <text>) – číslo domu v žiadnom.
const inArt = artFiles.filter(f => [...read(f).matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/g)].some(m => m[1].includes(houseNumber)));
check("číslo domu nie je napísané v žiadnej kresbe (texty v SVG)", houseNumber.length >= 2 && inArt.length === 0, inArt.join(", "));
check("mapa staré mesto: bez nápisu s číslom domu", !/>č\.\s*\d+</.test(read("components/items/art/oldTownMapArt.ts")));
const itemTexts = [item.title, item.description, item.clue, ...Object.values(item.inspect ?? {}).filter(v => typeof v === "string"), ...texts];
check("číslo domu nie je v texte predmetu ani mini hry", itemTexts.every(t => !t.includes(houseNumber)));
check("náhľad ilustrácie (/nahlad/najuzsi-dom) je odstránený", !existsSync(ROOT + "app/nahlad/najuzsi-dom/page.tsx"));

// ===== Dokumenty
const z = read("docs/ZOZNAM-ZVUKOV.md");
check("ZOZNAM-ZVUKOV: tile-slide a minigame-correct-step zapojené v scéne 2", /`tile-slide\.mp3`[^\n]*scén[ay] 2/.test(z) && /`minigame-correct-step\.mp3`[^\n]*scén[ay] 2/.test(z));
check("NAVRH-MINIHIER: M2 hotová, písmená namiesto čísel", /M2[^\n]*hotov/i.test(read("docs/NAVRH-MINIHIER.md")) && /písmen/.test(read("docs/NAVRH-MINIHIER.md")));
check("KONTROLA: posuvné puzzle na mobile prstom a s čítačkou", /posuvn[éého]+ puzzle/i.test(read("docs/KONTROLA-PRED-VYDANIM.md")));

console.log(failed ? `\n${failed} FAIL` : "\nvšetko OK");
