// Test scény 5 kapitoly II (27. 12. 2026): „Sad Janka Kráľa“.
// Karta miesta (pevný odkaz na OpenStreetMap pri vstupe do parku) → pátračova poznámka → úloha o znaku
// na kamennej guli (odpoveď iba ako odtlačok SHA-256) → mini hra „Hviezdna mapa“ → História miesta
// → pečatenie (list, vosk, pečatidlo, otlačok s číslicou) → dočasná karta „Ďalšie miesto: pripravujeme“.
// Odpoveď ani číslica sa v teste nepíšu: únik sa hľadá tak, že sa každé slovo zahašuje a porovná
// s odtlačkami z dát; číslica sa berie z dát predmetu.
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => (existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "");

const E = await import("./engine/index.ts");
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const ch2 = game.chapters[1];
const scene = ch2.scenes[4];
const scene4 = ch2.scenes[3];
const pz = scene?.puzzle;
const mg = scene?.minigame;
const spec = mg?.spec;
const ritual = scene?.keyRitual;
const items = (scene?.events ?? []).filter(e => e.trigger === "keyUsed").flatMap(e => e.actions).filter(a => a.type === "addInventoryItem").map(a => a.item);
const stamp = items.find(i => i.id === "bronzova-pecat");
const imprint = items.find(i => i.id === "otlacok-pecate");
const digit = imprint?.secretCode;

// 1) dáta a schválené texty
check("scéna 5 „Sad Janka Kráľa“ po Moste SNP, bez bodu na mape a hlasu", ch2.scenes.length >= 5 && scene.id === "sad-janka-krala" && scene4.id === "most-snp" && scene.title === "Sad Janka Kráľa" && scene.location === "Sad Janka Kráľa" && scene.mapPoint === null && scene.voiceLine === "" && !scene.voiceLineAudioSrc && !scene.cinematicAudioSrc && !scene.artifact);
check("karta miesta: titul, cesta s orientačným bodom podľa zadania, „Som pri kruhu“", scene.arrival?.cardTitle === "Ďalšie miesto" && scene.arrival.name === "Sad Janka Kráľa" && scene.arrival.note === "Prejdi cez Most SNP pešo na druhý breh. Z konca mosta choď chodníkom okolo bistra, asi 250 metrov, približne štyri minúty. Hľadaj kruh s lavičkou a kamennou guľou v strede. Kruh stojí po pravej strane chodníka. Spočiatku ho zakrýva biely betónový múr, prejdi k jeho otvoru." && scene.arrival.arriveLabel === "Som pri kruhu" && Boolean(scene.arrival.seenFlagId) && !scene.arrival.safetyNote);
check("mapa: pevný odkaz OpenStreetMap, špendlík pri vstupe do parku, priblíženie 16, bez hľadania podľa názvu", scene.arrival.mapsLabel === "Otvoriť v mapách" && scene.arrival.mapsUrl === "https://www.openstreetmap.org/?mlat=48.13615&mlon=17.10487#map=16/48.13615/17.10487" && !scene.arrival.mapsQuery && !/query|search|[?&]q=/i.test(scene.arrival.mapsUrl));
check("pátračova poznámka podľa zadania", scene.cinematicText === "Nie každá stopa je napísaná. Niektoré sú vytesané do kameňa. Dvanásť kruhov, dvanásť znamení. Postav sa k najbližšiemu a pozeraj sa pozorne." && scene.opening?.eyebrow === "Pátračova poznámka" && scene.opening.continueLabel === "Pokračovať" && Boolean(scene.opening.seenFlagId));
check("úloha: otázka podľa zadania", pz?.question === "Postav sa pri vstupe do kruhu a pozri sa na šikmú plochu kamennej gule. Ktoré znamenie zverokruhu je na nej vytesané?" && scene.investigation?.objective === pz.question);
check("úloha: 3 nápovedy podľa zadania", JSON.stringify(pz.hints) === JSON.stringify(["Nepozeraj sa na celú guľu, len na šikmú plochu navrchu. Všimni si jej vlnitý okraj.", "Zverokruh má dvanásť znamení. Toto je zviera, nie ľudská postava ani predmet.", "Vlnitý okraj okolo tváre je hriva. Ktoré znamenie zverokruhu má hrivu?"]));
check("zlá odpoveď: veta z dát", pz.wrongText === "Pozri sa na guľu ešte raz, na jej šikmú plochu.");
check("História miesta podľa katalógu", scene.history?.title === "História miesta" && scene.history.fullText === "Dvanásť rovnako tvarovaných gúľ so znameniami zverokruhu vytvoril v rokoch 1977 až 1981 sochár Rastislav Miklánek. Sú z červeného andezitu a podľa pôvodného zámeru mali symbolizovať jednotlivé mesiace roka. Park, v ktorom stoja, vznikol v rokoch 1774 až 1776 a je najstarším verejným parkom v strednej Európe.");
check("dočasná karta po scéne 5 bez názvu miesta", ch2.upcoming?.title === "Ďalšie miesto: pripravujeme" && ch2.upcoming.backLabel === "Späť do menu" && !ch2.finale);

