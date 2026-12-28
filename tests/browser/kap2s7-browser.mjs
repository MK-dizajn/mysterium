// Prehliadač: kapitola II, scéna 7 „Starý most“ (28. 12. 2026).
// Uloženie pri karte miesta pripraví herné jadro (scény 1 až 6 ako v hre) → karta (pravá strana mosta,
// veta o bezpečnosti, OpenStreetMap so špendlíkom na plošine) → pátračova poznámka → úloha (zlá odpoveď,
// políčko „Je hmla a most nevidím“: kresba až po zaškrtnutí, nápovedy počas zaškrtnutia zadarmo, F5,
// odškrtnutie) → odpoveď (test ju nepozná, skúša písmená proti odtlačku z dát) → mini hra „Pixelový
// znak“ (ťuknutie, prepínač „Vyfarbiť / Krížik“, klávesnica, zlá kontrola, nápovedy, „Začať odznova“, F5, vyriešenie
// prstom) → po vyriešení sama História → znak na moste a symbol do Zápisníka (hneď na začiatku, F5 a
// „Menu“ počas predstavenia) → Inventár (Zápisník symbolov: 3 symboly) → dočasná karta.
// Ďalšie priechody: preskočenie s pokutou a ťuknutie na obrázok, čítačka a jedno tlačidlo, 320 px
// (mriežka cez celú šírku, stránka sa neposúva do strán, tlačidlá nie sú zakryté ani sa neprekrývajú).
const { pathToFileURL } = await import("node:url");
const { join } = await import("node:path");
const { createHash } = await import("node:crypto");
const [, , appUrl, outDir, label, , variant = "3d"] = process.argv;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const { writeFileSync } = await import("node:fs");
const WORK = process.env.MYSTERIUM_TEST_WORK;
const E = await import(pathToFileURL(join(WORK, "copy/engine/index.ts")).href);
const { mysteriumGame: game } = await import(pathToFileURL(join(WORK, "copy/data/mysterium-game.ts")).href);
for (let i = 0; i < 40; i++) { try { await (await fetch(`http://127.0.0.1:9333/json/version`)).json(); break; } catch { await sleep(250); } }
const target = await (await fetch(`http://127.0.0.1:9333/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener("open", r));
let id = 0; const pending = new Map(); const errors = [];
ws.addEventListener("message", e => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text);
});
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async expr => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
const shot = async name => { const r = await send("Page.captureScreenshot", { format: "png" }); writeFileSync(`${outDir}/${label}-${name}.png`, Buffer.from(r.result.data, "base64")); };
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const reduced = variant === "reduced";

const ch2 = game.chapters[1];
const [scene1, scene2, scene3, scene4, scene5, scene6, scene] = ch2.scenes;
const S7 = "stary-most", MG = "kap2-stary-most-znak", PZ = "kap2-stary-most-tvar";
const spec = scene.minigame.spec, fog = scene.puzzle.fogOption, ritual = scene.keyRitual;
const { rows: ROWS, cols: COLS } = E.getNonogramSize(spec);
const N = ROWS * COLS;
const TARGET = spec.solution.join("").split("").map(x => (x === "#" ? 1 : 0));
check("dáta: scéna 7 s odtlačkom odpovede, Pixelový znak z dát", scene?.id === S7 && scene.puzzle.acceptedAnswerHashes.length === 1 && scene.puzzle.acceptedAnswers.length === 0 && spec.type === "nonogram" && ROWS === 6 && COLS === 7);
// Odpoveď test nepozná: písmeno sa nájde skúšaním proti odtlačku z dát (nikde sa nevypíše).
const ANSWER = Array.from({ length: 26 }, (_, i) => String.fromCharCode(97 + i)).find(l => E.isPuzzleAnswerHashCorrect(l, scene.puzzle.acceptedAnswerHashes));
check("odpoveď sa dá nájsť cez odtlačok (jedno písmeno)", typeof ANSWER === "string" && ANSWER.length === 1);
const HASHES = new Set(scene.puzzle.acceptedAnswerHashes);
const answerHash = t => createHash("sha256").update("mysterium-odpoved:" + E.normalizeFreeText(t).replace(/ /g, "")).digest("hex");
// Meno rieky (štvorpísmenový začiatok slova) cez odtlačok – pred vyriešením nesmie byť v stránke.
const RIVER = new Set(["f613f3ef6ef070ebebf636c0"]);
const stemHash = s => createHash("sha256").update("mysterium-kmen:" + s).digest("hex").slice(0, 24);
const leakCount = text => String(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean).filter(w => { const s = E.normalizeFreeText(w); return HASHES.has(answerHash(w)) || (s.length >= 4 && RIVER.has(stemHash(s.slice(0, 4)))); }).length;
const pageWords = () => evaluate(`(() => { const m = document.querySelector('main') ?? document.body; return m.innerText + ' ' + [...m.querySelectorAll('[aria-label], [alt], [title], [id]')].map(e => [e.getAttribute('aria-label'), e.getAttribute('alt'), e.getAttribute('title'), e.id].join(' ')).join(' ') + ' ' + location.href; })()`);
const answerHidden = async () => leakCount(await pageWords()) === 0;

const KEY2 = "mysterium-progress-v2:bratislava-chapter-2", UNLOCKS = "mysterium-unlocks-v1", CH2 = "bratislava-chapter-2";
const UNLOCK2 = JSON.stringify({ version: 1, chapters: { [CH2]: { unlockedAt: "2026-12-28T10:00:00Z", via: "code" } } });
const btn = t => `[...document.querySelectorAll('button, a')].filter(b => b.offsetParent).find(b => b.textContent.trim() === ${JSON.stringify(t)})`;
const clickExpr = async (expr, wait = 1200) => { const ok = await evaluate(`(() => { const b = ${expr}; if (!b || b.disabled) return false; b.scrollIntoView({ block: 'center' }); b.click(); return true; })()`); await sleep(wait); return ok; };
const click = (t, wait) => clickExpr(btn(t), wait);
const clickSel = (sel, wait) => clickExpr(`document.querySelector(${JSON.stringify(sel)})`, wait);
const labels = () => evaluate(`[...document.querySelectorAll('main button')].filter(b => b.offsetParent && !b.closest('.sr-only') && b.getAttribute('aria-hidden') !== 'true' && !b.hasAttribute('data-nonogram-cell') && !b.hasAttribute('data-nonogram-mode')).map(b => b.textContent.trim())`);
const bodyText = () => evaluate(`document.body.innerText.replace(/\\s+/g, ' ')`);
const saved = async () => JSON.parse((await evaluate(`localStorage.getItem(${JSON.stringify(KEY2)})`)) ?? "null");
const h1 = () => evaluate(`document.querySelector('main h1')?.textContent.trim() ?? null`);
const has = sel => evaluate(`!!document.querySelector(${JSON.stringify(sel)})`);
// Rozloženie: nič sa neposúva do strán; tlačidlá aspoň 44 px (políčka mriežky majú vlastnú kontrolu 40 px).
const layoutOk = W => evaluate(`document.documentElement.scrollWidth <= ${W} && document.body.scrollWidth <= ${W} && [...document.querySelectorAll('main button, main a')].filter(b => b.offsetParent && !b.closest('.sr-only') && b.getAttribute('aria-hidden') !== 'true' && !b.hasAttribute('data-nonogram-cell')).every(b => b.getBoundingClientRect().height >= 44)`);
const press = async (key, code, vk, text) => { await send("Input.dispatchKeyEvent", { type: "keyDown", key, code, windowsVirtualKeyCode: vk, ...(text ? { text } : {}) }); await send("Input.dispatchKeyEvent", { type: "keyUp", key, code, windowsVirtualKeyCode: vk }); await sleep(300); };
async function reloadF5() {
  await send("Page.reload"); await sleep(3000);
  return !(await labels()).includes("Mám kód") && !(await evaluate(`!!document.querySelector('[data-chapter-tile]')`));
}
async function typeAnswer(text) {
  await evaluate(`(() => { const i = document.querySelector('main input[type="text"], main input:not([type])'); i.focus(); i.select(); return true; })()`);
  await send("Input.insertText", { text }); await sleep(300);
}
async function loadSave(state) {
  await evaluate(`localStorage.setItem(${JSON.stringify(KEY2)}, ${JSON.stringify(JSON.stringify(state))}); true`);
  return reloadF5();
}
const touchAt = async (x, y, wait = 200) => {
  await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  if (wait) await sleep(wait);
  return true;
};
const touchTap = async (sel, wait = 200) => {
  const p = await evaluate(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const r0 = e.getBoundingClientRect(); if (r0.top < 0 || r0.bottom > innerHeight) e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  return p ? touchAt(p.x, p.y, wait) : false;
};
const cellSel = i => `[data-nonogram-cell="${i}"]`;
const cells = () => evaluate(`[...document.querySelectorAll('[data-nonogram-cell]')].map(c => Number(c.dataset.nonogramValue))`);
const tapCell = (i, wait = 160) => touchTap(cellSel(i), wait);
const nono = () => evaluate(`(() => { const g = document.querySelector('[data-nonogram-game]'); const b = document.querySelector('[data-nonogram-board]')?.getBoundingClientRect(); const c = document.querySelector('[data-nonogram-cell="0"]')?.getBoundingClientRect(); return { stage: g?.dataset.nonogramStage ?? null, cells: document.querySelectorAll('[data-nonogram-cell]').length, cellW: c ? Math.round(c.width) : null, cellH: c ? Math.round(c.height) : null, board: b ? { l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width), t: Math.round(b.top), bottom: Math.round(b.bottom) } : null, rowClues: [...document.querySelectorAll('[data-nonogram-row-clue]')].map(e => e.textContent.trim()), colClues: [...document.querySelectorAll('[data-nonogram-col-clue]')].map(e => e.textContent.trim()), satisfied: document.querySelectorAll('[data-nonogram-satisfied="true"]').length, modes: [...document.querySelectorAll('[data-nonogram-mode]')].map(m => m.textContent.trim() + ':' + m.getAttribute('aria-pressed')), result: document.querySelector('[data-nonogram-result]')?.textContent.trim() ?? null, status: document.querySelector('[data-nonogram-status]')?.textContent.trim() ?? null, label0: document.querySelector('[data-nonogram-cell="0"]')?.getAttribute('aria-label') ?? null, srClues: document.querySelector('[data-nonogram-game] .sr-only')?.textContent.replace(/\\s+/g, ' ').trim() ?? null }; })()`);
const values = async () => (await saved())?.minigameState?.[MG]?.values ?? null;
const sign = () => evaluate(`(() => { const op = e => e ? parseFloat(getComputedStyle(e).opacity) : null; const lit = [...document.querySelectorAll('[data-bridge-sign-cells] rect')].map(op); return { wrap: !!document.querySelector('[data-bridge-sign-wrap]'), done: document.querySelector('[data-bridge-sign-stage]')?.dataset.bridgeSignDone ?? null, plate: op(document.querySelector('[data-bridge-sign-plate]')), litMin: lit.length ? Math.min(...lit) : null, litMax: lit.length ? Math.max(...lit) : null, litCount: lit.length, note: op(document.querySelector('[data-bridge-sign-note]')), stamp: !!document.querySelector('[data-bridge-sign-stamp]'), skip: !!document.querySelector('[data-bridge-sign-skip]'), status: document.querySelector('[data-key-ritual-status]')?.textContent.trim() ?? null, sr: document.querySelector('[data-cable-car-accessible]')?.textContent.trim() ?? null, history: document.body.innerText.includes('Na tomto mieste stál prvý stály most'), symbolCard: !!document.querySelector('[data-symbol-reward="pixelovy-znak-mosta"] [data-symbol-art="pixelSign"]'), cont: [...document.querySelectorAll('main button')].some(b => b.textContent.trim() === 'Pokračovať') }; })()`).then(r => ({ ...r, phase: r.wrap ? (r.skip ? "show" : "open") : null }));
const PROMPT = ritual.prompt;
const HISTORY = scene.history.fullText;
const SHOW_START = reduced ? "open" : "show";
const forgetShows = () => evaluate(`sessionStorage.removeItem('mysterium-seen-shows'); true`);
const marker = () => evaluate(`sessionStorage.getItem('mysterium-seen-shows')?.includes('pixel-sign:${S7}') ?? false`);
const symbolsOf = st => E.getFoundSymbols(ch2, st).map(s => s.id);
const fogImageLoaded = () => evaluate(`performance.getEntriesByType('resource').some(r => r.name.includes(${JSON.stringify(fog.imageSrc)}))`);
const hintButton = () => evaluate(`[...document.querySelectorAll('main button')].find(b => b.textContent.trim().startsWith('Prečítať ďalšiu poznámku'))?.textContent.replace(/\\s+/g, ' ').trim() ?? null`);
const readHint = () => clickExpr(`[...document.querySelectorAll('button')].filter(b => b.offsetParent).find(b => b.textContent.trim().startsWith('Prečítať ďalšiu poznámku'))`, 700);
const fogState = () => evaluate(`(() => { const c = document.querySelector('[data-fog-checkbox]'); const i = document.querySelector('[data-fog-image]'); return { box: !!c, checked: c?.checked ?? null, desc: c ? document.getElementById(c.getAttribute('aria-describedby'))?.textContent.trim() : null, label: c?.closest('label')?.textContent.trim() ?? null, img: !!i, imgOk: i ? i.complete && i.naturalWidth > 0 : false, alt: i?.getAttribute('alt') ?? null, free: document.querySelector('[data-fog-free-hints]')?.textContent.trim() ?? null }; })()`);

await send("Page.enable"); await send("Runtime.enable");
await send("Emulation.setFocusEmulationEnabled", { enabled: true });
if (reduced) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 1, mobile: true });
await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });

// ===== uloženie pri karte scény 7: kapitola II začatá v prehliadači, scény 1 až 6 herným jadrom
await send("Page.navigate", { url: appUrl }); await sleep(2500);
await evaluate(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem(${JSON.stringify(UNLOCKS)}, ${JSON.stringify(UNLOCK2)}); true`);
await send("Page.reload"); await sleep(3000);
await click("Kapitoly");
await clickExpr(`[...document.querySelector('[data-chapter-tile="II"]').querySelectorAll('button')].find(b => b.textContent.trim() === 'Začať kapitolu')`, 1500);
await click("Pokračovať", 1000); await click("Prevziať dosku", 1000); await click("Ísť k divadlu", 1000);
await click("Som pri divadle", 1500);
const base = await saved();
check("kapitola II začatá v prehliadači (scéna 1, pátračova poznámka)", base?.currentChapterIndex === 1 && base.currentSceneIndex === 0 && base.screen === "puzzle" && await has(`[data-scene-opening="${scene1.id}"]`));
let st = { ...base, flags: { ...base.flags, [scene1.opening.seenFlagId]: true } };
const free = { skipped: true, free: true };
st = E.continueAfterHistory(E.completeSceneMiniGame(E.solvePuzzle(st, scene1, ch2.quests), scene1, free, ch2.quests), ch2);
st = { ...st, flags: { ...st.flags, [scene2.arrival.seenFlagId]: true, [scene2.opening.seenFlagId]: true } };
st = E.continueAfterHistory(E.insertSceneKey(E.completeSceneMiniGame(E.solvePuzzle(st, scene2, ch2.quests), scene2, free, ch2.quests), scene2, ch2.quests), ch2);
st = { ...st, flags: { ...st.flags, [scene3.arrival.seenFlagId]: true } };
st = E.continueAfterHistory(E.completeQuietStop(E.readQuietHistory(E.enterQuietStop(st, scene3), scene3), scene3), ch2);
for (const sc of [scene4, scene5, scene6]) {
  st = { ...st, flags: { ...st.flags, [sc.arrival.seenFlagId]: true, [sc.opening.seenFlagId]: true } };
  st = E.continueAfterHistory(E.insertSceneKey(E.completeSceneMiniGame(E.solvePuzzle(st, sc, ch2.quests), sc, free, ch2.quests), sc, ch2.quests), ch2);
}
const cardSave = st;
const SCORE0 = cardSave.score;
check("herné jadro: uloženie pri karte scény 7 (dosky I až IV, 2 symboly)", cardSave.currentSceneIndex === 6 && cardSave.screen === "puzzle" && JSON.stringify(symbolsOf(cardSave)) === JSON.stringify(["divadelna-maska", "prazdny-ram"]));

