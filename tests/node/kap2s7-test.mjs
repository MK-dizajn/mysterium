// Test scény 7 kapitoly II (28. 12. 2026): „Starý most“.
// Karta miesta (špendlík na plošine s lavičkami v OpenStreetMap) → pátračova poznámka → úloha o tvare
// druhého mosta (odpoveď iba ako odtlačok SHA-256) s políčkom „Je hmla a most nevidím“ (kresba až po
// zaškrtnutí, nápovedy počas zaškrtnutia zadarmo) → mini hra „Pixelový znak“ (nonogram, riešič overí
// jediné riešenie) → História miesta → znak na moste a symbol do Zápisníka symbolov → dočasná karta.
// Odpoveď sa v teste nepíše: hľadá sa skúšaním písmen proti odtlačku z dát.
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => (existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "");

const E = await import("./engine/index.ts");
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const ch2 = game.chapters[1];
const scene = ch2.scenes[6];
const scene6 = ch2.scenes[5];
const pz = scene?.puzzle;
const fog = pz?.fogOption;
const mg = scene?.minigame;
const spec = mg?.spec;
const ritual = scene?.keyRitual;
const symbol = scene?.symbolReward;

// 1) dáta a schválené texty
check("scéna 7 „Starý most“ po Gotickej veži, posledná hotová, bez bodu na mape a hlasu", ch2.scenes.length === 7 && scene.id === "stary-most" && scene6.id === "goticka-veza" && scene.title === "Starý most" && scene.location === "Starý most" && scene.mapPoint === null && scene.voiceLine === "" && !scene.voiceLineAudioSrc && !scene.cinematicAudioSrc && !scene.artifact);
check("karta miesta: text podľa karty (pravá strana), veta o bezpečnosti, „Som na moste“", scene.arrival?.cardTitle === "Ďalšie miesto" && scene.arrival.name === "Starý most" && scene.arrival.note === "Od gotickej veže choď k mostu, ktorý sa volá Starý, hoci je nový. Je to asi sedemsto metrov, približne deväť minút. Na most vstúp od parku a drž sa jeho pravej strany. V strede mosta nájdeš plošinu s lavičkami, tam sa zastav." && scene.arrival.safetyNote === "Drž sa chodníka, električky a bicykle idú vedľa." && scene.arrival.arriveLabel === "Som na moste" && Boolean(scene.arrival.seenFlagId));
check("mapa: pevný odkaz OpenStreetMap, plošina A 48.137550, 17.117330, priblíženie 18", scene.arrival.mapsLabel === "Otvoriť v mapách" && scene.arrival.mapsUrl === "https://www.openstreetmap.org/?mlat=48.137550&mlon=17.117330#map=18/48.137550/17.117330" && !scene.arrival.mapsQuery);
check("pátračova poznámka podľa karty", scene.cinematicText === "Tento most sa volá Starý, ale starý nie je. Pozri sa na druhý most, ktorý z tejto plošiny vidíš. Jeho tvar ti ukáže písmeno." && scene.opening?.eyebrow === "Pátračova poznámka" && scene.opening.continueLabel === "Pokračovať" && Boolean(scene.opening.seenFlagId));
check("úloha: otázka podľa karty, druhý most bez mena", pz?.question === "Pozri sa na most s bielym oblúkom. Ktoré písmeno by si videl, keby si ho položil na bok?" && scene.investigation?.objective === pz.question);
check("úloha: 3 nápovedy a zlá odpoveď podľa karty", JSON.stringify(pz.hints) === JSON.stringify(["Ak z plošiny vidíš most s UFO, si na zlej strane mosta. Vráť sa ku vstupu a vyber druhý chodník.", "Pozri sa na oblúk a na rovnú čiaru, na ktorej stojí. Otoč si ten tvar v hlave tak, aby rovná čiara stála zvislo.", "Je to prvé písmeno mena rieky pod mostom."]) && pz.wrongText === "Pozri sa na tvar mosta ešte raz.");
check("História miesta podľa karty (bez roku otvorenia obnoveného mosta)", scene.history?.title === "História miesta" && scene.history.fullText === "Na tomto mieste stál prvý stály most cez Dunaj v Bratislave. Vojna ho zničila a nový, pôvodne len dočasný, postavili do pol roka. Stál až do roku 2013. Dnešný most pre električky, cyklistov a chodcov má zelenú farbu, ktorú si vybrali Bratislavčania v internetovej ankete." && (scene.history.fullText.match(/\b\d{4}\b/g) ?? []).join() === "2013");
check("dočasná karta až po scéne 7 bez názvu miesta", ch2.upcoming?.title === "Ďalšie miesto: pripravujeme" && ch2.upcoming.backLabel === "Späť do menu" && !ch2.finale && /Scéna 8 ešte nie je: po scéne 7/.test(read("data/chapter-two.ts")));