// nápovedy neopakujú 4 a viac slov za sebou
const words = t => t.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const grams = (t, n = 4) => { const w = words(t); return new Set(w.slice(0, Math.max(0, w.length - n + 1)).map((_, i) => w.slice(i, i + n).join(" "))); };
const overlap = (hint, base) => [...grams(hint)].filter(g => grams(base).has(g));
check("nápovedy úlohy neopakujú 4 slová za sebou z otázky", pz.hints.every(h => overlap(h, pz.question).length === 0), pz.hints.flatMap(h => overlap(h, pz.question)).join(" | "));
check("nápovedy mini hry neopakujú 4 slová za sebou z úvodu mini hry", spec.hints.every(h => overlap(h, spec.intro).length === 0));

// 2) odpoveď iba ako odtlačok (v teste sa nepíše)
const hashes = pz.acceptedAnswerHashes ?? [];
check("odpovede iba ako 3 odtlačky SHA-256, text odpovede v dátach nie je", hashes.length === 3 && new Set(hashes).size === 3 && hashes.every(h => /^[0-9a-f]{64}$/.test(h)) && Array.isArray(pz.acceptedAnswers) && pz.acceptedAnswers.length === 0 && !pz.allowTypos);
const nodeHash = t => createHash("sha256").update("mysterium-odpoved:" + E.normalizeFreeText(t).replace(/ /g, "")).digest("hex");
const samples = ["TEST odpoveď", "Testovacia Odpoveď", "  test  ", "Ľadová ŠÍPKA", ""];
check("vlastný SHA-256 hry dáva to isté ako Node (testovacie texty)", samples.every(t => E.getPuzzleAnswerHash(t) === nodeHash(t)) && E.sha256Hex("abc") === createHash("sha256").update("abc").digest("hex"));
check("porovnanie cez odtlačok: veľké písmená, diakritika a medzery sa nerátajú", E.isPuzzleAnswerHashCorrect("Test Odpoveď", [nodeHash("testodpoved")]) && E.isPuzzleAnswerHashCorrect(" TEST  ODPOVED ", [nodeHash("test odpoveď")]) && !E.isPuzzleAnswerHashCorrect("", [nodeHash("")]) && !E.isPuzzleAnswerHashCorrect("iná", [nodeHash("test")]));
check("bežné nesprávne slová nesedia", !["", "kruh", "guľa", "zverokruh", "znamenie", "hviezda", "lavička", "kameň", "park"].some(t => E.isPuzzleAnswerHashCorrect(t, hashes)));

