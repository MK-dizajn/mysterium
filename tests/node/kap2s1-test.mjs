// Test krokov 2a, 2b a 2c (22. 12. 2026): kapitola II, scéna 1 „Svetlá na javisku“.
// Karta „Som pri divadle“ → pátračova poznámka → úloha (nápovedy, zlá odpoveď, poznámka pri lešení)
// → po vyriešení mini hra (štítky k pásmam priečelia s medailónmi, nápovedy zadarmo, preskočenie bez pokuty)
// → história → symbol masky v Zápisníku symbolov a pokojný obrázok → dočasná karta.
// Odpoveď úlohy sa v teste nepíše: berie sa z dát (acceptedAnswers) a kontroluje sa, že pred
// vyriešením nie je v žiadnom texte, kresbe ani názve súboru.
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => (existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "");

const E = await import("./engine/index.ts");
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const ch2 = game.chapters[1];
const p = ch2.prologue;
const scene = ch2.scenes[0];
const pz = scene?.puzzle;

// 1) dáta a schválené texty
check("kapitola II: scéna 1 „Svetlá na javisku“, historická budova, bez artefaktu", ch2.scenes.length >= 2 && ch2.scenes[1].id === "ganymedova-fontana" && scene.title === "Svetlá na javisku" && scene.location === "Historická budova SND" && !scene.artifact && scene.mapPoint === null);
check("karta: „Som pri divadle“ a „Späť do menu“, adresa ako v úvode", p.arriveLabel === "Som pri divadle" && p.backLabel === "Späť do menu" && p.place.address === "Hviezdoslavovo námestie 1" && p.place.mapsButtonLabel === "Otvoriť v mapách");
check("pátračova poznámka (úvodná obrazovka, „Pokračovať“)", scene.cinematicText === "Divadlo sa nezačína oponou, ale pohľadom. Predtým než rozsvietiš scénu, nauč sa pomenovať, čo na priečelí vidíš." && scene.opening?.eyebrow === "Pátračova poznámka" && scene.opening.continueLabel === "Pokračovať" && Boolean(scene.opening.seenFlagId));
check("bez citátu „Hlas pátrača“ a bez hlasu a videa (pribudnú neskôr)", scene.voiceLine === "" && !scene.voiceLineAudioSrc && !scene.cinematicAudioSrc && !scene.guardianVideo);
check("úloha: otázka", pz.question === "Koľko medailónov s bustami zdobí priečelie?" && scene.investigation?.objective === pz.question);
check("nápovedy 1 a 2 podľa zadania, 3 nápovedy", pz.hints.length === 3 && pz.hints[0] === "Pozri sa nad balkón, nie dole k vchodom." && pz.hints[1] === "Zrátaj aj tie na zaoblených bokoch priečelia.");
check("zlá odpoveď a poznámka pri lešení", pz.wrongText === "Pozri sa na priečelie ešte raz." && pz.fieldNote === "Ak ti niečo zakrýva pohľad, postav sa bližšie k fontáne.");
check("po scéne 1 nasleduje scéna 2 (dočasná karta je až za ňou, test kap2s2)", ch2.upcoming?.backLabel === "Späť do menu");
const mg = scene.minigame, spec = mg?.spec;
check("mini hra: „Svetlá na javisku“ (stageLights), príznak hotovo, bez príznaku pokuty", mg?.id === "kap2-divadlo-svetla" && mg.title === "Svetlá na javisku" && spec?.type === "stageLights" && Boolean(mg.doneFlagId) && !("skippedFlagId" in mg));
check("mini hra: preskočenie bez pokuty, text „Pokračuješ rovno k histórii miesta.“", spec.freeSkip === true && spec.skipText === "Pokračuješ rovno k histórii miesta.");
check("mini hra: úvod podľa zadania", spec.intro === "Priraď každý štítok k časti priečelia. Potiahni ho, alebo ťukni na štítok a potom na pásmo.");
check("mini hra: zlé pásmo, všetko svieti, „Pokračovať“", spec.wrongText === "Sem to nepatrí. Skús iné pásmo." && spec.solvedText === "Priečelie svieti. Každá jeho časť má svoje miesto." && spec.continueLabel === "Pokračovať");
check("mini hra: 3 nápovedy podľa zadania", JSON.stringify(spec.hints) === JSON.stringify(["Začni tým, čo poznáš z pohľadu zdola: vchody sú úplne dole.", "Súsošie stojí na samom vrchu budovy, balkón je tesne nad vchodmi.", "Zhora nadol: súsošie, nápis, medailóny, balkón, vchody."]));
check("mini hra: 5 štítkov podľa zadania, každé pásmo raz", JSON.stringify(spec.labels.map(l => l.text)) === JSON.stringify(["Nápis", "Súsošie na streche", "Medailóny s bustami", "Balkón", "Vchody"]) && JSON.stringify(spec.labels.map(l => l.zone).sort()) === JSON.stringify([...E.STAGE_LIGHTS_ZONES].sort()));
check("mini hra: štítky sedia s pásmami (Nápis → nápis, Súsošie → súsošie, …)", spec.labels.every(l => l.text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").startsWith(l.zone.slice(0, 3).replace("sud", "sus"))));
check("mini hra: pásma pre čítačku neutrálne podľa polohy, bez čísel (rozhodnutie Miloša)", JSON.stringify(spec.zoneNames) === JSON.stringify(["Najvyššie pásmo", "Druhé pásmo zhora", "Prostredné pásmo", "Druhé pásmo zdola", "Najnižšie pásmo"]) && !spec.zoneNames.some(n => /\d/.test(n)));
check("mini hra: pre čítačku preskočenie bez pokuty", spec.accessibleFreeSkip === true);
check("odmena: symbol divadelnej masky, pokojný obrázok priečelia", scene.symbolReward?.id === "divadelna-maska" && scene.symbolReward.title === "Divadelná maska" && scene.symbolReward.art === "theatreMask" && scene.symbolReward.notice === "Do Zápisníka symbolov pribudol symbol: divadelná maska" && scene.solvedImage?.art === "stageLights" && Boolean(scene.solvedImage.alt));

// 2) odpoveď (z dát) – číslom aj slovom, iba tie
const answers = pz.acceptedAnswers;
const digit = answers.find(a => /^\d+$/.test(a));
const word = answers.find(a => /^\p{L}+$/u.test(a));
check("prijímané odpovede: číslo a slovo (dve)", answers.length === 2 && Boolean(digit) && Boolean(word));
const ok = a => E.isPuzzleAnswerCorrect(a, answers);
check("prijme číslo, slovo, veľké písmená, medzery", ok(digit) && ok(word) && ok(word.toUpperCase()) && ok(` ${word} `) && ok(` ${digit} `) && ok(word.normalize("NFD").replace(/\p{M}/gu, "")) && ok(word.normalize("NFD").replace(/\p{M}/gu, "").toUpperCase()));
const others = Array.from({ length: 31 }, (_, n) => String(n)).filter(n => n !== digit);
check("neprijme iné čísla 0 až 30 ani prázdnu odpoveď", others.every(n => !ok(n)) && !ok(""));
const WORDS = ["jeden", "dva", "tri", "štyri", "päť", "šesť", "sedem", "osem", "deväť", "desať", "jedenásť", "dvanásť"].filter(w => w !== word);
check("neprijme iné čísla slovom (aj bez diakritiky)", WORDS.every(w => !ok(w) && !ok(w.normalize("NFD").replace(/\p{M}/gu, ""))));
check("3. nápoveda prezradí odpoveď", pz.hints[2].includes(digit));

// 3) odpoveď nie je pred vyriešením nikde
const num = new RegExp(`(^|[^0-9])${digit}([^0-9]|$)`);
// Slovo odpovede ako samostatné slovo (krátke slovo bez diakritiky je aj časťou iných slov).
const wordRe = new RegExp(`(^|[^\\p{L}])${word.normalize("NFD").replace(/\p{M}/gu, "")}([^\\p{L}]|$)`, "iu");
const plain = t => String(t).normalize("NFD").replace(/\p{M}/gu, "");
const leaks = t => num.test(String(t)) || wordRe.test(plain(t));
const beforeSolve = [
  ...Object.values(p.intro), p.guardian.title, p.guardian.text, p.guardian.continueLabel, p.item.title, p.item.description, p.item.view.alt, p.itemNotice, p.goLabel, ...Object.values(p.place).filter(v => typeof v === "string"), p.arriveLabel, p.backLabel,
  scene.location, scene.title, scene.cinematicText, scene.opening.eyebrow, scene.opening.continueLabel, pz.question, pz.fieldNote, pz.wrongText, pz.hints[0], pz.hints[1],
  scene.symbolReward.title, scene.symbolReward.notice, scene.symbolReward.alt, scene.solvedImage.alt, ch2.upcoming.title, ch2.upcoming.backLabel,
  mg.eyebrow, mg.title, spec.intro, ...spec.hints, ...spec.labels.map(l => l.text), ...spec.zoneNames, spec.artLabel, spec.wrongText, spec.solvedText, spec.continueLabel, spec.skipText,
];
const leaked = beforeSolve.filter(leaks);
check("odpoveď (číslo ani slovo) nie je v textoch pred vyriešením", leaked.length === 0, leaked.join(" | ").slice(0, 120));
check("história (až po vyriešení) uvádza počet slovom, nie číslom", scene.history.fullText.includes(` ${word} `) && !num.test(scene.history.fullText.replace(/\d{4}|22\./g, "")));
check("história: text podľa zadania", scene.history.fullText === `Nové mestské divadlo v Prešporku otvorili 22. septembra 1886. Navrhli ho architekti Fellner a Helmer, súsošie na streche je dielo Teodora Friedla. Na priečelí stálo ${word} búst z rúk sochára Wilhelma Marhenkeho: Liszt, Shakespeare, Goethe a dvaja maďarskí spisovatelia, Katona a Vörösmarty. Počas opravy fasády v roku 1936 ich zložili a Vörösmartyho busta sa stratila. Namiesto nej vznikla nová busta Mozarta od Ivana Herényiho a v roku 2003 sa busty vrátili do výklenkov.`);
check("mená búst nie sú v úlohe ani v nápovedách", ![pz.question, ...pz.hints, pz.fieldNote, pz.wrongText].some(t => /Liszt|Shakespeare|Goethe|Katona|Vörösmarty|Mozart/.test(t)));
const words = t => plain(t).toLowerCase().match(/\p{L}+|\d+/gu) ?? [];
const q = words(pz.question);
const repeats4 = h => { const w = words(h); for (let i = 0; i + 4 <= w.length; i++) { const g = w.slice(i, i + 4).join(" "); for (let j = 0; j + 4 <= q.length; j++) if (q.slice(j, j + 4).join(" ") === g) return true; } return false; };
check("nápovedy neopakujú 4 a viac slov z úlohy po sebe", !pz.hints.some(repeats4));

// kresby a súbory
const art = read("components/chapter-two/StageLightsShapes.tsx") + read("components/chapter-two/StageLightsArt.tsx") + read("components/chapter-two/TheatreMaskArt.tsx") + read("components/minigames/StageLightsGame.tsx") + read("components/screens/SceneMiniGameScreen.tsx");
check("kresby bez textu a bez odpovede slovom", !/<text|<tspan/.test(art) && !wordRe.test(plain(art)));
const svg = read("docs/nahlady/snd-priecelie-silueta.svg");
const zonesInSvg = [...svg.matchAll(/<g id="zone-([a-z]+)"/g)].map(m => m[1]);
const shapes = read("components/chapter-two/StageLightsShapes.tsx");
const zonesInArt = [...shapes.matchAll(/data-stage-zone="([a-z]+)"/g)].map(m => m[1]);
check("silueta: 5 pásiem zhora nadol, v kresbe rovnako ako v SVG", JSON.stringify(zonesInArt) === JSON.stringify(["sudosie", "napis", "medailony", "balkon", "vchody"]) && JSON.stringify(zonesInSvg) === JSON.stringify(zonesInArt) && /STAGE_ZONES = \["sudosie", "napis", "medailony", "balkon", "vchody"\]/.test(read("components/chapter-two/StageLightsArt.tsx")));
// Od kroku 2c (nová silueta) sú v pásme medailónov jednotlivé medailóny s bustami; ich počet
// sa porovná s odpoveďou z dát (číslo sa v teste nepíše). Kresba sa ukáže až po vyriešení.
const medal = shapes.split('data-stage-zone="medailony"')[1]?.split("data-stage-zone=")[0] ?? "";
check("pásmo medailónov: toľko medailónov, koľko je odpoveď úlohy (z dát)", (medal.match(/<g transform=/g) ?? []).length === Number(digit));
check("silueta v hre zhodná so SVG (medailóny ako v docs/nahlady)", (svg.split('id="zone-medailony"')[1]?.split('id="zone-')[0].match(/<g transform=/g) ?? []).length === Number(digit));
const shapesCode = shapes.replace(/^\s*\/\/.*$/gm, "");
check("kresba bez nadpisu, popisu a značky zo SVG (nič o mieste ani čísle)", !/<title|<desc|metadata|c2pa/i.test(shapesCode) && !/[^\x00-\x7f]/.test(shapes));
const files = [];
const walk = d => { for (const f of readdirSync(ROOT + d)) { const rel = d + "/" + f; if (/node_modules|\.next|\.git$/.test(rel)) continue; if (statSync(ROOT + rel).isDirectory()) walk(rel); else files.push(rel); } };
["app", "components", "data", "engine", "public", "docs/nahlady", "lib"].forEach(walk);
check("žiadny názov súboru neobsahuje odpoveď slovom", !files.some(f => wordRe.test(plain(f))));
check("súbory scény bez čísla odpovede v názve", !files.filter(f => /chapter-two|kap2|snd|divadl|masky?/i.test(f)).some(f => num.test(f.split("/").pop())));

// 4) priebeh (engine): karta → scéna 1 → úloha → história → symbol → dočasná karta
let s = { ...E.createNewGameState(), currentChapterIndex: 1, screen: "intro" };
check("nový začiatok: úvod kapitoly (nie scéna)", E.isPrologueActive(ch2, s) && E.getPrologueStep(s) === "intro");
s = E.openProloguePlace(ch2, E.receivePrologueItem(ch2, E.finishPrologueIntro(s)));
check("karta: stále úvod, „Som pri“ ešte nie", E.isPrologueActive(ch2, s) && E.getPrologueStep(s) === "place");
const repairedCard = E.repairGameProgress(game, { ...s, screen: "puzzle" });
check("F5 na karte (aj so zlou obrazovkou): znova karta", repairedCard.screen === "intro" && E.getPrologueStep(repairedCard) === "place");
s = E.arriveAtFirstScene(ch2, s);
check("„Som pri divadle“: scéna 1, úloha, úvod skončil, doska ostáva", !E.isPrologueActive(ch2, s) && s.screen === "puzzle" && s.currentSceneIndex === 0 && s.flags[E.PROLOGUE_ARRIVED_FLAG] && s.inventory.some(i => i.id === p.item.id));
check("„Som pri“ aj zo starého uloženia bez dosky: doska sa doplní", E.arriveAtFirstScene(ch2, { ...E.createNewGameState(), currentChapterIndex: 1, screen: "intro" }).inventory.length === 1);
check("F5 v scéne: ostane scéna (oprava nič nemení)", E.repairGameProgress(game, s) === s);
check("kapitola I: „Som pri“ nič nerobí", E.arriveAtFirstScene(game.chapters[0], E.createNewGameState()).screen === E.createNewGameState().screen);
check("pred vyriešením: Zápisník symbolov prázdny, kódy prázdne", E.getFoundSymbols(ch2, s).length === 0 && E.getCodeNotebook(ch2, s).length === 0);
const h3 = E.revealHint(E.revealHint(E.revealHint(s, scene), scene), scene);
check("3 nápovedy prečítané", E.getHintsUsed(h3, scene) === 3);
const solved = E.solvePuzzle(h3, scene, ch2.quests);
check("vyriešené po 3 nápovedách: 80 bodov, história, bez artefaktu", solved.score === 80 && solved.screen === "history" && solved.artifacts.length === 0);
const solved0 = E.solvePuzzle(s, scene, ch2.quests);
check("vyriešené bez nápovedí: 100 bodov", solved0.score === 100);
check("po vyriešení: symbol masky v Zápisníku symbolov (iba nájdený)", JSON.stringify(E.getFoundSymbols(ch2, solved0).map(x => x.id)) === JSON.stringify(["divadelna-maska"]));
check("opakované vyriešenie nepridá body", E.solvePuzzle(solved0, scene, ch2.quests).score === 100);
const after = E.continueAfterHistory(solved0, ch2);
check("„Pokračovať“ po histórii: scéna 2 (úloha s kartou miesta), nie dočasná karta", after.screen === "puzzle" && after.currentSceneIndex === 1);
check("F5 v scéne 2: ostane, symbol ostane", E.repairGameProgress(game, after) === after && E.getFoundSymbols(ch2, after).length === 1);

// 4b) mini hra (engine)
const Z = E.STAGE_LIGHTS_ZONES;
check("pásma zhora nadol ako v kresbe", JSON.stringify(Z) === JSON.stringify(["sudosie", "napis", "medailony", "balkon", "vchody"]));
check("začiatok: všetko tmavé; uložený stav: iba rôzne pásma 0–4 vzostupne", JSON.stringify(E.createStageLightsState()) === "[]" && E.isValidStageLightsState([0, 4]) && !E.isValidStageLightsState([4, 0]) && !E.isValidStageLightsState([1, 1]) && !E.isValidStageLightsState([5]) && !E.isValidStageLightsState("x") && !E.isValidStageLightsState([0, 1, 2, 3, 4, 0]));
check("správny štítok rozsvieti pásmo, zlý nič nezmení", JSON.stringify(E.placeStageLabel([], "vchody", 4)) === "[4]" && JSON.stringify(E.placeStageLabel([4], "sudosie", 0)) === "[0,4]" && JSON.stringify(E.placeStageLabel([], "balkon", 0)) === "[]" && JSON.stringify(E.placeStageLabel([4], "vchody", 4)) === "[4]");
let lit = [];
for (const z of ["napis", "vchody", "sudosie", "balkon"]) lit = E.placeStageLabel(lit, z, Z.indexOf(z));
check("všetko svieti až po piatom pásme", !E.isStageLightsSolved(lit) && E.isStageLightsSolved(E.placeStageLabel(lit, "medailony", 2)) && JSON.stringify(E.getLitStageZones([0, 4])) === JSON.stringify(["sudosie", "vchody"]));
// poradie: úloha → mini hra → história (mini hra sa ukáže na obrazovke histórie, kým nie je hotová)
const atPuzzle = { ...s, flags: { ...s.flags, [scene.opening.seenFlagId]: true } };
const solvedAt = E.solvePuzzle(E.revealHint(E.revealHint(E.revealHint(atPuzzle, scene), scene), scene), scene, ch2.quests);
check("po vyriešení: obrazovka histórie, mini hra ešte nie je hotová, body za úlohu 80", solvedAt.screen === "history" && !E.isSceneMiniGameDone(solvedAt, scene) && solvedAt.score === 80);
check("kapitola I: scéna bez mini hry je vždy „hotová“", E.isSceneMiniGameDone(atPuzzle, game.chapters[0].scenes[0]) && E.completeSceneMiniGame(atPuzzle, game.chapters[0].scenes[0]) === atPuzzle);
const saved = E.setMinigameState(solvedAt, mg.id, { hintsRead: 3, values: [0, 4] });
check("F5 uprostred hry: stav (pásma, nápovedy) ostane, oprava ho nemení", JSON.stringify(E.getSceneMiniGameState(E.repairGameProgress(game, saved), scene)) === JSON.stringify({ hintsRead: 3, values: [0, 4] }) && E.repairGameProgress(game, saved).screen === "history");
const done = E.completeSceneMiniGame(saved, scene);
check("mini hra hotová (vyriešená alebo preskočená): príznak, body bez zmeny (80)", E.isSceneMiniGameDone(done, scene) && done.flags[mg.doneFlagId] === true && done.score === 80);
check("preskočenie bez pokuty: úloha bez nápovedí ostane 100 bodov", E.completeSceneMiniGame(E.solvePuzzle(atPuzzle, scene, ch2.quests), scene).score === 100);
check("hotová mini hra sa druhým dokončením nezmení", E.completeSceneMiniGame(done, scene) === done);
check("pokuta za preskočenie mini hry scény je preč (engine)", !("getSceneMiniGamePenalty" in E) && !/getSceneMiniGamePenalty|skippedFlagId/.test(read("engine/gameEngine.ts") + read("engine/minigames/stageLights.ts") + read("types/game.ts")));

// 5) obrazovky
const page = read("app/page.tsx"), puzzle = read("components/screens/PuzzleScreen.tsx"), history = read("components/screens/HistoryScreen.tsx"), inv = read("components/screens/InventoryScreen.tsx"), menu = read("components/screens/ChapterMenuScreen.tsx"), flow = read("components/game/PuzzleFlow.tsx"), prologueScreen = read("components/screens/ChapterPrologueScreen.tsx"), css = read("app/globals.css");
check("karta: „Som pri …“ iba keď kapitola má scény", /onArrive=\{\s*currentScene/.test(page) && /onArrive && prologue\.arriveLabel/.test(prologueScreen));
check("úvodná obrazovka scény pred úlohou (príznak po „Pokračovať“)", /opening && \(scene\.quietStop \|\| !gameState\.flags\[opening\.seenFlagId\]\)/.test(flow) && flow.includes("<SceneOpeningScreen"));
check("úloha: vlastný text zlej odpovede, poznámka pod úlohou, bez prázdneho citátu", puzzle.includes("scene.puzzle.wrongText") && puzzle.includes("data-field-note") && /\{scene\.voiceLine && \(/.test(puzzle) && /\{!scene\.opening && \(/.test(puzzle));
check("história: obrázok, symbol; artefakt a ďalšia stopa iba ak sú", history.includes("data-solved-image") && history.includes("data-symbol-reward") && /\{scene\.artifact && \(/.test(history) && /scene\.nextReflection \|\| clue \|\| scene\.route/.test(history));
check("Inventár: Zápisník symbolov iba s nájdenými, Zápisník kódov iba so zámkami", /symbols\.length > 0 && <SymbolNotebook/.test(inv) && /codeNotebook\.length > 0 && <CodeNotebook/.test(inv));
check("dočasná karta namiesto záveru; menu „Rozohraná“, nie „Dokončená“", page.includes("<ChapterUpcomingScreen") && /unfinishedChapterIds=\{mysteriumGame\.chapters[\s\S]{0,80}chapter\.upcoming/.test(page) && /!unfinishedChapterIds\.includes\(chapter\.id\)/.test(menu));
const mgGame = read("components/minigames/StageLightsGame.tsx"), shell = read("components/minigames/MiniGame.tsx"), mgScreen = read("components/screens/SceneMiniGameScreen.tsx"), sm = read("lib/soundManager.ts");
const historyFlow = read("components/game/HistoryFlow.tsx");
check("poradie: úvodná obrazovka → úloha; po vyriešení mini hra → história", /<SceneOpeningScreen[\s\S]*<PuzzleScreen/.test(flow) && !/SceneMiniGame/.test(flow) && /sceneMiniGame && !isSceneMiniGameDone\(gameState, scene\)\s*\?[\s\S]*<SceneMiniGameScreen[\s\S]*<HistoryScreen/.test(historyFlow));
const usesArt = files.filter(f => /\.tsx?$/.test(f) && !/chapter-two\/StageLights(Art|Shapes)\.tsx$/.test(f) && /from "[^"]*StageLightsArt"/.test(read(f)));
const usesMgScreen = files.filter(f => /\.tsx?$/.test(f) && /from "[^"]*SceneMiniGameScreen"/.test(read(f)));
check("kresba priečelia iba v histórii a v mini hre, mini hra iba po vyriešení (HistoryFlow)", JSON.stringify(usesArt.sort()) === JSON.stringify(["components/minigames/StageLightsGame.tsx", "components/screens/HistoryScreen.tsx"]) && JSON.stringify(usesMgScreen) === JSON.stringify(["components/game/HistoryFlow.tsx"]), JSON.stringify({ usesArt, usesMgScreen }));
check("preskočenie bez pokuty: „Preskočiť“ bez (−10 bodov), keď to hra má", /spec\.freeSkip \? "Preskočiť" : `Preskočiť \(−\$\{SKIP_PENALTY\} bodov\)`/.test(shell));
check("mini hra scény: spoločný rám (nápovedy, preskočenie, čítačka) bez číslice a schránky", mgScreen.includes("<MiniGame") && !/digit=/.test(mgScreen) && /digit\?: string/.test(shell) && /if \(digit === undefined\) \{\s*onComplete\(nextResult\)/.test(shell) && /spec\.type === "stageLights"( \|\| spec\.type === "bridgeCables")?( \|\| spec\.type === "starMap")?( \|\| spec\.type === "tracery")?( \|\| spec\.type === "nonogram")?\s*\?\s*spec\.skipText/.test(shell));
check("rozsvietené priečelie: bez nápovedy a preskočenia, iba „Pokračovať“", /isBoardDone =\s*\(spec\.type === "stageLights" && isStageLightsSolved\(values\)\)/.test(shell) && /isBoardDone \? null/.test(shell));
check("hra: potiahnutie aj ťuknutie štítok + pásmo, vybraný štítok aria-pressed, pásma ako tlačidlá", /setPointerCapture/.test(mgGame) && /elementFromPoint/.test(mgGame) && /aria-pressed=\{selected === label\.zone\}/.test(mgGame) && /data-stage-target=\{index\}/.test(mgGame) && /onClick=\{\(\) => tapZone\(index\)\}/.test(mgGame) && /touch-none/.test(mgGame));
check("hra: zlé pásmo – zvuk a vibrácia; správne – zvuk pásma, na konci celé priečelie", /soundManager\.play\("minigame-wrong"\);\s*vibrate\(HAPTIC\.wrong\)/.test(mgGame) && /soundManager\.play\("stage-zone-lit"\)/.test(mgGame) && /soundManager\.play\("stage-all-lit"\)/.test(mgGame));
check("zvuky mini hry sú iba pripravené miesta (ready: false)", /"stage-zone-lit": \{[^}]*ready: false/.test(sm) && /"stage-all-lit": \{[^}]*ready: false/.test(sm) && /`stage-zone-lit\.mp3`[^\n]*chýba/.test(read("docs/ZOZNAM-ZVUKOV.md")));
check("vibrácia iba kde ju prehliadač vie (Android áno, iPhone nie)", /typeof navigator\.vibrate !== "function"/.test(read("lib/haptics.ts")));
// Od 22. 12. 2026 (nová silueta s farbami cez CSS premenné): štýly sa generujú zo <style> v SVG
// do components/chapter-two/stage-lights.css; farby sa tu porovnávajú priamo so SVG.
const stageCss = read("components/chapter-two/stage-lights.css");
const svgStyle = svg.match(/<style>([\s\S]*?)<\/style>/)?.[1] ?? "";
const varsOf = block => Object.fromEntries([...(block ?? "").matchAll(/--([a-z0-9]+):\s*([^;}\s]+)/g)].map(m => [m[1], m[2]]));
const svgDark = varsOf(svgStyle.match(/(?:^|\n)svg\{([^}]*)\}/)?.[1]), svgAll = varsOf(svgStyle.match(/svg\.all-lit\{([^}]*)\}/)?.[1]);
const cssDark = varsOf(stageCss.match(/\n\.stage-art \{([^}]*)\}/)?.[1]), cssAll = varsOf(stageCss.match(/\.stage-art\.all-lit \{([^}]*)\}/)?.[1]);
check("štýly priečelia: pripojené v globals.css, staré krémové pravidlá preč, Tailwind nečíta docs", /@import "\.\.\/components\/chapter-two\/stage-lights\.css";/.test(css) && /@source not "\.\.\/docs";/.test(css) && !/f6e7b4|stage-zone\.lit/.test(css));
check("štýly priečelia: každé pravidlo iba pre .stage-art (neovplyvní iné obrázky)", [...stageCss.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@media[^{]*\{/g, "").matchAll(/([^{}]+)\{[^{}]*\}/g)].every(m => m[1].split(",").every(s => s.trim().startsWith(".stage-art"))));
check("štýly priečelia: tmavé aj all-lit premenné rovnaké ako v SVG", Object.keys(svgDark).length > 10 && JSON.stringify(cssDark) === JSON.stringify(svgDark) && Object.keys(svgAll).length > 10 && JSON.stringify(cssAll) === JSON.stringify(svgAll));
const zoneLitSvg = z => svgStyle.match(new RegExp(`#zone-${z}\\.lit[^{]*\\{--zone:([^}]+)\\}`))?.[1];
const zoneLitCss = z => stageCss.match(new RegExp(`\\[data-stage-zone="${z}"\\]\\.lit[^{]*\\{\\s*--zone:([^;]+);`))?.[1];
check("štýly priečelia: farba každého rozsvieteného pásma ako v SVG", ["sudosie", "napis", "medailony", "balkon", "vchody"].every(z => zoneLitSvg(z) && zoneLitSvg(z) === zoneLitCss(z)));
check("štýly priečelia: prechod 0,8 s, pri vypnutých animáciách bez prechodu", /\.stage-art path,[\s\S]*?\{\s*transition:fill \.8s ease,stroke \.8s ease;/.test(stageCss) && /prefers-reduced-motion: reduce\) \{\s*\.stage-art path,[\s\S]*?transition:none;/.test(stageCss));
const usedVars = new Set([...shapes.matchAll(/var\(--([a-z0-9]+)\)/g)].map(m => m[1]));
check("kresba: bez pevných farieb a bez <use>, každá premenná má tmavú aj all-lit hodnotu", !/ (fill|stroke)="#/.test(shapes) && !/<use|<defs|\sid="/.test(shapes) && usedVars.size > 10 && [...usedVars].every(v => v in cssDark && (v === "zone" || v in cssAll)));
check("koreň kresby dostane „all-lit“, keď svietia všetky pásma (mini hra aj História)", /isAllLit = STAGE_ZONES\.every\(isLit\)/.test(read("components/chapter-two/StageLightsArt.tsx")) && /`stage-art\$\{isAllLit \? " all-lit" : ""\}/.test(read("components/chapter-two/StageLightsArt.tsx")));

// 6) dokumenty
const media = read("docs/MEDIA-LICENCIE.md"), kontrola = read("docs/KONTROLA-PRED-VYDANIM.md");
check("MEDIA-LICENCIE: silueta (Claude, neoverené), kresby masky a priečelia v kóde", /snd-priecelie-silueta\.svg[^\n]*Claude[^\n]*NEOVERENÉ/.test(media) && /TheatreMaskArt/.test(media));
check("KONTROLA: hlas a video scény 1, bod na mape, licencia siluety", /Svetlá na javisku[^\n]*(hlas|video)/i.test(kontrola) && /snd-priecelie-silueta/.test(kontrola));

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