// ===== karta miesta
check("uloženie pri karte: karta scény 7", await loadSave(cardSave) && await has(`[data-scene-arrival="${S7}"]`));
const card = await evaluate(`(() => { const c = document.querySelector('[data-scene-arrival="${S7}"]'); const a = c?.querySelector('[data-arrival-maps]'); return c && { title: c.querySelector('h1')?.textContent.trim(), text: c.innerText.replace(/\\s+/g, ' '), mapsText: a?.textContent.trim(), href: a?.getAttribute('href'), target: a?.getAttribute('target'), safety: c.querySelector('[data-arrival-safety]')?.textContent.trim() ?? null }; })()`);
check("karta: „Ďalšie miesto“, „Starý most“, text s pravou stranou mosta, veta o bezpečnosti", card?.title === "Ďalšie miesto" && card.text.includes("Starý most") && card.text.includes(scene.arrival.note) && card.text.includes("drž sa jeho pravej strany") && card.safety?.includes("Drž sa chodníka, električky a bicykle idú vedľa."), JSON.stringify(card));
check("karta: „Otvoriť v mapách“ = OpenStreetMap, plošina, priblíženie 18, v novom okne; „Som na moste“", card?.mapsText === "Otvoriť v mapách" && card.href === "https://www.openstreetmap.org/?mlat=48.137550&mlon=17.117330#map=18/48.137550/17.117330" && card.target === "_blank" && JSON.stringify(await labels()) === JSON.stringify(["Som na moste"]));
check("karta: rozloženie, odpoveď ani meno rieky nikde", await layoutOk(360) && await answerHidden());
await shot("1-karta-miesta");
check("F5 na karte: znova karta", await reloadF5() && await has(`[data-scene-arrival="${S7}"]`));
await click("Som na moste", 1500);
check("pátračova poznámka: text podľa karty, „Pokračovať“, odpoveď nikde", await has(`[data-scene-opening="${S7}"]`) && (await bodyText()).includes(scene.cinematicText) && JSON.stringify(await labels()) === JSON.stringify(["Pokračovať"]) && await answerHidden() && await layoutOk(360));
await shot("2-poznamka");

