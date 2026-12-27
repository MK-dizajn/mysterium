// Test kroku 4 (23. 12. 2026): kapitola II, scéna 3 „Rybné námestie“ – tichá zastávka.
// Karta miesta s „Otvoriť v mapách“ (iba podľa názvu) → pátračova poznámka → História miesta
// → tichý okamih → symbol „prázdny rám“ do Zápisníka → (od 24. 12. 2026) karta miesta scény 4 „Most SNP“.
// Bez úlohy, nápovedí, mini hry, bodov, pokuty, predmetov, zvukov a vibrácií. F5 vráti na tú istú obrazovku.
import { readFileSync, existsSync } from "node:fs";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => (existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "");

const E = await import("./engine/index.ts");
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const ch2 = game.chapters[1];
const [scene1, scene2, scene] = ch2.scenes;
const q = scene?.quietStop;

// 1) dáta a schválené texty
check("scéna 3 „Rybné námestie“ po fontáne, bez bodu na mape, bez hlasu", ch2.scenes.length >= 3 && scene.id === "rybne-namestie" && scene.title === "Rybné námestie" && scene.location === "Rybné námestie" && scene.mapPoint === null && scene.voiceLine === "" && !scene.voiceLineAudioSrc && !scene.cinematicAudioSrc && !scene.guardianVideo);
check("karta miesta: „Ďalšie miesto“, „Rybné námestie“, „Pár minút pešo od fontány.“, „Som pri pamätníku“", scene.arrival?.cardTitle === "Ďalšie miesto" && scene.arrival.name === "Rybné námestie" && scene.arrival.note === "Pár minút pešo od fontány." && scene.arrival.arriveLabel === "Som pri pamätníku" && Boolean(scene.arrival.seenFlagId) && !("address" in scene.arrival) && !scene.route);
check("„Otvoriť v mapách“ iba podľa názvu „Rybné námestie, Bratislava“ (bez presného bodu)", scene.arrival.mapsLabel === "Otvoriť v mapách" && scene.arrival.mapsQuery === "Rybné námestie, Bratislava" && E.getMapsSearchUrl(scene.arrival.mapsQuery) === "https://www.google.com/maps/search/?api=1&query=Rybn%C3%A9%20n%C3%A1mestie%2C%20Bratislava" && !/\d+\.\d+/.test(scene.arrival.mapsQuery));
check("pátračova poznámka podľa zadania", scene.cinematicText === "Niektoré miesta sa nepýtajú. Pýtajú si ticho. Postav sa pred pamätník a chvíľu sa len pozeraj." && scene.opening?.eyebrow === "Pátračova poznámka" && scene.opening.continueLabel === "Pokračovať" && Boolean(scene.opening.seenFlagId));
check("História miesta podľa zadania", scene.history?.title === "História miesta" && scene.history.fullText === "Na tomto mieste stála neologická synagóga, postavená v rokoch 1893 až 1894 podľa návrhu Dezidera Milcha. V roku 1969 ju zbúrali, aby mohol vzniknúť Most SNP. Dnes tu stojí pamätník holokaustu.");
check("tichý okamih: „Ak chceš, zostaň tu chvíľu ticho.“ a „Pokračovať“", q?.momentText === "Ak chceš, zostaň tu chvíľu ticho." && q.continueLabel === "Pokračovať" && Boolean(q.historyReadFlagId));
check("symbol „prázdny rám“ s vetou do Zápisníka", scene.symbolReward?.id === "prazdny-ram" && scene.symbolReward.title === "Prázdny rám" && scene.symbolReward.art === "emptyFrame" && scene.symbolReward.alt === "Prázdny rám" && scene.symbolReward.notice === "Do Zápisníka pribudol symbol: prázdny rám.");
// Od 24. 12. 2026 ide po scéne 3 scéna 4 „Most SNP“ (dočasná karta až po nej, test kap2s4).
check("po scéne 3 ide scéna 4 „Most SNP“ (dočasná karta až po nej)", ch2.scenes[3]?.id === "most-snp" && ch2.upcoming?.backLabel === "Späť do menu" && !ch2.finale);
check("bez úlohy, nápovedí, mini hry, predmetov, udalostí, artefaktu a obrázka", !scene.puzzle && !scene.minigame && !scene.events?.length && !scene.itemNotices?.length && !scene.artifact && !scene.solvedImage && !scene.investigation && scene.nextReflection === "");
const sceneTexts = [scene.title, scene.cinematicText, ...Object.entries(scene.arrival).filter(([k, v]) => typeof v === "string" && k !== "seenFlagId").map(([, v]) => v), scene.opening.eyebrow, q.momentText, q.continueLabel, q.scoreLabel, scene.symbolReward.title, scene.symbolReward.alt, scene.symbolReward.notice];
check("žiadna nová odpoveď ani číslica: v textoch nie sú čísla (okrem rokov v Histórii)", !sceneTexts.some(t => /\d/.test(t)) && JSON.stringify(scene.history.fullText.match(/\d+/g)) === JSON.stringify(["1893", "1894", "1969"]));
const all = [...sceneTexts, scene.history.fullText].join(" ");
check("neoverené údaje nie sú v hre (nápis, autori pamätníka, počet obetí, názov pamätníka)", !/nápis|autor|obet|obeť|tisíc|meno|mená|sochár|navrhol|pamätník [A-ZÁČĎÉÍĽĹŇÓÔŔŠŤÚÝŽ]/u.test(all) && (all.match(/pamätník\p{L}*/gu) ?? []).length === 3);

