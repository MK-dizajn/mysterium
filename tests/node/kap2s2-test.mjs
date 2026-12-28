// Test kroku 3a (23. 12. 2026): kapitola II, scéna 2 „Ganymedova fontána“ (bez mini hry).
// Karta miesta bez máp („Som pri fontáne“) → pátračova poznámka → úloha (nápovedy, preklepy)
// → História miesta so stmavenou fontánou → Tieňová doska II do Inventára → scéna 3
// „Rybné námestie“ (tichá zastávka). Uloženie na starej dočasnej karte po scéne 1 sa presunie na scénu 2.
// Odpoveď úlohy sa v teste nepíše: berie sa z dát (acceptedAnswers).
// 23. 12. 2026: nové kresby mince (líce s fontánou, rub s priečelím a číslicou v krúžku),
// okno mince otvorené lícom; Tieňová doska II až po obrade s mincou na spodnej obruči (keyRitual).
// Číslica mince sa v teste nepíše: berie sa z dát (secretCode).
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
check("odmeny: minca za mini hru (aj pri preskočení), doska II až po vložení mince (keyUsed), za úlohu nič", rewardActions.length === 2 && coinAction?.trigger === "minigameDone" && plateAction?.trigger === "keyUsed" && !(scene.events ?? []).some(e => e.trigger === "puzzleSolved"));
const ritual = scene.keyRitual;
check("obrad s mincou: kľúč = minca, odmena = doska II, príznak, texty podľa návrhu", ritual?.keyItemId === "minca-z-fontany" && ritual.rewardItemId === "tienova-doska-2" && ritual.doneFlagId === "kap2_fontana_vyklenok_otvoreny" && ritual.buttonLabel === "Vložiť mincu" && ritual.prompt === "Na obruči fontány sa objavil okrúhly výklenok. Ťukni naň." && ritual.playingText === "Minca zapadla do výklenku. Kus kamennej steny sa odsúva.");
check("obrad: výklenok na hornej ploche spodnej obruče, pod ním kus bočnej steny (súradnice obrázka)", /const RECESS = \{ x: 500, y: 1042, r: 16 \};/.test(read("components/chapter-two/FountainArt.tsx")) && /const SLAB = \{ x: 500, y: 1098, width: 76, height: 46 \};/.test(read("components/chapter-two/FountainArt.tsx")));
check("doska II: bez číslice, popis podľa Miloša, výrez s fontánou, ryba na okraji", plate?.title === "Tieňová doska II" && !plate.secretCode && !plate.inspect && !plate.minigame && plate.description === "Druhá doska. Výrez ukazuje fontánu. Na okraji je vyrytá ryba." && plate.view?.art === "shadowPlate" && plate.view.numeral === "II" && plate.view.cutout === "fountain" && plate.view.rimSymbol === "fish" && Boolean(plate.view.alt));
// Číslica mince sa v teste nepíše: iba že je to jedna číslica.
check("minca: „Minca z fontány“, popis podľa Miloša, jedna číslica, okno mince (bez hľadania)", coin?.title === "Minca z fontány" && coin.description === "Stará minca. Na líci je fontána, na rube priečelie divadla." &&/^\d$/.test(coin.secretCode ?? "") && !coin.inspect && !coin.view && !coin.minigame && coin.coinView?.alt === "Minca z fontány");
check("minca z dát scény (getSceneCodeItem): tá istá minca, pri scéne 1 nič", E.getSceneCodeItem(scene) === coin && E.getSceneCodeItem(scene1) === null);
check("karty v Histórii (po obrade): minca späť v Inventári a doska II", JSON.stringify(scene.itemNotices) === JSON.stringify([{ itemId: "minca-z-fontany", text: "Minca z fontány sa vrátila do Inventára" }, { itemId: "tienova-doska-2", text: "Pribudlo do Inventára: Tieňová doska II" }]));

