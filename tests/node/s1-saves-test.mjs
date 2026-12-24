// Test kroku 1b (plán kapitoly II): uloženie po kapitolách.
// Kapitola I ostáva pod „mysterium-progress-v2“ a správa sa ako pred zmenou (porovnanie
// s pôvodným kódom ukladania z commitu 8af5a4b na skutočných uloženiach), ďalšie kapitoly
// majú vlastný kľúč, ukazovateľ poslednej hranej kapitoly, jednorazová záloha, bezpečné prepnutie.
// Druhá kapitola je iba skúšobná (kópia kapitoly I s iným id) – kapitola II zatiaľ nemá obsah.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
const store = new Map();
const trace = [];
let failOn = null; // (kľúč) => true: zápis zlyhá (plné úložisko / zavretá karta)
let mangleOn = null; // (kľúč) => true: zápis uloží niečo iné (spätné prečítanie nesedí)
globalThis.localStorage = {
  getItem: k => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => { if (failOn?.(k)) throw new Error("QuotaExceededError"); trace.push(k); store.set(k, mangleOn?.(k) ? String(v) + "x" : String(v)); },
  removeItem: k => store.delete(k),
};
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => (existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "");
const snapshot = () => JSON.stringify([...store.entries()].sort(([a], [b]) => a.localeCompare(b)));
const reset = (entries = {}) => { store.clear(); trace.length = 0; failOn = null; mangleOn = null; for (const [k, v] of Object.entries(entries)) store.set(k, v); };