// únik: žiadne slovo ani dvojica susedných slov nesmie dať odtlačok odpovede
const hashSet = new Set(hashes);
const leaksIn = text => { const w = String(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean); const found = []; for (let i = 0; i < w.length; i++) { for (const cand of [w[i], w[i] + (w[i + 1] ?? "")]) if (hashSet.has(nodeHash(cand))) found.push(i); } return found.length; };
const allStrings = v => (typeof v === "string" ? [v] : Array.isArray(v) ? v.flatMap(allStrings) : v && typeof v === "object" ? Object.entries(v).flatMap(([k, x]) => [k, ...allStrings(x)]) : []);
check("kontrola úniku funguje (testovacie slovo s odtlačkom sa nájde)", (() => { const keep = [...hashSet]; hashSet.add(nodeHash("Testovacislovo")); const ok = leaksIn("tu je testovacislovo v texte") === 1; hashSet.clear(); keep.forEach(h => hashSet.add(h)); return ok; })());
check("odpoveď nie je v dátach scén 4 a 5 (texty, kľúče, id, popisy pre čítačku)", leaksIn(allStrings(scene).join(" ")) === 0 && leaksIn(allStrings(scene4).join(" ")) === 0 && leaksIn(allStrings(ch2.upcoming).join(" ")) === 0);
const codeFiles = ["components/chapter-two/SealArt.tsx", "components/chapter-two/sealDrawings.ts", "components/minigames/StarMapGame.tsx", "engine/minigames/starMap.ts", "components/items/ItemViewArt.tsx", "components/screens/HistoryScreen.tsx", "components/screens/InventoryScreen.tsx", "components/screens/PuzzleScreen.tsx", "components/screens/SceneArrivalScreen.tsx", "components/minigames/MiniGame.tsx", "data/chapter-two.ts", "types/game.ts", "lib/soundManager.ts", "app/globals.css"];
check("odpoveď nie je v kóde scény (kresby, mini hra, obrazovky, dáta, štýly)", codeFiles.every(f => read(f) && leaksIn(read(f)) === 0), codeFiles.filter(f => leaksIn(read(f))).join(", "));
const docFiles = ["docs/MECHANIKY-SUPIS.md", "docs/MEDIA-LICENCIE.md", "docs/KONTROLA-PRED-VYDANIM.md", "docs/ZOZNAM-ZVUKOV.md", "docs/PRACOVNY-DENNIK.md"];
check("odpoveď nie je v dokumentoch ani v denníku", docFiles.every(f => leaksIn(read(f)) === 0), docFiles.filter(f => leaksIn(read(f))).join(", "));
const testDir = ROOT + "tests/node/";
const testFiles = existsSync(testDir) ? readdirSync(testDir).filter(f => /^kap2/.test(f)) : [];
check("odpoveď nie je v testoch kapitoly II", testFiles.length > 0 && testFiles.every(f => leaksIn(readFileSync(testDir + f, "utf8")) === 0));
const names = ["components/chapter-two", "components/minigames", "components/items", "docs/nahlady", "engine/minigames", "public/images/chapter-two"].flatMap(d => (existsSync(ROOT + d) ? readdirSync(ROOT + d) : []));
check("odpoveď nie je v názvoch súborov", names.length > 0 && names.every(n => leaksIn(n.replace(/\.[a-z0-9]+$/i, "")) === 0));
check("pred vyriešením: kresby a karta neukazujú obrázok s pečaťou (pečať iba v Histórii)", !/SealShow|SealArt/.test(read("components/screens/PuzzleScreen.tsx") + read("components/screens/SceneArrivalScreen.tsx") + read("components/screens/SceneOpeningScreen.tsx") + read("components/game/PuzzleFlow.tsx")) && /solvedImage\?\.art === "seal"|solvedImage\.art === "seal"/.test(read("components/screens/HistoryScreen.tsx")));
check("úloha s odtlačkom: tretia nápoveda nie je „Ukáž odpoveď“ (hra odpoveď nepozná)", /const isAnswerHashed = /.test(read("components/screens/PuzzleScreen.tsx")) && /isNextHintAnswer =\s*!isAnswerHashed &&/.test(read("components/screens/PuzzleScreen.tsx")));

// 3) číslica (iba z dát)
check("číslica: jedna cifra iba v dátach otlačku, nie odpoveď", /^\d$/.test(digit ?? "") && !hashSet.has(nodeHash(digit)) && !stamp.secretCode);
// Texty, ktoré hráč v scéne číta (bez odtlačkov, súradníc a id).
const storyText = [scene.arrival.note, scene.arrival.name, scene.cinematicText, pz.question, ...pz.hints, pz.wrongText, scene.history.fullText, spec.intro, ...spec.hints, spec.skipText, spec.boardLabel, ritual.prompt, stamp.description, imprint.description].join(" ");
const storyNumbers = new Set([...storyText.matchAll(/\d+/g)].map(m => Number(m[0])));
const numberWords = { jeden: 1, jedna: 1, dva: 2, dve: 2, tri: 3, štyri: 4, päť: 5, šesť: 6, sedem: 7, osem: 8, deväť: 9, desať: 10, jedenásť: 11, dvanásť: 12 };
words(storyText).forEach(w => { if (numberWords[w] !== undefined) storyNumbers.add(numberWords[w]); });
check("číslica sa nerovná číslu z príbehu scény (čísla aj slovom)", !storyNumbers.has(Number(digit)) && storyNumbers.size >= 5);
check("číslica v textoch iba cez {cislica} (veta pre čítačku a popis v Inventári)", ritual.revealText === "V kartuši otlačku sa objavila číslica {cislica}." && imprint.view?.digitText === "V kartuši otlačku je číslica {cislica}." && ![ritual.prompt, ritual.playingText, ritual.buttonLabel, ritual.accessibleLabel, ritual.skipLabel, imprint.description, imprint.view.alt, imprint.view.hint, stamp.description, stamp.view.alt, scene.solvedImage.alt].some(t => /\d/.test(t)));