// 2) skóre: „Tichá zastávka“ pre súhrn bodov (súhrn príde so záverom kapitoly II)
check("getSceneScoreLabel: „Tichá zastávka“ pri scéne 3, inak null", E.getSceneScoreLabel(scene) === "Tichá zastávka" && E.getSceneScoreLabel(scene1) === null && E.getSceneScoreLabel(scene2) === null && game.chapters[0].scenes.every(sc => E.getSceneScoreLabel(sc) === null));
check("tichá zastávka je iba scéna 3", E.isQuietStop(scene) && !E.isQuietStop(scene1) && !E.isQuietStop(scene2) && game.chapters[0].scenes.every(sc => !E.isQuietStop(sc)));

// 3) priebeh (herné jadro)
let s = { ...E.createNewGameState(), currentChapterIndex: 1, screen: "intro" };
s = E.arriveAtFirstScene(ch2, s);
s = { ...s, flags: { ...s.flags, [scene1.opening.seenFlagId]: true } };
s = E.completeSceneMiniGame(E.solvePuzzle(s, scene1, ch2.quests), scene1);
s = E.continueAfterHistory(s, ch2);
s = { ...s, flags: { ...s.flags, [scene2.arrival.seenFlagId]: true, [scene2.opening.seenFlagId]: true } };
s = E.completeSceneMiniGame(E.solvePuzzle(s, scene2, ch2.quests), scene2, { skipped: false }, ch2.quests);
const at3 = E.continueAfterHistory(s, ch2);
const score = at3.score;
check("po scéne 2: scéna 3, karta miesta ešte nevidená, 2 symboly ešte nie", at3.screen === "puzzle" && at3.currentSceneIndex === 2 && !at3.flags[scene.arrival.seenFlagId] && E.getFoundSymbols(ch2, at3).length === 1);
check("F5 na karte miesta: ostane", E.repairGameProgress(game, at3) === at3 && E.migrateUpcomingSaveToNextScene(at3, ch2) === at3);
const arrived = { ...at3, flags: { ...at3.flags, [scene.arrival.seenFlagId]: true } };
check("F5 na pátračovej poznámke: ostane", E.repairGameProgress(game, arrived) === arrived && arrived.screen === "puzzle");
check("solvePuzzle a nápovedy pri scéne bez úlohy nič nerobia", E.solvePuzzle(arrived, scene, ch2.quests) === arrived && E.revealHint(arrived, scene) === arrived && E.getHintsUsed(arrived, scene) === 0);
const hist = E.enterQuietStop(arrived, scene);
check("po poznámke: História miesta, príznak poznámky, body bez zmeny", hist.screen === "history" && hist.flags[scene.opening.seenFlagId] === true && hist.score === score && E.getQuietStopStep(hist, scene) === "history");
check("enterQuietStop mimo obrazovky úlohy a pri inej scéne nič nerobí", E.enterQuietStop(hist, scene) === hist && E.enterQuietStop(arrived, scene2) === arrived);
check("F5 na Histórii: ostane", E.repairGameProgress(game, hist) === hist && E.migrateUpcomingSaveToNextScene(hist, ch2) === hist);
check("symbol ešte nie je v Zápisníku (pred tichým okamihom)", E.getFoundSymbols(ch2, hist).length === 1);
const moment = E.readQuietHistory(hist, scene);
check("po Histórii: tichý okamih, body bez zmeny, symbol ešte nie", E.getQuietStopStep(moment, scene) === "moment" && moment.screen === "history" && moment.score === score && E.getFoundSymbols(ch2, moment).length === 1 && E.readQuietHistory(moment, scene) === moment);
check("F5 v tichom okamihu: ostane", E.repairGameProgress(game, moment) === moment);
const sym = E.completeQuietStop(moment, scene);
check("po tichom okamihu: symbol v Zápisníku (maska a prázdny rám), body bez zmeny, bez predmetov", E.getQuietStopStep(sym, scene) === "symbol" && JSON.stringify(E.getFoundSymbols(ch2, sym).map(x => x.id)) === JSON.stringify(["divadelna-maska", "prazdny-ram"]) && sym.score === score && sym.inventory.length === at3.inventory.length && E.completeQuietStop(sym, scene) === sym);
check("F5 pri symbole: ostane", E.repairGameProgress(game, sym) === sym && E.migrateUpcomingSaveToNextScene(sym, ch2) === sym);
const end = E.continueAfterHistory(sym, ch2);
check("„Pokračovať“: karta miesta scény 4 „Most SNP“, body bez zmeny (tichá zastávka nepridá ani neuberie)", end.screen === "puzzle" && end.currentSceneIndex === 3 && end.score === score && !end.flags[ch2.scenes[3].arrival.seenFlagId]);
check("F5 na karte mosta: ostane (nič sa nepresunie)", E.repairGameProgress(game, end) === end && E.migrateUpcomingSaveToNextScene(end, ch2) === end);
check("kapitola II nie je dokončená (bez záveru)", !ch2.finale);
const oldAfter3 = { ...sym, screen: "finish" };
const movedTo4 = E.migrateUpcomingSaveToNextScene(oldAfter3, ch2);
check("staré uloženie na dočasnej karte po scéne 3: presun na kartu mosta, body ostanú", movedTo4.screen === "puzzle" && movedTo4.currentSceneIndex === 3 && movedTo4.score === score);

