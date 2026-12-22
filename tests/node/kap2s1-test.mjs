// Test krokov 2a a 2b (22. 12. 2026): kapitola II, scéna 1 „Svetlá na javisku“.
// Karta „Som pri divadle“ → pátračova poznámka → mini hra (štítky k pásmam priečelia, nápovedy zadarmo,
// preskočenie −10 bodov z bodov za úlohu, pre čítačku bez pokuty) → úloha (nápovedy, zlá odpoveď, poznámka pri lešení)
// → história až po vyriešení → symbol masky v Zápisníku symbolov a pokojný obrázok → dočasná karta.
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
check("kapitola II: scéna 1 „Svetlá na javisku“, historická budova, bez artefaktu", ch2.scenes.length === 1 && scene.title === "Svetlá na javisku" && scene.location === "Historická budova SND" && !scene.artifact && scene.mapPoint === null);
check("karta: „Som pri divadle“ a „Späť do menu“, adresa ako v úvode", p.arriveLabel === "Som pri divadle" && p.backLabel === "Späť do menu" && p.place.address === "Hviezdoslavovo námestie 1" && p.place.mapsButtonLabel === "Otvoriť v mapách");
check("pátračova poznámka (úvodná obrazovka, „Pokračovať“)", scene.cinematicText === "Divadlo sa nezačína oponou, ale pohľadom. Predtým než rozsvietiš scénu, nauč sa pomenovať, čo na priečelí vidíš." && scene.opening?.eyebrow === "Pátračova poznámka" && scene.opening.continueLabel === "Pokračovať" && Boolean(scene.opening.seenFlagId));
check("bez citátu „Hlas pátrača“ a bez hlasu a videa (pribudnú neskôr)", scene.voiceLine === "" && !scene.voiceLineAudioSrc && !scene.cinematicAudioSrc && !scene.guardianVideo);
check("úloha: otázka", pz.question === "Koľko medailónov s bustami zdobí priečelie?" && scene.investigation?.objective === pz.question);
check("nápovedy 1 a 2 podľa zadania, 3 nápovedy", pz.hints.length === 3 && pz.hints[0] === "Pozri sa nad balkón, nie dole k vchodom." && pz.hints[1] === "Zrátaj aj tie na zaoblených bokoch priečelia.");
check("zlá odpoveď a poznámka pri lešení", pz.wrongText === "Pozri sa na priečelie ešte raz." && pz.fieldNote === "Ak ti niečo zakrýva pohľad, postav sa bližšie k fontáne.");
check("dočasná karta po scéne 1", ch2.upcoming?.title === "Ďalšia zastávka: Ganymedova fontána – pripravujeme" && ch2.upcoming.backLabel === "Späť do menu");
const mg = scene.minigame, spec = mg?.spec;
check("mini hra: „Svetlá na javisku“ (stageLights), príznaky hotovo a preskočené", mg?.id === "kap2-divadlo-svetla" && mg.title === "Svetlá na javisku" && spec?.type === "stageLights" && Boolean(mg.doneFlagId) && Boolean(mg.skippedFlagId) && mg.doneFlagId !== mg.skippedFlagId);
check("mini hra: úvod podľa zadania", spec.intro === "Priraď každý štítok k časti priečelia. Potiahni ho, alebo ťukni na štítok a potom na pásmo.");
check("mini hra: zlé pásmo, všetko svieti, „Pokračovať“", spec.wrongText === "Sem to nepatrí. Skús iné pásmo." && spec.solvedText === "Priečelie svieti. Teraz sa na budovu pozri naozaj, tentoraz bez štítkov." && spec.continueLabel === "Pokračovať");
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
const medal = shapes.match(/data-stage-zone="medailony"[\s\S]*?<\/g>/)?.[0] ?? "";
check("pásmo medailónov je iba pás (jeden tvar, bez jednotlivých medailónov)", (medal.match(/className="zone"/g) ?? []).length === 1 && !/<circle|<ellipse/.test(medal));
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
check("„Pokračovať“ po histórii: koniec hotových scén (dočasná karta)", after.screen === "finish");
check("F5 na dočasnej karte: ostane, symbol ostane", E.repairGameProgress(game, after) === after && E.getFoundSymbols(ch2, after).length === 1);

