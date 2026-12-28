// Test scény 6 kapitoly II (28. 12. 2026): „Gotická veža“.
// Karta miesta (špendlík priamo na vežu v OpenStreetMap) → pátračova poznámka → úloha o oblúkoch
// (odpoveď iba ako odtlačok SHA-256) → mini hra „Kružba“ → História miesta → lúč s Tieňovou doskou IV
// → dočasná karta „Ďalšie miesto: pripravujeme“.
// Odpoveď sa v teste nepíše: číslom ani slovom. Únik sa hľadá cez odtlačky z dát (každé slovo) a cez
// odtlačky začiatkov slova (kmeň). Počet polôh prstenca sa berie z dát.
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { join } from "node:path";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => (existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "");

const E = await import("./engine/index.ts");
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const ch2 = game.chapters[1];
const scene = ch2.scenes[5];
const scene5 = ch2.scenes[4];
const pz = scene?.puzzle;
const mg = scene?.minigame;
const spec = mg?.spec;
const ritual = scene?.keyRitual;
const items = (scene?.events ?? []).filter(e => e.trigger === "keyUsed").flatMap(e => e.actions).filter(a => a.type === "addInventoryItem").map(a => a.item);
const plate = items.find(i => i.id === "tienova-doska-4");

// 1) dáta a schválené texty
check("scéna 6 „Gotická veža“ po Sade Janka Kráľa, bez bodu na mape a hlasu", ch2.scenes.length >= 6 && scene.id === "goticka-veza" && scene5.id === "sad-janka-krala" && scene.title === "Gotická veža" && scene.location === "Gotická veža" && scene.mapPoint === null && scene.voiceLine === "" && !scene.voiceLineAudioSrc && !scene.cinematicAudioSrc && !scene.artifact);
check("karta miesta: „Ďalšie miesto“ + „Gotická veža“, text podľa zadania, „Som pri veži“", scene.arrival?.cardTitle === "Ďalšie miesto" && scene.arrival.name === "Gotická veža" && scene.arrival.note === "Z kruhu pokračuj parkom, asi päťsto metrov, približne sedem minút. Hľadaj kamennú vežu s ostrými oblúkmi. Je otvorená, môžeš sa postaviť pod ňu." && scene.arrival.arriveLabel === "Som pri veži" && Boolean(scene.arrival.seenFlagId) && !scene.arrival.safetyNote);
check("mapa: pevný odkaz OpenStreetMap, špendlík na veži 48.134036, 17.113943, priblíženie 18", scene.arrival.mapsLabel === "Otvoriť v mapách" && scene.arrival.mapsUrl === "https://www.openstreetmap.org/?mlat=48.134036&mlon=17.113943#map=18/48.134036/17.113943" && !scene.arrival.mapsQuery);
check("pátračova poznámka podľa zadania", scene.cinematicText === "Táto veža nestála vždy tu. Kedysi sa týčila nad strechami Starého Mesta. Obíď ju dookola a pozeraj sa pozorne." && scene.opening?.eyebrow === "Pátračova poznámka" && scene.opening.continueLabel === "Pokračovať" && Boolean(scene.opening.seenFlagId));
check("úloha: otázka podľa zadania", pz?.question === "Obíď vežu dookola a spočítaj oblúkové otvory v jej spodnej časti. Koľko ich je?" && scene.investigation?.objective === pz.question);
check("úloha: 3 nápovedy podľa zadania", JSON.stringify(pz.hints) === JSON.stringify(["Obíď vežu a pozeraj sa na jej spodnú časť.", "Počítaj oblúky, ktoré siahajú až k zemi, nie štíty nad nimi.", "Oblúky sú rovnaké a rozmiestnené rovnomerne. Začni pri jednom a počítaj, kým sa k nemu nevrátiš."]));
check("História miesta podľa zadania (bez roku presunu)", scene.history?.title === "História miesta" && scene.history.fullText === "Horná časť tejto veže kedysi patrila veži Františkánskeho kostola v centre mesta. Keď zemetrasenie narušilo jej statiku, v kostole ju nahradila novogotická časť, vysvätená 16. mája 1897. Pôvodnú gotickú časť postavili v tomto parku ako záhradný altánok.");
check("dočasná karta po scéne 6 bez názvu miesta", ch2.upcoming?.title === "Ďalšie miesto: pripravujeme" && ch2.upcoming.backLabel === "Späť do menu" && !ch2.finale);