// ===== úloha a políčko „Je hmla“
await click("Pokračovať", 1500);
let fs = await fogState();
check("úloha: otázka, políčko „Je hmla a most nevidím“ s popisom pre čítačku, nezaškrtnuté", (await bodyText()).includes(scene.puzzle.question) && fs.box && fs.checked === false && fs.label === fog.label && fs.desc === fog.description, JSON.stringify(fs));
check("pred zaškrtnutím: kresba mosta nie je v stránke, nenačítala sa, popis kresby nikde", !fs.img && !(await fogImageLoaded()) && !(await pageWords()).includes(fog.imageAlt) && !(await has("[data-bridge-sign-wrap]")) && !(await has("[data-nonogram-board]")));
check("úloha: odpoveď ani meno rieky nikde, cena nápovedy „(−5 bodov)“, rozloženie", await answerHidden() && (await hintButton())?.endsWith("(−5 bodov)") && await layoutOk(360), await hintButton());
await shot("3-uloha");
await typeAnswer("most"); await click("Overiť", 800);
check("zlá odpoveď: veta z dát", (await bodyText()).includes(scene.puzzle.wrongText) && (await saved())?.screen === "puzzle");
await readHint();
check("nápoveda 1 bez hmly: text z dát, zaplatená (bez príznaku zadarmo)", (await bodyText()).includes(scene.puzzle.hints[0]) && (await saved())?.hintsUsed?.[PZ] === 1 && !(await saved())?.flags?.[E.getFreeHintFlagId(scene, 0)] && !(await has("[data-hint-free]")));
await clickSel("[data-fog-checkbox]", 900);
fs = await fogState();
check("zaškrtnuté: kresba mosta sa načítala a ukázala s popisom, veta o nápovedách zadarmo, uložené", fs.checked && fs.img && fs.imgOk && fs.alt === fog.imageAlt && fs.free === fog.freeHintsText && await fogImageLoaded() && (await saved())?.flags?.[fog.flagId] === true, JSON.stringify(fs));
check("zaškrtnuté: cena ďalšej nápovedy „(zadarmo)“", (await hintButton())?.endsWith("(zadarmo)"), await hintButton());
await shot("4-hmla");
await readHint();
check("nápoveda 2 počas hmly: zadarmo (príznak, označenie pri nápovede)", (await bodyText()).includes(scene.puzzle.hints[1]) && (await saved())?.flags?.[E.getFreeHintFlagId(scene, 1)] === true && await evaluate(`document.querySelectorAll('[data-hint-free]').length === 1`));
check("F5: políčko ostane zaškrtnuté, kresba aj nápovedy ostanú", await reloadF5() && (await fogState()).checked && (await fogState()).imgOk && (await saved())?.hintsUsed?.[PZ] === 2);
await clickSel("[data-fog-checkbox]", 700);
fs = await fogState();
check("odškrtnuté: kresba zmizne, nápoveda 2 ostane zadarmo, ďalšia stojí „(−10 bodov)“", !fs.checked && !fs.img && !fs.free && (await saved())?.flags?.[fog.flagId] === false && (await saved())?.flags?.[E.getFreeHintFlagId(scene, 1)] === true && (await hintButton())?.endsWith("(−10 bodov)"), JSON.stringify(fs));
await readHint();
check("nápoveda 3 po odškrtnutí: zaplatená, tretia nápoveda nevysloví meno rieky", (await saved())?.hintsUsed?.[PZ] === 3 && !(await saved())?.flags?.[E.getFreeHintFlagId(scene, 2)] && await answerHidden());
await typeAnswer(ANSWER.toUpperCase()); await click("Overiť", 1800);
const afterSolve = await saved();
check("správna odpoveď (veľké písmeno): +85 bodov (−5 a −10, nápoveda v hmle zadarmo), mini hra", afterSolve?.score === SCORE0 + 85 && await has(`[data-scene-minigame="${MG}"]`) && await h1() === "Pixelový znak", String(afterSolve?.score - SCORE0));
const solvedSave = E.solvePuzzle({ ...cardSave, flags: { ...cardSave.flags, [scene.arrival.seenFlagId]: true, [scene.opening.seenFlagId]: true } }, scene, ch2.quests);
check("herné jadro: vyriešené bez nápovedí +100", solvedSave.score === SCORE0 + 100 && solvedSave.screen === "history");

