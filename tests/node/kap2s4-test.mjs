// Test scény 4 kapitoly II (24. 12. 2026): „Most SNP“.
// Karta miesta (cesta od morového stĺpa, veta o bezpečnosti, mapy iba podľa názvu) → pátračova
// poznámka → úloha o tvare pylónu → mini hra „Napni laná“ (cyklické napnutie, vždy riešiteľná)
// → História miesta s obrázkom mosta (Gemini) → lanovka s Tieňovou doskou III → dočasná karta
// „Sad Janka Kráľa, pripravujeme“. Odpoveď úlohy sa v teste nepíše: berie sa z dát (acceptedAnswers).
// Dosky I a II musia ostať presne také ako pred pridaním siluety mosta (odtlačky kresby).
import { readFileSync, existsSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => (existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "");

const E = await import("./engine/index.ts");
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const ch2 = game.chapters[1];
const [scene1, scene2, scene3, scene] = ch2.scenes;
const pz = scene?.puzzle;
const mg = scene?.minigame;
const spec = mg?.spec;
const ritual = scene?.keyRitual;
const plate = (scene?.events ?? []).flatMap(e => e.actions.map(a => ({ ...a, trigger: e.trigger }))).find(a => a.type === "addInventoryItem" && a.item.id === "tienova-doska-3");

// 1) dáta a schválené texty
check("scéna 4 „Most SNP“ po Rybnom námestí, po nej scéna 5, bez bodu na mape a hlasu", ch2.scenes.length >= 5 && ch2.scenes[4].id === "sad-janka-krala" && scene.id === "most-snp" && scene.title === "Most SNP" && scene.location === "Most SNP" && scene.mapPoint === null && scene.voiceLine === "" && !scene.voiceLineAudioSrc && !scene.cinematicAudioSrc && !scene.artifact);
check("karta miesta: „Ďalšie miesto“, „Most SNP“, cesta podľa zadania, „Som pri moste“", scene.arrival?.cardTitle === "Ďalšie miesto" && scene.arrival.name === "Most SNP" && scene.arrival.note === "Choď k morovému stĺpu so sochami na Rybnom námestí a pozri sa k rieke. Nad stromami uvidíš vežu mosta s UFO. Potom choď po schodoch hore k mostu a zastav sa na ich konci, pred vstupom na chodník mosta." && scene.arrival.arriveLabel === "Som pri moste" && Boolean(scene.arrival.seenFlagId));
check("karta miesta: veta o bezpečnosti v samostatnom poli", scene.arrival.safetyNote === "Pozeraj bezpečne a drž sa chodníka.");
check("„Otvoriť v mapách“ iba podľa názvu „Morový stĺp Rybné námestie, Bratislava“", scene.arrival.mapsLabel === "Otvoriť v mapách" && scene.arrival.mapsQuery === "Morový stĺp Rybné námestie, Bratislava" && E.getMapsSearchUrl(scene.arrival.mapsQuery) === "https://www.google.com/maps/search/?api=1&query=Morov%C3%BD%20st%C4%BAp%20Rybn%C3%A9%20n%C3%A1mestie%2C%20Bratislava");
check("pátračova poznámka podľa zadania", scene.cinematicText === "Tento most visí na jedinom pylóne. Pozri sa naňho. Jeho tvar ti niečo pripomenie." && scene.opening?.eyebrow === "Pátračova poznámka" && scene.opening.continueLabel === "Pokračovať" && Boolean(scene.opening.seenFlagId));
check("úloha: otázka podľa zadania", pz?.question === "Pozri sa na pylón s UFO na vrchole. Ktoré písmeno abecedy pripomína jeho tvar?" && scene.investigation?.objective === pz.question);
check("nápovedy 1 a 2 podľa zadania, 3 nápovedy", pz.hints.length === 3 && pz.hints[0] === "Pozri sa na dve nohy pylónu: kde sa stretávajú?" && pz.hints[1] === "Je to prvé písmeno abecedy.");
check("zlá odpoveď: „Pozri sa na tvar pylónu ešte raz.“", pz.wrongText === "Pozri sa na tvar pylónu ešte raz.");
check("História miesta podľa zadania", scene.history?.title === "História miesta" && scene.history.fullText === "Most Slovenského národného povstania postavili v rokoch 1967 až 1972 a otvorili ho 26. augusta 1972. Je dlhý 430,8 metra a visí na jedinom pylóne vysokom 84,6 metra, ktorý stojí na dvoch šikmých nohách. V koryte Dunaja nestojí žiadna podpera. Navrhli ho architekti Jozef Lacko, Ladislav Kušnír a Ivan Slameň a statik Arpád Tesár. Do roku 2012 sa volal Nový most.");
check("dočasná karta už bez názvu Sadu Janka Kráľa (scéna 5 je hotová)", Boolean(ch2.upcoming?.title) && !/Sad Janka/.test(ch2.upcoming.title) && ch2.upcoming.backLabel === "Späť do menu" && !ch2.finale);
const sceneItems = (scene.events ?? []).flatMap(e => e.actions).filter(a => a.type === "addInventoryItem").map(a => a.item);
check("v scéne nie je predmet s číslicou (iba doska III), mini hra bez číslice", sceneItems.length === 1 && sceneItems.every(i => !i.secretCode && !i.minigame && !i.inspect) && !mg.codeItemId && E.getSceneCodeItem(scene) === null);
check("doska III: popis, výrez so siluetou mosta, bez symbolu na okraji", plate?.trigger === "keyUsed" && plate.item.title === "Tieňová doska III" && plate.item.view?.art === "shadowPlate" && plate.item.view.numeral === "III" && plate.item.view.cutout === "bridge" && !plate.item.view.rimSymbol && Boolean(plate.item.view.alt) && JSON.stringify(scene.itemNotices) === JSON.stringify([{ itemId: "tienova-doska-3", text: "Pribudlo do Inventára: Tieňová doska III" }]));
check("lanovka: bez kľúča a páky, odmena doska III, západka, ťuknutie na zrýchlenie a jedno tlačidlo pre čítačku", ritual?.kind === "cableCar" && !ritual.keyItemId && ritual.rewardItemId === "tienova-doska-3" && Boolean(ritual.doneFlagId) && ritual.latchLabel === "Otvoriť kapsulu" && ritual.accessibleLabel === "Otvoriť kapsulu" && Boolean(ritual.skipLabel) && /Ťuknutím na obrázok to zrýchliš\./.test(ritual.prompt) && !/páku|páka/.test([ritual.prompt, ritual.playingText, ritual.buttonLabel].join(" ")) && Boolean(ritual.prompt && ritual.playingText && ritual.latchText && ritual.openingText));
check("obrázok v Histórii: most (Gemini) s popisom pre čítačku", scene.solvedImage?.art === "bridge" && Boolean(scene.solvedImage.alt));

// mini hra: texty
check("mini hra „Napni laná“: úvod, text po vyriešení, preskočenie podľa zadania", mg?.title === "Napni laná" && spec?.type === "bridgeCables" && spec.intro === "Mostovka sa prehýba. Napni laná tak, aby ležala rovno." && spec.solvedText === "Most je vyvážený." && spec.skipText === "Pokračuješ rovno k histórii miesta, ale strhne sa 10 bodov." && spec.resetLabel === "Znova" && spec.continueLabel === "Pokračovať");
check("mini hra: nápovedy 1 a 2 podľa zadania", spec.hints[0] === "Každé lano nadvihne svoje miesto a trochu aj susedné." && spec.hints[1] === "Začni od lana najďalej od pylónu.");
check("mini hra: preskočenie s pokutou (nie freeSkip), pre čítačku bez pokuty", !spec.freeSkip && spec.accessibleFreeSkip === true);
check("kontrolky: text pri farbe („rovno“, „prehnuté“, „príliš napnuté“)", JSON.stringify(spec.stateLabels) === JSON.stringify({ level: "rovno", sag: "prehnuté", tight: "príliš napnuté" }));
check("laná: mená bez čísel, rôzne, od brehu k pylónu", spec.cableNames.length === spec.solution.length && new Set(spec.cableNames).size === spec.cableNames.length && spec.cableNames.every(n => !/\d/.test(n)) && /brehu/.test(spec.cableNames[0]) && /pylóne/.test(spec.cableNames[spec.cableNames.length - 1]));
const countWords = /\b(päť|pät|pať|five)\b|\bpiatich\b|\bpäti/iu;
const cableTexts = [spec.intro, ...spec.hints, spec.boardLabel, spec.solvedText, ...spec.cableNames, ...Object.values(spec.stateLabels), mg.title, mg.eyebrow, ritual.prompt, ritual.playingText, ritual.latchText, ritual.openingText, ritual.buttonLabel, ritual.latchLabel, ritual.accessibleLabel, scene.solvedImage.alt, plate.item.description, plate.item.view.alt];
check("počet lán nie je napísaný (texty bez čísel a bez slova „päť“)", !cableTexts.some(t => /\d/.test(t) || countWords.test(t)));
check("hra a čítačka nepíšu počet lán (slová o rovných úsekoch iba do štyroch)", !countWords.test(read("components/minigames/BridgeCablesGame.tsx")) && /"štyri úseky"\]/.test(read("components/minigames/BridgeCablesGame.tsx")));