// 4) odmena: pečať a otlačok
check("pečať: obrad typu „seal“, odmena otlačok, bez kľúča", ritual?.kind === "seal" && !ritual.keyItemId && ritual.rewardItemId === "otlacok-pecate" && Boolean(ritual.doneFlagId) && ritual.accessibleLabel === "Ukázať otlačok pečate" && Boolean(ritual.skipLabel) && /Ťuknutím na obrázok to zrýchliš\./.test(ritual.prompt));
check("predmety: Bronzová pečať (bez číslice, nespotrebuje sa) a Otlačok pečate, oba na konci predstavenia", items.length === 2 && stamp?.title === "Bronzová pečať" && stamp.description === "Pečať nesie znak, ktorý sa odhalí až v otlačku." && stamp.view?.art === "sealStamp" && Boolean(stamp.view.alt) && !stamp.consumable && imprint?.title === "Otlačok pečate" && imprint.view?.art === "sealImprint" && imprint.view.hint === "V otlačku je ukrytá číslica. Prezri ho pozorne." && Boolean(imprint.view.alt));
check("oznámenia o predmetoch a obrázok v Histórii", JSON.stringify(scene.itemNotices) === JSON.stringify([{ itemId: "bronzova-pecat", text: "Pribudlo do Inventára: Bronzová pečať" }, { itemId: "otlacok-pecate", text: "Pribudlo do Inventára: Otlačok pečate" }]) && scene.solvedImage?.art === "seal" && Boolean(scene.solvedImage.alt));
check("mini hra bez číslice a predmetu", !mg.codeItemId && E.getSceneCodeItem(scene) === null);