// ===== mini hra
let ng = await nono();
check("mini hra: úvod, mriežka 7 × 6, políčka 40 px, čísla podľa karty", (await bodyText()).includes(spec.intro) && ng.cells === N && ng.cellW === 40 && ng.cellH === 40 && ng.rowClues.join("/") === "111/7/–/1111/–/1111" && ng.colClues.join("/") === "211/1/111/1/211/1/211" && ng.stage === "play", JSON.stringify(ng));
check("prepínač „Vyfarbiť / Krížik“ (Vyfarbiť zapnuté), čísla a políčka pre čítačku", JSON.stringify(ng.modes) === JSON.stringify(["Vyfarbiť:true", "Krížik:false"]) && ng.label0 === "Riadok 1, stĺpec 1, prázdne" && ng.srClues?.includes("Riadok 3: prázdny") && ng.srClues.includes("Stĺpec 1: 2 1 1"), JSON.stringify(ng));
check("mini hra: rozloženie (360 px), mriežka celá na obrazovke, odpoveď nikde", await layoutOk(360) && ng.board.l >= 0 && ng.board.r <= 360 && await answerHidden());
await shot("5-mini-hra");
const resetInfo = () => evaluate(`(() => { const b = document.querySelector('[data-nonogram-reset]'); const c = document.querySelector('[data-nonogram-check]'); if (!b) return null; const r = b.getBoundingClientRect(), rc = c.getBoundingClientRect(); return { text: b.textContent.trim(), disabled: b.disabled, h: Math.round(r.height), checkH: Math.round(rc.height), sameRow: Math.abs(r.top - rc.top) < 2 && r.left >= rc.right, oneLine: b.scrollWidth <= b.clientWidth && c.scrollWidth <= c.clientWidth, row: b.parentElement.clientWidth, natural: [c, b].map(e => { const k = e.cloneNode(true); k.style.cssText = 'position:absolute;visibility:hidden;width:max-content;flex:none'; e.parentElement.appendChild(k); const w = Math.round(k.getBoundingClientRect().width); k.remove(); return w; }) }; })()`);
const r0 = await resetInfo();
check("„Začať odznova“ vedľa „Skontrolovať“ (360 px), pri prázdnej mriežke neaktívne, aspoň 40 px", r0?.text === spec.resetLabel && r0.disabled === true && r0.h >= 40 && r0.h <= 52 && r0.checkH <= 52 && r0.oneLine && r0.sameRow, JSON.stringify(r0));
await tapCell(8);
const c1 = (await cells())[8];
await tapCell(8);
const c2 = (await cells())[8];
await tapCell(8);
const c3 = (await cells())[8];
check("ťuknutie prstom (Vyfarbiť): prázdne → vyfarbené → krížik → prázdne; uložené", c1 === 1 && c2 === 2 && c3 === 0 && (await values())?.[8] === 0, JSON.stringify([c1, c2, c3]));
await touchTap('[data-nonogram-mode="cross"]', 300);
await tapCell(9);
const x1 = (await cells())[9];
await tapCell(9);
check("prepínač „Krížik“: ťuknutie dá krížik, ďalšie ho zmaže", x1 === 2 && (await cells())[9] === 0 && (await nono()).modes[1] === "Krížik:true");
await touchTap('[data-nonogram-mode="fill"]', 300);
await tapCell(7);
await clickSel("[data-nonogram-check]", 600);
ng = await nono();
check("„Skontrolovať“ pri zlom vzore: veta z dát, bez trestu, hra pokračuje", ng.result === spec.wrongText && ng.stage === "play" && (await saved()).score === afterSolve.score && !(await saved())?.minigameState?.[MG]?.values?.[N]);
await evaluate(`document.querySelector('${cellSel(0)}').focus(); true`);
await press("ArrowRight", "ArrowRight", 39);
const focusCell = await evaluate(`document.activeElement?.dataset?.nonogramCell ?? null`);
await press(" ", "Space", 32, " ");
const k1 = (await cells())[1];
await press("x", "KeyX", 88, "x");
check("klávesnica: šípka na susedné políčko, medzerník vyfarbí, X dá krížik", focusCell === "1" && k1 === 1 && (await cells())[1] === 2, JSON.stringify({ focusCell, k1 }));
await evaluate(`document.activeElement?.blur(); true`);
for (let i = 0; i < 3; i++) await click("Nápoveda", 500);
const text = await bodyText();
check("3 nápovedy zadarmo podľa karty, potom „Preskočiť (−10 bodov)“", spec.hints.every(h => text.includes(h)) && (await saved()).score === afterSolve.score && await evaluate(`!!${btn("Preskočiť (−10 bodov)")}`));
await click("Preskočiť (−10 bodov)", 600);
check("potvrdenie preskočenia: veta z dát", (await bodyText()).includes(spec.skipText));
await click("Späť k hre", 600);
// „Začať odznova“ po otvorených nápovedách: vymaže políčka aj krížiky, body a nápovedy bez zmeny
const beforeReset = await saved();
const filledBefore = (await cells()).filter(v => v !== 0).length;
check("pred vymazaním: vyfarbené aj krížik, tlačidlo aktívne", filledBefore >= 2 && (await cells()).includes(1) && (await cells()).includes(2) && (await resetInfo())?.disabled === false, JSON.stringify(await cells()));
await touchTap("[data-nonogram-reset]", 500);
ng = await nono();
const afterReset = await saved();
check("„Začať odznova“: mriežka prázdna (aj krížiky), uložené, hláška „nesedí“ zmizla", (await cells()).every(v => v === 0) && afterReset?.minigameState?.[MG]?.values?.length === N + 1 && afterReset.minigameState[MG].values.every(v => v === 0) && ng.result === null && ng.stage === "play", JSON.stringify(ng));
check("„Začať odznova“: body a otvorené nápovedy bez zmeny, „Preskočiť“ ostalo", afterReset.score === beforeReset.score && afterReset.minigameState[MG].hintsRead === 3 && await (async () => { const now = await bodyText(); return spec.hints.every(h => now.includes(h)); })() && await evaluate(`!!${btn("Preskočiť (−10 bodov)")}`));
check("„Začať odznova“: čítačke „Mriežka je vymazaná“, výber na prvom políčku, tlačidlo neaktívne", ng.status === spec.resetDoneText && (await evaluate(`document.activeElement?.dataset?.nonogramCell ?? null`)) === "0" && (await resetInfo())?.disabled === true, JSON.stringify({ status: ng.status }));
check("neaktívne tlačidlo nič nespraví", !(await clickSel("[data-nonogram-reset]", 300)) && (await saved()).score === beforeReset.score);
await evaluate(`document.activeElement?.blur(); true`);
await tapCell(9);
check("po vymazaní sa dá hneď hrať", (await cells())[9] === 1 && (await resetInfo())?.disabled === false);
const beforeF5 = await values();
check("F5 v mini hre: mriežka a nápovedy ostali", await reloadF5() && await has(`[data-scene-minigame="${MG}"]`) && JSON.stringify(await values()) === JSON.stringify(beforeF5) && JSON.stringify(await cells()) === JSON.stringify(beforeF5.slice(0, N)) && (await saved())?.minigameState?.[MG]?.hintsRead === 3);
await shot("6-rozpracovane");
// vyriešenie prstom: vyfarbiť políčka znaku, ostatné nechať prázdne alebo s krížikom
for (let i = 0; i < N; i++) { let guard = 0; while (guard++ < 3) { const v = (await cells())[i]; if (TARGET[i] ? v === 1 : v !== 1) break; await tapCell(i, 120); } }
ng = await nono();
check("vzor hotový: všetky čísla zosvetleli, ešte bez kontroly", ng.satisfied === ROWS + COLS && ng.stage === "play" && JSON.stringify((await cells()).map(v => (v === 1 ? 1 : 0))) === JSON.stringify(TARGET));
await shot("7-vzor");
await clickSel("[data-nonogram-check]", 300);
const tSolved = Date.now();
ng = await nono();
check("„Skontrolovať“: „Znak je hotový.“, bez tlačidiel, body bez zmeny", ng.stage === "solved" && ng.result === spec.solvedText && JSON.stringify(await labels()) === "[]" && (await saved()).score === afterSolve.score, JSON.stringify(ng));
await shot("8-hotovo");