// pôvodný kód ukladania (pred krokom 1b) vedľa nového, v kópii projektu
const OLD_COMMIT = "8af5a4b";
// relatívne importy dostanú príponu .ts ako v kópii projektu (tools/mirror.mjs)
const oldSrc = execFileSync("git", ["show", `${OLD_COMMIT}:engine/gameStorage.ts`], { cwd: ROOT, encoding: "utf8" })
  .replace(/(from\s+)(["'])(\.{1,2}\/[^"']+?)\2/g, (all, kw, q, spec) => `${kw}${q}${spec}.ts${q}`);
writeFileSync("./engine/gameStorage-pred-1b.ts", oldSrc);
const OLD = await import("./engine/gameStorage-pred-1b.ts");
const E = await import("./engine/index.ts");
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const ch1 = game.chapters[0];
const CH2 = "skusobna-kapitola-2";
const game2 = { ...game, chapters: [ch1, { ...ch1, id: CH2, title: "Skúšobná kapitola 2" }] };
const KEY = "mysterium-progress-v2", KEY2 = `${KEY}:${CH2}`, ACTIVE = "mysterium-active-chapter-v1", BACKUP = `${KEY}-backup-before-chapters`;

// 1) kľúče
check("kapitola I: kľúč bez zmeny (mysterium-progress-v2, verzia v2)", E.SAVE_KEY === KEY && E.getSaveKeyForChapter(game, ch1.id) === KEY);
check("ďalšia kapitola: vlastný kľúč mysterium-progress-v2:<id>", E.getSaveKeyForChapter(game2, CH2) === KEY2);
check("ukazovateľ a záloha: názvy kľúčov", E.ACTIVE_CHAPTER_KEY === ACTIVE && E.CHAPTERS_BACKUP_KEY === BACKUP);

// 2) kapitola I: načítanie a uloženie presne ako pred zmenou (skutočné uloženia + okrajové prípady)
const W = new URL("../", import.meta.url);
const savedFiles = ["b3b/after/save-act3.json", "b4b/after/save-guardian.json", "c1/after/save-scene1.json", "c1/after/save-history3.json", "c1/after/save-history10.json", "e5/save-act-2.json", "e5/save-act-3.json", "o15/save-scene2.json", "o16/save-scene4.json", "o18/save-scene3.json", "o20/save-scene5.json"];
const raws = savedFiles.map(f => [f, readFileSync(new URL(f, W), "utf8")]);
const guardian = JSON.parse(raws[1][1]);
const extra = {
  "nová hra (úvod)": JSON.stringify({ ...E.createNewGameState(), screen: "intro" }),
  "dohraná (finish)": JSON.stringify({ ...guardian, screen: "finish" }),
  "stará truhlica aktu (actChest)": JSON.stringify({ ...guardian, screen: "actChest" }),
  "neplatná scéna": JSON.stringify({ ...guardian, currentSceneIndex: 99 }),
  "neplatná kapitola": JSON.stringify({ ...guardian, currentChapterIndex: 5 }),
  "chýbajúce polia": JSON.stringify({ screen: "puzzle", currentSceneIndex: 2 }),
  "poškodený záznam": "{nie je to JSON",
};
const cases = [...raws, ...Object.entries(extra)];
let sameLoad = 0;
for (const [name, raw] of cases) {
  reset({ [KEY]: raw }); const oldState = OLD.loadRepairedGameState(game); const oldStore = snapshot();
  reset({ [KEY]: raw }); const newState = E.loadRepairedGameState(game); const newStore = snapshot();
  const same = JSON.stringify(oldState) === JSON.stringify(newState) && oldStore === newStore;
  if (same) sameLoad++; else check(`kapitola I: ${name} – načítanie ako pred zmenou`, false);
}
check(`kapitola I: ${cases.length} uložení (rozohrané, pri Strážcovi, dohraná, staré, poškodené) – načítanie aj oprava ako pred zmenou`, sameLoad === cases.length, `${sameLoad} z ${cases.length}`);
reset(); OLD.saveGameState(guardian); const oldSaved = snapshot();
reset(); E.saveGameState(guardian); const newSaved = snapshot();
reset(); E.saveGameState(guardian, game); const newSavedGame = snapshot();
check("kapitola I: uloženie (F5) zapíše to isté pod ten istý kľúč", oldSaved === newSaved && newSaved === newSavedGame && store.size === 1 && store.has(KEY));
reset({ [KEY]: raws[0][1], x: "1" }); E.clearGameState();
check("kapitola I: „Začať odznova“ zmaže iba jej uloženie", !store.has(KEY) && store.get("x") === "1");
reset({ [KEY]: raws[0][1] });
check("kapitola I: loadGameState číta jej uloženie (staršie hry, odomknutie)", JSON.stringify(E.loadGameState()) === JSON.stringify(OLD.loadGameState()));

// 3) záloha pôvodného uloženia kapitoly I
reset({ [KEY]: raws[0][1] });
check("záloha: vznikne a je zhodná znak po znaku", E.ensureChaptersBackup() === true && store.get(BACKUP) === raws[0][1]);
store.set(KEY, raws[1][1]);
check("záloha: druhé spustenie ju neprepíše", E.ensureChaptersBackup() === true && store.get(BACKUP) === raws[0][1]);
reset();
check("záloha: bez uloženia sa nič nezapíše", E.ensureChaptersBackup() === true && store.size === 0);
reset({ [KEY]: raws[0][1] }); failOn = k => k === BACKUP;
check("záloha: plné úložisko – nezapíše sa nič, uloženie ostane, skúsi sa znova", E.ensureChaptersBackup() === false && !store.has(BACKUP) && store.get(KEY) === raws[0][1]);
failOn = null; mangleOn = k => k === BACKUP;
check("záloha: zlé spätné prečítanie – chybná záloha sa odstráni", E.ensureChaptersBackup() === false && !store.has(BACKUP) && store.get(KEY) === raws[0][1]);
mangleOn = null;
check("záloha: pri ďalšom spustení sa zapíše správne", E.ensureChaptersBackup() === true && store.get(BACKUP) === raws[0][1]);

// 4) ukazovateľ poslednej hranej kapitoly: chýba / poškodený / neexistujúca kapitola = kapitola I
for (const [name, value] of [["chýba", null], ["poškodený (nie JSON)", "{{"], ["iná verzia", JSON.stringify({ version: 2, chapterId: CH2 })], ["bez id", JSON.stringify({ version: 1 })], ["číslo namiesto id", JSON.stringify({ version: 1, chapterId: 2 })], ["neexistujúca kapitola", JSON.stringify({ version: 1, chapterId: "bratislava-chapter-9" })], ["kapitola z katalógu bez obsahu (III)", JSON.stringify({ version: 1, chapterId: "bratislava-chapter-3" })]]) {
  reset(value === null ? {} : { [ACTIVE]: value });
  check(`ukazovateľ ${name}: platí kapitola I`, E.getActiveChapterId(game2) === ch1.id && E.getActiveChapterId(game) === ch1.id);
}
reset({ [ACTIVE]: JSON.stringify({ version: 1, chapterId: CH2 }) });
check("ukazovateľ na skúšobnú kapitolu 2: platí kapitola 2 (v hre s ňou), v dnešnej hre kapitola I", E.getActiveChapterId(game2) === CH2 && E.getActiveChapterId(game) === ch1.id);
// Od kroku 1c má hra skutočnú kapitolu II (iba úvod).
reset({ [ACTIVE]: JSON.stringify({ version: 1, chapterId: game.chapters[1]?.id }) });
check("ukazovateľ na kapitolu II (úvod, krok 1c): v dnešnej hre platí kapitola II", game.chapters[1]?.id === "bratislava-chapter-2" && E.getActiveChapterId(game) === "bratislava-chapter-2");

// 5) bezpečné prepnutie: zápis, overenie, až potom ukazovateľ; kapitola I sa nezapisuje
const start2 = { ...E.createNewGameState(), currentChapterIndex: 1, screen: "intro" };
reset({ [KEY]: raws[1][1] });
const ok2 = E.switchToChapter(game2, start2);
check("prepnutie na kapitolu 2: uloženie pod jej kľúčom, ukazovateľ prepnutý", ok2 && store.get(KEY2) === JSON.stringify(start2) && E.getActiveChapterId(game2) === CH2);
check("prepnutie: poradie zápisov – najprv uloženie kapitoly, potom ukazovateľ", JSON.stringify(trace) === JSON.stringify([KEY2, ACTIVE]), trace.join(" → "));
check("prepnutie: uloženie kapitoly I zhodné znak po znaku", store.get(KEY) === raws[1][1]);
reset({ [KEY]: raws[1][1] }); failOn = k => k === KEY2;
check("zavretá karta / plné úložisko pred krokom 1: nič sa nezmení, ostáva kapitola I", E.switchToChapter(game2, start2) === false && !store.has(KEY2) && !store.has(ACTIVE) && store.get(KEY) === raws[1][1] && E.getActiveChapterId(game2) === ch1.id);
reset({ [KEY]: raws[1][1] }); mangleOn = k => k === KEY2;
check("zlé spätné prečítanie (krok 2): ukazovateľ sa neprepne", E.switchToChapter(game2, start2) === false && !store.has(ACTIVE) && store.get(KEY) === raws[1][1]);
reset({ [KEY]: raws[1][1] }); failOn = k => k === ACTIVE;
check("zavretá karta medzi krokmi 1 a 3: ukazovateľ ostane na kapitole I, kapitola I nedotknutá", E.switchToChapter(game2, start2) === false && store.has(KEY2) && !store.has(ACTIVE) && store.get(KEY) === raws[1][1] && E.getActiveChapterId(game2) === ch1.id);
failOn = null;
check("… „Pokračovať“ potom otvorí kapitolu I presne tam, kde bola", JSON.stringify(E.loadRepairedGameState(game2, E.getActiveChapterId(game2))) === JSON.stringify(OLD.loadRepairedGameState(game)));
check("… ďalšie „Začať kapitolu“ prepne v poriadku", E.switchToChapter(game2, start2) === true && E.getActiveChapterId(game2) === CH2 && store.get(KEY) === raws[1][1]);
reset({ [KEY]: raws[1][1], [ACTIVE]: JSON.stringify({ version: 1, chapterId: CH2 }) });
const start1 = { ...E.createNewGameState(), screen: "intro" };
check("prepnutie späť na kapitolu I: jej kľúč, ukazovateľ na kapitolu I", E.switchToChapter(game2, start1) === true && store.get(KEY) === JSON.stringify(start1) && E.getActiveChapterId(game2) === ch1.id);
reset();
check("prepnutie na kapitolu mimo dát: nič sa nezapíše", E.switchToChapter(game2, { ...start2, currentChapterIndex: 7 }) === false && store.size === 0);

// 6) uloženie a mazanie po kapitolách
reset({ [KEY]: raws[1][1] });
const play2 = { ...start2, screen: "puzzle", score: 120 };
E.saveGameState(play2, game2);
check("hra kapitoly 2 sa ukladá iba pod jej kľúč (F5)", store.get(KEY2) === JSON.stringify(play2) && store.get(KEY) === raws[1][1]);
check("načítanie kapitoly 2 vráti jej hru", JSON.stringify(E.loadRepairedGameState(game2, CH2)) === JSON.stringify(play2));
E.clearGameState(game2, CH2);
check("„Začať odznova“ kapitoly 2 zmaže iba ju", !store.has(KEY2) && store.get(KEY) === raws[1][1]);
E.saveGameState(play2, game2); E.clearGameState();
check("„Začať odznova“ kapitoly I nechá kapitolu 2", !store.has(KEY) && store.get(KEY2) === JSON.stringify(play2));

// 7) poškodená kapitola 2 neovplyvní kapitolu I
reset({ [KEY]: raws[1][1], [KEY2]: "{zlé" });
check("poškodená kapitola 2: nepoužije sa, odloží sa pod jej názvom, kapitola I nedotknutá", E.loadRepairedGameState(game2, CH2) === null && store.get(`${KEY2}-corrupted`) === "{zlé" && store.get(KEY) === raws[1][1] && !store.has(`${KEY}-corrupted`));
reset({ [KEY]: raws[1][1], [KEY2]: JSON.stringify({ ...guardian, currentChapterIndex: 9 }) });
const before2 = store.get(KEY2);
check("kapitola 2 s neplatnou kapitolou: oprava ju nepresunie do kapitoly I, nič sa neprepíše", E.loadRepairedGameState(game2, CH2) === null && store.get(KEY) === raws[1][1] && store.get(KEY2) === before2);
reset({ [KEY]: raws[1][1], [KEY2]: JSON.stringify({ ...guardian, currentChapterIndex: 0 }) });
check("uloženie kapitoly I pod kľúčom kapitoly 2: nepoužije sa", E.loadRepairedGameState(game2, CH2) === null && store.get(KEY) === raws[1][1]);

// 8) zapojenie v hre (zdrojový kód)
const hook = read("hooks/useGameEngine.ts"), page = read("app/page.tsx"), menu = read("components/screens/ChapterMenuScreen.tsx");
check("hra: pred načítaním záloha, potom posledná hraná kapitola, inak kapitola I", hook.indexOf("ensureChaptersBackup()") > 0 && hook.indexOf("ensureChaptersBackup()") < hook.indexOf("loadAllSavedGames(game)") && /allSaved\[getActiveChapterId\(game\)\] \?\?\s*\(firstChapterId \? allSaved\[firstChapterId\] : undefined\)/.test(hook));
check("hra: ukladá pod kľúč hranej kapitoly, nová hra cez bezpečné prepnutie", /saveGameState\(gameState, game\)/.test(hook) && /switchToChapter\(game, newState\)/.test(hook) && /setActiveChapterId\(chapter\.id\)/.test(hook));
check("hra: „Začať odznova“ maže iba kapitolu I, iná kapitola sa iba prepne", /if \(chapterIndex === 0\) \{\s*clearGameState\(\);\s*\}/.test(page) && !/clearGameState\(mysteriumGame/.test(page));
check("hra: koniec kapitoly „Hrať znova“ a kód kapitoly začnú tú istú kapitolu", page.includes("onRestart={() => startNewGame(currentChapter.id)}") && page.includes("startNewGame(code.target.chapterId)"));
check("menu: stav, akt a body každej kapitoly z jej uloženia; „Pokračovať“ pre danú kapitolu", /savedChapters\[chapter\.id\]\?\.state/.test(menu) && /onClick=\{\(\) => onContinue\(chapter\)\}/.test(menu) && page.includes("continueSavedGame(chapter.id)"));
check("menu: text bodov bez zmeny („… bodov“, „Dokončená · … bodov“)", menu.includes("`${savedGame.score} bodov`") && menu.includes("Dokončená · {savedGame.score} bodov"));
check("úvodná obrazovka: „Pokračovať“ pokračuje v poslednej hranej kapitole", page.includes("onContinueGame={() => continueSavedGame()}"));

// 9) F5 a úvod (24. 12. 2026): pamäť karty, „Pokračovať v kapitole …“, „Menu“ v hornej lište
const sessionView = read("lib/sessionView.ts"), landing = read("components/screens/LandingScreen.tsx"), bar = read("components/ui/CodexBar.tsx");
check("pamäť karty iba v sessionStorage (nie v uložení hry), chyba úložiska hru nezastaví", /window\.sessionStorage\.getItem/.test(sessionView) && /window\.sessionStorage\.setItem/.test(sessionView) && !/localStorage/.test(sessionView) && (sessionView.match(/catch \{/g) ?? []).length === 2);
check("F5 počas hry: obnoví uloženú hru iba pri pamäti „game“ a existujúcom uložení", /if \(readSessionView\(\) === "game"\) \{[^]*?setGameState\(savedProgress\)/.test(hook) && hook.indexOf('readSessionView() === "game"') > hook.indexOf("if (!savedProgress)"));
check("F5 v menu kapitol: menu sa obnoví z pamäte karty", /readSessionView\(\) === "chapters"\s*\?\s*\{ view: "chapters" \}/.test(page));
check("pamäť karty: hra / menu kapitol (aj kód z menu) / úvod", /gameState\.screen !== "landing"\s*\?\s*"game"/.test(page) && /menuView\.returnTo === "chapters"/.test(page));
check("kým sa nenačíta uloženie: iba tmavé pozadie (bez bliknutia úvodu)", /if \(!isSessionReady\) \{\s*return <main aria-busy="true"/.test(page));
check("úvod: „Kapitola …“ a „Pokračovať v kapitole …“ podľa uloženej hry, bez uloženia „I“", /hasSavedProgress && continueChapterNumber \? continueChapterNumber : "I"/.test(landing) && landing.includes("Pokračovať v kapitole {chapterNumber}") && landing.includes("Kapitola {chapterNumber}") && /chaptersCatalog\.find\([^]*?continueChapterId/.test(page));
check("„Menu“: iba prepne na úvod, nič nemaže ani neukladá", /function openMenuFromGame\(\) \{\s*resetSessionScreens\(\);\s*setInspectedItemId\(null\);\s*setMenuView\(\{ view: "landing" \}\);\s*updateGameScreen\("landing"\);\s*\}/.test(page) && /if \(gameState\.screen === "landing"\) \{\s*return;\s*\}\s*saveGameState/.test(hook));
check("„Menu“ v hornej lište: tlačidlo 44 × 44 px s popisom pre čítačku", /data-game-menu/.test(bar) && /aria-label="Menu – úvodná obrazovka"/.test(bar) && /h-11 w-11 shrink-0/.test(bar.slice(bar.indexOf("data-game-menu") - 300, bar.indexOf("data-game-menu") + 300)));

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