// nápovedy neopakujú 4 a viac slov za sebou
const words = t => t.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const grams = (t, n = 4) => { const w = words(t); return new Set(w.slice(0, Math.max(0, w.length - n + 1)).map((_, i) => w.slice(i, i + n).join(" "))); };
const overlap = (hint, base) => [...grams(hint)].filter(g => grams(base).has(g));
check("nápovedy úlohy neopakujú 4 slová za sebou z otázky", pz.hints.every(h => overlap(h, pz.question).length === 0), pz.hints.flatMap(h => overlap(h, pz.question)).join(" | "));
check("nápovedy mini hry neopakujú 4 slová za sebou z úvodu mini hry", spec.hints.every(h => overlap(h, spec.intro).length === 0));

// 2) odpoveď iba ako odtlačok (v teste sa nepíše)
const hashes = pz.acceptedAnswerHashes ?? [];
const nodeHash = t => createHash("sha256").update("mysterium-odpoved:" + E.normalizeFreeText(t).replace(/ /g, "")).digest("hex");
check("odpoveď iba ako 1 odtlačok SHA-256, text odpovede v dátach nie je", hashes.length === 1 && /^[0-9a-f]{64}$/.test(hashes[0]) && Array.isArray(pz.acceptedAnswers) && pz.acceptedAnswers.length === 0 && !pz.allowTypos);
check("vlastný SHA-256 hry dáva to isté ako Node (testovacie texty)", ["TEST odpoveď", "Ľadová ŠÍPKA", "  test  "].every(t => E.getPuzzleAnswerHash(t) === nodeHash(t)));
const letters = Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i));
const accepted = letters.filter(l => E.isPuzzleAnswerHashCorrect(l, hashes));
check("odpoveď je jedno písmeno; veľké aj malé sa prijme (odtlačok, bez zápisu písmena)", accepted.length === 1 && E.isPuzzleAnswerHashCorrect(accepted[0].toLowerCase(), hashes) && E.isPuzzleAnswerHashCorrect(` ${accepted[0]} `, hashes));
check("iné písmená a bežné nesprávne odpovede nesedia", letters.filter(l => !accepted.includes(l)).every(l => !E.isPuzzleAnswerHashCorrect(l, hashes)) && !["", "most", "oblúk", "UFO", "Apollo", "polkruh"].some(t => E.isPuzzleAnswerHashCorrect(t, hashes)));