// mini hra „Oživ fontánu“: texty podľa Miloša
const mg = scene.minigame;
const spec = mg?.spec;
check("mini hra: „Oživ fontánu“, rúry, minca ako predmet s číslicou", mg?.id === "kap2-fontana-oziv" && mg.title === "Oživ fontánu" && mg.eyebrow === "Ganymedova fontána" && Boolean(mg.doneFlagId) && mg.codeItemId === "minca-z-fontany" && spec?.type === "fountainPipes");
check("mini hra: úvod, text po vyriešení, zlý dielec, „Pokračovať“ podľa zadania", spec?.intro === "Priveď vodu od bazéna až k poháru v Ganymedovej ruke. Ťukni na rúru a otočíš ju. Dielce z lišty polož do prázdnych polí." && spec.solvedText === "Fontána ožila. Z fontány vypadla minca s vyrytou číslicou." && spec.wrongText === "Táto rúra vodu neprevedie." && spec.continueLabel === "Pokračovať");
check("mini hra: nápovedy 1 a 2 podľa návrhu, 3. opisuje cestu", spec?.hints[0] === "Voda začína dole pri bazéne. Sleduj ju odspodu nahor." && spec.hints[1] === "Prasknutá ani zaslepená rúra vodu neprevedie. Tie nechaj v lište." && /hore/.test(spec.hints[2]) && /kolen/.test(spec.hints[2]));
check("mini hra: preskočenie s pokutou (nie freeSkip), pre čítačku bez pokuty", !spec?.freeSkip && spec?.accessibleFreeSkip === true);
check("mriežka 4 × 5: asi 7 otáčateľných rúr, 3 prázdne polia, lišta 5 dielcov (3 dobré, prasknutá a zaslepená)", spec?.cols === 4 && spec.rows === 5 && spec.pipes.length >= 6 && spec.pipes.length <= 8 && spec.slots.length === 3 && spec.tray.length === 5 && spec.tray.filter(k => k === "cracked").length === 1 && spec.tray.filter(k => k === "blind").length === 1);
const mgTexts = [spec.intro, ...spec.hints, spec.wrongText, spec.solvedText, spec.continueLabel, spec.boardLabel, mg.title, mg.eyebrow, coin.title, coin.description, plate.title, plate.description, plate.view.alt, ...scene.itemNotices.map(n => n.text), scene.solvedImage.alt, ch2.upcoming.title, ritual.prompt, ritual.buttonLabel, ritual.playingText];
check("číslica mince nie je v žiadnom texte mini hry, mince, dosky ani kariet (žiadne číslice)", !mgTexts.some(t => /\d/.test(t)));
check("„horná miska“ sa inak nevolá (v textoch scény ani „misa“, „nádrž“)", ![...mgTexts, scene.history.fullText].some(t => /\bmis[ay]\b|nádrž/i.test(t)));
const pipesUi = read("components/minigames/FountainPipesGame.tsx") + read("components/chapter-two/FountainArt.tsx");
check("hra a kresba fontány neukazujú číslicu (secretCode iba ako podmienka tlačidla mince, bez <text>)", !/secretCode/.test(read("components/minigames/FountainPipesGame.tsx")) && (pipesUi.match(/secretCode/g) ?? []).length === 1 && /coinItem\.secretCode\)/.test(pipesUi) && !/<text/.test(pipesUi));
// Okno mince: číslica iba za behu z dát (secretCode), nikde napísaná.
const coinUi = read("components/chapter-two/CoinViewer.tsx"), coin3d = read("components/chapter-two/coin3d/Coin3DView.tsx"), coinArtSrc = read("components/chapter-two/coinArt.ts"), coinCtx = read("components/chapter-two/FountainCoinContext.tsx");
const allCoinCode = coinUi + coin3d + coinArtSrc + coinCtx + fountainSrcForCoin();
function fountainSrcForCoin() { return read("components/chapter-two/FountainArt.tsx") + read("components/chapter-two/FountainWater.tsx"); }
check("okno mince: číslica z dát (item.secretCode), veta „Na rube mince je vyrytá číslica: …“", /const digit = item\.secretCode \?\? "";/.test(coinUi) && coinUi.includes("`Na rube mince je vyrytá číslica: ${digit}`") && !new RegExp(`>\\s*${coin.secretCode}\\s*<|(digit|secretCode|číslica)[^\\n]{0,12}["'\`]${coin.secretCode}["'\`]`).test(allCoinCode));
check("okno mince: 3D iba s WebGL, bez ?bez3d a pri zapnutých animáciách; inak obrázky líca a rubu a veta", /const use3D = can3D && !reducedMotion && !has3DFailed;/.test(coinUi) && /canUse3D\(\)/.test(coinUi) && coinUi.includes("data-coin-image={side}") && /\["obverse", "Líce", getCoinObverseSvg\(\)\]/.test(coinUi) && /\["reverse", "Rub", getCoinReverseSvg\(digit\)\]/.test(coinUi) && /use3D\s*\?\s*"sr-only"/.test(coinUi) && coinUi.includes("Prezri si aj rub."));
check("okno mince: 3D sa stiahne až pri otvorení, pri chybe 2D, Escape a zameranie späť", /dynamic\(\(\) => import\("\.\/coin3d\/Coin3DView"\), \{\s*ssr: false/.test(coinUi) && /InspectErrorBoundary onError=\{\(\) => setHas3DFailed\(true\)\}/.test(coinUi) && /event\.key === "Escape"/.test(coinUi) && /getElementById\(returnFocusId\)\?\.focus/.test(coinUi));
check("3D minca: spoločné diely kapitoly I bez zmeny (javisko, otáčanie, textúry), otvorí sa lícom (0°), Home späť na líce", /from "\.\.\/\.\.\/items\/3d\/InspectStage"/.test(coin3d) && /from "\.\.\/\.\.\/items\/3d\/rotationPhysics"/.test(coin3d) && /from "\.\.\/\.\.\/items\/3d\/useSvgTexture"/.test(coin3d) && /const OBVERSE_YAW = 0;/.test(coin3d) && /yaw: OBVERSE_YAW/.test(coin3d) && /case "Home"[\s\S]{0,120}snapToYaw\(state, OBVERSE_YAW/.test(coin3d) && !/REVERSE_YAW|Math\.PI;/.test(coin3d.replace(/rotation=\{\[0, Math\.PI, 0\]\}/, "")));
check("3D minca: textúry v dvojnásobnom rozlíšení (1024), kresby zväčšené cez šírku a výšku SVG", /COIN_TEXTURE_SIZE = 1024;/.test(coinArtSrc) && /getCoinObverseSvg\(COIN_TEXTURE_SIZE\)/.test(coin3d) && /getCoinReverseSvg\(digit, COIN_TEXTURE_SIZE\)/.test(coin3d));
// Nové kresby mince (Claude pre Mysterium): zdroj v docs/nahlady, v hre modul coinFaces.ts bez skrytých dát.
const faces = read("components/chapter-two/coinFaces.ts");
const srcLice = read("docs/nahlady/minca-lice-fontana.svg"), srcRub = read("docs/nahlady/minca-rub-snd.svg");
const faceStrings = [...faces.matchAll(/^  (".*");$/gm)].map(m => JSON.parse(m[1]));
check("kresby mince: zdroje v docs/nahlady bez skrytého bloku dát (metadata, c2pa)", srcLice.length > 1000 && srcRub.length > 1000 && !/metadata|c2pa/i.test(srcLice + srcRub + faces));
check("kresby mince: modul coinFaces.ts = zdrojové súbory bez zalomení riadkov", faceStrings.length === 2 && faceStrings[0] === srcLice.replace(/\r?\n/g, "").trim() && faceStrings[1] === srcRub.replace(/\r?\n/g, "").trim());
check("kresby mince: bez filtrov, textu, obrázkov a písma (farby pevne zadané)", !/<filter|filter=|<text|<image|<use|font-family/.test(srcLice + srcRub));
check("rub: prázdny krúžok na číslicu pod priečelím (256, 402, polomer 25)", /<circle cx="256" cy="402" r="25"/.test(srcRub));
check("líce: hviezda a lúče sú preč, kresba z coinFaces; číslica iba na rube v krúžku (256, 402)", !/getStarPoints|length: 16|polygon/.test(coinArtSrc) && /from "\.\/coinFaces"/.test(coinArtSrc) && /const DIGIT_SLOT = \{ x: 256, y: 402 \};/.test(coinArtSrc) && (coinArtSrc.match(/<text/g) ?? []).length === 3 && !/<text/.test(coinArtSrc.slice(coinArtSrc.indexOf("export function getCoinObverseSvg"), coinArtSrc.indexOf("export function getCoinReverseSvg"))));
// Kresba líca a rubu musí byť platné XML (inak sa obrázok ani 3D textúra nenačíta): každý atribút má hodnotu.
const coinArtMod = await import("./components/chapter-two/coinArt.ts");
const tagsOk = svg => (svg.replace(/"[^"]*"/g, '""').match(/<[a-zA-Z][^>]*>/g) ?? []).every(t => /^\s*\/?\s*$/.test(t.slice(1, -1).replace(/^[\w:-]+/, "").replace(/\s+[\w:.-]+=""/g, "")));
const testReverse = coinArtMod.getCoinReverseSvg("7", 1024);
check("kresby mince: líce aj rub s ukážkovou číslicou sú platné XML (každý atribút s hodnotou), rozmer 1024", tagsOk(coinArtMod.getCoinObverseSvg()) && tagsOk(testReverse) && testReverse.includes('width="1024" height="1024"') && (testReverse.match(/>7<\/text>/g) ?? []).length === 3 && testReverse.trim().endsWith("</svg>"));
check("rub: vyrytá číslica nenápadná (vo farbe mince, tmavá drážka a svetlá hrana, bez filtra)", /fill="#c49a4e"/.test(coinArtSrc) && /fill="#2e1f0b" fill-opacity="0\.75"/.test(coinArtSrc) && /fill="#f3dca0" fill-opacity="0\.45"/.test(coinArtSrc) && !/filter/.test(coinArtSrc.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "")));
check("okno mince a minca bez zvukov a vibrácií", !/soundManager|vibrate/.test(coinUi + coin3d + coinArtSrc));
check("na mincu sa dá ťuknúť (aj Tab a Enter) iba pri rozsvietenej fontáne s mincou z dát; voda stojí pri otvorenom okne", /const canOpenCoin = Boolean\(lit && coin && !isRitualActive && coinItem\?\.coinView && coinItem\.secretCode\);/.test(pipesUi) && /<button[\s\S]{0,120}data-fountain-coin-button/.test(pipesUi) && /aria-label=\{`Prezrieť: \$\{coinItem\.title\}`\}/.test(pipesUi) && /h-12 w-12/.test(pipesUi) && /<FountainCoinProvider value=\{getSceneCodeItem\(scene\)\}>/.test(read("components/game/HistoryFlow.tsx")) && /coin="falling"/.test(read("components/minigames/FountainPipesGame.tsx")));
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
check("doska, obrázok, obrad a dočasná karta neprezrádzajú odpoveď", ![plate?.title, plate?.description, plate?.view?.alt, scene.solvedImage.alt, ch2.upcoming.title, ...scene.itemNotices.map(n => n.text), ritual.prompt, ritual.buttonLabel, ritual.playingText, coin.description].some(leaks));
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
const wonMg = E.completeSceneMiniGame(solved, scene, { skipped: false }, ch2.quests);
check("vyriešená: minca v Inventári (raz), doska II ešte nie, číslica nájdená, body bez zmeny", E.isSceneMiniGameDone(wonMg, scene) && owns(wonMg, "minca-z-fontany") === 1 && owns(wonMg, "tienova-doska-2") === 0 && wonMg.foundCodeItemIds.includes("minca-z-fontany") && !wonMg.revealedCodeItemIds.includes("minca-z-fontany") && wonMg.score === 200 && coinOf(wonMg)?.secretCode === coin.secretCode);
check("druhé dokončenie nič nezdvojí", E.completeSceneMiniGame(wonMg, scene, { skipped: true }, ch2.quests) === wonMg);
// Obrad s mincou: pred mini hrou nič; po nej čaká; vloženie dá dosku raz, minca ostáva s tou istou číslicou z dát.
check("obrad: pred koncom mini hry sa mincu vložiť nedá", E.insertSceneKey(solved, scene, ch2.quests) === solved && !E.isKeyRitualPending(solved, scene) && !E.isKeyRitualDone(solved, scene));
check("obrad: po mini hre čaká na mincu (F5 ostane)", E.isKeyRitualPending(wonMg, scene) && E.repairGameProgress(game, wonMg) === wonMg && E.migrateKeyRitualSave(wonMg, ch2, ch2.quests) === wonMg);
const won = E.insertSceneKey(wonMg, scene, ch2.quests);
check("obrad: po vložení doska II raz, minca ostáva v Inventári s číslicou z dát, body ani číslica sa nemenia", owns(won, "tienova-doska-2") === 1 && owns(won, "minca-z-fontany") === 1 && coinOf(won)?.secretCode === coin.secretCode && won.score === wonMg.score && won.foundCodeItemIds.includes("minca-z-fontany") && JSON.stringify(won.revealedCodeItemIds) === JSON.stringify(wonMg.revealedCodeItemIds) && won.flags[ritual.doneFlagId] === true && E.isKeyRitualDone(won, scene) && !E.isKeyRitualPending(won, scene));
check("obrad: číslica mince ostane prečítateľná aj po obrade (z dát cez getSceneCodeItem a v Inventári)", E.getSceneCodeItem(scene)?.secretCode === coin.secretCode && /^\d$/.test(coinOf(won)?.secretCode ?? ""));
check("obrad: druhé vloženie ani F5 nič nezdvojí", E.insertSceneKey(won, scene, ch2.quests) === won && E.repairGameProgress(game, won) === won && E.migrateKeyRitualSave(won, ch2, ch2.quests) === won);
check("obrad: scéna bez obradu nič nerobí", E.insertSceneKey(s, scene1, ch2.quests) === s && E.isKeyRitualDone(s, scene1));
const skipped = E.completeSceneMiniGame(solved, scene, { skipped: true }, ch2.quests);
check("preskočená: −10 bodov, minca aj tak (doska až po obrade), číslica odhalená", skipped.score === 190 && owns(skipped, "minca-z-fontany") === 1 && owns(skipped, "tienova-doska-2") === 0 && skipped.revealedCodeItemIds.includes("minca-z-fontany") && skipped.skippedCodeItemIds.includes("minca-z-fontany"));
const skippedKey = E.insertSceneKey(skipped, scene, ch2.quests);
check("preskočená: obrad funguje rovnako (doska raz, minca ostáva, body bez zmeny)", owns(skippedKey, "tienova-doska-2") === 1 && owns(skippedKey, "minca-z-fontany") === 1 && skippedKey.score === 190);
const freeSkipped = E.completeSceneMiniGame(solved, scene, { skipped: true, free: true }, ch2.quests);
check("preskočená čítačkou: bez pokuty, minca; po obrade aj doska", freeSkipped.score === 200 && owns(freeSkipped, "minca-z-fontany") === 1 && owns(E.insertSceneKey(freeSkipped, scene, ch2.quests), "tienova-doska-2") === 1);
// Staré uloženia: doska už v Inventári → obrad hotový bez zdvojenia; za scénou bez dosky → doska pribudne.
const oldWithPlate = { ...wonMg, inventory: [...wonMg.inventory, plate] };
const migratedOld = E.migrateKeyRitualSave(oldWithPlate, ch2, ch2.quests);
check("staré uloženie s doskou II: obrad hotový, doska stále raz", migratedOld.flags[ritual.doneFlagId] === true && owns(migratedOld, "tienova-doska-2") === 1 && E.isKeyRitualDone(migratedOld, scene));
const pastNoPlate = E.migrateKeyRitualSave({ ...wonMg, currentSceneIndex: 2, screen: "puzzle" }, ch2, ch2.quests);
check("uloženie za scénou 2 bez dosky: doska pribudne (raz), minca ostáva", owns(pastNoPlate, "tienova-doska-2") === 1 && owns(pastNoPlate, "minca-z-fontany") === 1 && pastNoPlate.flags[ritual.doneFlagId] === true);
check("oprava pri načítaní: obrad pred presunom z dočasnej karty", /migrateKeyRitualSave\(repairedState, chapter, chapter\.quests\)/.test(read("engine/gameStorage.ts")));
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
check("po mini hre: doska II stále raz, minca pribudne; obrad sa pri načítaní označí ako hotový", owns(backDone, "tienova-doska-2") === 1 && owns(backDone, "minca-z-fontany") === 1 && E.isKeyRitualDone(E.migrateKeyRitualSave(backDone, ch2, ch2.quests), scene) && owns(E.insertSceneKey(E.migrateKeyRitualSave(backDone, ch2, ch2.quests), scene, ch2.quests), "tienova-doska-2") === 1);

// 5) staré uloženie na dočasnej karte po scéne 1 → scéna 2
const oldUpcoming = { ...s, screen: "finish" };
const moved = E.migrateUpcomingSaveToNextScene(oldUpcoming, ch2);
check("staré uloženie na dočasnej karte po scéne 1: presun na scénu 2 (karta miesta), body a symbol ostanú", moved.screen === "puzzle" && moved.currentSceneIndex === 1 && moved.score === oldUpcoming.score && E.getFoundSymbols(ch2, moved).length === 1);
check("presun iba pri vyriešenej scéne a kapitole bez finále", E.migrateUpcomingSaveToNextScene({ ...oldUpcoming, flags: {} }, ch2).screen === "finish" && E.migrateUpcomingSaveToNextScene({ ...E.createNewGameState(), screen: "finish" }, game.chapters[0]).screen === "finish");
check("presun sa robí pri načítaní uloženej hry", /migrateUpcomingSaveToNextScene\(\s*migrateFinishedSaveToFinale\(\s*chapter,\s*migrateKeyRitualSave\(repairedState, chapter, chapter\.quests\)\s*\),\s*chapter\s*\)/.test(read("engine/gameStorage.ts")));

// 6) obrazovky
const flow = read("components/game/PuzzleFlow.tsx"), history = read("components/screens/HistoryScreen.tsx"), arrivalScreen = read("components/screens/SceneArrivalScreen.tsx"), css = read("app/globals.css"), fountain = read("components/chapter-two/FountainArt.tsx");
check("karta miesta pred pátračovou poznámkou (príznak po „Som pri fontáne“)", /scene\.arrival && !gameState\.flags\[scene\.arrival\.seenFlagId\]/.test(flow) && flow.indexOf("<SceneArrivalScreen") < flow.indexOf("<SceneOpeningScreen") && arrivalScreen.includes("data-scene-arrival"));
check("karta miesta: mapy iba keď ich má scéna v dátach (scéna 2 nie), bez adresy", /arrival\.mapsLabel && \(arrival\.mapsUrl \|\| arrival\.mapsQuery\)/.test(arrivalScreen) && !/address/i.test(arrivalScreen) && !scene.arrival.mapsLabel);
check("História: fontána rozsvietená (História je až po mini hre) a karty predmetov z dát", /scene\.solvedImage\?\.art === "fountain"/.test(history) && /<FountainArt\s+lit=\{Boolean\(scene\.minigame\)\}\s+coin=\{scene\.minigame\?\.codeItemId \? "resting" : undefined\}/.test(history) && history.includes("data-item-notice"));
const page = read("app/page.tsx"), historyFlow = read("components/game/HistoryFlow.tsx"), frame = read("components/minigames/MiniGame.tsx"), inventory = read("components/screens/InventoryScreen.tsx"), game2 = read("components/minigames/FountainPipesGame.tsx");
check("koniec mini hry posiela výsledok (preskočenie, čítačka) do herného jadra", /onMiniGameComplete=\{\(result\) =>[\s\S]{0,200}completeSceneMiniGame\(\s*currentState,\s*currentScene,\s*result,\s*currentChapter\.quests\s*\)/.test(page) && /onMiniGameComplete: \(result: \{ skipped: boolean; free\?: boolean \}\) => void/.test(historyFlow));
check("spoločný rám: hra s rúrami, po vyriešení bez nápovedy a preskočenia", frame.includes("<FountainPipesGame") && /spec\.type === "fountainPipes" && isFountainPipesSolved\(spec, values\)/.test(frame) && /isValidFountainPipesState\(saved, spec\) \? saved : createFountainPipesState\(spec\)/.test(frame));
check("Inventár: pri minci iba veta „Na minci je ukrytá číslica. Prezri ju pozorne.“ (bez číslice); iné predmety s číslicou ako doteraz", /codeNotebook\.length === 0 && !slot && isDigitFound && item\.coinView && \(\s*<p\s+data-item-coin-hint=\{item\.id\}[\s\S]{0,400}Na minci je ukrytá číslica\. Prezri ju pozorne\.\s*<\/p>/.test(inventory) && /codeNotebook\.length === 0 && !slot && isDigitFound && !item\.coinView( && item\.view\?\.art !== "sealImprint")? && \(/.test(inventory) && inventory.includes("data-item-digit"));
// Obrad s mincou na obrazovke Histórie a na obrázku fontány.
check("História: obrad pred textom Histórie; text, karty a „Pokračovať“ až po obrade", /const showRest = !keyRitual \|\| ritualPhase === "open";/.test(history) && history.indexOf("data-key-ritual-status") < history.indexOf("{showRest && (") && history.indexOf("{showRest && (") < history.indexOf("scene.history.fullText") && history.indexOf("{showRest && (") < history.lastIndexOf("Pokračovať") && /useState<RitualPhase>\(\(\) => \{\s*if \(isCableCar && hasSeenShow\(cableCarShow\)\) \{\s*return "latch";\s*\}\s*(if \((isSeal|isAutoShow) && hasSeenShow\(cableCarShow\)\) \{\s*return "open";\s*\}\s*)?if \(keyRitualDone\) \{\s*return "open";\s*\}\s*if \(!(isCableCar|hasShow)\) \{\s*return "waiting";/.test(history) && /const coinPhase: FountainKeyPhase =/.test(history) && /phase: coinPhase,/.test(history));
check("História: obrad asi 3 s, pri vypnutých animáciách hneď koniec; po obrade zameranie na kartu dosky", /: \["open", KEY_RITUAL_MS\];/.test(history) && /setTimeout\(\(\) => setRitualPhase\(next\), delay\)/.test(history) && /setRitualPhase\(prefersReducedMotion\(\) \? "open" : "playing"\)/.test(history) && /KEY_RITUAL_MS = 3000;/.test(fountain) && /rewardNoticeRef\.current\?\.focus/.test(history));
check("História: veta obradu oznámi čítačka (role status), vloženie mince zapíše engine hneď (F5)", /data-key-ritual-status=\{ritualPhase\}\s+role="status"/.test(history) && /onUseKey\?\.\(\);/.test(history) && /keyRitualDone=\{isKeyRitualDone\(gameState, scene\)\}/.test(historyFlow) && /onUseKey=\{\(\) => \{[\s\S]{0,120}insertSceneKey\(currentState, currentScene, currentChapter\.quests\)/.test(page));
check("fontána: výklenok je tlačidlo „Vložiť mincu“ z dát (ťuknutie, Tab a Enter, čítačka), iba kým čaká", /keyRitual\?\.phase === "waiting" && \(\s*<button[\s\S]{0,80}data-fountain-recess-button[\s\S]{0,80}onClick=\{keyRitual\.onInsert\}\s+aria-label=\{keyRitual\.buttonLabel\}/.test(fountain) && /buttonLabel: keyRitual\.buttonLabel/.test(history));
check("fontána: počas obradu iba líce mince (bez rubu a číslice), minca z bazéna zmizne", /getSvgDataUrl\(getCoinObverseSvg\(\)\)/.test(fountain) && !/getCoinReverseSvg|secretCode\b(?!\))/.test(fountain.replace("coinItem.secretCode)", "")) && /coin && !isRitualActive && \(/.test(fountain));
check("fontána: pohyb iba transform a priehľadnosť (Web Animations), priblíženie v CSS, pri vypnutých animáciách bez pohybu", /moverRef\.current\?\.animate/.test(fountain) && /slabRef\.current\?\.animate/.test(fountain) && /if \(prefersReducedMotion\(\)\) \{\s*soundManager\.play\("fountain-coin-insert"\);\s*return;/.test(fountain) && /\.fountain-stage\.is-zoomed \{\s*transform: scale\(2\.2\);/.test(css) && /prefers-reduced-motion: reduce\) \{\s*\.fountain-stage,\s*\.fountain-stage\.is-zoomed \{\s*transform: none;\s*transition: none;/.test(css));
check("fontána: zvuky obradu ako pripravené miesta (vloženie mince, posun kameňa)", /soundManager\.play\("fountain-coin-insert"\), TURN\.delay/.test(fountain) && /soundManager\.play\("fountain-stone-slide"\), SLIDE\.delay/.test(fountain) && /"fountain-coin-insert": \{[^}]*ready: false/.test(read("lib/soundManager.ts")) && /"fountain-stone-slide": \{[^}]*ready: false/.test(read("lib/soundManager.ts")));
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
check("doska: silueta fontány vo výreze a ryba na okraji iba pri doske II", /cutout === "fountain"/.test(read("components/items/ShadowPlateArt.tsx")) && /rimSymbol === "fish"/.test(read("components/items/ShadowPlateArt.tsx")) && (read("components/screens/InventoryScreen.tsx") + read("components/items/ItemViewArt.tsx")).match(/cutout=\{/g)?.length === 1 && /<ItemViewArt/.test(read("components/screens/InventoryScreen.tsx")));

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
check("MEDIA-LICENCIE: kresby mince „vyrobil Claude (Anthropic) pre Mysterium, vlastná kresba“", /minca-lice-fontana\.svg[^\n]*minca-rub-snd\.svg[^\n]*vyrobil Claude \(Anthropic\) pre Mysterium, vlastná kresba/.test(media));

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
