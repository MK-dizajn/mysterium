// Test kroku 3a (23. 12. 2026): kapitola II, scéna 2 „Ganymedova fontána“ (bez mini hry).
// Karta miesta bez máp („Som pri fontáne“) → pátračova poznámka → úloha (nápovedy, preklepy)
// → História miesta so stmavenou fontánou → Tieňová doska II do Inventára → scéna 3
// „Rybné námestie“ (tichá zastávka). Uloženie na starej dočasnej karte po scéne 1 sa presunie na scénu 2.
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
check("kapitola II: scéna 2 „Ganymedova fontána“ po scéne 1, bez artefaktu a bez bodu na mape", ch2.scenes.length >= 3 && scene.id === "ganymedova-fontana" && scene.title === "Ganymedova fontána" && !scene.artifact && scene.mapPoint === null);
check("karta miesta: „Ďalšie miesto“, „Ganymedova fontána“, veta, „Som pri fontáne“; bez adresy a máp", scene.arrival?.cardTitle === "Ďalšie miesto" && scene.arrival.name === "Ganymedova fontána" && scene.arrival.note === "Stojí priamo pred historickou budovou divadla." && scene.arrival.arriveLabel === "Som pri fontáne" && Boolean(scene.arrival.seenFlagId) && !("mapsQuery" in scene.arrival) && !("address" in scene.arrival) && !scene.route);
check("pátračova poznámka podľa zadania", scene.cinematicText === "Najvyššia postava fontány niečo dvíha k oblohe. Postav sa tak, aby si ju dobre videl, a pozri sa jej do ruky." && scene.opening?.eyebrow === "Pátračova poznámka" && scene.opening.continueLabel === "Pokračovať" && Boolean(scene.opening.seenFlagId));
check("úloha: otázka podľa zadania, id bez odpovede", pz.question === "Čo drží Ganymedes v zdvihnutej ruke? Napíš jedno slovo." && scene.investigation?.objective === pz.question && pz.id === "kap2-fontana-ganymedes");
check("nápovedy 1 a 2 podľa zadania, 3 nápovedy", pz.hints.length === 3 && pz.hints[0] === "Ganymedes sedí na orlovi úplne hore. Pozri sa, čo dvíha nad hlavu." && pz.hints[1] === "Je to nádoba na pitie.");
check("zlá odpoveď: „Pozri sa na vrch fontány ešte raz.“", pz.wrongText === "Pozri sa na vrch fontány ešte raz.");
check("žiadny odkaz na preklad maďarského nápisu", ![scene.cinematicText, pz.question, ...pz.hints, pz.wrongText, scene.history.fullText].some(t => /maďar|preklad|nápis|podstav(ec|ca) a prečítaj/i.test(t)));
// Odpoveď je v histórii (ukáže sa až po vyriešení) v tvare 2. pádu; v teste sa nepíše, berie sa z dát.
check("história: text podľa zadania", scene.history.title === "História miesta" && scene.history.fullText === `Fontánu v roku 1888 mestu darovala Prvá bratislavská sporiteľňa, autorom je bratislavský rodák Viktor Tilgner. Na vrchole orol unáša Ganymeda, na podstavci deti s dunajskými rybami. Pôvodný prúd vody z ${pz.acceptedAnswers[0]}a v Ganymedovej ruke sa po poslednej rekonštrukcii nezachoval.`);
check("po scéne 2 ide scéna 3 „Rybné námestie“ (dočasná karta až po nej)", ch2.scenes[2]?.id === "rybne-namestie" && Boolean(ch2.upcoming?.title) && ch2.upcoming.backLabel === "Späť do menu");
const rewardActions = (scene.events ?? []).flatMap(e => e.actions.map(a => ({ ...a, trigger: e.trigger }))).filter(a => a.type === "addInventoryItem");
const plateAction = rewardActions.find(a => a.item.id === "tienova-doska-2");
const plate = plateAction?.item;
const coinAction = rewardActions.find(a => a.item.id === "minca-z-fontany");
const coin = coinAction?.item;
check("odmeny iba za mini hru (aj pri preskočení), za úlohu nič", rewardActions.length === 2 && rewardActions.every(a => a.trigger === "minigameDone") && !(scene.events ?? []).some(e => e.trigger === "puzzleSolved"));
check("doska II: bez číslice, popis podľa Miloša, výrez s fontánou, ryba na okraji", plate?.title === "Tieňová doska II" && !plate.secretCode && !plate.inspect && !plate.minigame && plate.description === "Druhá doska. Výrez ukazuje fontánu. Na okraji je vyrytá ryba." && plate.view?.art === "shadowPlate" && plate.view.numeral === "II" && plate.view.cutout === "fountain" && plate.view.rimSymbol === "fish" && Boolean(plate.view.alt));
// Číslica mince sa v teste nepíše: iba že je to jedna číslica.
check("minca: „Minca z fontány“, popis podľa Miloša, jedna číslica, okno mince (bez hľadania)", coin?.title === "Minca z fontány" && coin.description === "Stará minca. Na rube je vyrytá číslica." && /^\d$/.test(coin.secretCode ?? "") && !coin.inspect && !coin.view && !coin.minigame && coin.coinView?.alt === "Minca z fontány");
check("minca z dát scény (getSceneCodeItem): tá istá minca, pri scéne 1 nič", E.getSceneCodeItem(scene) === coin && E.getSceneCodeItem(scene1) === null);
check("karty v Histórii: minca a doska II", JSON.stringify(scene.itemNotices) === JSON.stringify([{ itemId: "minca-z-fontany", text: "Pribudlo do Inventára: Minca z fontány" }, { itemId: "tienova-doska-2", text: "Pribudlo do Inventára: Tieňová doska II" }]));

