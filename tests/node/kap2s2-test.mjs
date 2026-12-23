// Test kroku 3a (23. 12. 2026): kapitola II, scéna 2 „Ganymedova fontána“ (bez mini hry).
// Karta miesta bez máp („Som pri fontáne“) → pátračova poznámka → úloha (nápovedy, preklepy)
// → História miesta so stmavenou fontánou → Tieňová doska II do Inventára → dočasná karta
// „Rybné námestie – pripravujeme“. Uloženie na starej dočasnej karte po scéne 1 sa presunie na scénu 2.
// Odpoveď úlohy sa v teste nepíše: berie sa z dát (acceptedAnswers).
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => (existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "");

const E = await import("./engine/index.ts");
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const ch2 = game.chapters[1];
const scene1 = ch2.scenes[0];
const scene = ch2.scenes[1];
const pz = scene?.puzzle;

// 1) dáta a schválené texty
check("kapitola II: scéna 2 „Ganymedova fontána“ po scéne 1, bez artefaktu a bez bodu na mape", ch2.scenes.length === 2 && scene.id === "ganymedova-fontana" && scene.title === "Ganymedova fontána" && !scene.artifact && scene.mapPoint === null);
check("karta miesta: „Ďalšie miesto“, „Ganymedova fontána“, veta, „Som pri fontáne“; bez adresy a máp", scene.arrival?.cardTitle === "Ďalšie miesto" && scene.arrival.name === "Ganymedova fontána" && scene.arrival.note === "Stojí priamo pred historickou budovou divadla." && scene.arrival.arriveLabel === "Som pri fontáne" && Boolean(scene.arrival.seenFlagId) && !("mapsQuery" in scene.arrival) && !("address" in scene.arrival) && !scene.route);
check("pátračova poznámka podľa zadania", scene.cinematicText === "Najvyššia postava fontány niečo dvíha k oblohe. Postav sa tak, aby si ju dobre videl, a pozri sa jej do ruky." && scene.opening?.eyebrow === "Pátračova poznámka" && scene.opening.continueLabel === "Pokračovať" && Boolean(scene.opening.seenFlagId));
check("úloha: otázka podľa zadania, id bez odpovede", pz.question === "Čo drží Ganymedes v zdvihnutej ruke? Napíš jedno slovo." && scene.investigation?.objective === pz.question && pz.id === "kap2-fontana-ganymedes");
check("nápovedy 1 a 2 podľa zadania, 3 nápovedy", pz.hints.length === 3 && pz.hints[0] === "Ganymedes sedí na orlovi úplne hore. Pozri sa, čo dvíha nad hlavu." && pz.hints[1] === "Je to nádoba na pitie.");
check("zlá odpoveď: „Pozri sa na vrch fontány ešte raz.“", pz.wrongText === "Pozri sa na vrch fontány ešte raz.");
check("žiadny odkaz na preklad maďarského nápisu", ![scene.cinematicText, pz.question, ...pz.hints, pz.wrongText, scene.history.fullText].some(t => /maďar|preklad|nápis|podstav(ec|ca) a prečítaj/i.test(t)));
// Odpoveď je v histórii (ukáže sa až po vyriešení) v tvare 2. pádu; v teste sa nepíše, berie sa z dát.
check("história: text podľa zadania", scene.history.title === "História miesta" && scene.history.fullText === `Fontánu v roku 1888 mestu darovala Prvá bratislavská sporiteľňa, autorom je bratislavský rodák Viktor Tilgner. Na vrchole orol unáša Ganymeda, na podstavci deti s dunajskými rybami. Pôvodný prúd vody z ${pz.acceptedAnswers[0]}a v Ganymedovej ruke sa po poslednej rekonštrukcii nezachoval.`);
check("dočasná karta po scéne 2: „Ďalšia zastávka: Rybné námestie – pripravujeme“", ch2.upcoming?.title === "Ďalšia zastávka: Rybné námestie – pripravujeme" && ch2.upcoming.backLabel === "Späť do menu");
const plateAction = (scene.events ?? []).flatMap(e => e.actions.map(a => ({ ...a, trigger: e.trigger }))).find(a => a.type === "addInventoryItem");
const plate = plateAction?.item;
check("odmena: Tieňová doska II za vyriešenie úlohy (nie artefakt, bez bodov a bez číslice)", plateAction?.trigger === "puzzleSolved" && plate?.id === "tienova-doska-2" && plate.title === "Tieňová doska II" && !plate.secretCode && !plate.inspect && !plate.minigame);
check("doska II: popis podľa Miloša, výrez s fontánou, ryba na okraji", plate?.description === "Druhá doska. Výrez ukazuje fontánu. Na okraji je vyrytá ryba." && plate.view?.art === "shadowPlate" && plate.view.numeral === "II" && plate.view.cutout === "fountain" && plate.view.rimSymbol === "fish" && Boolean(plate.view.alt));
check("karta v Histórii: „Pribudlo do Inventára: Tieňová doska II“", JSON.stringify(scene.itemNotices) === JSON.stringify([{ itemId: "tienova-doska-2", text: "Pribudlo do Inventára: Tieňová doska II" }]));
check("ryba iba na doske, nie v Zápisníku symbolov", !scene.symbolReward);
check("obrázok v Histórii: fontána s popisom pre čítačku", scene.solvedImage?.art === "fountain" && scene.solvedImage.alt === "Ganymedova fontána pred historickou budovou divadla");