// nápovedy neopakujú 4 a viac slov za sebou
const words = t => t.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const grams = (t, n = 4) => { const w = words(t); return new Set(w.slice(0, Math.max(0, w.length - n + 1)).map((_, i) => w.slice(i, i + n).join(" "))); };
const overlap = (hint, base) => [...grams(hint)].filter(g => grams(base).has(g));
check("nápovedy úlohy neopakujú 4 slová za sebou z otázky", pz.hints.every(h => overlap(h, pz.question).length === 0), pz.hints.flatMap(h => overlap(h, pz.question)).join(" | "));
check("nápovedy mini hry neopakujú 4 slová za sebou z úvodu mini hry", spec.hints.every(h => overlap(h, spec.intro).length === 0));

// 2) odpoveď iba ako odtlačok (v teste sa nepíše)
const hashes = pz.acceptedAnswerHashes ?? [];
check("odpovede iba ako 2 odtlačky SHA-256 (číslom a slovom), text odpovede v dátach nie je", hashes.length === 2 && new Set(hashes).size === 2 && hashes.every(h => /^[0-9a-f]{64}$/.test(h)) && Array.isArray(pz.acceptedAnswers) && pz.acceptedAnswers.length === 0 && !pz.allowTypos);
const nodeHash = t => createHash("sha256").update("mysterium-odpoved:" + E.normalizeFreeText(t).replace(/ /g, "")).digest("hex");
check("vlastný SHA-256 hry dáva to isté ako Node (testovacie texty)", ["TEST odpoveď", "Ľadová ŠÍPKA", "  test  "].every(t => E.getPuzzleAnswerHash(t) === nodeHash(t)));
check("bežné nesprávne odpovede nesedia", !["", "tri", "štyri", "osem", "dvanásť", "oblúky", "veža", "štvorlístok"].some(t => E.isPuzzleAnswerHashCorrect(t, hashes)));
check("aspoň jedna odpoveď je číslo a jedna slovo (overené cez odtlačky, bez zápisu odpovede)", Array.from({ length: 13 }, (_, n) => String(n)).some(t => hashes.includes(nodeHash(t))) && hashes.some(h => !Array.from({ length: 13 }, (_, n) => nodeHash(String(n))).includes(h)));