// mini hra „Oživ fontánu“: texty podľa Miloša
const mg = scene.minigame;
const spec = mg?.spec;
check("mini hra: „Oživ fontánu“, rúry, minca ako predmet s číslicou", mg?.id === "kap2-fontana-oziv" && mg.title === "Oživ fontánu" && mg.eyebrow === "Ganymedova fontána" && Boolean(mg.doneFlagId) && mg.codeItemId === "minca-z-fontany" && spec?.type === "fountainPipes");
check("mini hra: úvod, text po vyriešení, zlý dielec, „Pokračovať“ podľa zadania", spec?.intro === "Priveď vodu od bazéna až k poháru v Ganymedovej ruke. Ťukni na rúru a otočíš ju. Dielce z lišty polož do prázdnych polí." && spec.solvedText === "Fontána ožila. Z fontány vypadla minca s vyrytou číslicou." && spec.wrongText === "Táto rúra vodu neprevedie." && spec.continueLabel === "Pokračovať");
check("mini hra: nápovedy 1 a 2 podľa návrhu, 3. opisuje cestu", spec?.hints[0] === "Voda začína dole pri bazéne. Sleduj ju odspodu nahor." && spec.hints[1] === "Prasknutá ani zaslepená rúra vodu neprevedie. Tie nechaj v lište." && /hore/.test(spec.hints[2]) && /kolen/.test(spec.hints[2]));
check("mini hra: preskočenie s pokutou (nie freeSkip), pre čítačku bez pokuty", !spec?.freeSkip && spec?.accessibleFreeSkip === true);
check("mriežka 4 × 5: asi 7 otáčateľných rúr, 3 prázdne polia, lišta 5 dielcov (3 dobré, prasknutá a zaslepená)", spec?.cols === 4 && spec.rows === 5 && spec.pipes.length >= 6 && spec.pipes.length <= 8 && spec.slots.length === 3 && spec.tray.length === 5 && spec.tray.filter(k => k === "cracked").length === 1 && spec.tray.filter(k => k === "blind").length === 1);
const mgTexts = [spec.intro, ...spec.hints, spec.wrongText, spec.solvedText, spec.continueLabel, spec.boardLabel, mg.title, mg.eyebrow, coin.title, coin.description, plate.title, plate.description, plate.view.alt, ...scene.itemNotices.map(n => n.text), scene.solvedImage.alt, ch2.upcoming.title];
check("číslica mince nie je v žiadnom texte mini hry, mince, dosky ani kariet (žiadne číslice)", !mgTexts.some(t => /\d/.test(t)));
check("„horná miska“ sa inak nevolá (v textoch scény ani „misa“, „nádrž“)", ![...mgTexts, scene.history.fullText].some(t => /\bmis[ay]\b|nádrž/i.test(t)));
const pipesUi = read("components/minigames/FountainPipesGame.tsx") + read("components/chapter-two/FountainArt.tsx");
check("hra a kresba fontány neukazujú číslicu (secretCode iba ako podmienka tlačidla mince, bez <text>)", !/secretCode/.test(read("components/minigames/FountainPipesGame.tsx")) && (pipesUi.match(/secretCode/g) ?? []).length === 1 && /coinItem\.secretCode\)/.test(pipesUi) && !/<text/.test(pipesUi));
// Okno mince: číslica iba za behu z dát (secretCode), nikde napísaná.
const coinUi = read("components/chapter-two/CoinViewer.tsx"), coin3d = read("components/chapter-two/coin3d/Coin3DView.tsx"), coinArtSrc = read("components/chapter-two/coinArt.ts"), coinCtx = read("components/chapter-two/FountainCoinContext.tsx");
const allCoinCode = coinUi + coin3d + coinArtSrc + coinCtx + fountainSrcForCoin();
function fountainSrcForCoin() { return read("components/chapter-two/FountainArt.tsx") + read("components/chapter-two/FountainWater.tsx"); }
check("okno mince: číslica z dát (item.secretCode), veta „Na rube mince je vyrytá číslica: …“", /const digit = item\.secretCode \?\? "";/.test(coinUi) && coinUi.includes("`Na rube mince je vyrytá číslica: ${digit}`") && !new RegExp(`>\\s*${coin.secretCode}\\s*<|(digit|secretCode|číslica)[^\\n]{0,12}["'\`]${coin.secretCode}["'\`]`).test(allCoinCode));
check("okno mince: 3D iba s WebGL, bez ?bez3d a pri zapnutých animáciách; inak obrázok rubu a veta", /const use3D = can3D && !reducedMotion && !has3DFailed;/.test(coinUi) && /canUse3D\(\)/.test(coinUi) && coinUi.includes("data-coin-image") && /getCoinReverseSvg\(digit/.test(coinUi) && /use3D\s*\?\s*"sr-only"/.test(coinUi));
check("okno mince: 3D sa stiahne až pri otvorení, pri chybe 2D, Escape a zameranie späť", /dynamic\(\(\) => import\("\.\/coin3d\/Coin3DView"\), \{\s*ssr: false/.test(coinUi) && /InspectErrorBoundary onError=\{\(\) => setHas3DFailed\(true\)\}/.test(coinUi) && /event\.key === "Escape"/.test(coinUi) && /getElementById\(returnFocusId\)\?\.focus/.test(coinUi));
check("3D minca: spoločné diely kapitoly I bez zmeny (javisko, otáčanie, textúry), otvorí sa rubom (180°)", /from "\.\.\/\.\.\/items\/3d\/InspectStage"/.test(coin3d) && /from "\.\.\/\.\.\/items\/3d\/rotationPhysics"/.test(coin3d) && /from "\.\.\/\.\.\/items\/3d\/useSvgTexture"/.test(coin3d) && /const REVERSE_YAW = Math\.PI;/.test(coin3d) && /yaw: REVERSE_YAW/.test(coin3d) && /case "Home"/.test(coin3d));
check("líce: osemcípa hviezda (16 vrcholov = 8 lúčov), bodkovaný okraj, bez textu; rub iba s číslicou", /length: 16/.test(coinArtSrc) && /index % 2 === 0 \? outer : inner/.test(coinArtSrc) && /length: 48/.test(coinArtSrc) && (coinArtSrc.match(/<text/g) ?? []).length === 2 && !/<text/.test(coinArtSrc.slice(coinArtSrc.indexOf("getCoinObverseSvg"), coinArtSrc.indexOf("getCoinReverseSvg"))));
check("okno mince a minca bez zvukov a vibrácií", !/soundManager|vibrate/.test(coinUi + coin3d + coinArtSrc));
check("na mincu sa dá ťuknúť (aj Tab a Enter) iba pri rozsvietenej fontáne s mincou z dát; voda stojí pri otvorenom okne", /const canOpenCoin = Boolean\(lit && coin && coinItem\?\.coinView && coinItem\.secretCode\);/.test(pipesUi) && /<button[\s\S]{0,120}data-fountain-coin-button/.test(pipesUi) && /aria-label=\{`Prezrieť: \$\{coinItem\.title\}`\}/.test(pipesUi) && /h-12 w-12/.test(pipesUi) && /<FountainCoinProvider value=\{getSceneCodeItem\(scene\)\}>/.test(read("components/game/HistoryFlow.tsx")) && /coin="falling"/.test(read("components/minigames/FountainPipesGame.tsx")));
check("Inventár: „Prezrieť“ pri minci otvorí to isté okno mince", /item\.coinView && item\.secretCode && \(/.test(read("components/screens/InventoryScreen.tsx")) && /<CoinViewer\s+item=\{openCoin\}/.test(read("components/screens/InventoryScreen.tsx")) && /coinView: data\.coinView/.test(read("components/screens/InventoryScreen.tsx")));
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
const owns = (st, id) => st.inventory.filter(i => i.id === id).length;
check("pred vyriešením: doska II ani minca nie sú v Inventári", !owns(arrived, "tienova-doska-2") && !owns(arrived, "minca-z-fontany"));
const solved = E.solvePuzzle(arrived, scene, ch2.quests);
check("vyriešené bez nápovedí: +100 bodov, mini hra (História až po nej), doska ani minca ešte nie", solved.score === 200 && solved.screen === "history" && !E.isSceneMiniGameDone(solved, scene) && !owns(solved, "tienova-doska-2") && !owns(solved, "minca-z-fontany") && solved.artifacts.length === 0);
const h3 = E.revealHint(E.revealHint(E.revealHint(arrived, scene), scene), scene);
check("3 nápovedy (−5, −5, −10): +80 bodov", E.solvePuzzle(h3, scene, ch2.quests).score === 180);
check("opakované vyriešenie nepridá body", E.solvePuzzle(solved, scene, ch2.quests).score === 200);

// mini hra: herné jadro (riešenie hľadá test sám, cesta sa v teste nepíše)
const st0 = E.createFountainPipesState(spec);
check("začiatok: voda netečie k výtoku, prázdne polia prázdne, platný stav", !E.isFountainPipesSolved(spec, st0) && spec.slots.every((_, i) => E.getSlotPiece(spec, st0, i) === -1) && E.isValidFountainPipesState(st0, spec) && E.getTrayPieces(spec, st0).length === 5);
function solve(values, row, col, entry, depth = 0) {
  if (depth > spec.rows * spec.cols) return null;
  const cell = E.getFountainCell(spec, values, row, col);
  const tries = [];
  if (cell.type === "pipe") for (let r = 0; r < 4; r++) { const v = [...values]; v[cell.pipeIndex] = r; tries.push(v); }
  if (cell.type === "slot") for (const t of E.getTrayPieces(spec, values).filter(t => E.isGoodPipePiece(spec.tray[t]))) { let v = E.placeFountainPiece(spec, values, t, cell.slotIndex); for (let r = 0; r < 4; r++) { tries.push(v); v = E.rotateFountainSlot(spec, v, cell.slotIndex); } }
  for (const v of tries) {
    const c = E.getFountainCell(spec, v, row, col);
    const open = E.getPipeOpenings(c.kind, c.rotation);
    if (!open.includes(entry)) continue;
    const exit = open.find(x => x !== entry);
    if (row === spec.outlet.row && col === spec.outlet.col && exit === 0) return v;
    const [dr, dc] = [[-1, 0], [0, 1], [1, 0], [0, -1]][exit];
    const nr = row + dr, nc = col + dc;
    if (nr < 0 || nr >= spec.rows || nc < 0 || nc >= spec.cols) continue;
    const done = solve(v, nr, nc, (exit + 2) % 4, depth + 1);
    if (done) return done;
  }
  return null;
}
const win = solve(st0, spec.source.row, spec.source.col, 2);
check("mriežka sa dá vyriešiť (voda dotečie k výtoku)", Boolean(win) && E.isFountainPipesSolved(spec, win) && E.isValidFountainPipesState(win, spec));
check("riešenie potrebuje všetky 3 prázdne polia (dobré dielce) a otočenie rúr", Boolean(win) && spec.slots.every((_, i) => E.getSlotPiece(spec, win, i) !== -1) && win.slice(0, spec.pipes.length).some((r, i) => r !== st0[i]));
const bad = spec.tray.findIndex(k => !E.isGoodPipePiece(k));
check("pokazený dielec sa nepoloží (stav sa nemení)", E.placeFountainPiece(spec, st0, bad, 0) === st0 && spec.tray.filter(k => !E.isGoodPipePiece(k)).length === 2);
const good = spec.tray.map((k, i) => i).filter(i => E.isGoodPipePiece(spec.tray[i]));
const p1 = E.placeFountainPiece(spec, st0, good[0], 0);
const p2 = E.placeFountainPiece(spec, p1, good[1], 0);
check("dielec v poli: otočenie; nový dielec vráti starý do lišty", E.rotateFountainSlot(spec, p1, 0)[spec.pipes.length + spec.slots.length] === 1 && E.getSlotPiece(spec, p2, 0) === good[1] && E.getTrayPieces(spec, p2).includes(good[0]));
check("otočenie rúry o 90° (po štyroch späť)", E.rotateFountainPipe(spec, E.rotateFountainPipe(spec, E.rotateFountainPipe(spec, E.rotateFountainPipe(spec, st0, 0), 0), 0), 0).join() === st0.join() && E.rotateFountainPipe(spec, st0, 0)[0] === (st0[0] + 1) % 4);
check("poškodený uložený stav sa nepoužije", !E.isValidFountainPipesState([1, 2], spec) && !E.isValidFountainPipesState([...st0.slice(0, spec.pipes.length), bad, -1, -1, 0, 0, 0], spec) && !E.isValidFountainPipesState([...st0.slice(0, spec.pipes.length), good[0], good[0], -1, 0, 0, 0], spec));

// koniec mini hry: vyriešená / preskočená / preskočená čítačkou
const coinOf = st => st.inventory.find(i => i.id === "minca-z-fontany");
const won = E.completeSceneMiniGame(solved, scene, { skipped: false }, ch2.quests);
check("vyriešená: minca a doska II v Inventári (raz), číslica nájdená, body bez zmeny", E.isSceneMiniGameDone(won, scene) && owns(won, "minca-z-fontany") === 1 && owns(won, "tienova-doska-2") === 1 && won.foundCodeItemIds.includes("minca-z-fontany") && !won.revealedCodeItemIds.includes("minca-z-fontany") && won.score === 200 && coinOf(won)?.secretCode === coin.secretCode);
check("druhé dokončenie nič nezdvojí", E.completeSceneMiniGame(won, scene, { skipped: true }, ch2.quests) === won);
const skipped = E.completeSceneMiniGame(solved, scene, { skipped: true }, ch2.quests);
check("preskočená: −10 bodov, minca aj doska aj tak, číslica odhalená", skipped.score === 190 && owns(skipped, "minca-z-fontany") === 1 && owns(skipped, "tienova-doska-2") === 1 && skipped.revealedCodeItemIds.includes("minca-z-fontany") && skipped.skippedCodeItemIds.includes("minca-z-fontany"));
const freeSkipped = E.completeSceneMiniGame(solved, scene, { skipped: true, free: true }, ch2.quests);
check("preskočená čítačkou: bez pokuty, minca aj doska", freeSkipped.score === 200 && owns(freeSkipped, "minca-z-fontany") === 1 && owns(freeSkipped, "tienova-doska-2") === 1);
check("scéna 1: mini hra bez číslice ani predmetov ako doteraz", (() => { const a = E.solvePuzzle({ ...s, currentSceneIndex: 0, flags: {} }, scene1, ch2.quests); const b = E.completeSceneMiniGame(a, scene1, { skipped: true }); return b.score === a.score && b.inventory.length === a.inventory.length; })());
check("ryba nie je v Zápisníku symbolov (iba maska zo scény 1)", JSON.stringify(E.getFoundSymbols(ch2, won).map(x => x.id)) === JSON.stringify(["divadelna-maska"]));
const end = E.continueAfterHistory(won, ch2);
check("„Pokračovať“ po Histórii: scéna 3 (karta miesta), body ostanú", end.screen === "puzzle" && end.currentSceneIndex === 2 && end.score === won.score);
check("F5 na karte scény 3: ostane", E.repairGameProgress(game, end) === end && E.migrateUpcomingSaveToNextScene(end, ch2) === end);
const oldEnd = { ...won, screen: "finish" };
const movedTo3 = E.migrateUpcomingSaveToNextScene(oldEnd, ch2);
check("staré uloženie na dočasnej karte po scéne 2: presun na scénu 3, body ostanú", movedTo3.screen === "puzzle" && movedTo3.currentSceneIndex === 2 && movedTo3.score === won.score);
check("F5 v mini hre: ostane", E.repairGameProgress(game, solved) === solved && E.migrateUpcomingSaveToNextScene(solved, ch2) === solved);

// staré uloženie z kroku 3a: dočasná karta po scéne 2 bez mini hry → späť na mini hru
const old3a = { ...solved, screen: "finish", inventory: [...solved.inventory, plate] };
const back = E.migrateUpcomingSaveToNextScene(old3a, ch2);
check("staré uloženie (dočasná karta po scéne 2, krok 3a): späť na mini hru, body ostanú", back.screen === "history" && back.currentSceneIndex === 1 && back.score === old3a.score && !E.isSceneMiniGameDone(back, scene));
const backDone = E.completeSceneMiniGame(back, scene, { skipped: false }, ch2.quests);
check("po mini hre: doska II stále raz, minca pribudne", owns(backDone, "tienova-doska-2") === 1 && owns(backDone, "minca-z-fontany") === 1);

// 5) staré uloženie na dočasnej karte po scéne 1 → scéna 2
const oldUpcoming = { ...s, screen: "finish" };
const moved = E.migrateUpcomingSaveToNextScene(oldUpcoming, ch2);
check("staré uloženie na dočasnej karte po scéne 1: presun na scénu 2 (karta miesta), body a symbol ostanú", moved.screen === "puzzle" && moved.currentSceneIndex === 1 && moved.score === oldUpcoming.score && E.getFoundSymbols(ch2, moved).length === 1);
check("presun iba pri vyriešenej scéne a kapitole bez finále", E.migrateUpcomingSaveToNextScene({ ...oldUpcoming, flags: {} }, ch2).screen === "finish" && E.migrateUpcomingSaveToNextScene({ ...E.createNewGameState(), screen: "finish" }, game.chapters[0]).screen === "finish");
check("presun sa robí pri načítaní uloženej hry", /migrateUpcomingSaveToNextScene\(\s*migrateFinishedSaveToFinale\(chapter, repairedState\),\s*chapter\s*\)/.test(read("engine/gameStorage.ts")));

// 6) obrazovky
const flow = read("components/game/PuzzleFlow.tsx"), history = read("components/screens/HistoryScreen.tsx"), arrivalScreen = read("components/screens/SceneArrivalScreen.tsx"), css = read("app/globals.css"), fountain = read("components/chapter-two/FountainArt.tsx");
check("karta miesta pred pátračovou poznámkou (príznak po „Som pri fontáne“)", /scene\.arrival && !gameState\.flags\[scene\.arrival\.seenFlagId\]/.test(flow) && flow.indexOf("<SceneArrivalScreen") < flow.indexOf("<SceneOpeningScreen") && arrivalScreen.includes("data-scene-arrival"));
check("karta miesta: mapy iba keď ich má scéna v dátach (scéna 2 nie), bez adresy", /arrival\.mapsLabel && arrival\.mapsQuery/.test(arrivalScreen) && !/address/i.test(arrivalScreen) && !scene.arrival.mapsLabel);
check("História: fontána rozsvietená (História je až po mini hre) a karty predmetov z dát", /scene\.solvedImage\?\.art === "fountain"/.test(history) && /<FountainArt\s+lit=\{Boolean\(scene\.minigame\)\}\s+coin=\{scene\.minigame\?\.codeItemId \? "resting" : undefined\}/.test(history) && history.includes("data-item-notice"));
const page = read("app/page.tsx"), historyFlow = read("components/game/HistoryFlow.tsx"), frame = read("components/minigames/MiniGame.tsx"), inventory = read("components/screens/InventoryScreen.tsx"), game2 = read("components/minigames/FountainPipesGame.tsx");
check("koniec mini hry posiela výsledok (preskočenie, čítačka) do herného jadra", /onMiniGameComplete=\{\(result\) =>[\s\S]{0,200}completeSceneMiniGame\(\s*currentState,\s*currentScene,\s*result,\s*currentChapter\.quests\s*\)/.test(page) && /onMiniGameComplete: \(result: \{ skipped: boolean; free\?: boolean \}\) => void/.test(historyFlow));
check("spoločný rám: hra s rúrami, po vyriešení bez nápovedy a preskočenia", frame.includes("<FountainPipesGame") && /spec\.type === "fountainPipes" && isFountainPipesSolved\(spec, values\)/.test(frame) && /isValidFountainPipesState\(saved, spec\) \? saved : createFountainPipesState\(spec\)/.test(frame));
check("Inventár: číslica iba v podrobnostiach predmetu v kapitole bez zámkov", /codeNotebook\.length === 0 && !slot && isDigitFound/.test(inventory) && inventory.includes("data-item-digit"));
check("hra: zvuky otočenia, vody a mince; zlý dielec so zvukom a textom", /soundManager\.play\("pipe-rotate"\)/.test(game2) && /soundManager\.play\("fountain-water-flow"\)/.test(game2) && /soundManager\.play\("fountain-coin-drop"\)/.test(game2) && /soundManager\.play\("minigame-wrong"\)/.test(game2) && game2.includes("spec.wrongText"));
check("hra: voda sa rozleje 1,2 s, pri vypnutých animáciách hneď; klávesnica šípkami", /FLOW_MS = 1200/.test(game2) && /prefersReducedMotion\(\) \? 0 : FLOW_MS/.test(game2) && /ArrowUp/.test(game2) && /tabIndex=\{key === activeKey \? 0 : -1\}/.test(game2));
check("fontána: voda na plátne pri rozsvietení, minca padá 1 s (v Histórii leží); pri vypnutých animáciách bez pohybu", /\{lit && <FountainWater paused=\{isCoinOpen\} \/>\}/.test(fountain) && fountain.includes("data-fountain-coin") && /\.fountain-art \.fountain-coin \{\s*animation: fountain-coin-fall 1s/.test(css) && /\.fountain-art \.fountain-coin\.is-resting \{\s*animation: none;/.test(css) && /prefers-reduced-motion: reduce\) \{[\s\S]{0,200}\.fountain-art \.fountain-coin \{\s*animation: none;/.test(css) && !/fountain-stream/.test(css + fountain));
const water = read("components/chapter-two/FountainWater.tsx");
const waterCode = water.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
check("voda: pramienky, odlesky, kvapky, rozstrek, kruhy a hmla", /createStrands/.test(water) && /Odlesky/.test(water) && /spawnDrop/.test(water) && /spawnSplash/.test(water) && /ctx\.ellipse\(ripple\.x/.test(water) && /createMistSprite/.test(water));
check("voda: oblúky priamo z nádoby v ruke (aj dopredu), závoj vpredu, vlniaca sa hladina bazéna mimo podstavca", /const SOURCE: Point = \[533, 92\];/.test(water) && (water.match(/curve: \[SOURCE,/g) ?? []).length === 4 && /alpha: 0\.5 \}/.test(water) && /function drawPool/.test(water) && /ctx\.clip\("evenodd"\)/.test(water) && /drawPool\(ctx, scene, time\)/.test(water) && /POOL_STREAMS = STREAMS\.filter/.test(water));
check("voda: strop častíc 40 (mobil) a 70, najviac 12 kruhov, asi 40 snímok za sekundu, ostrosť najviac 1,5", /MAX_PARTICLES_SMALL = 40;/.test(water) && /MAX_PARTICLES_LARGE = 70;/.test(water) && /MAX_RIPPLES = 12;/.test(water) && /MIN_FRAME_MS = 24;/.test(water) && /MAX_DPR = 1\.5;/.test(water) && /rect\.width < 500 \? MAX_PARTICLES_SMALL : MAX_PARTICLES_LARGE/.test(water));
check("voda: zastaví sa pri skrytej stránke, mimo obrazovky a pri otvorenej minci", /document\.addEventListener\("visibilitychange", update\)/.test(water) && /new IntersectionObserver/.test(water) && /!document\.hidden && isOnScreen && !pausedRef\.current/.test(water) && /cancelAnimationFrame/.test(water));
check("voda: pri vypnutých animáciách jeden pokojný obrázok bez slučky", /prefers-reduced-motion: reduce/.test(water) && /if \(isStill\(\)\) \{\s*stop\(\);[\s\S]{0,160}drawStill\(/.test(water));
check("voda: bezpečné pre Safari (bez filtrov, OffscreenCanvas a zvukov), plátno skryté pre čítačku", !/\.filter\s*=|OffscreenCanvas|soundManager|vibrate/.test(waterCode) && /aria-hidden="true"/.test(water) && /pointer-events-none/.test(water));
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