// 2) odpoveď z dát – s diakritikou aj bez, drobné preklepy
const answers = pz.acceptedAnswers;
const answer = answers[0] ?? "";
const plain = t => String(t).normalize("NFD").replace(/\p{M}/gu, "");
check("odpovede sú v dátach (6 slov podľa Miloša, nie zástupný text)", answers.length === 6 && answers.every(a => /^\p{L}+$/u.test(a)) && !/ODPOVED|DOPLNI/i.test(answers.join(" ")), String(answers.length));
check("úloha odpúšťa preklepy (allowTypos)", pz.allowTypos === true);
const ok = a => E.isAnswerAccepted(a, answers);
check("prijme každú odpoveď, veľké písmená, bez diakritiky, s medzerami", answers.every(a => ok(a) && ok(a.toUpperCase()) && ok(plain(a)) && ok(` ${a} `)));
const typo1 = answer.slice(0, 2) + answer.slice(3); // chýbajúce písmeno
const swap = answer.slice(0, 1) + answer[2] + answer[1] + answer.slice(3); // dve susedné písmená vymenené
check("prijme drobný preklep (chýbajúce písmeno, vymenené susedné písmená)", ok(typo1) && ok(swap) && ok(plain(typo1)));
check("neprijme iné slová ani prázdnu odpoveď", !["orol", "voda", "kamen", "flasa", "dzban", "ryba", "vaza", "hrnček", "koruna", ""].some(ok));
check("3. nápoveda prezradí odpoveď", pz.hints[2] === `Odpoveď: ${answer}.`);
const words = t => plain(t).toLowerCase().match(/\p{L}+|\d+/gu) ?? [];
const q = words(pz.question);
const repeats4 = h => { const w = words(h); for (let i = 0; i + 4 <= w.length; i++) { const g = w.slice(i, i + 4).join(" "); for (let j = 0; j + 4 <= q.length; j++) if (q.slice(j, j + 4).join(" ") === g) return true; } return false; };
check("nápovedy neopakujú 4 a viac slov z úlohy po sebe", !pz.hints.some(repeats4));
check("úloha používa porovnanie s preklepmi iba s allowTypos", /scene\.puzzle\.allowTypos\s*\?\s*isAnswerAccepted\(answer, scene\.puzzle\.acceptedAnswers\)\s*:\s*isPuzzleAnswerCorrect\(answer, scene\.puzzle\.acceptedAnswers\)/.test(read("components/screens/PuzzleScreen.tsx")));