// ===== História: znak na moste a symbol
let waited = 0;
while (!(await has("[data-bridge-sign-wrap]")) && waited < 4000) { await sleep(40); waited += 40; }
const t0 = Date.now();
const since = async ms => { const rest = ms - (Date.now() - t0); if (rest > 0) await sleep(rest); };
check("po krátkej pauze sa História so znakom spustí sama", waited < 4000 && t0 - tSolved > 1200 && t0 - tSolved < 3500, `${t0 - tSolved} ms`);
await sleep(300);
let sg = await sign();
check("symbol je v Zápisníku hneď na začiatku predstavenia (tretí), body bez zmeny, bez predmetu", (await saved()).flags?.[ritual.doneFlagId] === true && JSON.stringify(symbolsOf(await saved())) === JSON.stringify(["divadelna-maska", "prazdny-ram", "pixelovy-znak-mosta"]) && (await saved()).score === afterSolve.score && (await saved()).inventory.length === afterSolve.inventory.length);
if (reduced) {
  check("vypnuté animácie: hneď koniec, znak svieti, symbol v Zápisníku, text Histórie", sg.phase === "open" && sg.litMin === 1 && sg.note === 1 && sg.history && sg.cont, JSON.stringify(sg));
} else {
  await since(300);
  const guard = await touchTap("[data-bridge-sign-skip]", 0);
  await since(700);
  sg = await sign();
  check("začiatok: veta o zrýchlení, ťuknutie v prvých 1,5 s sa nepočíta; políčka ešte zhasnuté", guard && sg.phase === "show" && sg.status === PROMPT && sg.litMax < 0.05 && !sg.history && !sg.cont, JSON.stringify(sg));
  check("jedno tlačidlo pre čítačku „Ukázať znak“; ťuknutie na obrázok skryté pre čítačku", sg.sr === "Ukázať znak" && await evaluate(`(() => { const s = document.querySelector('[data-bridge-sign-skip]'); return s.getAttribute('aria-hidden') === 'true' && s.tabIndex === -1; })()`));
  await shot("9a-zaciatok");
  await since(2600);
  sg = await sign();
  check("políčka znaku sa rozsvecujú postupne", sg.litMax > 0.9 && sg.litMin < 0.1 && sg.note < 0.1, JSON.stringify(sg));
  await shot("9b-rozsvecovanie");
  await since(5300);
  sg = await sign();
  check("znak celý svieti, kópia letí do Zápisníka", sg.litMin > 0.95 && sg.stamp, JSON.stringify(sg));
  await shot("9c-vtlacenie");
  await since(7100);
  sg = await sign();
}
check("koniec: znak svieti, symbol vtlačený, text Histórie, karta symbolu a „Pokračovať“", sg.phase === "open" && sg.litMin === 1 && sg.note === 1 && sg.history && sg.symbolCard && sg.cont && (await bodyText()).includes(HISTORY) && (await bodyText()).includes(scene.symbolReward.notice), JSON.stringify(sg));
check("História: rozloženie; značka predstavenia po konci zmazaná", await layoutOk(360) && !(await marker()));
await evaluate(`document.querySelector('[data-solved-image]')?.scrollIntoView({ block: 'start' }); window.scrollBy(0, -70); true`); await sleep(200);
await shot("10-znak");
await evaluate(`window.scrollTo(0, document.body.scrollHeight); true`); await sleep(200);
await shot("11-historia");
check("F5 po predstavení: koniec hneď, symbol raz", await reloadF5() && (await sign()).phase === "open" && symbolsOf(await saved()).filter(s => s === "pixelovy-znak-mosta").length === 1);