// 2) odpoveď z dát (v teste sa nepíše)
const answers = pz.acceptedAnswers;
const plain = t => String(t).normalize("NFD").replace(/\p{M}/gu, "");
const ok = a => E.isPuzzleAnswerCorrect(a, answers);
check("odpovede v dátach (6 tvarov podľa Miloša, nie zástupný text)", answers.length === 6 && !/ODPOVED|DOPLNI/i.test(answers.join(" ")));
check("prijme každý tvar, veľké aj malé písmená, bez diakritiky, s medzerami", answers.every(a => ok(a) && ok(a.toUpperCase()) && ok(a.toLowerCase()) && ok(plain(a)) && ok(` ${a} `)));
const letter = answers.find(a => /^\p{Lu}$/u.test(a));
const others = "BCDEFGHIJKLMNOPRSTUVXYZ".split("").filter(l => l !== letter);
check("neprijme iné písmená, slová ani prázdnu odpoveď", Boolean(letter) && !others.some(l => ok(l) || ok(l.toLowerCase())) && !["", "pylón", "ufo", "most", "veža", "písmeno"].some(ok));
check("úloha bez odpúšťania preklepov (jedno písmeno)", !pz.allowTypos);
check("3. nápoveda prezradí odpoveď", pz.hints[2].startsWith(`Odpoveď: ${letter} (`));