// staré uloženie: dočasná karta po scéne 2 → po načítaní scéna 3 (karta miesta)
const oldUpcoming = { ...s, screen: "finish" };
const moved = E.migrateUpcomingSaveToNextScene(oldUpcoming, ch2);
check("staré uloženie na dočasnej karte po scéne 2: presun na kartu miesta scény 3, body ostanú", moved.screen === "puzzle" && moved.currentSceneIndex === 2 && moved.score === oldUpcoming.score && !moved.flags[scene.arrival.seenFlagId]);

// 4) obrazovky a kresba
const flow = read("components/game/PuzzleFlow.tsx"), historyFlow = read("components/game/HistoryFlow.tsx"), screens = read("components/screens/QuietStopScreens.tsx"), arrivalScreen = read("components/screens/SceneArrivalScreen.tsx"), history = read("components/screens/HistoryScreen.tsx"), page = read("app/page.tsx"), css = read("app/globals.css"), frame = read("components/chapter-two/EmptyFrameArt.tsx"), symbolArt = read("components/chapter-two/SymbolArt.tsx"), notebook = read("components/ui/SymbolNotebook.tsx");
check("karta miesta: odkaz do máp iba ak ho scéna má v dátach, v novom okne", /arrival\.mapsLabel && \(arrival\.mapsUrl \|\| arrival\.mapsQuery\)/.test(arrivalScreen) && /arrival\.mapsUrl \?\? getMapsSearchUrl\(arrival\.mapsQuery \?\? ""\)/.test(arrivalScreen) && /target="_blank"/.test(arrivalScreen) && /rel="noopener noreferrer"/.test(arrivalScreen) && arrivalScreen.includes("data-arrival-maps"));
check("poznámka pri tichej zastávke vedie do Histórie (enterQuietStop), úloha sa neukáže", /scene\.quietStop \? onEnterQuietStop\(\)/.test(flow) && /!scene\.puzzle \? null/.test(flow) && /enterQuietStop\(\w+, currentScene\)/.test(page));
check("História → tichý okamih → symbol podľa príznakov", /getQuietStopStep\(gameState, scene\)/.test(historyFlow) && historyFlow.includes("<QuietMomentScreen") && historyFlow.includes("<QuietSymbolScreen") && /quietStep === "history" \? onQuietHistoryRead : onContinue/.test(historyFlow) && /readQuietHistory\(/.test(page) && /completeQuietStop\(/.test(page));
check("História tichej zastávky bez karty symbolu (symbol až po tichom okamihu)", /scene\.symbolReward && !scene\.quietStop/.test(history));
const quietUi = screens + frame + symbolArt;
check("tichá zastávka bez zvukov a vibrácií", !/soundManager|vibrate|playSound|useSound/.test(quietUi) && !/soundManager|vibrate/.test(arrivalScreen));
check("text sa pomaly objaví, pri vypnutých animáciách hneď", screens.includes("quiet-reveal") && /\.quiet-reveal \{\s*animation: quiet-reveal-in 0\.6s ease both;/.test(css) && /prefers-reduced-motion: reduce\) \{\s*\.quiet-reveal \{\s*animation: none;/.test(css));
check("čítačka: kresba symbolu skrytá, texty sa zamerajú", /aria-hidden="true"/.test(frame) && /tabIndex=\{-1\}/.test(screens) && screens.includes("quietStop.momentText") && screens.includes("symbol.notice"));
check("prázdny rám: bez textu, kupoly, oblúkov a náboženských znakov (iba rovné čiary)", !/<text|<circle|<ellipse|<image|<use/.test(frame) && [...frame.matchAll(/ d="([^"]+)"/g)].every(m => /^[MHVZ\d\s.]+$/.test(m[1])) && frame.includes('data-symbol-art="emptyFrame"'));
check("Zápisník a História kreslia symbol podľa dát (maska aj prázdny rám)", /<SymbolArt art=\{symbol\.art\}/.test(notebook) && /emptyFrame/.test(symbolArt) && /EmptyFrameArt/.test(symbolArt) && /TheatreMaskArt/.test(symbolArt));

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