// Inventár: Zápisník symbolov
await clickSel('[aria-label^="Inventár"]', 1200);
const nb = await evaluate(`({ symbols: [...document.querySelectorAll('[data-symbol-notebook] [data-symbol]')].map(s => s.dataset.symbol), art: !!document.querySelector('[data-symbol="pixelovy-znak-mosta"] [data-symbol-art="pixelSign"]'), title: document.querySelector('[data-symbol="pixelovy-znak-mosta"]')?.textContent.trim() ?? null })`);
check("Zápisník symbolov: maska, prázdny rám a Pixelový znak mosta (tretí, s kresbou)", JSON.stringify(nb.symbols) === JSON.stringify(["divadelna-maska", "prazdny-ram", "pixelovy-znak-mosta"]) && nb.art && nb.title === "Pixelový znak mosta" && await layoutOk(360), JSON.stringify(nb));
await evaluate(`document.querySelector('[data-symbol-notebook]')?.scrollIntoView({ block: 'center' }); true`); await sleep(300);
await shot("12-zapisnik");
await click("Späť k pátraniu", 1200);
await click("Pokračovať", 1500);
check("„Pokračovať“: dočasná karta „Ďalšie miesto: pripravujeme“, body bez zmeny", await has("[data-chapter-upcoming]") && await h1() === "Ďalšie miesto: pripravujeme" && JSON.stringify(await labels()) === JSON.stringify(["Späť do menu"]) && (await saved()).score === afterSolve.score && await layoutOk(360), await h1());
await shot("13-pripravujeme");
check("F5 na dočasnej karte: znova karta", await reloadF5() && await has("[data-chapter-upcoming]") && (await saved())?.currentSceneIndex === 6);