// 3) odpoveď nie je pred vyriešením nikde (písmeno samostatne veľkým, ani tvary slovom)
const wordForms = [...new Set(answers.map(a => plain(a).toLowerCase().replace(/[^a-z ]/g, "")).filter(a => a.length > 1))];
const letterRe = new RegExp(`(?<!\\p{L})${letter}(?!\\p{L})`, "u");
const leaks = t => letterRe.test(String(t)) || wordForms.some(w => new RegExp(`(?<![a-z])${w}(?![a-z])`).test(plain(t).toLowerCase().replace(/-/g, "")));
check("kontrola úniku pozná všetky tvary odpovede", answers.every(a => leaks(a.toUpperCase()) || leaks(a)) && wordForms.length >= 2);
const beforeSolve = [scene.location, scene.title, scene.cinematicText, ...Object.values(scene.arrival).filter(v => typeof v === "string"), scene.opening.eyebrow, scene.opening.continueLabel, pz.question, pz.hints[0], pz.hints[1], pz.wrongText, pz.id, scene.investigation.objective, scene3.history.fullText,...Object.values(scene3.arrival).filter(v => typeof v === "string")];
const leaked = beforeSolve.filter(leaks);
check("odpoveď nie je v textoch pred vyriešením (karta, poznámka, úloha, nápovedy 1–2, scéna 3)", leaked.length === 0, leaked.join(" | ").slice(0, 80));
check("ani v mini hre, lanovke, doske a na dočasnej karte (mimo 3. nápovedy úlohy)", !cableTexts.some(leaks) && !leaks(ch2.upcoming.title) && !leaks(scene.history.fullText));
const srcBridge = read("components/chapter-two/BridgeArt.tsx") + read("components/minigames/BridgeCablesGame.tsx") + read("components/screens/SceneArrivalScreen.tsx");
check("kresby mosta a karta miesta bez odpovede", !/["'`>]\s*(A|áčko|A-čko)\s*["'`<]/.test(srcBridge) && !/písmeno/i.test(srcBridge));
check("obrázok mosta iba po vyriešení úlohy: iba v Histórii a vo vyriešenej mini hre", !/BridgeArt|most-snp/.test(read("components/game/PuzzleFlow.tsx") + read("components/screens/PuzzleScreen.tsx") + read("components/screens/SceneArrivalScreen.tsx") + read("components/screens/SceneOpeningScreen.tsx")) && /if \(stage === "solved"\) \{[\s\S]{0,400}<BridgeArt/.test(read("components/minigames/BridgeCablesGame.tsx")) && /scene\.solvedImage\?\.art === "bridge"/.test(read("components/screens/HistoryScreen.tsx")));

// 4) mini hra: herné jadro – vždy riešiteľná, bez slepej uličky
const K = spec.tensionSteps, N = spec.cableNames.length;
const st0 = E.createBridgeCablesState(spec);
check("začiatok: laná povolené, mostovka prehnutá, platný stav", st0.every(v => v === 0) && !E.isBridgeCablesSolved(spec, st0) && E.getBridgeDeck(spec, st0).every(o => o < 0) && E.isValidBridgeCablesState(st0, spec));
const tapAll = (values, taps) => taps.reduce((v, count, index) => { for (let i = 0; i < count; i++) v = E.tightenBridgeCable(spec, v, index); return v; }, values);
const solvedState = tapAll(st0, spec.solution);
const tapsTotal = spec.solution.reduce((a, b) => a + b, 0);
check("riešenie z dát vyrovná most, 6 až 8 ťuknutí od začiatku", E.isBridgeCablesSolved(spec, solvedState) && tapsTotal >= 6 && tapsTotal <= 8, String(tapsTotal));
const fromPylon = [...spec.solution.keys()].reverse().reduce((v, i) => tapAll(v, spec.solution.map((c, j) => (j === i ? c : 0))), st0);
check("poradie ťuknutí nevplýva na výsledok (od pylónu aj od brehu)", E.isBridgeCablesSolved(spec, fromPylon));
// Všetky stavy (K^N) a prechody ťuknutím: z každého dosiahnuteľného stavu vedie cesta k riešeniu bez „Znova“.
const key = v => v.join(",");
const all = [];
for (let n = 0; n < K ** N; n++) all.push(Array.from({ length: N }, (_, i) => Math.floor(n / K ** i) % K));
const reach = new Set([key(st0)]);
const queue = [st0];
while (queue.length) { const v = queue.shift(); for (let i = 0; i < N; i++) { const w = E.tightenBridgeCable(spec, v, i); if (!reach.has(key(w))) { reach.add(key(w)); queue.push(w); } } }
const solvedKeys = all.filter(v => E.isBridgeCablesSolved(spec, v)).map(key);
check("riešenie je jediné (jeden stav lán s rovnou mostovkou)", solvedKeys.length === 1 && solvedKeys[0] === key(solvedState));
let dead = 0, maxTaps = 0;
for (const k of reach) {
  const v = k.split(",").map(Number);
  // BFS k riešeniu iba ťuknutím (bez „Znova“)
  const seen = new Set([k]); let frontier = [v]; let steps = 0; let found = E.isBridgeCablesSolved(spec, v);
  while (!found && frontier.length && steps < K * N) { steps++; const next = []; for (const u of frontier) for (let i = 0; i < N; i++) { const w = E.tightenBridgeCable(spec, u, i); const wk = key(w); if (seen.has(wk)) continue; seen.add(wk); if (E.isBridgeCablesSolved(spec, w)) found = true; next.push(w); } frontier = next; }
  if (!found) dead++;
  const direct = E.getBridgeTapsToSolve(spec, v);
  if (!E.isBridgeCablesSolved(spec, tapAll(v, direct))) dead++;
  maxTaps = Math.max(maxTaps, direct.reduce((a, b) => a + b, 0));
}
check(`žiadna slepá ulička: zo všetkých ${reach.size} dosiahnuteľných stavov vedie cesta k riešeniu iba ťuknutím`, dead === 0 && reach.size === K ** N, `${dead} zlých, najviac ${maxTaps} ťuknutí`);
const tightState = all.find(v => E.getBridgeDeck(spec, v).some(o => o > 0) && reach.has(key(v)));
check("priveľmi napnutý úsek sa dá dosiahnuť a stav úseku je „tight“; aj z neho vedie cesta bez „Znova“", Boolean(tightState) && E.getBridgeDeck(spec, tightState).map(E.getBridgeSegmentState).includes("tight") && E.isBridgeCablesSolved(spec, tapAll(tightState, E.getBridgeTapsToSolve(spec, tightState))));
check("napnutie je cyklické: po poslednom stupni sa lano povolí", E.tightenBridgeCable(spec, [K - 1, 0, 0, 0, 0].slice(0, N), 0)[0] === 0 && tapAll(st0, [K, 0, 0, 0, 0].slice(0, N)).join() === st0.join());
check("úsek: rovno / prehnuté / príliš napnuté podľa odchýlky", E.getBridgeSegmentState(0) === "level" && E.getBridgeSegmentState(-2) === "sag" && E.getBridgeSegmentState(1) === "tight");
check("poškodený uložený stav sa nepoužije", !E.isValidBridgeCablesState([1, 2], spec) && !E.isValidBridgeCablesState(st0.map(() => K), spec) && !E.isValidBridgeCablesState(st0.map(() => 0.5), spec) && !E.isValidBridgeCablesState(null, spec) && E.isValidBridgeCablesState(solvedState, spec));
check("nápoveda 2: lano najďalej od pylónu je prvé v zozname (pri brehu)", spec.cableNames[0] === "Lano pri brehu");
const timesWord = { raz: 1, dvakrát: 2, trikrát: 3 };
const hint3 = spec.hints[2].toLowerCase();
const fromHint = spec.cableNames.map(n => { const m = hint3.match(new RegExp(`na ${n.toLowerCase()} (raz|dvakrát|trikrát)`)); return m ? timesWord[m[1]] : 0; });
check("nápoveda 3: poradie ťuknutí podľa mien lán zodpovedá riešeniu (po „Znova“)", JSON.stringify(fromHint) === JSON.stringify(spec.solution) && hint3.includes("znova"), JSON.stringify(fromHint));

// 5) priebeh (herné jadro): scény 1 až 3, potom most
let s = { ...E.createNewGameState(), currentChapterIndex: 1, screen: "intro" };
s = E.arriveAtFirstScene(ch2, s);
s = { ...s, flags: { ...s.flags, [scene1.opening.seenFlagId]: true } };
s = E.continueAfterHistory(E.completeSceneMiniGame(E.solvePuzzle(s, scene1, ch2.quests), scene1), ch2);
s = { ...s, flags: { ...s.flags, [scene2.arrival.seenFlagId]: true, [scene2.opening.seenFlagId]: true } };
s = E.insertSceneKey(E.completeSceneMiniGame(E.solvePuzzle(s, scene2, ch2.quests), scene2, { skipped: false }, ch2.quests), scene2, ch2.quests);
s = E.continueAfterHistory(s, ch2);
s = { ...s, flags: { ...s.flags, [scene3.arrival.seenFlagId]: true } };
s = E.completeQuietStop(E.readQuietHistory(E.enterQuietStop(s, scene3), scene3), scene3);
const after3 = s;
const at4 = E.continueAfterHistory(after3, ch2);
const owns = (st, id) => st.inventory.filter(i => i.id === id).length;
check("po scéne 3: scéna 4 (karta miesta), body 200, doska III ešte nie", at4.screen === "puzzle" && at4.currentSceneIndex === 3 && at4.score === 200 && !at4.flags[scene.arrival.seenFlagId] && !owns(at4, "tienova-doska-3"));
check("F5 na karte miesta: ostane", E.repairGameProgress(game, at4) === at4 && E.migrateUpcomingSaveToNextScene(at4, ch2) === at4);
const oldUpcoming = { ...after3, screen: "finish" };
const moved = E.migrateUpcomingSaveToNextScene(oldUpcoming, ch2);
check("staré uloženie na dočasnej karte po scéne 3: presun na kartu mosta, body ostanú", moved.screen === "puzzle" && moved.currentSceneIndex === 3 && moved.score === oldUpcoming.score && !moved.flags[scene.arrival.seenFlagId]);
const arrived = { ...at4, flags: { ...at4.flags, [scene.arrival.seenFlagId]: true, [scene.opening.seenFlagId]: true } };
const solved = E.solvePuzzle(arrived, scene, ch2.quests);
check("vyriešené bez nápovedí: +100 bodov, mini hra (História až po nej)", solved.score === 300 && solved.screen === "history" && !E.isSceneMiniGameDone(solved, scene) && !owns(solved, "tienova-doska-3"));
const h3 = E.revealHint(E.revealHint(E.revealHint(arrived, scene), scene), scene);
check("3 nápovedy (−5, −5, −10): +80 bodov", E.solvePuzzle(h3, scene, ch2.quests).score === 280 && JSON.stringify([1, 2, 3].map(n => E.solvePuzzle(Array.from({ length: n }).reduce(st => E.revealHint(st, scene), arrived), scene, ch2.quests).score - 200)) === JSON.stringify([95, 90, 80]));
check("F5 v mini hre: ostane", E.repairGameProgress(game, solved) === solved && E.migrateUpcomingSaveToNextScene(solved, ch2) === solved);
const won = E.completeSceneMiniGame(solved, scene, { skipped: false }, ch2.quests);
check("vyriešená mini hra: body bez zmeny, bez predmetu, lanovka čaká", won.score === 300 && won.inventory.length === solved.inventory.length && E.isKeyRitualPending(won, scene));
const skipped = E.completeSceneMiniGame(solved, scene, { skipped: true }, ch2.quests);
check("preskočená: −10 bodov", skipped.score === 290 && E.isSceneMiniGameDone(skipped, scene) && E.isKeyRitualPending(skipped, scene));
const free = E.completeSceneMiniGame(solved, scene, { skipped: true, free: true }, ch2.quests);
check("preskočená čítačkou: bez pokuty", free.score === 300);
check("druhé dokončenie nič nezdvojí", E.completeSceneMiniGame(won, scene, { skipped: true }, ch2.quests) === won);
check("scéna 1 (freeSkip): preskočenie stále bez pokuty", (() => { const a = E.solvePuzzle({ ...E.createNewGameState(), currentChapterIndex: 1, currentSceneIndex: 0, screen: "puzzle" }, scene1, ch2.quests); return E.completeSceneMiniGame(a, scene1, { skipped: true }).score === a.score; })());
check("lanovka: pred koncom mini hry nič", E.insertSceneKey(solved, scene, ch2.quests) === solved);
check("lanovka: F5 pred dorazením kabínky ostane (doska ešte nie)", E.repairGameProgress(game, won) === won && E.migrateKeyRitualSave(won, ch2, ch2.quests) === won);
const cable = E.insertSceneKey(won, scene, ch2.quests);
check("lanovka: doska III raz, body bez zmeny, príznak", owns(cable, "tienova-doska-3") === 1 && cable.score === won.score && cable.flags[ritual.doneFlagId] === true && E.isKeyRitualDone(cable, scene));
check("lanovka: druhé spustenie ani F5 nič nezdvojí", E.insertSceneKey(cable, scene, ch2.quests) === cable && E.repairGameProgress(game, cable) === cable && E.migrateKeyRitualSave(cable, ch2, ch2.quests) === cable);
check("lanovka aj po preskočení mini hry: doska III raz", owns(E.insertSceneKey(skipped, scene, ch2.quests), "tienova-doska-3") === 1);
const end = E.continueAfterHistory(cable, ch2);
check("„Pokračovať“: karta scény 5 (Sad Janka Kráľa), body ostanú", end.screen === "puzzle" && end.currentSceneIndex === 4 && end.score === cable.score && !end.flags[ch2.scenes[4].arrival.seenFlagId]);
check("F5 na karte scény 5: ostane", E.repairGameProgress(game, end) === end && E.migrateUpcomingSaveToNextScene(end, ch2) === end);
const oldAfter4 = { ...cable, screen: "finish" };
const moved4 = E.migrateUpcomingSaveToNextScene(oldAfter4, ch2);
check("staré uloženie na dočasnej karte po scéne 4: presun na kartu Sadu Janka Kráľa, body ostanú", moved4.screen === "puzzle" && moved4.currentSceneIndex === 4 && moved4.score === cable.score);
check("dosky I až III v Inventári, minca ostáva", ["tienova-doska-1", "tienova-doska-2", "tienova-doska-3", "minca-z-fontany"].every(id => owns(end, id) === 1));

// 6) dosky I a II bez zmeny (odtlačky kresby pred pridaním mosta), doska III so siluetou
const req = createRequire(ROOT + "package.json");
const ts = req("typescript"), React = req("react"), { renderToStaticMarkup } = req("react-dom/server");
// Kresba dosky načíta aj susedné moduly (silueta veže pre dosku IV, 28. 12. 2026).
const loadTs = file => { const out = ts.transpileModule(read(file), { compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText; const m = { exports: {} }; new Function("require", "module", "exports", out)(n => (n.startsWith("./") ? loadTs("components/items/" + n.slice(2) + ".ts").exports : req(n)), m, m.exports); return m; };
const plateMod = loadTs("components/items/ShadowPlateArt.tsx");
const render = props => renderToStaticMarkup(React.createElement(plateMod.exports.ShadowPlateArt, props));
const fp = props => createHash("sha256").update(render(props)).digest("hex").slice(0, 16);
check("doska I bez zmeny (veľká aj malá kresba)", fp({ numeral: "I" }) === "897e5f3b08d4ec39" && fp({ numeral: "I", isThumb: true }) === "23d83bb6718328fe");
check("doska II bez zmeny (fontána a ryba, veľká aj malá)", fp({ numeral: "II", cutout: "fountain", rimSymbol: "fish" }) === "bfcfc49fc55aff6f" && fp({ numeral: "II", cutout: "fountain", rimSymbol: "fish", isThumb: true }) === "db79dc5a81cf430f");
const plate3 = render({ numeral: "III", cutout: "bridge" });
check("doska III: silueta mosta vo výreze (bez textu okrem rímskeho čísla)", plate3.includes('data-plate-cutout-art="bridge"') && !plate3.includes('data-plate-cutout-art="fountain"') && (plate3.match(/<text/g) ?? []).length === 2);
check("kresba dosky: iba pridaná silueta mosta (typ výrezu a jedna skupina)", /cutout\?: "fountain" \| "bridge"( \| "tower")?;/.test(read("components/items/ShadowPlateArt.tsx")) && (read("components/items/ShadowPlateArt.tsx").match(/cutout === "bridge"/g) ?? []).length === 1);

// 7) obrázok mosta (Gemini)
const sharp = req("sharp");
const img = "public/images/chapter-two/most-snp.webp";
const meta = existsSync(ROOT + img) ? await sharp(ROOT + img).metadata() : {};
check("obrázok mosta: webp 1000 × 1251, do 300 kB, bez skrytých údajov (EXIF, XMP)", meta.format === "webp" && meta.width === 1000 && meta.height === 1251 && statSync(ROOT + img).size < 300_000 && !meta.exif && !meta.xmp && !/c2pa/i.test(readFileSync(ROOT + img).toString("latin1")), `${meta.width}×${meta.height}, ${existsSync(ROOT + img) ? statSync(ROOT + img).size : 0} B`);
check("licencia: Gemini, licencia neoverená", /most-snp\.webp[^\n]*Gemini[^\n]*licencia neoverená/i.test(read("docs/MEDIA-LICENCIE.md")));
const bridge = read("components/chapter-two/BridgeArt.tsx"), css = read("app/globals.css");
check("kresba mosta: bez filtrov (Safari), stmavenie obdĺžnikom, svetlá s radiálnym prechodom", !/<filter|filter=|filter:/.test(bridge) && bridge.includes("data-bridge-shade") && bridge.includes("<radialGradient") && /BRIDGE_IMAGE_SRC = "\/images\/chapter-two\/most-snp\.webp"/.test(bridge));
check("rozsvietenie: konečné stavy v CSS bez prechodu (postup robí BridgeArt), pri vypnutých animáciách bez plynulého priblíženia a žiarenia", /\.bridge-art \.bridge-shade \{\s*fill: #04060b;\s*opacity: 0\.62;\s*\}/.test(css) && /\.bridge-art\.is-lit \.bridge-lights \{\s*opacity: 1;/.test(css) && !/bridge-led/.test(css) && /prefers-reduced-motion: reduce\) \{\s*\.bridge-stage \{\s*transition: none !important;\s*\}\s*\.bridge-glow \{\s*animation: none;/.test(css));
check("rozsvecovanie: tmavý záber asi 1,5 s, lampy od nás k pylónu, potom laná a UFO, kabínka sa objaví s UFO", /const DARK_MS = 1500;/.test(bridge) && /delay: DARK_MS \+ index \* LAMP_STEP_MS/.test(bridge) && /cableLightsRef\.current\?\.animate\(fadeInFrames\(CABLES_AT/.test(bridge) && /ufoRef\.current\?\.animate\(fadeInFrames\(UFO_AT/.test(bridge) && /moverRef\.current\?\.animate\(fadeInFrames\(UFO_AT/.test(bridge) && /useLayoutEffect\(\(\) => \{\s*if \(phase !== "show" \|\| prefersReducedMotion\(\)\)/.test(bridge));
check("blikanie lámp: nanajvýš tri záblesky za sekundu, iba lampy (malé plochy)", (() => { const m = bridge.match(/const LAMP_FLICKER: Keyframe\[\] = \[([\s\S]*?)\];/); const ms = Number(bridge.match(/const LAMP_FLICKER_MS = (\d+);/)?.[1]); if (!m || !ms) return false; const frames = [...m[1].matchAll(/opacity: ([\d.]+), offset: ([\d.]+)/g)].map(f => ({ o: Number(f[1]), t: Number(f[2]) * ms })); const peaks = frames.filter((f, i) => f.o === 1 && (i === 0 || frames[i - 1].o < 1)).map(f => f.t); return peaks.every((t, i) => peaks.filter(u => u >= t && u < t + 1000).length <= 3) && peaks.length <= 3; })() && /lamp\?\.animate\(LAMP_FLICKER/.test(bridge) && (bridge.match(/LAMP_FLICKER\b/g) ?? []).length === 2);
check("UFO: jeden súvislý takmer biely pás po oknách obruče (podľa vzoru), okolo 2 až 3 veľmi jemné vrstvy žiary (aj na spodok disku), bez farieb, bodiek a druhej čiary", (() => { const ufo = bridge.match(/<g ref=\{ufoRef\} data-bridge-ufo-led fill="none" strokeLinejoin="round">([\s\S]*?)<\/g>/)?.[1] ?? ""; const band = ufo.match(/<path data-bridge-ufo-band[^>]*\/>/g) ?? []; const glows = ufo.match(/<(?:ellipse|path)\s+data-bridge-ufo-glow[\s\S]*?\/>/g) ?? []; const glowOpacities = glows.map(g => Number(g.match(/strokeOpacity="([\d.]+)"/)?.[1] ?? 0)); return band.length === 1 && /d=\{UFO_BAND\} fill="#fff6e8" fillOpacity="0\.9"/.test(band[0]) && glows.length >= 2 && glows.length <= 3 && glowOpacities.every(o => o <= 0.15) && glows.some(g => /url\(#\$\{id\}-ufo-spill\)/.test(g)) && !/<circle|<line/.test(ufo); })() && /const UFO_BAND = "M[\d. ]+Q[\d. ]+L[\d. ]+Q[\d. ]+Z";/.test(bridge) && !/bridge-led|UFO_LIP|animation:/.test(bridge) && /<stop offset="0" stopColor="#fff4e2" stopOpacity="0\.1\d?" \/>/.test(bridge));
check("laná bez svetla (žiadne bodky na lanách), žltý pás pozdĺž hrany mostovky ostáva", !/pointsAlong|CABLES\b/.test(bridge) && /<g ref=\{cableLightsRef\} data-bridge-cable-lights>\s*<line/.test(bridge) && !/<circle[^>]*fill="#fff1c4"/.test(bridge.replace(/function CabinBody[\s\S]*?\n\}\n/, "")));
check("kabínka: Milošove kresby (zatvorená a otvorená), kolesá otočené podľa lana okolo (160, 70), plynulá výmena kresieb, doska v obdĺžniku „doska-miesto“ (nevysúva sa)", bridge.includes('from "./cabinArt"') && /transform=\{\`rotate\(\$\{CABLE_ANGLE\.toFixed\(2\)\} \$\{WHEEL_PIVOT\.x\} \$\{WHEEL_PIVOT\.y\}\)\`\}/.test(bridge) && /const WHEEL_PIVOT = \{ x: 160, y: 70 \};/.test(bridge) && /const PLATE_SLOT = \{ x: 108, y: 236, width: 104, height: 128 \};/.test(bridge) && /transition-opacity duration-\[400ms\] motion-reduce:transition-none/.test(bridge) && !/CabinBody|CableCarriage|#8b1d1d|rotateY|translateY|data-bridge-door/.test(bridge) && /data-bridge-cabin=\{isOpen \? "open" : "closed"\}/.test(bridge));
check("kresby kabínky: modul cabinArt.ts = zdrojové súbory bez zalomení a skrytých dát, id s predponou cabin-, bez filtrov, textu a obrázkov", (() => { const mod = read("components/chapter-two/cabinArt.ts"); const val = name => JSON.parse(mod.match(new RegExp("export const " + name + " =\\s*(\"(?:[^\"\\\\]|\\\\.)*\");"))?.[1] ?? '""'); const strip = f => read(f).replace(/<metadata>[\s\S]*?<\/metadata>/, "").replace(/\r?\n/g, ""); const prefix = x => x.replace(/id="([^"]+)"/g, 'id="cabin-$1"').replace(/url\(#([^)]+)\)/g, "url(#cabin-$1)"); const c = strip("docs/nahlady/kabinka-zatvorena.svg"), o = strip("docs/nahlady/kabinka-otvorena.svg"); const rest = x => x.slice(x.indexOf('<rect x="146"'), x.lastIndexOf("</svg>")); const all = ["CABIN_DEFS", "CABIN_WHEELS", "CABIN_CLOSED", "CABIN_OPEN"].map(val).join(""); return val("CABIN_DEFS") === prefix(c.match(/<defs>([\s\S]*?)<\/defs>/)[1]) && val("CABIN_WHEELS") === prefix(c.match(/<g id="kolesa">([\s\S]*?)<\/g><rect x="146"/)[1]) && val("CABIN_CLOSED") === prefix(rest(c)) && val("CABIN_OPEN") === prefix(rest(o)) && val("CABIN_CLOSED").includes('id="cabin-zapadka"') && val("CABIN_OPEN").includes('id="cabin-doska-miesto" x="108" y="236" width="104" height="128"') && !/c2pa|metadata|filter|<text|<image|font/i.test(all) && !/id="(?!cabin-)/.test(all); })());
check("MEDIA-LICENCIE: kresby kabínky (Claude podľa značky C2PA, dodal Miloš)", /kabinka-zatvorena\.svg[^\n]*Claude/.test(read("docs/MEDIA-LICENCIE.md")));
check("lanovka: pohyb iba transform a priehľadnosť (Web Animations), pri vypnutých animáciách bez pohybu", /moverRef\.current\?\.animate/.test(bridge) && /plateRef\.current\?\.animate/.test(bridge) && /if \(prefersReducedMotion\(\)\) \{\s*return;\s*\}/.test(bridge) && /if \(phase !== "opening" \|\| prefersReducedMotion\(\)\)/.test(bridge));
check("lanovka: bez páky; západka a zrýchlenie iba na ťuknutie (skryté pre čítačku), jedno tlačidlo pre čítačku a klávesnicu", !/data-bridge-lever/.test(bridge) && /data-bridge-latch-button[\s\S]{0,120}aria-hidden="true"\s*tabIndex=\{-1\}/.test(bridge) && /data-bridge-skip[\s\S]{0,80}onClick=\{cableCar\.onSkip\}\s*aria-hidden="true"\s*tabIndex=\{-1\}/.test(bridge) && /className="absolute inset-0 h-full w-full cursor-pointer/.test(bridge) && /data-cable-car-accessible[\s\S]{0,80}onClick=\{runCableCarAtOnce\}[\s\S]{0,80}className="sr-only focus:not-sr-only/.test(read("components/screens/HistoryScreen.tsx")));

// 8) obrazovky a rám
const history = read("components/screens/HistoryScreen.tsx"), frame = read("components/minigames/MiniGame.tsx"), cablesUi = read("components/minigames/BridgeCablesGame.tsx"), arrivalScreen = read("components/screens/SceneArrivalScreen.tsx"), sm = read("lib/soundManager.ts");
check("História lanovky: rozsvecovanie → kabínka sa sama spúšťa → západka → otvorenie; pri vypnutých animáciách a po F5 počas predstavenia rovno pri západke", /\["playing", CABLE_CAR_SHOW_MS\]/.test(history) && /\["latch", CABLE_CAR_DESCEND_MS\]/.test(history) && /\["open", CABLE_CAR_OPEN_MS\]/.test(history) && /setRitualPhase\(prefersReducedMotion\(\) \? "open" : "opening"\)/.test(history) && /return prefersReducedMotion\(\) \? "latch" : "show";/.test(history) && /if \(isCableCar && hasSeenShow\(cableCarShow\)\) \{\s*return "latch";/.test(history) && /if \(ritualPhase === "open"\) \{\s*clearShowSeen\(cableCarShow\);\s*\} else \{\s*markShowSeen\(cableCarShow\);/.test(history) && /const DESCEND = \{ delay: 200, duration: 3000 \};/.test(bridge) && /CABLE_CAR_DESCEND_MS = DESCEND\.delay \+ DESCEND\.duration;/.test(bridge) && /CABLE_CAR_OPEN_MS = PLATE_ZOOM_MS \+ 200;/.test(bridge));
check("História lanovky: doska sa zapíše pri dorazení kabínky (raz), ťuknutie počas predstavenia skočí k západke", /const isRewardMoment =\s*\(isCableCar && ritualPhase === "latch"\) \|\| \(isSeal && ritualPhase === "open"\)( \|\| (isBeam|isEarlyReward))?;\s*if \(isRewardMoment && !keyUsedRef\.current\) \{\s*keyUsedRef\.current = true;\s*onUseKey\?\.\(\);/.test(history) && /if \(ritualPhase === "show" \|\| ritualPhase === "playing"\) \{\s*setRitualPhase\((isSeal|isAutoShow) \? "open" : "latch"\);/.test(history) && /onSkip: skipCableCarShow/.test(history));
check("pamäť predstavení v karte (sessionStorage), chyba úložiska hru nezastaví", /export function hasSeenShow/.test(read("lib/seenShows.ts")) && /export function markShowSeen/.test(read("lib/seenShows.ts")) && /window\.sessionStorage\.setItem\(SEEN_SHOWS_KEY/.test(read("lib/seenShows.ts")) && !/localStorage/.test(read("lib/seenShows.ts")));
check("značka predstavenia platí iba po F5 a iba od predošlej stránky (bežný prechod scénou ide vždy od začiatku); starý tvar sa nepoužije", (() => { const s = read("lib/seenShows.ts"); return /const PAGE_ID = /.test(s) && /return marker !== undefined && marker !== PAGE_ID && isPageReload\(\);/.test(s) && /entry\?\.type === "reload"/.test(s) && /Array\.isArray\(value\)\) \{\s*return \{\};/.test(s); })());
check("?ladenie=1: riadok pri lanovke (vypnuté animácie, značka, F5, krok)", /get\("ladenie"\) === "1"/.test(history) && /data-cable-car-debug/.test(history) && /prefers-reduced-motion: \{prefersReducedMotion\(\) \? "áno" : "nie"\}/.test(history) && /hasShowMarker\(cableCarShow\)/.test(history) && /krok: \{ritualPhase\}/.test(history));
check("pamäť predstavenia sa zmaže po otvorení kabínky (ďalší prechod scénou ukáže celé predstavenie)", /export function clearShowSeen/.test(read("lib/seenShows.ts")) && /clearShowSeen\(cableCarShow\)/.test(history));
check("prvých 1,5 s predstavenia sa ťuknutia a klávesy nerátajú (preskočenie aj tlačidlo pre čítačku)", /export const CABLE_CAR_INPUT_GUARD_MS = 1500;/.test(bridge) && /isShowGuardedRef\.current = true;\s*const timer = window\.setTimeout\(\(\) => \{\s*isShowGuardedRef\.current = false;\s*\}, CABLE_CAR_INPUT_GUARD_MS\);/.test(history) && /return \(ritualPhase === "show" \|\| ritualPhase === "playing"\) && isShowGuardedRef\.current;/.test(history) && /function skipCableCarShow\(\) \{\s*if \(isShowGuarded\(\)\) \{\s*return;/.test(history) && /if \(ritualPhase === "open" \|\| isShowGuarded\(\)\) \{\s*return;/.test(history));
check("mini hra po vyriešení: „Most je vyvážený.“ krátko, potom sama pokračuje (bez tlačidla)", /export const BRIDGE_SOLVED_PAUSE_MS = 1800;/.test(cablesUi) && /if \(stage !== "solved"\) \{\s*return;\s*\}\s*const timer = window\.setTimeout\(\(\) => onSolvedRef\.current\(\), BRIDGE_SOLVED_PAUSE_MS\);/.test(cablesUi) && !/Pokračovať/.test(cablesUi.slice(cablesUi.indexOf('if (stage === "solved") {'))));
check("lanovka: obraz sa pri spúšťaní pomaly priblíži a sleduje kabínku, po otvorení plynulo priblíži na dosku", /const DESCEND_SAMPLES = \d+;/.test(bridge) && /focusOn\(cabinCenter\(pulleyAt\(f\)\), 1 \+ \(ZOOM - 1\) \* f\)/.test(bridge) && /const PLATE_ZOOM = \d+;/.test(bridge) && /isOpen\s*\? focusOn\(cabinCenter\(PULLEY_END\), PLATE_ZOOM\)/.test(bridge) && /transition: isOpen \? `transform \$\{PLATE_ZOOM_MS\}ms ease-in-out`/.test(bridge));
check("mini hra po vyriešení: obrázok mosta ešte bez svetiel",/<BridgeArt\s*lit=\{false\}/.test(read("components/minigames/BridgeCablesGame.tsx")));
check("História: text Histórie, karta dosky a „Pokračovať“ až po lanovke", /const showRest = !keyRitual \|\| ritualPhase === "open";/.test(history));
check("rám: nový typ hry (stav, uloženie, po vyriešení iba „Pokračovať“) a veta pri preskočení z dát", frame.includes("<BridgeCablesGame") && /isValidBridgeCablesState\(saved, spec\) \? saved : createBridgeCablesState\(spec\)/.test(frame) && /spec\.type === "bridgeCables" && isBridgeCablesSolved\(spec, values\)/.test(frame) && /spec\.type === "stageLights" \|\| spec\.type === "bridgeCables" \|\| spec\.type === "starMap"( \|\| spec\.type === "tracery")?( \|\| spec\.type === "nonogram")?\s*\? spec\.skipText/.test(frame));
check("hra: kontrolka so značkou a textom, laná ako tlačidlá aspoň 48 px s menom pre čítačku", /const MARK: Record<BridgeSegmentState, string> = \{ level: "✓", sag: "▼", tight: "▲" \};/.test(cablesUi) && /aria-label=\{`\$\{name\}, úsek \$\{stateLabel\(state\)\}`\}/.test(cablesUi) && /min-h-\[48px\]/.test(cablesUi) && cablesUi.includes("data-bridge-cable-label"));
check("hra: šípky medzi lanami, Enter a medzerník (tlačidlá), „Znova“, ohlásenie pre čítačku", /ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1/.test(cablesUi) && /onClick=\{reset\}/.test(cablesUi) && /aria-live="polite"/.test(cablesUi) && /Rovno: \$\{levelCountWords\(levelCount\)\}/.test(cablesUi));
check("hra: 3 zvuky (napnutie, vyrovnaný úsek, vyvážený most)", /soundManager\.play\("bridge-solved"\)/.test(cablesUi) && /"bridge-deck-level" : "bridge-cable-tighten"/.test(cablesUi));
check("zvuky: 5 pripravených miest (ready: false), lanovka uvoľnenie a spúšťanie", ["bridge-cable-tighten", "bridge-deck-level", "bridge-solved", "cable-car-lever", "cable-car-descend"].every(id => new RegExp(`"${id}": \\{[^}]*ready: false`).test(sm)) && /soundManager\.play\("cable-car-lever"\)/.test(bridge) && /soundManager\.play\("cable-car-descend"\)/.test(bridge));
check("karta miesta: veta o bezpečnosti v samostatnom riadku, iba ak ju karta má", /\{arrival\.safetyNote && \(/.test(arrivalScreen) && arrivalScreen.includes("data-arrival-safety"));

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