// 3) odpoveď nie je pred vyriešením nikde
// Kmene všetkých odpovedí z dát (bez poslednej hlásky, aby sa chytili aj tvary slov).
// S diakritikou sa hľadajú na začiatku slova v pôvodnom texte; bez diakritiky iba kmene
// so 4 a viac písmenami (krátke kmene bez mäkčeňov by sa plietli s inými slovami).
const esc = t => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const stems = [...new Set(answers.map(a => a.toLowerCase().slice(0, -1)))];
const plainStems = [...new Set(stems.map(plain).filter(st => st.length >= 4))];
const wordRe = new RegExp(`(?<!\\p{L})(${stems.map(esc).join("|")})`, "iu");
const plainRe = new RegExp(`(?<!\\p{L})(${plainStems.map(esc).join("|")})`, "iu");
const leaks = t => wordRe.test(String(t)) || plainRe.test(plain(t));
check("kontrola úniku pozná všetky odpovede", answers.every(a => leaks(a) && leaks(a.toUpperCase())) && stems.length === 6);
const beforeSolve = [
  scene.location, scene.title, scene.cinematicText, ...Object.values(scene.arrival).filter(v => typeof v === "string"), scene.opening.eyebrow, scene.opening.continueLabel,
  pz.question, pz.hints[0], pz.hints[1], pz.wrongText, pz.id, scene.investigation.objective,
  scene1.history.fullText, scene1.title, ...Object.values(ch2.prologue.place).filter(v => typeof v === "string"),
];
const leaked = beforeSolve.filter(leaks);
check("odpoveď nie je v textoch pred vyriešením (karta, poznámka, úloha, nápovedy 1–2, scéna 1)", leaked.length === 0, leaked.join(" | ").slice(0, 80));
check("doska, obrázok a dočasná karta neprezrádzajú odpoveď", ![plate?.title, plate?.description, plate?.view?.alt, scene.solvedImage.alt, ch2.upcoming.title, ...scene.itemNotices.map(n => n.text)].some(leaks));
const files = [];
const walk = d => { for (const f of readdirSync(ROOT + d)) { const rel = d + "/" + f; if (/node_modules|\.next|\.git$/.test(rel)) continue; if (statSync(ROOT + rel).isDirectory()) walk(rel); else files.push(rel); } };
["app", "components", "data", "engine", "public", "docs/nahlady", "lib", "tests"].forEach(walk);
const fileRe = new RegExp(plainStems.map(esc).join("|"), "i");
check("žiadny názov súboru neobsahuje odpoveď", !files.some(f => fileRe.test(plain(f))), files.filter(f => fileRe.test(plain(f))).join(" | "));
const art = read("components/chapter-two/FountainArt.tsx") + read("components/items/ShadowPlateArt.tsx") + read("components/screens/SceneArrivalScreen.tsx");
check("kresby a karta miesta bez odpovede a bez textu v kresbe fontány", !leaks(art) && !/<text/.test(read("components/chapter-two/FountainArt.tsx")));

// 4) priebeh (engine)
let s = { ...E.createNewGameState(), currentChapterIndex: 1, screen: "intro" };
s = E.arriveAtFirstScene(ch2, s);
s = { ...s, flags: { ...s.flags, [scene1.opening.seenFlagId]: true } };
s = E.completeSceneMiniGame(E.solvePuzzle(s, scene1, ch2.quests), scene1);
const atScene2 = E.continueAfterHistory(s, ch2);
check("po scéne 1: scéna 2 (úloha s kartou miesta), body zo scény 1 ostanú", atScene2.screen === "puzzle" && atScene2.currentSceneIndex === 1 && atScene2.score === 100 && !atScene2.flags[scene.arrival.seenFlagId]);
check("F5 na karte miesta: ostane (oprava nič nemení)", E.repairGameProgress(game, atScene2) === atScene2);
const arrived = { ...atScene2, flags: { ...atScene2.flags, [scene.arrival.seenFlagId]: true, [scene.opening.seenFlagId]: true } };
check("pred vyriešením: doska II nie je v Inventári", !arrived.inventory.some(i => i.id === "tienova-doska-2"));
const solved = E.solvePuzzle(arrived, scene, ch2.quests);
check("vyriešené bez nápovedí: +100 bodov, História, doska II v Inventári (raz)", solved.score === 200 && solved.screen === "history" && solved.inventory.filter(i => i.id === "tienova-doska-2").length === 1 && solved.artifacts.length === 0);
const h3 = E.revealHint(E.revealHint(E.revealHint(arrived, scene), scene), scene);
check("3 nápovedy (−5, −5, −10): +80 bodov", E.solvePuzzle(h3, scene, ch2.quests).score === 180);
check("opakované vyriešenie nepridá body ani druhú dosku", E.solvePuzzle(solved, scene, ch2.quests).score === 200 && E.solvePuzzle(solved, scene, ch2.quests).inventory.filter(i => i.id === "tienova-doska-2").length === 1);
check("ryba nie je v Zápisníku symbolov (iba maska zo scény 1)", JSON.stringify(E.getFoundSymbols(ch2, solved).map(x => x.id)) === JSON.stringify(["divadelna-maska"]));
const end = E.continueAfterHistory(solved, ch2);
check("„Pokračovať“ po Histórii: dočasná karta (koniec hotových scén)", end.screen === "finish");
check("F5 na dočasnej karte po scéne 2: ostane", E.repairGameProgress(game, end) === end && E.migrateUpcomingSaveToNextScene(end, ch2) === end);