// ===== preskočenie s pokutou a ťuknutie na obrázok
await forgetShows();
check("uloženie po vyriešení: znova mini hra", await loadSave(solvedSave) && await has(`[data-scene-minigame="${MG}"]`));
for (let i = 0; i < 3; i++) await click("Nápoveda", 500);
await click("Preskočiť (−10 bodov)", 600); await click("Áno, preskočiť", 1000);
check("preskočenie: −10 bodov, znak sa začína, symbol hneď v Zápisníku (raz)", (await saved())?.score === solvedSave.score - 10 && (await sign()).phase === SHOW_START && symbolsOf(await saved()).filter(s => s === "pixelovy-znak-mosta").length === 1);
if (!reduced) {
  await sleep(1300);
  await touchTap("[data-bridge-sign-skip]", 500);
  const sk = await sign();
  check("ťuknutie na obrázok (po 1,5 s): hneď koniec, symbol raz", sk.phase === "open" && sk.history && symbolsOf(await saved()).length === 3, JSON.stringify(sk));
}

// ===== čítačka: preskočenie bez pokuty a jedno tlačidlo
await forgetShows();
check("uloženie po vyriešení znova", await loadSave(solvedSave) && await has(`[data-scene-minigame="${MG}"]`));
await clickSel("[data-free-skip]", 600);
check("preskočenie pre čítačku: bez pokuty, znak sa začína", (await saved())?.score === solvedSave.score && (await sign()).phase === SHOW_START);
if (!reduced) {
  await sleep(1200);
  await evaluate(`document.querySelector('[data-cable-car-accessible]').focus(); true`); await sleep(300);
  const box = await evaluate(`(() => { const b = document.activeElement; const r = b?.getBoundingClientRect(); return { is: b?.hasAttribute('data-cable-car-accessible') ?? false, h: Math.round(r?.height ?? 0) }; })()`);
  await press("Enter", "Enter", 13, "\r"); await sleep(400);
  const focusAfter = await evaluate(`document.activeElement?.dataset?.symbolReward ?? document.activeElement?.tagName ?? null`);
  check("jedno tlačidlo (klávesnica, čítačka): pri zameraní viditeľné, hneď koniec, zameranie na kartu symbolu", box.is && box.h >= 44 && (await sign()).phase === "open" && focusAfter === "pixelovy-znak-mosta", JSON.stringify({ box, focusAfter }));
}