// 4b) mini hra (engine)
const Z = E.STAGE_LIGHTS_ZONES;
check("pásma zhora nadol ako v kresbe", JSON.stringify(Z) === JSON.stringify(["sudosie", "napis", "medailony", "balkon", "vchody"]));
check("začiatok: všetko tmavé; uložený stav: iba rôzne pásma 0–4 vzostupne", JSON.stringify(E.createStageLightsState()) === "[]" && E.isValidStageLightsState([0, 4]) && !E.isValidStageLightsState([4, 0]) && !E.isValidStageLightsState([1, 1]) && !E.isValidStageLightsState([5]) && !E.isValidStageLightsState("x") && !E.isValidStageLightsState([0, 1, 2, 3, 4, 0]));
check("správny štítok rozsvieti pásmo, zlý nič nezmení", JSON.stringify(E.placeStageLabel([], "vchody", 4)) === "[4]" && JSON.stringify(E.placeStageLabel([4], "sudosie", 0)) === "[0,4]" && JSON.stringify(E.placeStageLabel([], "balkon", 0)) === "[]" && JSON.stringify(E.placeStageLabel([4], "vchody", 4)) === "[4]");
let lit = [];
for (const z of ["napis", "vchody", "sudosie", "balkon"]) lit = E.placeStageLabel(lit, z, Z.indexOf(z));
check("všetko svieti až po piatom pásme", !E.isStageLightsSolved(lit) && E.isStageLightsSolved(E.placeStageLabel(lit, "medailony", 2)) && JSON.stringify(E.getLitStageZones([0, 4])) === JSON.stringify(["sudosie", "vchody"]));
const atGame = { ...s, flags: { ...s.flags, [scene.opening.seenFlagId]: true } };
check("po poznámke: mini hra ešte nie je hotová (úloha počká)", !E.isSceneMiniGameDone(atGame, scene) && E.isSceneMiniGameDone(atGame, game.chapters[0].scenes[0]));
const saved = E.setMinigameState(atGame, mg.id, { hintsRead: 3, values: [0, 4] });
check("F5 uprostred hry: stav (pásma, nápovedy) ostane, oprava ho nemení", JSON.stringify(E.getSceneMiniGameState(E.repairGameProgress(game, saved), scene)) === JSON.stringify({ hintsRead: 3, values: [0, 4] }) && saved.score === atGame.score);
const done = E.completeSceneMiniGame(saved, scene, { skipped: false });
check("vyriešená mini hra: hotová, bez pokuty, body bez zmeny", E.isSceneMiniGameDone(done, scene) && E.getSceneMiniGamePenalty(done, scene) === 0 && done.score === saved.score);
check("vyriešená mini hra + úloha po 3 nápovedách: 80 bodov", E.solvePuzzle(E.revealHint(E.revealHint(E.revealHint(done, scene), scene), scene), scene, ch2.quests).score === 80);
const paid = E.completeSceneMiniGame(atGame, scene, { skipped: true });
check("preskočená mini hra (−10): hotová, pokuta sa zapamätá", E.isSceneMiniGameDone(paid, scene) && paid.flags[mg.skippedFlagId] === true && E.getSceneMiniGamePenalty(paid, scene) === 10);
check("preskočená mini hra: úloha bez nápovedí 90 bodov, po 3 nápovedách 70", E.solvePuzzle(paid, scene, ch2.quests).score === 90 && E.solvePuzzle(E.revealHint(E.revealHint(E.revealHint(paid, scene), scene), scene), scene, ch2.quests).score === 70);
check("preskočená mini hra aj pri 0 bodoch na začiatku kapitoly: pokuta sa nestratí", paid.score === 0 && E.solvePuzzle(paid, scene, ch2.quests).score === 90);
const free = E.completeSceneMiniGame(atGame, scene, { skipped: true, free: true });
check("čítačka: preskočenie bez pokuty (100 bodov)", E.isSceneMiniGameDone(free, scene) && !free.flags[mg.skippedFlagId] && E.solvePuzzle(free, scene, ch2.quests).score === 100);
check("hotová mini hra sa druhým dokončením nezmení", E.completeSceneMiniGame(done, scene, { skipped: true }) === done);
check("kapitola I: úloha bez mini hry scény, body bez zmeny", E.getSceneMiniGamePenalty({ ...E.createNewGameState(), flags: { [mg.skippedFlagId]: true } }, game.chapters[0].scenes[0]) === 0);