// únik: slovo alebo dvojica susedných slov s odtlačkom odpovede; kmeň slova (začiatok) cez odtlačok
const hashSet = new Set(hashes);
const stemHash = s => createHash("sha256").update("mysterium-kmen:" + s).digest("hex").slice(0, 24);
// Odtlačky štvorpísmenových začiatkov slova odpovede (aj radovej číslovky a cudzieho slova pre tvar).
const STEMS = new Set(["6965711ae1e0bdd69691cea8", "a8e0562b67376a66d9c346d7", "86334e3370d8c229cb695245"]);
const tokens = text => String(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const leaksIn = text => { const w = tokens(text); let n = 0; for (let i = 0; i < w.length; i++) for (const cand of i + 1 < w.length ? [w[i], w[i] + w[i + 1]] : [w[i]]) if (hashSet.has(nodeHash(cand))) n++; return n; };
const stemLeaks = text => tokens(text).filter(t => { const n = E.normalizeFreeText(t); return n.length >= 4 && STEMS.has(stemHash(n.slice(0, 4))); });
check("kontrola úniku funguje (testovacie slovo a kmeň sa nájdu)", (() => { const keep = [...hashSet]; hashSet.add(nodeHash("Testovacislovo")); const ok = leaksIn("tu je testovacislovo v texte") === 1; hashSet.clear(); keep.forEach(h => hashSet.add(h)); STEMS.add(stemHash("test")); const ok2 = stemLeaks("Testovací text").length === 1; STEMS.delete(stemHash("test")); return ok && ok2; })());
// Texty, ktoré hráč vidí alebo počuje pred vyriešením úlohy (aj pre čítačku), a karta s mapou.
const beforeSolve = [scene.arrival.cardTitle, scene.arrival.name, scene.arrival.note, scene.arrival.arriveLabel, scene.arrival.mapsLabel, scene.cinematicText, scene.title, scene.location, pz.question, ...pz.hints, pz.wrongText, scene.investigation.objective, scene5.history.fullText, ...scene5.itemNotices.map(n => n.text)];
check("pred vyriešením: odpoveď nie je v textoch ani pre čítačku (číslom ani slovom, ani kmeň slova)", leaksIn(beforeSolve.join(" ")) === 0 && stemLeaks(beforeSolve.join(" ")).length === 0, stemLeaks(beforeSolve.join(" ")).join(", "));
const ids = [scene.id, pz.id, mg.id, mg.doneFlagId, scene.arrival.seenFlagId, scene.opening.seenFlagId, scene.history.id, ritual.doneFlagId, ritual.rewardItemId, spec.type, ritual.kind, scene.solvedImage.art, plate.view.cutout, ...Object.keys(spec)];
check("id, príznaky, kľúče v dátach a typy neprezrádzajú odpoveď", leaksIn(ids.join(" ")) === 0 && stemLeaks(ids.join(" ")).length === 0);
const codeFiles = ["components/chapter-two/TowerArt.tsx", "components/minigames/TraceryGame.tsx", "engine/minigames/tracery.ts", "components/items/ShadowPlateArt.tsx", "components/items/towerSilhouette.ts", "components/screens/HistoryScreen.tsx", "components/minigames/MiniGame.tsx", "data/chapter-two.ts", "types/game.ts", "lib/soundManager.ts"];
check("slovo odpovede (kmeň) nie je v kóde scény", codeFiles.every(f => read(f) && stemLeaks(read(f)).length === 0), codeFiles.filter(f => stemLeaks(read(f)).length).join(", "));
const docFiles = ["docs/MECHANIKY-SUPIS.md", "docs/MEDIA-LICENCIE.md", "docs/KONTROLA-PRED-VYDANIM.md", "docs/ZOZNAM-ZVUKOV.md"];
// Denník: iba záznam scény 6 (staršie záznamy majú bežné slová s rovnakým začiatkom).
const journal6 = read("docs/PRACOVNY-DENNIK.md").split("## 28. 12. 2026 – Kapitola II, scéna 6")[1] ?? "";
check("slovo odpovede (kmeň) nie je v dokumentoch ani v zázname scény 6 v denníku", journal6.length > 200 && stemLeaks(journal6).length === 0 && docFiles.every(f => stemLeaks(read(f)).length === 0), docFiles.filter(f => stemLeaks(read(f)).length).join(", "));
const testFiles = [ROOT + "tests/node/kap2s6-test.mjs", ROOT + "tests/browser/kap2s6-browser.mjs"];
check("slovo odpovede (kmeň) nie je v testoch scény 6", testFiles.every(f => existsSync(f) && stemLeaks(readFileSync(f, "utf8")).length === 0));
const names = ["components/chapter-two", "components/minigames", "components/items", "docs/nahlady", "engine/minigames", "tests/node", "tests/browser"].flatMap(d => (existsSync(ROOT + d) ? readdirSync(ROOT + d) : []));
check("odpoveď nie je v názvoch súborov (slovo ani kmeň)", names.length > 0 && names.every(n => leaksIn(n.replace(/\.[a-z0-9]+$/i, "")) === 0 && stemLeaks(n.replace(/\.[a-z0-9]+$/i, "")).length === 0));
check("pred vyriešením: kresby okna a lúča nie sú na karte, v poznámke ani v úlohe", !/TowerBeamShow|TowerArt|TraceryGame/.test(read("components/screens/PuzzleScreen.tsx") + read("components/screens/SceneArrivalScreen.tsx") + read("components/screens/SceneOpeningScreen.tsx")) && /solvedImage\?\.art === "tower"/.test(read("components/screens/HistoryScreen.tsx")));

// 3) odmena: Tieňová doska IV
check("lúč: obrad typu „beam“, odmena doska IV, bez kľúča, texty z dát", ritual?.kind === "beam" && !ritual.keyItemId && ritual.rewardItemId === "tienova-doska-4" && Boolean(ritual.doneFlagId) && ritual.accessibleLabel === "Ukázať dosku" && ritual.skipLabel === "Zrýchliť na koniec" && /Ťuknutím na obrázok to zrýchliš\./.test(ritual.prompt));
check("predmet: Tieňová doska IV so siluetou veže, bez číslice", items.length === 1 && plate?.title === "Tieňová doska IV" && plate.view?.art === "shadowPlate" && plate.view.numeral === "IV" && plate.view.cutout === "tower" && Boolean(plate.view.alt) && !plate.secretCode);
check("oznámenie o doske a obrázok v Histórii", JSON.stringify(scene.itemNotices) === JSON.stringify([{ itemId: "tienova-doska-4", text: "Pribudlo do Inventára: Tieňová doska IV" }]) && scene.solvedImage?.art === "tower" && Boolean(scene.solvedImage.alt));
check("mini hra bez číslice a predmetu", !mg.codeItemId && E.getSceneCodeItem(scene) === null);

// 4) mini hra „Kružba“: texty
check("mini hra: názov, úvod a texty podľa zadania", mg?.title === "Kružba" && spec?.type === "tracery" && spec.skipText === "Pokračuješ rovno k histórii miesta, ale strhne sa 10 bodov." && spec.solvedText === "Kružba je zarovnaná." && spec.undoLabel === "Späť o krok" && spec.progressText === "Zarovnané: {zarovnane} z {spolu} prstencov" && spec.ringText === "Prstenec {prstenec}, poloha {poloha} z {polohy}, {stav}" && spec.stateLabels.notAligned === "výrez nie je pod značkou");
check("mini hra: 3 nápovedy podľa zadania (prvá s opravou „ďalším“)", JSON.stringify(spec.hints) === JSON.stringify(["Všimni si, že otočenie jedného prstenca pohne aj ďalším.", "Sleduj značku hore: výrez musí byť pod ňou na každom prstenci.", "Ak sa zasekneš, vráť jeden krok a skús iný prstenec."]));
check("mini hra: preskočenie s pokutou (nie freeSkip), pre čítačku bez pokuty", !spec.freeSkip && spec.accessibleFreeSkip === true);

// 5) herné jadro: prepojenie, BFS cez všetky stavy, „Späť o krok“
const R = spec.start.length, S = spec.steps;
check("tri prstence, otáčanie po 60°", R === 3 && 360 / S === 60);
const turn = (v, r) => E.turnTraceryRing(spec, v, r);
const pos = v => E.getTraceryPositions(spec, v);
const st0 = E.createTraceryState(spec);
check("začiatok z dát: žiadny prstenec nie je zarovnaný, platný stav", JSON.stringify(st0) === JSON.stringify(spec.start) && E.isValidTraceryState(st0, spec) && E.countTraceryAligned(spec, st0) === 0 && !E.isTracerySolved(spec, st0));
const t0 = turn(st0, 0), t1 = turn(st0, 1), t2 = turn(st0, 2);
check("prepojenie: vonkajší pohne aj stredným, stredný aj vnútorným, vnútorný iba sebou (o krok v smere hodinových ručičiek)", JSON.stringify(pos(t0)) === JSON.stringify([(st0[0] + 1) % S, (st0[1] + 1) % S, st0[2]]) && JSON.stringify(pos(t1)) === JSON.stringify([st0[0], (st0[1] + 1) % S, (st0[2] + 1) % S]) && JSON.stringify(pos(t2)) === JSON.stringify([st0[0], st0[1], (st0[2] + 1) % S]));
check("„Späť o krok“ vráti presne predošlý stav (aj viac krokov), bez krokov nič", JSON.stringify(E.undoTraceryTurn(spec, t1)) === JSON.stringify(st0) && JSON.stringify(E.undoTraceryTurn(spec, E.undoTraceryTurn(spec, turn(turn(st0, 2), 0)))) === JSON.stringify(st0) && E.undoTraceryTurn(spec, st0) === st0);
// BFS zo zarovnaného stavu cez opačné otočenia = vzdialenosť každého stavu k riešeniu.
const key = p => p.join(",");
const all = [];
for (let a = 0; a < S; a++) for (let b = 0; b < S; b++) for (let c = 0; c < S; c++) all.push([a, b, c]);
const dist = new Map([[key([0, 0, 0]), 0]]);
const queue = [[0, 0, 0]];
while (queue.length) { const p = queue.shift(); for (let r = 0; r < R; r++) { const prev = E.turnTraceryPositions(spec, p, r, -1); if (!dist.has(key(prev))) { dist.set(key(prev), dist.get(key(p)) + 1); queue.push(prev); } } }
const maxDist = Math.max(...dist.values());
check("BFS: z každého stavu sa dá zarovnať (žiadny mŕtvy stav)", all.length === S ** R && all.every(p => dist.has(key(p))));
check("BFS: štart z dát sa dá vyriešiť najviac za 12 ťahov (presne 8)", dist.get(key(spec.start)) === 8 && dist.get(key(spec.start)) <= 12);
check("BFS: návod po prstencoch (vonkajší, stredný, vnútorný) dáva najkratšie riešenie pre každý stav", all.every(p => E.getTraceryMovesLeft(spec, p) === dist.get(key(p))), `najďalej ${maxDist}`);
check("z každého stavu vedie každé ťuknutie do platného stavu a zarovnanie sa dá dosiahnuť ťukaním", all.every(p => [0, 1, 2].every(r => E.isValidTraceryState(turn(p, r), spec))));
let v = st0; for (let r = 0; r < R; r++) { const taps = (S - pos(v)[r]) % S; for (let i = 0; i < taps; i++) v = turn(v, r); }
check("ťukanie podľa návodu: vyriešené, „Zarovnané: 3 z 3“, história otočení pre „Späť o krok“", E.isTracerySolved(spec, v) && E.countTraceryAligned(spec, v) === 3 && E.getTraceryHistory(spec, v).length === 8 && E.isValidTraceryState(v, spec));
check("poškodený uložený stav sa nepoužije", !E.isValidTraceryState([0, 0], spec) && !E.isValidTraceryState([S, 0, 0], spec) && !E.isValidTraceryState([0, 0, 0, 3], spec) && !E.isValidTraceryState(null, spec) && !E.isValidTraceryState([0, 0, 0, ...Array(61).fill(0)], spec));
check("história otočení je obmedzená (60), stav ostane platný", E.isValidTraceryState(Array.from({ length: 80 }).reduce(x => turn(x, 2), st0), spec));

// 6) priebeh (herné jadro): scény 1 až 5, potom veža
let s = { ...E.createNewGameState(), currentChapterIndex: 1, screen: "intro" };
const [scene1, scene2, scene3, scene4] = ch2.scenes;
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
s = E.insertSceneKey(E.completeSceneMiniGame(E.solvePuzzle(s, scene5, ch2.quests), scene5, { skipped: false }, ch2.quests), scene5, ch2.quests);
const at6 = E.continueAfterHistory(s, ch2);
const owns = (st, id) => st.inventory.filter(i => i.id === id).length;
check("po scéne 5: karta Gotickej veže, body 400, doska IV ešte nie", at6.screen === "puzzle" && at6.currentSceneIndex === 5 && at6.score === 400 && !at6.flags[scene.arrival.seenFlagId] && !owns(at6, "tienova-doska-4") && owns(at6, "tienova-doska-3") === 1);
check("F5 na karte miesta: ostane", E.repairGameProgress(game, at6) === at6 && E.migrateUpcomingSaveToNextScene(at6, ch2) === at6);
const arrived = { ...at6, flags: { ...at6.flags, [scene.arrival.seenFlagId]: true, [scene.opening.seenFlagId]: true } };
const solved = E.solvePuzzle(arrived, scene, ch2.quests);
check("vyriešené bez nápovedí: +100 bodov, potom mini hra", solved.score === 500 && solved.screen === "history" && !E.isSceneMiniGameDone(solved, scene));
check("nápovedy −5, −5, −10 (body 95, 90, 80)", JSON.stringify([1, 2, 3].map(n => E.solvePuzzle(Array.from({ length: n }).reduce(st => E.revealHint(st, scene), arrived), scene, ch2.quests).score - 400)) === JSON.stringify([95, 90, 80]));
const won = E.completeSceneMiniGame(solved, scene, { skipped: false }, ch2.quests);
check("vyriešená mini hra: body bez zmeny, lúč čaká, doska ešte nie", won.score === 500 && E.isKeyRitualPending(won, scene) && !owns(won, "tienova-doska-4"));
const skipped = E.completeSceneMiniGame(solved, scene, { skipped: true }, ch2.quests);
check("preskočená: −10 bodov, lúč čaká", skipped.score === 490 && E.isKeyRitualPending(skipped, scene));
check("preskočená čítačkou: bez pokuty", E.completeSceneMiniGame(solved, scene, { skipped: true, free: true }, ch2.quests).score === 500);
check("pred koncom mini hry doska nepríde", E.insertSceneKey(solved, scene, ch2.quests) === solved);
const lit = E.insertSceneKey(won, scene, ch2.quests);
check("začiatok Histórie: doska IV raz, body bez zmeny, príznak", owns(lit, "tienova-doska-4") === 1 && lit.score === won.score && lit.flags[ritual.doneFlagId] === true);
check("druhé spustenie ani F5 nič nezdvojí", E.insertSceneKey(lit, scene, ch2.quests) === lit && E.repairGameProgress(game, lit) === lit && E.migrateKeyRitualSave(lit, ch2, ch2.quests) === lit);
check("doska aj po preskočení mini hry", owns(E.insertSceneKey(skipped, scene, ch2.quests), "tienova-doska-4") === 1);
const end = E.continueAfterHistory(lit, ch2);
// Od 28. 12. 2026 je po veži scéna 7 (Starý most): „Pokračovať“ vedie na jej kartu.
check("„Pokračovať“: karta Starého mosta, body ostanú, dosky I až IV v Inventári", end.screen === "puzzle" && end.currentSceneIndex === 6 && !end.flags[ch2.scenes[6].arrival.seenFlagId] && end.score === lit.score && ["tienova-doska-1", "tienova-doska-2", "tienova-doska-3", "tienova-doska-4"].every(id => owns(end, id) === 1));
check("F5 na karte Starého mosta: ostane", E.repairGameProgress(game, end) === end && E.migrateUpcomingSaveToNextScene(end, ch2) === end);
const moved = E.migrateUpcomingSaveToNextScene({ ...s, screen: "finish" }, ch2);
check("staré uloženie na dočasnej karte po scéne 5: presun na kartu Gotickej veže", moved.screen === "puzzle" && moved.currentSceneIndex === 5 && moved.score === s.score && owns(moved, "otlacok-pecate") === 1);

// 7) kresba siluety (Claude pre Mysterium) bez skrytých dát; dosky I až III bez zmeny
const req = createRequire(ROOT + "package.json");
const sharp = req("sharp");
const source = read("docs/nahlady/doska-iv-silueta.svg");
const mod = read("components/items/towerSilhouette.ts");
const modPath = mod.match(/TOWER_SILHOUETTE_PATH =\s*("(?:[^"\\]|\\.)*");/)?.[1];
check("zdrojová kresba siluety bez skrytého bloku dát (C2PA)", Boolean(source) && !/c2pa|<metadata/i.test(source));
check("dráha siluety v hre je rovnaká ako v zdrojovej kresbe (rovnaký rozmer 240 × 320)", Boolean(modPath) && JSON.parse(modPath) === source.match(/ d="([^"]+)"/)?.[1] && /width: 240, height: 320/.test(mod) && /viewBox="0 0 240 320"/.test(source));
const rebuilt = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 320" width="240" height="320"><path fill="#111111" fill-rule="nonzero" d="${JSON.parse(modPath ?? '""')}"/></svg>`;
const [pa, pb] = [await sharp(Buffer.from(source)).raw().toBuffer(), await sharp(Buffer.from(rebuilt)).raw().toBuffer()];
let pd = pa.length === pb.length ? 0 : -1; if (pd === 0) for (let j = 0; j < pa.length; j++) if (pa[j] !== pb[j]) pd++;
check("silueta v hre je pixel po pixeli rovnaká ako zdrojová kresba", pd === 0, String(pd));
check("MEDIA-LICENCIE: silueta „vyrobil Claude (Anthropic) pre Mysterium“", /doska-iv-silueta\.svg[^\n]*vyrobil Claude \(Anthropic\) pre Mysterium/.test(read("docs/MEDIA-LICENCIE.md")));
// Dosky I až III: kresba (HTML) rovnaká ako pred scénou 6 (odtlačky z commitu d985f5e).
const ts = req("typescript"), React = req("react"), { renderToStaticMarkup } = req("react-dom/server");
const loadTs = file => { const out = ts.transpileModule(readFileSync(file, "utf8"), { compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText; const m = { exports: {} }; new Function("require", "module", "exports", out)(n => (n.startsWith(".") ? loadTs(join(ROOT, "components/items", n + ".ts")) : req(n)), m, m.exports); return m.exports; };
const PlateArt = loadTs(ROOT + "components/items/ShadowPlateArt.tsx").ShadowPlateArt;
const plateCases = [{ numeral: "I" }, { numeral: "I", isThumb: true }, { numeral: "II", cutout: "fountain", rimSymbol: "fish" }, { numeral: "II", cutout: "fountain", rimSymbol: "fish", isThumb: true }, { numeral: "III", cutout: "bridge" }, { numeral: "III", cutout: "bridge", isThumb: true }];
const plateHashes = plateCases.map(c => createHash("sha256").update(renderToStaticMarkup(React.createElement(PlateArt, c))).digest("hex").slice(0, 24));
check("dosky I až III sú nezmenené (aj malé náhľady)", JSON.stringify(plateHashes) === JSON.stringify(["897e5f3b08d4ec39850b7f5d", "23d83bb6718328fea4245c7b", "bfcfc49fc55aff6f8b2a8901", "db79dc5a81cf430ff54c8877", "ff5e57df3d375b88a55eb83c", "ae7c5a9389adafa44edca463"]), JSON.stringify(plateHashes));
const iv = renderToStaticMarkup(React.createElement(PlateArt, { numeral: "IV", cutout: "tower" }));
check("doska IV: silueta veže vo výreze, rímske číslo IV", /data-plate-cutout-art="tower"/.test(iv) && /data-shadow-plate="IV"/.test(iv) && iv.includes(JSON.parse(modPath ?? '""').slice(0, 40)));

// 8) obrazovky, predstavenie a zvuky
const tower = read("components/chapter-two/TowerArt.tsx"), history = read("components/screens/HistoryScreen.tsx"), tg = read("components/minigames/TraceryGame.tsx"), frame = read("components/minigames/MiniGame.tsx"), sm = read("lib/soundManager.ts");
check("lúč: bez filtrov (Safari), Web Animations, okno, lúč, štvorlístok, škára, doska, priblíženie", !/<filter|filter=|filter:/.test(tower) && /\.animate\(/.test(tower) && ["data-tower-window", "data-tower-beam", "data-tower-spot", "data-tower-slit", "data-tower-plate", "data-tower-skip"].every(a => tower.includes(a)) && /export const TOWER_SHOW_MS = /.test(tower) && /\["open", TOWER_SHOW_MS\]/.test(history));
check("lúč: doska sa zapíše hneď na začiatku Histórie (raz), ťuknutie skočí na koniec", /\(isSeal && ritualPhase === "open"\) \|\| (isBeam|isEarlyReward)/.test(history) && /const isEarlyReward = isBeam( \|\| isPixelSign)?;/.test(history) && /setRitualPhase\(isAutoShow \? "open" : "latch"\)/.test(history));
check("F5 počas predstavenia a vypnuté animácie: rovno koniec; značka „beam:“, zmaže sa aj pri odchode zo scény", /if \(isAutoShow && hasSeenShow\(cableCarShow\)\) \{\s*return "open";/.test(history) && /if \(isAutoShow\) \{\s*return prefersReducedMotion\(\) \? "open" : "show";/.test(history) && /isBeam \? "beam"/.test(history) && /return \(\) => clearShowSeen\(cableCarShow\);/.test(history));
check("rám mini hry: nový typ (stav, uloženie, vyriešené) a veta pri preskočení z dát", frame.includes("<TraceryGame") && /isValidTraceryState\(saved, spec\) \? saved : createTraceryState\(spec\)/.test(frame) && /spec\.type === "tracery" && isTracerySolved\(spec, values\)/.test(frame) && /spec\.type === "tracery"( \|\| spec\.type === "nonogram")?\s*\? spec\.skipText/.test(frame));
check("mini hra: ťuknutie aj ťah, tlačidlá prstencov pre čítačku, šípky, „Späť o krok“, ohlásenie stavu", /onPointerDown=\{onBoardPointerDown\}/.test(tg) && /onPointerUp=\{onBoardPointerUp\}/.test(tg) && /data-tracery-button/.test(tg) && /ArrowUp/.test(tg) && /data-tracery-undo/.test(tg) && /role="status"/.test(tg) && /data-tracery-cutout=\{index === 0 \? "main" : "other"\}/.test(tg));
check("mini hra po vyriešení: krátka pauza, potom sama pokračuje", /export const TRACERY_SOLVED_PAUSE_MS = 1800;/.test(tg));
check("vypnuté animácie: prstenec sa otočí bez prechodu", /motion-reduce:transition-none/.test(tg));
const newSounds = ["tracery-turn", "tracery-aligned", "tower-beam", "tower-slit-open", "tower-plate-slide"];
check("zvuky: 5 pripravených miest (ready: false), zapojené v kóde", newSounds.every(id => new RegExp(`"${id}": \\{[^}]*ready: false`).test(sm) && (new RegExp(`soundManager\\.play\\("${id}"\\)`).test(tg) || new RegExp(`\\[T\\.[a-zA-Z.]+, "${id}"\\]`).test(tower))));
check("ZOZNAM-ZVUKOV: počet zvukov a 5 nových riadkov", /Hra má \d+ zvukov/.test(read("docs/ZOZNAM-ZVUKOV.md")) && newSounds.every(id => read("docs/ZOZNAM-ZVUKOV.md").includes("`" + id + ".mp3`")));

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