// 5) mini hra „Hviezdna mapa“: texty a herné jadro
check("mini hra: názov, úvod, texty a preskočenie podľa zadania", mg?.title === "Hviezdna mapa" && spec?.type === "starMap" && spec.intro === "Na nočnej oblohe sa skrýva súhvezdie. Ťukni na dve hviezdy a spoj ich podľa pátračovho náčrtu v rohu." && spec.skipText === "Pokračuješ rovno k histórii miesta, ale strhne sa 10 bodov." && spec.solvedText === "Hviezdna mapa je hotová." && spec.progressText === "Spojené: {spojene} z {spolu} úsečiek");
check("mini hra: 3 nápovedy podľa zadania", JSON.stringify(spec.hints) === JSON.stringify(["Pozri sa na náčrt v rohu a sleduj, ktoré body spája čiara.", "Začni najjasnejšou hviezdou, tou, ktorá pulzuje.", "Náčrt je otočený. Porovnávaj uhly medzi čiarami, nie polohu bodov."]));
check("mini hra: preskočenie s pokutou (nie freeSkip), pre čítačku bez pokuty", !spec.freeSkip && spec.accessibleFreeSkip === true);
check("obloha: 9 hviezd súhvezdia na dohodnutých miestach, 4 klamlivé, 10 úsečiek, náčrt otočený o 25°", JSON.stringify(spec.stars) === JSON.stringify([[70, 84], [72, 66], [66, 50], [60, 36], [50, 26], [40, 28], [38, 52], [36, 68], [12, 56]].map(([x, y]) => ({ x, y }))) && spec.decoys.length === 4 && JSON.stringify(spec.edges) === JSON.stringify([[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [2, 6], [6, 8], [8, 7], [6, 7], [7, 0]]) && spec.sketchRotation === 25);
const pts = E.getStarMapPoints(spec);
const minDecoy = Math.min(...spec.decoys.flatMap(d => spec.edges.map(([a, b]) => E.getStarMapSegmentDistance(d, spec.stars[a], spec.stars[b]))));
check("klamlivé hviezdy sú od každej úsečky ďaleko (aspoň 10 jednotiek) a od hviezd aspoň 12", minDecoy >= 10 && spec.decoys.every(d => spec.stars.every(s => Math.hypot(d.x - s.x, d.y - s.y) >= 12)), minDecoy.toFixed(1));
check("náčrt v rohu (3 až 31) neprekrýva žiadnu hviezdu", pts.every(p => !(p.x <= 33 && p.y <= 33)));
const allPts = pts.map(p => p.index);
check("všetky hviezdy v ploche 4 až 96 (prst ich trafí aj pri okraji)", pts.every(p => p.x >= 4 && p.x <= 96 && p.y >= 4 && p.y <= 96));
const names13 = E.getStarMapNameNumbers(spec);
check("mená pre čítačku: „Hviezda 1“ až „Hviezda 13“ zamiešané (nie podľa súhvezdia), vždy rovnako", JSON.stringify([...names13].sort((a, b) => a - b)) === JSON.stringify(Array.from({ length: 13 }, (_, i) => i + 1)) && JSON.stringify(names13) !== JSON.stringify(Array.from({ length: 13 }, (_, i) => i + 1)) && JSON.stringify(E.getStarMapNameNumbers(spec)) === JSON.stringify(names13));
const st0 = E.createStarMapState(spec);
check("začiatok: nič nesvieti, platný stav", st0.length === 10 && st0.every(v => v === 0) && E.isValidStarMapState(st0, spec) && !E.isStarMapSolved(spec, st0) && E.countStarMapLinks(st0) === 0);
let pairs = 0, wrongOk = true;
for (const a of allPts) for (const b of allPts) { const r = E.linkStarMapPair(spec, st0, a, b); const isEdge = a !== b && spec.edges.some(([x, y]) => (x === a && y === b) || (x === b && y === a)); if (isEdge) pairs++; if (isEdge ? r.result !== "linked" : r.result !== "wrong" || r.values !== st0) wrongOk = false; }
check("každá správna dvojica (aj opačne) rozsvieti úsečku, chybná nič nezmení (bez trestu)", pairs === 20 && wrongOk);
const solveAll = spec.edges.reduce((v, [a, b]) => E.linkStarMapPair(spec, v, b, a).values, st0);
check("všetky úsečky → vyriešené; opakovaná dvojica „repeat“ bez zmeny", E.isStarMapSolved(spec, solveAll) && E.countStarMapLinks(solveAll) === 10 && E.linkStarMapPair(spec, solveAll, 0, 1).result === "repeat");
let dead = 0;
for (let n = 0; n < 2 ** 10; n++) { const v = Array.from({ length: 10 }, (_, i) => (n >> i) & 1); if (E.isStarMapSolved(spec, v)) continue; const any = spec.edges.some(([a, b]) => E.linkStarMapPair(spec, v, a, b).result === "linked"); if (!any) dead++; }
check("žiadna slepá ulička: zo všetkých 1024 stavov sa dá vždy spojiť ďalšia úsečka", dead === 0);
check("poškodený uložený stav sa nepoužije", !E.isValidStarMapState([1, 0], spec) && !E.isValidStarMapState(st0.map(() => 2), spec) && !E.isValidStarMapState(null, spec) && E.isValidStarMapState(solveAll, spec));

// 6) priebeh (herné jadro): scény 1 až 4, potom sad
let s = { ...E.createNewGameState(), currentChapterIndex: 1, screen: "intro" };
const [scene1, scene2, scene3] = ch2.scenes;
s = E.arriveAtFirstScene(ch2, s);
s = { ...s, flags: { ...s.flags, [scene1.opening.seenFlagId]: true } };
s = E.continueAfterHistory(E.completeSceneMiniGame(E.solvePuzzle(s, scene1, ch2.quests), scene1), ch2);
s = { ...s, flags: { ...s.flags, [scene2.arrival.seenFlagId]: true, [scene2.opening.seenFlagId]: true } };
s = E.continueAfterHistory(E.insertSceneKey(E.completeSceneMiniGame(E.solvePuzzle(s, scene2, ch2.quests), scene2, { skipped: false }, ch2.quests), scene2, ch2.quests), ch2);
s = { ...s, flags: { ...s.flags, [scene3.arrival.seenFlagId]: true } };
s = E.continueAfterHistory(E.completeQuietStop(E.readQuietHistory(E.enterQuietStop(s, scene3), scene3), scene3), ch2);
s = { ...s, flags: { ...s.flags, [scene4.arrival.seenFlagId]: true, [scene4.opening.seenFlagId]: true } };
s = E.insertSceneKey(E.completeSceneMiniGame(E.solvePuzzle(s, scene4, ch2.quests), scene4, { skipped: false }, ch2.quests), scene4, ch2.quests);
const at5 = E.continueAfterHistory(s, ch2);
const owns = (st, id) => st.inventory.filter(i => i.id === id).length;
check("po scéne 4: karta Sadu Janka Kráľa, body 300, pečať ešte nie", at5.screen === "puzzle" && at5.currentSceneIndex === 4 && at5.score === 300 && !at5.flags[scene.arrival.seenFlagId] && !owns(at5, "bronzova-pecat") && !owns(at5, "otlacok-pecate"));
check("F5 na karte miesta: ostane", E.repairGameProgress(game, at5) === at5 && E.migrateUpcomingSaveToNextScene(at5, ch2) === at5);
const arrived = { ...at5, flags: { ...at5.flags, [scene.arrival.seenFlagId]: true, [scene.opening.seenFlagId]: true } };
const solved = E.solvePuzzle(arrived, scene, ch2.quests);
check("vyriešené bez nápovedí: +100 bodov, potom mini hra", solved.score === 400 && solved.screen === "history" && !E.isSceneMiniGameDone(solved, scene));
check("nápovedy −5, −5, −10 (body 95, 90, 80)", JSON.stringify([1, 2, 3].map(n => E.solvePuzzle(Array.from({ length: n }).reduce(st => E.revealHint(st, scene), arrived), scene, ch2.quests).score - 300)) === JSON.stringify([95, 90, 80]));
const won = E.completeSceneMiniGame(solved, scene, { skipped: false }, ch2.quests);
check("vyriešená mini hra: body bez zmeny, pečať čaká, predmety ešte nie", won.score === 400 && E.isKeyRitualPending(won, scene) && !owns(won, "otlacok-pecate"));
const skipped = E.completeSceneMiniGame(solved, scene, { skipped: true }, ch2.quests);
check("preskočená: −10 bodov, pečať čaká", skipped.score === 390 && E.isKeyRitualPending(skipped, scene));
check("preskočená čítačkou: bez pokuty", E.completeSceneMiniGame(solved, scene, { skipped: true, free: true }, ch2.quests).score === 400);
check("pečať: pred koncom mini hry nič; F5 pred koncom predstavenia ostane", E.insertSceneKey(solved, scene, ch2.quests) === solved && E.repairGameProgress(game, won) === won && E.migrateKeyRitualSave(won, ch2, ch2.quests) === won);
const sealed = E.insertSceneKey(won, scene, ch2.quests);
const imprintOwned = sealed.inventory.find(i => i.id === "otlacok-pecate");
check("koniec predstavenia: pečať a otlačok raz, body bez zmeny, príznak", owns(sealed, "bronzova-pecat") === 1 && owns(sealed, "otlacok-pecate") === 1 && sealed.score === won.score && sealed.flags[ritual.doneFlagId] === true && imprintOwned?.secretCode === digit);
check("druhé spustenie ani F5 nič nezdvojí", E.insertSceneKey(sealed, scene, ch2.quests) === sealed && E.repairGameProgress(game, sealed) === sealed && E.migrateKeyRitualSave(sealed, ch2, ch2.quests) === sealed);
check("odmena aj po preskočení mini hry", owns(E.insertSceneKey(skipped, scene, ch2.quests), "otlacok-pecate") === 1 && owns(E.insertSceneKey(skipped, scene, ch2.quests), "bronzova-pecat") === 1);
const end = E.continueAfterHistory(sealed, ch2);
// Od 28. 12. 2026 je po sade scéna 6 (Gotická veža): „Pokračovať“ vedie na jej kartu.
check("„Pokračovať“: karta Gotickej veže, body ostanú, pečať a otlačok v Inventári", end.screen === "puzzle" && end.currentSceneIndex === 5 && !end.flags[ch2.scenes[5].arrival.seenFlagId] && end.score === sealed.score && owns(end, "bronzova-pecat") === 1 && owns(end, "otlacok-pecate") === 1);
check("F5 na karte Gotickej veže: ostane", E.repairGameProgress(game, end) === end && E.migrateUpcomingSaveToNextScene(end, ch2) === end);
const oldUpcoming = { ...s, screen: "finish" };
const moved = E.migrateUpcomingSaveToNextScene(oldUpcoming, ch2);
check("staré uloženie na dočasnej karte po scéne 4: presun na kartu Sadu Janka Kráľa", moved.screen === "puzzle" && moved.currentSceneIndex === 4 && moved.score === s.score);

// 7) kresby (Claude pre Mysterium) bez skrytých dát, pixel po pixeli zhodné so zdrojmi
const req = createRequire(ROOT + "package.json");
const sharp = req("sharp");
const mod = read("components/chapter-two/sealDrawings.ts");
const val = n => JSON.parse(mod.match(new RegExp("export const " + n + " =\\s*(\"(?:[^\"\\\\]|\\\\.)*\");"))?.[1] ?? '""');
const modAll = ["LETTER_DEFS", "LETTER_BODY", "WAX_DEFS", "WAX_BLOB", "WAX_IMPRINT", "WAX_CARTOUCHE", "SEAL_DEFS", "SEAL_BODY"].map(val);
check("modul kresieb: všetky časti, bez skrytých dát, filtrov, textu a obrázkov, id s predponou", modAll.every(Boolean) && !/c2pa|metadata|<title|filter|<text|<image/i.test(modAll.join("")) && !/id="(?!(letter|wax|seal)-)/.test(modAll.join("")) && val("WAX_CARTOUCHE").length > 0);
const sources = ["docs/nahlady/list-stary.svg", "docs/nahlady/vosk-otlacok.svg", "docs/nahlady/pecat-zverokruh.svg"];
check("zdrojové kresby bez skrytého bloku dát (C2PA)", sources.every(f => read(f) && !/c2pa|<metadata/i.test(read(f))));
const svg = (w, h, defs, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><defs>${defs}</defs>${body}</svg>`;
const mine = [svg(600, 800, val("LETTER_DEFS"), val("LETTER_BODY")), svg(400, 400, val("WAX_DEFS"), val("WAX_BLOB") + val("WAX_IMPRINT") + val("WAX_CARTOUCHE")), svg(300, 380, val("SEAL_DEFS"), val("SEAL_BODY"))];
const diffs = [];
for (let i = 0; i < 3; i++) { const a = await sharp(readFileSync(ROOT + sources[i])).raw().toBuffer(); const b = await sharp(Buffer.from(mine[i])).raw().toBuffer(); let d = a.length === b.length ? 0 : -1; if (d === 0) for (let j = 0; j < a.length; j++) if (a[j] !== b[j]) d++; diffs.push(d); }
check("kresby v hre sú pixel po pixeli rovnaké ako zdrojové súbory", diffs.every(d => d === 0), diffs.join(", "));
check("MEDIA-LICENCIE: tri kresby „vyrobil Claude (Anthropic) pre Mysterium“", /list-stary\.svg[^\n]*vosk-otlacok\.svg[^\n]*pecat-zverokruh\.svg[^\n]*sealDrawings\.ts[^\n]*vyrobil Claude \(Anthropic\) pre Mysterium/.test(read("docs/MEDIA-LICENCIE.md")));
check("MEDIA-LICENCIE a MECHANIKY bez zdrojov histórie (stačí denník)", !/Umenie mesta Bratislavy/.test(read("docs/MEDIA-LICENCIE.md")) && /história overená v katalógu Umenie mesta Bratislavy/i.test(read("docs/PRACOVNY-DENNIK.md")));

// 8) obrazovky, predstavenie a zvuky
const seal = read("components/chapter-two/SealArt.tsx"), history = read("components/screens/HistoryScreen.tsx"), game5 = read("components/minigames/StarMapGame.tsx"), frame = read("components/minigames/MiniGame.tsx"), css = read("app/globals.css"), sm = read("lib/soundManager.ts"), inv = read("components/screens/InventoryScreen.tsx");
check("pečatenie: bez filtrov (Safari), Web Animations, kartuša v strede (200, 310)", !/<filter|filter=|filter:/.test(seal + val("WAX_BLOB") + val("WAX_IMPRINT")) && /\.animate\(/.test(seal) && /export const CARTOUCHE = \{ x: 200, y: 310 \};/.test(seal));
check("pečatenie: číslica ako vystúpený vosk (tieň vpravo dolu, svetlý okraj vľavo hore), iba z dát", /function RaisedDigit/.test(seal) && /translate\(1\.8 1\.8\)/.test(seal) && /translate\(-1\.3 -1\.3\)/.test(seal) && !/secretCode|"[0-9]"/.test(seal.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "").replace(/(?:x|y|d|offset|cx|cy|r|width|height|strokeWidth|fontSize|opacity)=["{][^"}]*["}]/g, "")));
check("predstavenie: asi 8 s, potom koniec; tmavý záber, list, vosk, pečatidlo, odtlačok, priblíženie, číslica", /export const SEAL_SHOW_MS = /.test(seal) && /\["open", SEAL_SHOW_MS\]/.test(history) && /data-seal-letter/.test(seal) && /data-seal-stream/.test(seal) && /data-seal-stamp/.test(seal) && /data-seal-imprint/.test(seal) && /const ZOOM = 3\.8;/.test(seal));
check("F5 počas predstavenia a vypnuté animácie: rovno koniec; značka predstavenia „seal:“", /if \((isSeal|isAutoShow) && hasSeenShow\(cableCarShow\)\) \{\s*return "open";/.test(history) && /if \((isSeal|isAutoShow)\) \{\s*return prefersReducedMotion\(\) \? "open" : "show";/.test(history) && /const isAutoShow = isSeal \|\| (isBeam|isEarlyReward);/.test(history) && /\$\{isSeal \? "seal" : [^}]*"cable-car"\}:\$\{scene\.id\}/.test(history));
check("predmety pribudnú na konci predstavenia (raz), ťuknutie skočí na koniec, veta pre čítačku po odhalení", /\(isSeal && ritualPhase === "open"\)/.test(history) && /setRitualPhase\((isSeal|isAutoShow) \? "open" : "latch"\)/.test(history) && /data-seal-reveal/.test(history) && /revealText/.test(history));
check("Inventár: otlačok so zväčšením a vetou (bez samotnej číslice v riadku), kresby predmetov spoločne", /data-item-imprint-hint/.test(inv) && /item\.view\?\.art !== "sealImprint"/.test(inv) && /<ItemViewArt/.test(inv));
check("rám mini hry: nový typ (stav, uloženie, vyriešené) a veta pri preskočení z dát", frame.includes("<StarMapGame") && /isValidStarMapState\(saved, spec\) \? saved : createStarMapState\(spec\)/.test(frame) && /spec\.type === "starMap" && isStarMapSolved\(spec, values\)/.test(frame) && /spec\.type === "starMap"( \|\| spec\.type === "tracery")?( \|\| spec\.type === "nonogram")?\s*\? spec\.skipText/.test(frame));
check("mini hra: pulzujúca najjasnejšia hviezda, chybná čiara zhasne, zoznam pre čítačku, ohlásenie stavu", /data-star-pulse/.test(game5) && /data-star-wrong/.test(game5) && /data-star-button/.test(game5) && /role="status"/.test(game5) && /\.star-pulse/.test(css) && /\.star-wrong-line/.test(css));
check("mini hra po vyriešení: krátka pauza, potom sama pokračuje", /export const STAR_MAP_SOLVED_PAUSE_MS = 1800;/.test(game5));
check("mini hra a pečať bez názvu súhvezdia a znamenia v kóde (cez odtlačky vyššie) a bez slova „zverokruh“ v hre", !/zverokruh/i.test(game5));
check("vypnuté animácie: pulz, zhasnutie a zjavenie číslice bez pohybu", /prefers-reduced-motion: reduce\)[\s\S]{0,400}\.star-pulse/.test(css) && /prefers-reduced-motion: reduce\)[\s\S]{0,600}\.seal-digit-reveal/.test(css));
const newSounds = ["star-link", "star-wrong", "star-map-done", "seal-letter", "seal-wax-pour", "seal-press", "seal-lift"];
check("zvuky: 7 pripravených miest (ready: false), zapojené v kóde", newSounds.every(id => new RegExp(`"${id}": \\{[^}]*ready: false`).test(sm) && (new RegExp(`soundManager\\.play\\("${id}"\\)`).test(game5) || new RegExp(`\\[T\\.[a-zA-Z.]+, "${id}"\\]`).test(seal))) && /soundManager\.play\(id\)/.test(seal));
check("ZOZNAM-ZVUKOV: 7 nových riadkov scény 5 (celkový počet kontroluje o14)", /Hra má \d+ zvukov/.test(read("docs/ZOZNAM-ZVUKOV.md")) && newSounds.every(id => read("docs/ZOZNAM-ZVUKOV.md").includes("`" + id + ".mp3`")));
check("karta miesta: pevný odkaz má prednosť pred hľadaním podľa názvu", /href=\{arrival\.mapsUrl \?\? getMapsSearchUrl\(arrival\.mapsQuery \?\? ""\)\}/.test(read("components/screens/SceneArrivalScreen.tsx")));

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