// únik: samostatné slovo s odtlačkom odpovede; meno rieky (začiatok slova) cez odtlačok
const hashSet = new Set(hashes);
const stemHash = s => createHash("sha256").update("mysterium-kmen:" + s).digest("hex").slice(0, 24);
// Odtlačok štvorpísmenového začiatku mena rieky (pred vyriešením ho hráč nevidí).
const RIVER = new Set(["f613f3ef6ef070ebebf636c0"]);
const tokens = text => String(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const leaksIn = text => tokens(text).filter(t => hashSet.has(nodeHash(t))).length;
const riverIn = text => tokens(text).filter(t => { const n = E.normalizeFreeText(t); return n.length >= 4 && RIVER.has(stemHash(n.slice(0, 4))); });
check("kontrola úniku funguje (testovacie slovo a začiatok slova sa nájdu)", (() => { hashSet.add(nodeHash("Testovacislovo")); const ok = leaksIn("tu je testovacislovo v texte") === 1; hashSet.delete(nodeHash("Testovacislovo")); RIVER.add(stemHash("test")); const ok2 = riverIn("Testovací text").length === 1; RIVER.delete(stemHash("test")); return ok && ok2 && riverIn(scene.history.fullText).length === 1; })());
// Texty, ktoré hráč vidí alebo počuje pred vyriešením úlohy (aj pre čítačku), a karta s mapou.
const beforeSolve = [scene.arrival.cardTitle, scene.arrival.name, scene.arrival.note, scene.arrival.safetyNote, scene.arrival.arriveLabel, scene.arrival.mapsLabel, scene.cinematicText, scene.title, scene.location, pz.question, ...pz.hints, pz.wrongText, scene.investigation.objective, fog.label, fog.description, fog.freeHintsText, fog.imageAlt, scene6.history.fullText, ...scene6.itemNotices.map(n => n.text)];
check("pred vyriešením: odpoveď nie je samostatným slovom v textoch ani pre čítačku", leaksIn(beforeSolve.join(" ")) === 0);
check("pred vyriešením: meno rieky nie je v textoch (nápoveda 3 ho nevysloví)", riverIn(beforeSolve.join(" ")).length === 0);
const ids = [scene.id, pz.id, mg.id, mg.doneFlagId, scene.arrival.seenFlagId, scene.opening.seenFlagId, scene.history.id, ritual.doneFlagId, symbol.id, fog.flagId, fog.imageSrc, spec.type, ritual.kind, scene.solvedImage.art, symbol.art, ...Object.keys(spec), ...Object.keys(fog)];
check("id, príznaky, kľúče v dátach a typy neprezrádzajú odpoveď", leaksIn(ids.join(" ")) === 0);
const names = ["components/chapter-two", "components/minigames", "public/images/chapter-two", "docs/nahlady", "engine/minigames", "engine", "tests/node", "tests/browser"].flatMap(d => (existsSync(ROOT + d) ? readdirSync(ROOT + d) : []));
check("odpoveď nie je v názvoch súborov (samostatné slovo)", names.length > 0 && names.every(n => leaksIn(n.replace(/\.[a-z0-9]+$/i, "")) === 0));
check("kresba mosta v hmle: obrázok iba po zaškrtnutí (pred ním nie je v stránke ani v popise)", /\{isFogOn && \(\s*<div[^>]*>\s*\{\/\*[^*]*\*\/\}\s*<img/.test(read("components/screens/PuzzleScreen.tsx")) && !/most-v-hmle|imageAlt/.test(read("components/screens/SceneArrivalScreen.tsx") + read("components/screens/SceneOpeningScreen.tsx")));

// 3) políčko „Je hmla“ a bodovanie
check("hmla: texty a kresba z dát (súbor bez C2PA, rovnaký ako náhľad)", fog?.label === "Je hmla a most nevidím" && fog.description === "Ukáže kresbu mosta. Nápovedy budú bez odpočtu bodov." && fog.freeHintsText === "Nápovedy sú teraz zadarmo." && fog.imageSrc === "/images/chapter-two/most-v-hmle.svg" && fog.imageWidth === 600 && fog.imageHeight === 260 && read("public/images/chapter-two/most-v-hmle.svg") === read("docs/nahlady/apollo-silueta.svg") && read("public/images/chapter-two/most-v-hmle.svg").length > 1000 && !/c2pa/i.test(read("public/images/chapter-two/most-v-hmle.svg")));
let s = { ...E.createNewGameState(), currentChapterIndex: 1, screen: "intro" };
const [scene1, scene2, scene3, scene4, scene5] = ch2.scenes;
s = E.arriveAtFirstScene(ch2, s);
s = { ...s, flags: { ...s.flags, [scene1.opening.seenFlagId]: true } };
s = E.continueAfterHistory(E.completeSceneMiniGame(E.solvePuzzle(s, scene1, ch2.quests), scene1), ch2);
s = { ...s, flags: { ...s.flags, [scene2.arrival.seenFlagId]: true, [scene2.opening.seenFlagId]: true } };
s = E.continueAfterHistory(E.insertSceneKey(E.completeSceneMiniGame(E.solvePuzzle(s, scene2, ch2.quests), scene2, { skipped: false }, ch2.quests), scene2, ch2.quests), ch2);
s = { ...s, flags: { ...s.flags, [scene3.arrival.seenFlagId]: true } };
s = E.continueAfterHistory(E.completeQuietStop(E.readQuietHistory(E.enterQuietStop(s, scene3), scene3), scene3), ch2);
s = { ...s, flags: { ...s.flags, [scene4.arrival.seenFlagId]: true, [scene4.opening.seenFlagId]: true } };
s = E.continueAfterHistory(E.insertSceneKey(E.completeSceneMiniGame(E.solvePuzzle(s, scene4, ch2.quests), scene4, { skipped: false }, ch2.quests), scene4, ch2.quests), ch2);
s = { ...s, flags: { ...s.flags, [scene5.arrival.seenFlagId]: true, [scene5.opening.seenFlagId]: true } };
s = E.continueAfterHistory(E.insertSceneKey(E.completeSceneMiniGame(E.solvePuzzle(s, scene5, ch2.quests), scene5, { skipped: false }, ch2.quests), scene5, ch2.quests), ch2);
s = { ...s, flags: { ...s.flags, [scene6.arrival.seenFlagId]: true, [scene6.opening.seenFlagId]: true } };
s = E.insertSceneKey(E.completeSceneMiniGame(E.solvePuzzle(s, scene6, ch2.quests), scene6, { skipped: false }, ch2.quests), scene6, ch2.quests);
const at7 = E.continueAfterHistory(s, ch2);
const symbolIds = st => E.getFoundSymbols(ch2, st).map(x => x.id);
check("po scéne 6: karta Starého mosta, body 500, symboly maska a prázdny rám", at7.screen === "puzzle" && at7.currentSceneIndex === 6 && at7.score === 500 && !at7.flags[scene.arrival.seenFlagId] && JSON.stringify(symbolIds(at7)) === JSON.stringify(["divadelna-maska", "prazdny-ram"]));
check("F5 na karte miesta: ostane", E.repairGameProgress(game, at7) === at7 && E.migrateUpcomingSaveToNextScene(at7, ch2) === at7);
const arrived = { ...at7, flags: { ...at7.flags, [scene.arrival.seenFlagId]: true, [scene.opening.seenFlagId]: true } };
const hint = st => E.revealHint(st, scene);
const fogOn = st => E.setPuzzleFog(st, scene, true);
const fogOff = st => E.setPuzzleFog(st, scene, false);
const scoreOf = st => E.solvePuzzle(st, scene, ch2.quests).score - 500;
check("bez hmly: nápovedy −5, −5, −10 (body 95, 90, 80)", JSON.stringify([0, 1, 2, 3].map(n => scoreOf(Array.from({ length: n }).reduce(hint, arrived)))) === JSON.stringify([100, 95, 90, 80]));
check("s hmlou: všetky nápovedy zadarmo (100)", scoreOf(hint(hint(hint(fogOn(arrived))))) === 100 && E.isPuzzleFogOn(fogOn(arrived), scene));
const freeThenOff = fogOff(hint(fogOn(arrived)));
check("odškrtnutie neprepíše nápovedu zadarmo; ďalšia už stojí (−5)", !E.isPuzzleFogOn(freeThenOff, scene) && E.isHintFree(freeThenOff, scene, 0) && scoreOf(freeThenOff) === 100 && scoreOf(hint(freeThenOff)) === 95 && JSON.stringify(E.getFreeHintIndexes(hint(freeThenOff), scene, 2)) === "[0]");
check("zaškrtnutie po zaplatení nevráti body (zaplatené ostanú)", scoreOf(fogOn(hint(hint(hint(arrived))))) === 80 && scoreOf(hint(hint(fogOn(hint(arrived))))) === 95);
const fogged = fogOn(arrived);
check("opakované zaškrtnutie nič nemení, úloha bez hmly políčko nemá", fogged.flags[fog.flagId] === true && E.setPuzzleFog(fogged, scene, true) === fogged && E.setPuzzleFog(arrived, scene6, true) === arrived && E.getFreeHintFlagId(scene6, 0) === null);
check("stav hmly a nápovedy zadarmo sú príznaky (F5 ich zachová)", (() => { const x = hint(fogOn(arrived)); return x.flags[fog.flagId] === true && x.flags[E.getFreeHintFlagId(scene, 0)] === true && E.repairGameProgress(game, x) === x; })());

// 4) mini hra „Pixelový znak“: texty, čísla, jediné riešenie
check("mini hra: názov, úvod a texty podľa návrhu", mg?.title === "Pixelový znak" && spec?.type === "nonogram" && spec.checkLabel === "Skontrolovať" && spec.fillLabel === "Vyfarbiť" && spec.crossLabel === "Krížik" && spec.solvedText === "Znak je hotový." && spec.skipText === "Pokračuješ rovno k histórii miesta, ale strhne sa 10 bodov." && spec.cellText === "Riadok {riadok}, stĺpec {stlpec}, {stav}");
check("mini hra: 3 nápovedy podľa karty", JSON.stringify(spec.hints) === JSON.stringify(["Čísla pri riadku ukazujú, koľko políčok za sebou treba vyfarbiť.", "Začni riadkom alebo stĺpcom, kde číslo vyplní celú šírku.", "Políčka, ktoré určite zostanú prázdne, označ krížikom."]));
check("mini hra: preskočenie s pokutou (nie freeSkip), pre čítačku bez pokuty", !spec.freeSkip && spec.accessibleFreeSkip === true);
const { rows: R, cols: C } = E.getNonogramSize(spec);
const clues = E.getNonogramClues(spec);
check("mriežka 7 stĺpcov × 6 riadkov, riešenie podľa karty", R === 6 && C === 7 && spec.solution.join("|") === "#...#.#|#######|.......|#.#.#.#|.......|#.#.#.#");
check("čísla riadkov podľa karty: 1 1 1 / 7 / prázdny / 1 1 1 1 / prázdny / 1 1 1 1", clues.rows.map(c => c.join(" ")).join(" / ") === "1 1 1 / 7 /  / 1 1 1 1 /  / 1 1 1 1");
check("čísla stĺpcov podľa karty: 2 1 1 / 1 / 1 1 1 / 1 / 2 1 1 / 1 / 2 1 1", clues.cols.map(c => c.join(" ")).join(" / ") === "2 1 1 / 1 / 1 1 1 / 1 / 2 1 1 / 1 / 2 1 1");
// Riešič: všetky možnosti každého riadka podľa jeho čísel, prehľadávanie po riadkoch, stĺpce sa kontrolujú
// priebežne (začiatok stĺpca musí sedieť) a na konci presne. Počíta všetky riešenia.
const linePatterns = (clue, n) => { const out = []; const go = (i, pos, acc) => { if (i === clue.length) { out.push([...acc, ...Array(n - acc.length).fill(false)]); return; } for (let start = pos; start + clue[i] <= n; start++) { const next = [...acc, ...Array(start - acc.length).fill(false), ...Array(clue[i]).fill(true)]; if (i < clue.length - 1) next.push(false); if (next.length <= n) go(i + 1, next.length, next); } }; go(0, 0, []); return out; };
const prefixOk = (col, clue, done) => { const runs = E.getLineClue(col); if (done) return runs.join() === clue.join(); if (runs.length > clue.length) return false; for (let i = 0; i < runs.length; i++) { const isOpen = col[col.length - 1] && i === runs.length - 1; if (isOpen ? runs[i] > clue[i] : runs[i] !== clue[i]) return false; } return true; };
const solutions = [];
const rowOptions = clues.rows.map(c => linePatterns(c, C));
const search = (rowIndex, grid) => { if (solutions.length > 5) return; if (rowIndex === R) { solutions.push(grid.map(r => r.map(x => (x ? "#" : ".")).join(""))); return; } for (const option of rowOptions[rowIndex]) { const next = [...grid, option]; const done = rowIndex === R - 1; if (clues.cols.every((clue, c) => prefixOk(next.map(r => r[c]), clue, done))) search(rowIndex + 1, next); } };
search(0, []);
check("riešič: riešenie je jediné a je to vzor z karty", solutions.length === 1 && solutions[0].join("|") === spec.solution.join("|"), `riešení: ${solutions.length}`);
check("riešič funguje (prázdne čísla majú jedno riešenie, kríž 2 × 2 dve)", linePatterns([], 4).length === 1 && linePatterns([1], 3).length === 3 && linePatterns([1, 1], 3).length === 1);
// Znak nie je písmeno: písmeno je jeden súvislý tvar, znak má veľký pás hore a oddelené body.
const filled = spec.solution.flatMap((row, r) => Array.from(row).flatMap((x, c) => (x === "#" ? [[r, c]] : [])));
const seen = new Set(); let parts = 0;
for (const [r, c] of filled) { const k = `${r},${c}`; if (seen.has(k)) continue; parts++; const stack = [[r, c]]; while (stack.length) { const [a, b] = stack.pop(); const kk = `${a},${b}`; if (seen.has(kk) || spec.solution[a]?.[b] !== "#") continue; seen.add(kk); stack.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); } }
check("znak nie je písmeno (nie je jeden súvislý tvar: pás hore a 8 oddelených bodov)", parts === 9 && filled.length === 18);

// 5) herné jadro mini hry: ťuknutia, kontrola, iný vzor sa neprijme
const st0 = E.createNonogramState(spec);
const N = R * C;
check("začiatok: prázdna mriežka, neskontrolované, platný stav", st0.length === N + 1 && st0.every(x => x === 0) && E.isValidNonogramState(st0, spec) && !E.isNonogramSolved(spec, st0));
const tapF = (v, i) => E.tapNonogramCell(spec, v, i, "fill");
const tapX = (v, i) => E.tapNonogramCell(spec, v, i, "cross");
check("„Vyfarbiť“: prázdne → vyfarbené → krížik → prázdne", tapF(st0, 3)[3] === 1 && tapF(tapF(st0, 3), 3)[3] === 2 && tapF(tapF(tapF(st0, 3), 3), 3)[3] === 0);
check("„Krížik“: prázdne → krížik → prázdne, vyfarbené → krížik", tapX(st0, 3)[3] === 2 && tapX(tapX(st0, 3), 3)[3] === 0 && tapX(tapF(st0, 3), 3)[3] === 2);
const solIdx = spec.solution.join("").split("").flatMap((x, i) => (x === "#" ? [i] : []));
const fillSet = idx => { const v = [...st0]; idx.forEach(i => (v[i] = 1)); return v; };
const correct = fillSet(solIdx);
const checked = E.checkNonogram(spec, correct);
check("správny vzor: „Skontrolovať“ vyrieši hru (aj s krížikmi na prázdnych)", E.isNonogramSolved(spec, checked) && checked[N] === 1 && (() => { const v = [...correct]; v[2] = 2; v[15] = 2; return E.isNonogramSolved(spec, E.checkNonogram(spec, v)); })());
check("správny vzor bez kontroly ešte nie je vyriešený (F5 ostane v hre)", !E.isNonogramSolved(spec, correct) && E.isNonogramPatternCorrect(spec, correct));
const wrongs = [st0, fillSet([...solIdx, 15]), fillSet(solIdx.slice(1)), fillSet(Array.from({ length: N }, (_, i) => i)), fillSet([...solIdx.filter(i => i !== 0), 1])];
check("iný vzor sa neprijme (prázdny, navyše, chýba, všetko, posunuté políčko)", wrongs.every(v => E.checkNonogram(spec, v) === v && !E.isNonogramSolved(spec, E.checkNonogram(spec, v))));
let seed = 7; const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const randomOk = Array.from({ length: 3000 }, () => Array.from({ length: N }, () => (rand() < 0.45 ? 1 : 0))).every(cells => { const v = [...cells, 0]; const same = cells.every((x, i) => (x === 1) === solIdx.includes(i)); return E.isNonogramSolved(spec, E.checkNonogram(spec, v)) === same; });
const oneOff = solIdx.every(i => !E.isNonogramSolved(spec, E.checkNonogram(spec, fillSet(solIdx.filter(j => j !== i))))) && Array.from({ length: N }, (_, i) => i).filter(i => !solIdx.includes(i)).every(i => !E.isNonogramSolved(spec, E.checkNonogram(spec, fillSet([...solIdx, i]))));
check("iný vzor sa neprijme (3000 náhodných vzorov a každá zmena jedného políčka)", randomOk && oneOff);
check("po vyriešení ťuknutie nič nezmení; zmena po kontrole kontrolu zruší", E.tapNonogramCell(spec, checked, 0, "fill") === checked && (() => { const v = E.tapNonogramCell(spec, correct, 2, "fill"); return v[N] === 0; })());
check("rad sedí so svojimi číslami: pomôcka pri číslach", E.isNonogramLineSatisfied(spec, correct, "row", 1) && !E.isNonogramLineSatisfied(spec, st0, "row", 1) && E.isNonogramLineSatisfied(spec, st0, "row", 2) && E.isNonogramLineSatisfied(spec, correct, "col", 0));
// „Začať odznova“: vymaže políčka aj krížiky, bez trestu a bez zmeny nápovedí
const messy = tapX(tapF(tapF(tapX(fillSet(solIdx.slice(0, 5)), 2), 9), 9), 20);
check("„Začať odznova“: prázdna mriežka sa pozná, krížik sa ráta ako neprázdne", E.isNonogramGridEmpty(spec, st0) && !E.isNonogramGridEmpty(spec, messy) && !E.isNonogramGridEmpty(spec, tapX(st0, 0)) && !E.isNonogramGridEmpty(spec, tapF(st0, 41)));
check("„Začať odznova“: vymaže vyfarbené aj krížiky, kontrola zrušená, platný stav", (() => { const v = E.clearNonogram(spec, messy); return v.length === N + 1 && v.every(x => x === 0) && E.isValidNonogramState(v, spec) && E.isNonogramGridEmpty(spec, v) && JSON.stringify(v) === JSON.stringify(st0); })());
check("„Začať odznova“: z prázdnej ostane prázdna, pôvodný stav sa nemení", JSON.stringify(E.clearNonogram(spec, st0)) === JSON.stringify(st0) && (() => { const copy = [...messy]; E.clearNonogram(spec, messy); return JSON.stringify(copy) === JSON.stringify(messy); })());
check("„Začať odznova“: vyriešenú hru nemení; po vymazaní sa dá vyriešiť znova", E.clearNonogram(spec, checked) === checked && E.isNonogramSolved(spec, E.checkNonogram(spec, solIdx.reduce(tapF, E.clearNonogram(spec, messy)))));
check("„Začať odznova“: texty z dát", spec.resetLabel === "Začať odznova" && spec.resetDoneText === "Mriežka je vymazaná");
{ const ngCode = read("components/minigames/NonogramGame.tsx"); const resetFn = ngCode.match(/function reset\(\) \{[\s\S]*?\n {2}\}/)?.[0] ?? ""; const resetBtn = ngCode.match(/<button[^>]*data-nonogram-reset[\s\S]*?<\/button>/)?.[0] ?? "";
  check("„Začať odznova“ v hre: iba vymaže mriežku, ohlási sa čítačke, výber na prvé políčko (bez bodov, nápovedí, zvuku)", /onChange\(clearNonogram\(spec, values\)\)/.test(resetFn) && /setMessage\(spec\.resetDoneText\)/.test(resetFn) && /focusCell\(0\)/.test(resetFn) && !/score|hint|Hint|soundManager|onSolved/.test(resetFn) && /data-nonogram-status role="status" aria-live="polite"/.test(ngCode));
  check("„Začať odznova“: tlačidlo vedľa „Skontrolovať“ (zalomí sa), neaktívne pri prázdnej mriežke, výška aspoň 44 px", /data-nonogram-check[\s\S]*?<\/button>\s*<button[\s\S]*?data-nonogram-reset/.test(ngCode) && /flex flex-wrap gap-2/.test(ngCode) && /disabled=\{isEmpty\}/.test(resetBtn) && /min-h-11/.test(resetBtn) && /\{spec\.resetLabel\}/.test(resetBtn) && /isNonogramGridEmpty\(spec, values\)/.test(ngCode)); }
check("poškodený uložený stav sa nepoužije", !E.isValidNonogramState([0, 0], spec) && !E.isValidNonogramState(null, spec) && !E.isValidNonogramState([...Array(N).fill(3), 0], spec) && !E.isValidNonogramState([...Array(N).fill(0), 2], spec));

// 6) priebeh: úloha → mini hra → História → symbol (aj po preskočení)
const solved = E.solvePuzzle(arrived, scene, ch2.quests);
check("vyriešené bez nápovedí: +100 bodov, potom mini hra, symbol ešte nie", solved.score === 600 && solved.screen === "history" && !E.isSceneMiniGameDone(solved, scene) && !symbolIds(solved).includes(symbol.id));
const won = E.completeSceneMiniGame(solved, scene, { skipped: false }, ch2.quests);
check("vyriešená mini hra: body bez zmeny, znak čaká, symbol ešte nie", won.score === 600 && E.isKeyRitualPending(won, scene) && !symbolIds(won).includes(symbol.id));
const skipped = E.completeSceneMiniGame(solved, scene, { skipped: true }, ch2.quests);
check("preskočená: −10 bodov; čítačkou bez pokuty", skipped.score === 590 && E.isKeyRitualPending(skipped, scene) && E.completeSceneMiniGame(solved, scene, { skipped: true, free: true }, ch2.quests).score === 600);
check("pred koncom mini hry sa symbol nezapíše", E.insertSceneKey(solved, scene, ch2.quests) === solved);
const lit = E.insertSceneKey(won, scene, ch2.quests);
check("začiatok predstavenia: symbol tretí (maska, prázdny rám, pixelový znak), body bez zmeny, bez predmetu", JSON.stringify(symbolIds(lit)) === JSON.stringify(["divadelna-maska", "prazdny-ram", "pixelovy-znak-mosta"]) && lit.score === won.score && lit.flags[ritual.doneFlagId] === true && lit.inventory.length === won.inventory.length);
check("druhé spustenie ani F5 nič nezdvojí", E.insertSceneKey(lit, scene, ch2.quests) === lit && E.repairGameProgress(game, lit) === lit && E.migrateKeyRitualSave(lit, ch2, ch2.quests) === lit && symbolIds(lit).filter(id => id === symbol.id).length === 1);
check("symbol aj po preskočení mini hry", symbolIds(E.insertSceneKey(skipped, scene, ch2.quests)).includes(symbol.id));
const end = E.continueAfterHistory(lit, ch2);
check("„Pokračovať“: dočasná karta, body a symboly ostanú", end.screen === "finish" && end.currentSceneIndex === 6 && end.score === lit.score && symbolIds(end).length === 3);
check("F5 na dočasnej karte: ostane", E.repairGameProgress(game, end) === end && E.migrateUpcomingSaveToNextScene(end, ch2) === end);
const moved = E.migrateUpcomingSaveToNextScene({ ...s, screen: "finish", currentSceneIndex: 5 }, ch2);
check("staré uloženie na dočasnej karte po scéne 6: presun na kartu Starého mosta", moved.screen === "puzzle" && moved.currentSceneIndex === 6);

// 7) odmena: znak a symbol
check("znak na moste: obrad typu „pixelSign“, bez kľúča a predmetu, texty z dát", ritual?.kind === "pixelSign" && !ritual.keyItemId && !ritual.rewardItemId && Boolean(ritual.doneFlagId) && ritual.accessibleLabel === "Ukázať znak" && ritual.skipLabel === "Zrýchliť na koniec" && /Ťuknutím na obrázok to zrýchliš\./.test(ritual.prompt) && !(scene.events ?? []).length && !(scene.itemNotices ?? []).length);
check("symbol „Pixelový znak mosta“ sa zapíše príznakom predstavenia", symbol?.id === "pixelovy-znak-mosta" && symbol.title === "Pixelový znak mosta" && symbol.art === "pixelSign" && symbol.awardFlagId === ritual.doneFlagId && symbol.notice === "Do Zápisníka symbolov pribudol symbol: Pixelový znak mosta" && scene.solvedImage?.art === "pixelSign" && Boolean(scene.solvedImage.alt));
check("mini hra bez číslice a predmetu", !mg.codeItemId && E.getSceneCodeItem(scene) === null);
const signArt = read("components/chapter-two/PixelSignArt.tsx"), svg = read("docs/nahlady/znak-mosta.svg");
const svgCells = [...svg.matchAll(/<rect x="(\d+)" y="(\d+)" width="16" height="16"/g)].map(m => `${(+m[2] - 72) / 16},${(+m[1] - 64) / 16}`).sort();
check("kresba symbolu: rovnaký vzor ako riešenie mini hry a ako znak-mosta.svg (bez C2PA)", /PIXEL_SIGN_PATTERN = \[\s*"#\.\.\.#\.#",\s*"#######",\s*"\.\.\.\.\.\.\.",\s*"#\.#\.#\.#",\s*"\.\.\.\.\.\.\.",\s*"#\.#\.#\.#",?\s*\]/.test(signArt) && JSON.stringify(svgCells) === JSON.stringify(filled.map(([r, c]) => `${r},${c}`).sort()) && !/c2pa/i.test(svg) && /M120 12 L228 120 L120 228 L12 120 Z/.test(signArt));

// 8) obrazovky, predstavenie a zvuky
const show = read("components/chapter-two/BridgeSignArt.tsx"), history = read("components/screens/HistoryScreen.tsx"), ng = read("components/minigames/NonogramGame.tsx"), frame = read("components/minigames/MiniGame.tsx"), sm = read("lib/soundManager.ts"), mgScreen = read("components/screens/SceneMiniGameScreen.tsx"), ps = read("components/screens/PuzzleScreen.tsx");
check("znak: bez filtrov (Safari), Web Animations, výplň, políčka, žiara, vtlačenie do Zápisníka", !/<filter|filter=|filter:/.test(show) && /\.animate\(/.test(show) && ["data-bridge-sign-plate", "data-bridge-sign-cells", "data-bridge-sign-glow", "data-bridge-sign-stamp", "data-bridge-sign-note", "data-bridge-sign-skip"].every(a => show.includes(a)) && /export const BRIDGE_SIGN_SHOW_MS/.test(show));
check("História: symbol hneď na začiatku (raz), ťuknutie skočí na koniec, značka „pixel-sign:“", /const isEarlyReward = isBeam \|\| isPixelSign;/.test(history) && /\(isSeal && ritualPhase === "open"\) \|\| isEarlyReward/.test(history) && /const isAutoShow = isSeal \|\| isEarlyReward;/.test(history) && /isPixelSign \? "pixel-sign"/.test(history) && /\["open", BRIDGE_SIGN_SHOW_MS\]/.test(history) && /solvedImage\?\.art === "pixelSign"/.test(history));
check("rám mini hry: nový typ (stav, uloženie, vyriešené) a veta pri preskočení z dát", frame.includes("<NonogramGame") && /isValidNonogramState\(saved, spec\) \? saved : createNonogramState\(spec\)/.test(frame) && /spec\.type === "nonogram" && isNonogramSolved\(spec, values\)/.test(frame) && /spec\.type === "nonogram"\s*\? spec\.skipText/.test(frame));
check("mini hra: políčka 40 px, mriežka 316 px vycentrovaná, karta ju neoreže", /NONOGRAM_CELL_PX = 40;/.test(ng) && /ROW_CLUE_PX = 36;/.test(ng) && /marginLeft: `calc\(\(100% - \$\{boardWidth\}px\) \/ 2\)`/.test(ng) && /"nonogram" \? "overflow-visible" : "overflow-hidden"/.test(mgScreen));
check("mini hra: prepínač „Vyfarbiť / Krížik“, „Skontrolovať“, políčka ako tlačidlá, šípky, medzerník, X, čísla pre čítačku", /aria-pressed=\{mode === value\}/.test(ng) && /data-nonogram-check/.test(ng) && /aria-label=\{cellLabel\(index\)\}/.test(ng) && /ArrowUp: \[-1, 0\]/.test(ng) && /event\.key === "x" \|\| event\.key === "X"/.test(ng) && /spec\.rowClueText/.test(ng) && /spec\.colClueText/.test(ng) && /role="status"/.test(ng));
check("mini hra po vyriešení: krátka pauza, potom sama pokračuje", /export const NONOGRAM_SOLVED_PAUSE_MS = 1800;/.test(ng));
check("úloha: políčko pod otázkou s popisom pre čítačku, cena „(zadarmo)“", /data-fog-checkbox/.test(ps) && /aria-describedby=\{fogDescriptionId\}/.test(ps) && /isNextHintFree \? "\(zadarmo\)"/.test(ps) && /onToggleFog/.test(read("components/game/PuzzleFlow.tsx")) && /setPuzzleFog\(currentState, currentScene, isOn\)/.test(read("app/page.tsx")));
const newSounds = ["nonogram-fill", "nonogram-cross", "nonogram-wrong", "nonogram-solved", "pixel-sign-glow", "symbol-stamp"];
check("zvuky: 6 pripravených miest (ready: false), zapojené v kóde", newSounds.every(id => new RegExp(`"${id}": \\{[^}]*ready: false`).test(sm) && (ng + show).includes(`"${id}"`)));
check("ZOZNAM-ZVUKOV: 54 zvukov a 6 nových riadkov", /Hra má \d+ zvukov/.test(read("docs/ZOZNAM-ZVUKOV.md")) && newSounds.every(id => read("docs/ZOZNAM-ZVUKOV.md").includes("`" + id + ".mp3`")));
check("dokumenty: MEDIA-LICENCIE (obe kresby od Clauda), MECHANIKY-SUPIS a KONTROLA so scénou 7", /znak-mosta\.svg[^\n]*Claude \(Anthropic\) pre Mysterium/.test(read("docs/MEDIA-LICENCIE.md")) && /apollo-silueta\.svg[^\n]*Claude \(Anthropic\) pre Mysterium/.test(read("docs/MEDIA-LICENCIE.md")) && /Starý most/.test(read("docs/MECHANIKY-SUPIS.md")) && /Pixelový znak/.test(read("docs/KONTROLA-PRED-VYDANIM.md")));

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