// 5) obrazovky
const page = read("app/page.tsx"), puzzle = read("components/screens/PuzzleScreen.tsx"), history = read("components/screens/HistoryScreen.tsx"), inv = read("components/screens/InventoryScreen.tsx"), menu = read("components/screens/ChapterMenuScreen.tsx"), flow = read("components/game/PuzzleFlow.tsx"), prologueScreen = read("components/screens/ChapterPrologueScreen.tsx"), css = read("app/globals.css");
check("karta: „Som pri …“ iba keď kapitola má scény", /onArrive=\{\s*currentScene/.test(page) && /onArrive && prologue\.arriveLabel/.test(prologueScreen));
check("úvodná obrazovka scény pred úlohou (príznak po „Pokračovať“)", /opening && !gameState\.flags\[opening\.seenFlagId\]/.test(flow) && flow.includes("<SceneOpeningScreen"));
check("úloha: vlastný text zlej odpovede, poznámka pod úlohou, bez prázdneho citátu", puzzle.includes("scene.puzzle.wrongText") && puzzle.includes("data-field-note") && /\{scene\.voiceLine && \(/.test(puzzle) && /\{!scene\.opening && \(/.test(puzzle));
check("história: obrázok, symbol; artefakt a ďalšia stopa iba ak sú", history.includes("data-solved-image") && history.includes("data-symbol-reward") && /\{scene\.artifact && \(/.test(history) && /scene\.nextReflection \|\| clue \|\| scene\.route/.test(history));
check("Inventár: Zápisník symbolov iba s nájdenými, Zápisník kódov iba so zámkami", /symbols\.length > 0 && <SymbolNotebook/.test(inv) && /codeNotebook\.length > 0 && <CodeNotebook/.test(inv));
check("dočasná karta namiesto záveru; menu „Rozohraná“, nie „Dokončená“", page.includes("<ChapterUpcomingScreen") && /unfinishedChapterIds=\{mysteriumGame\.chapters[\s\S]{0,80}chapter\.upcoming/.test(page) && /!unfinishedChapterIds\.includes\(chapter\.id\)/.test(menu));
const mgGame = read("components/minigames/StageLightsGame.tsx"), shell = read("components/minigames/MiniGame.tsx"), mgScreen = read("components/screens/SceneMiniGameScreen.tsx"), sm = read("lib/soundManager.ts");
check("poradie: úvodná obrazovka → mini hra → úloha", /seenFlagId\]\s*\?[\s\S]*<SceneOpeningScreen[\s\S]*sceneMiniGame && !isSceneMiniGameDone\(gameState, scene\)\s*\?[\s\S]*<SceneMiniGameScreen[\s\S]*<PuzzleScreen/.test(flow));
check("mini hra scény: spoločný rám (nápovedy, preskočenie, čítačka) bez číslice a schránky", mgScreen.includes("<MiniGame") && !/digit=/.test(mgScreen) && /digit\?: string/.test(shell) && /if \(digit === undefined\) \{\s*onComplete\(nextResult\)/.test(shell) && /spec\.type === "stageLights"\s*\?\s*spec\.skipText/.test(shell));
check("rozsvietené priečelie: bez nápovedy a preskočenia, iba „Pokračovať“", /isBoardDone = spec\.type === "stageLights" && isStageLightsSolved\(values\)/.test(shell) && /isBoardDone \? null/.test(shell));
check("hra: potiahnutie aj ťuknutie štítok + pásmo, vybraný štítok aria-pressed, pásma ako tlačidlá", /setPointerCapture/.test(mgGame) && /elementFromPoint/.test(mgGame) && /aria-pressed=\{selected === label\.zone\}/.test(mgGame) && /data-stage-target=\{index\}/.test(mgGame) && /onClick=\{\(\) => tapZone\(index\)\}/.test(mgGame) && /touch-none/.test(mgGame));
check("hra: zlé pásmo – zvuk a vibrácia; správne – zvuk pásma, na konci celé priečelie", /soundManager\.play\("minigame-wrong"\);\s*vibrate\(HAPTIC\.wrong\)/.test(mgGame) && /soundManager\.play\("stage-zone-lit"\)/.test(mgGame) && /soundManager\.play\("stage-all-lit"\)/.test(mgGame));
check("zvuky mini hry sú iba pripravené miesta (ready: false)", /"stage-zone-lit": \{[^}]*ready: false/.test(sm) && /"stage-all-lit": \{[^}]*ready: false/.test(sm) && /`stage-zone-lit\.mp3`[^\n]*chýba/.test(read("docs/ZOZNAM-ZVUKOV.md")));
check("vibrácia iba kde ju prehliadač vie (Android áno, iPhone nie)", /typeof navigator\.vibrate !== "function"/.test(read("lib/haptics.ts")));
check("rozsvietenie: trieda „lit“, pri vypnutých animáciách bez prechodu", /\.stage-art \.stage-zone\.lit \.zone/.test(css) && /prefers-reduced-motion[^{]*\{\s*\.stage-art \.zone,\s*\.stage-art \.zs\s*\{\s*transition: none/.test(css));

// 6) dokumenty
const media = read("docs/MEDIA-LICENCIE.md"), kontrola = read("docs/KONTROLA-PRED-VYDANIM.md");
check("MEDIA-LICENCIE: silueta (Claude, neoverené), kresby masky a priečelia v kóde", /snd-priecelie-silueta\.svg[^\n]*Claude[^\n]*NEOVERENÉ/.test(media) && /TheatreMaskArt/.test(media));
check("KONTROLA: hlas a video scény 1, bod na mape, licencia siluety", /Svetlá na javisku[^\n]*(hlas|video)/i.test(kontrola) && /snd-priecelie-silueta/.test(kontrola));

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