// ===== F5 počas predstavenia a „Menu“ počas predstavenia: konečný stav, značka sa zmaže
if (!reduced) {
  await forgetShows();
  check("uloženie po vyriešení (F5 počas predstavenia)", await loadSave(solvedSave) && await has(`[data-scene-minigame="${MG}"]`));
  await clickSel("[data-free-skip]", 2000);
  check("predstavenie beží, značka predstavenia zapísaná", (await sign()).phase === "show" && await marker());
  await reloadF5();
  const rf = await sign();
  check("F5 počas predstavenia: rovno koniec, symbol raz", rf.phase === "open" && rf.history && symbolsOf(await saved()).length === 3, JSON.stringify(rf));
  check("po konci je značka zmazaná; ďalšie F5 koniec hneď", !(await marker()) && await reloadF5() && (await sign()).phase === "open");
  await forgetShows();
  check("uloženie po vyriešení (Menu počas predstavenia)", await loadSave(solvedSave) && await has(`[data-scene-minigame="${MG}"]`));
  await clickSel("[data-free-skip]", 2000);
  await clickSel("[data-game-menu]", 1200);
  const markerAfterMenu = await marker();
  await reloadF5();
  await click("Pokračovať v kapitole II", 800);
  const rm = await sign();
  check("Menu počas predstavenia, F5 v menu, „Pokračovať“: značka zmazaná, koniec (symbol už je zapísaný), symbol raz", !markerAfterMenu && rm.phase === "open" && symbolsOf(await saved()).length === 3, JSON.stringify({ markerAfterMenu, phase: rm.phase }));
}

// ===== 320: rozloženie, mriežka cez celú šírku
await send("Emulation.setDeviceMetricsOverride", { width: 320, height: 568, deviceScaleFactor: 1, mobile: true });
check("320: karta miesta – rozloženie, tlačidlo mapy celé na obrazovke", await loadSave(cardSave) && await has(`[data-scene-arrival="${S7}"]`) && await layoutOk(320) && await evaluate(`(() => { const a = document.querySelector('[data-arrival-maps]').getBoundingClientRect(); return a.left >= 0 && a.right <= 320 && a.height >= 44; })()`));
await shot("320-karta");
await click("Som na moste", 1500);
await click("Pokračovať", 1500);
await clickSel("[data-fog-checkbox]", 900);
check("320: úloha s hmlou – rozloženie, kresba mosta celá na obrazovke", await layoutOk(320) && await evaluate(`(() => { const i = document.querySelector('[data-fog-image]').getBoundingClientRect(); return i.left >= 0 && i.right <= 320 && i.width > 150; })()`));
await evaluate(`document.querySelector('[data-fog-image]')?.scrollIntoView({ block: 'center' }); true`); await sleep(200);
await shot("320-hmla");
check("320: mini hra", await loadSave(solvedSave) && await has(`[data-scene-minigame="${MG}"]`));
for (let i = 0; i < 3; i++) await click("Nápoveda", 400);
ng = await nono();
const geo = await evaluate(`(() => { const b = document.querySelector('[data-nonogram-board]').getBoundingClientRect(); const r = e => { const x = e.getBoundingClientRect(); return { l: x.left, r: x.right, t: x.top, b: x.bottom }; }; const check = r(document.querySelector('[data-nonogram-check]')); const skip = [...document.querySelectorAll('main button')].find(x => x.textContent.trim() === 'Preskočiť (−10 bodov)'); const modes = r(document.querySelector('[data-nonogram-mode="fill"]').parentElement); const reset = r(document.querySelector('[data-nonogram-reset]')); const hit = (p, q) => p.l < q.r && q.l < p.r && p.t < q.b && q.t < p.b; const cellsIn = [...document.querySelectorAll('[data-nonogram-cell]')].every(c => { const x = c.getBoundingClientRect(); return x.left >= 0 && x.right <= 320 && Math.round(x.width) === 40; }); const overlaps = o => !(o.b <= b.top || o.t >= b.bottom); return { boardL: b.left, boardR: b.right, cellsIn, check, skip: skip ? r(skip) : null, checkFree: !overlaps(check) && check.l >= 0 && check.r <= 320, skipFree: skip ? !overlaps(r(skip)) && r(skip).l >= 0 && r(skip).r <= 320 : false, modesFree: !overlaps(modes), reset, resetFree: !overlaps(reset) && reset.l >= 0 && reset.r <= 320 && reset.b - reset.t >= 40 && !hit(reset, check) && (skip ? !hit(reset, r(skip)) : false), scrollW: document.documentElement.scrollWidth, bodyW: document.body.scrollWidth }; })()`);
check("320: mriežka cez celú šírku (316 px), všetky políčka 40 px na obrazovke, stránka sa neposúva do strán", ng.board.w === 316 && geo.boardL >= 0 && geo.boardR <= 320 && geo.cellsIn && geo.scrollW <= 320 && geo.bodyW <= 320 && await layoutOk(320), JSON.stringify({ board: ng.board, geo }));
check("320: mriežka nezakryje „Skontrolovať“, „Preskočiť“ ani prepínač", geo.checkFree && geo.skipFree && geo.modesFree, JSON.stringify(geo));
check("320: „Začať odznova“ celé na obrazovke, aspoň 40 px, neprekrýva mriežku, „Skontrolovať“ ani „Preskočiť“", geo.resetFree, JSON.stringify({ reset: geo.reset, check: geo.check, skip: geo.skip }));
const scrolledSideways = await evaluate(`(() => { window.scrollTo(200, window.scrollY); const x = window.scrollX; window.scrollTo(0, window.scrollY); return x; })()`);
check("320: stránku sa nedá posunúť do strán", scrolledSideways === 0, String(scrolledSideways));
await evaluate(`document.querySelector('[data-nonogram-board]')?.scrollIntoView({ block: 'center' }); true`); await sleep(200);
await shot("320-mini-hra");
await tapCell(N - 1);
check("320: políčko v pravom dolnom rohu sa dá trafiť prstom", (await cells())[N - 1] === 1);
await forgetShows();
await clickSel("[data-free-skip]", reduced ? 800 : 8200);
check("320: História so znakom – koniec, rozloženie", (await sign()).phase === "open" && await layoutOk(320));
await evaluate(`document.querySelector('[data-solved-image]')?.scrollIntoView({ block: 'start' }); true`); await sleep(200);
await shot("320-znak");

check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 300));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