// 5) staré uloženie na dočasnej karte po scéne 1 → scéna 2
const oldUpcoming = { ...s, screen: "finish" };
const moved = E.migrateUpcomingSaveToNextScene(oldUpcoming, ch2);
check("staré uloženie na dočasnej karte po scéne 1: presun na scénu 2 (karta miesta), body a symbol ostanú", moved.screen === "puzzle" && moved.currentSceneIndex === 1 && moved.score === oldUpcoming.score && E.getFoundSymbols(ch2, moved).length === 1);
check("presun iba pri vyriešenej scéne a kapitole bez finále", E.migrateUpcomingSaveToNextScene({ ...oldUpcoming, flags: {} }, ch2).screen === "finish" && E.migrateUpcomingSaveToNextScene({ ...E.createNewGameState(), screen: "finish" }, game.chapters[0]).screen === "finish");
check("presun sa robí pri načítaní uloženej hry", /migrateUpcomingSaveToNextScene\(\s*migrateFinishedSaveToFinale\(chapter, repairedState\),\s*chapter\s*\)/.test(read("engine/gameStorage.ts")));

// 6) obrazovky
const flow = read("components/game/PuzzleFlow.tsx"), history = read("components/screens/HistoryScreen.tsx"), arrivalScreen = read("components/screens/SceneArrivalScreen.tsx"), css = read("app/globals.css"), fountain = read("components/chapter-two/FountainArt.tsx");
check("karta miesta pred pátračovou poznámkou (príznak po „Som pri fontáne“)", /scene\.arrival && !gameState\.flags\[scene\.arrival\.seenFlagId\]/.test(flow) && flow.indexOf("<SceneArrivalScreen") < flow.indexOf("<SceneOpeningScreen") && arrivalScreen.includes("data-scene-arrival"));
check("karta miesta bez máp a adresy", !/maps|href|address/i.test(arrivalScreen));
check("História: fontána (stmavená, kým nie je mini hra) a karta predmetu z dát", /scene\.solvedImage\?\.art === "fountain"/.test(history) && /<FountainArt\s+lit=\{false\}/.test(history) && history.includes("data-item-notice"));
check("fontána: stmavenie obdĺžnikom cez obrázok (nie filter), 0,8 s, pri vypnutých animáciách hneď", fountain.includes("data-fountain-shade") && !/filter/.test(fountain.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "")) && /\.fountain-art \.fountain-shade \{[^}]*opacity: 0\.62;[^}]*transition: opacity 0\.8s/.test(css) && /\.fountain-art\.is-lit \.fountain-shade \{\s*opacity: 0;/.test(css) && /prefers-reduced-motion: reduce\) \{\s*\.fountain-art \.fountain-shade \{\s*transition: none;/.test(css));
check("doska: silueta fontány vo výreze a ryba na okraji iba pri doske II", /cutout === "fountain"/.test(read("components/items/ShadowPlateArt.tsx")) && /rimSymbol === "fish"/.test(read("components/items/ShadowPlateArt.tsx")) && (read("components/screens/InventoryScreen.tsx").match(/cutout=\{/g) ?? []).length === 2);

// 7) obrázok a dokumenty
const webp = "public/images/chapter-two/fontana-ganymed.webp";
const size = existsSync(ROOT + webp) ? statSync(ROOT + webp).size : 0;
const buf = size ? readFileSync(ROOT + webp) : Buffer.alloc(0);
// šírka WebP (VP8 / VP8L / VP8X) z hlavičky
const webpWidth = b => { const t = b.toString("ascii", 12, 16); if (t === "VP8X") return 1 + b.readUIntLE(24, 3); if (t === "VP8 ") return b.readUInt16LE(26) & 0x3fff; if (t === "VP8L") return 1 + ((b[21] | (b[22] << 8)) & 0x3fff); return 0; };
check("obrázok fontány: WebP, šírka 1000 px, 100–200 kB", buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP" && webpWidth(buf) === 1000 && size > 100_000 && size < 200_000, `${webpWidth(buf)} px, ${Math.round(size / 1024)} kB`);
check("obrázok v hre z FountainArt", fountain.includes(`"/images/chapter-two/fontana-ganymed.webp"`));
const media = read("docs/MEDIA-LICENCIE.md");
check("MEDIA-LICENCIE: obrázok fontány z Gemini, neoverené", /fontana-ganymed\.webp[^\n]*Gemini[^\n]*NEOVERENÉ/.test(media));

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
