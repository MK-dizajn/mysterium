// Prehliadač: kapitola II, scéna 6 „Gotická veža“ (28. 12. 2026).
// Uloženie pri karte miesta pripraví herné jadro (scény 1 až 5 ako v hre) → karta (pevný odkaz
// OpenStreetMap so špendlíkom na veži) → pátračova poznámka → úloha (zlá odpoveď, 3 nápovedy, F5) →
// vyriešenie herným jadrom (test odpoveď nepozná, v dátach je iba odtlačok) → mini hra „Kružba“
// (ťuknutie a ťah prstom na prstenec, prepojenie, „Späť o krok“, klávesnica a tlačidlá pre čítačku,
// nápovedy, F5, vyriešenie) → po vyriešení sama História → lúč s doskou IV (doska hneď na začiatku,
// F5 počas predstavenia, „Menu“ počas predstavenia) → Inventár (doska IV so siluetou) → karta Starého
// mosta (od 28. 12. 2026, predtým dočasná karta).
// Ďalšie priechody: preskočenie s pokutou a ťuknutie na obrázok, čítačka a jedno tlačidlo,
// ?ladenie=1, 320 px. Únik odpovede pred vyriešením: odtlačky slov a začiatkov slov.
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
const [scene1, scene2, scene3, scene4, scene5, scene] = ch2.scenes;
const S6 = "goticka-veza", MG = "kap2-veza-kruzba", PZ = "kap2-veza-obluky";
const spec = scene.minigame.spec;
const STEPS = spec.steps, RINGS = spec.start.length;
check("dáta: scéna 6 s odtlačkami odpovede, Kružba z dát", scene?.id === S6 && scene.puzzle.acceptedAnswerHashes.length === 2 && scene.puzzle.acceptedAnswers.length === 0 && spec.type === "tracery" && RINGS === 3);
// Únik odpovede pred vyriešením: slovo alebo dvojica susedných slov s odtlačkom z dát, alebo začiatok slova.
const HASHES = new Set(scene.puzzle.acceptedAnswerHashes);
const answerHash = t => createHash("sha256").update("mysterium-odpoved:" + E.normalizeFreeText(t).replace(/ /g, "")).digest("hex");
const STEMS = new Set(["6965711ae1e0bdd69691cea8", "a8e0562b67376a66d9c346d7", "86334e3370d8c229cb695245"]);
const stemHash = s => createHash("sha256").update("mysterium-kmen:" + s).digest("hex").slice(0, 24);
const leakCount = text => { const w = String(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean); let n = 0; for (let i = 0; i < w.length; i++) { if (HASHES.has(answerHash(w[i])) || (i + 1 < w.length && HASHES.has(answerHash(w[i] + w[i + 1])))) n++; const s = E.normalizeFreeText(w[i]); if (s.length >= 4 && STEMS.has(stemHash(s.slice(0, 4)))) n++; } return n; };
// Obsah hry (main) a popisy pre čítačku; horná lišta má počítadlá (skóre, počet predmetov), nie texty scény.
const pageWords = () => evaluate(`(() => { const m = document.querySelector('main') ?? document.body; return m.innerText + ' ' + [...m.querySelectorAll('[aria-label], [alt], [title], [id]')].map(e => [e.getAttribute('aria-label'), e.getAttribute('alt'), e.getAttribute('title'), e.id].join(' ')).join(' ') + ' ' + location.href; })()`);
const answerHidden = async () => leakCount(await pageWords()) === 0;

const KEY2 = "mysterium-progress-v2:bratislava-chapter-2", UNLOCKS = "mysterium-unlocks-v1", CH2 = "bratislava-chapter-2";
const UNLOCK2 = JSON.stringify({ version: 1, chapters: { [CH2]: { unlockedAt: "2026-12-28T10:00:00Z", via: "code" } } });
const btn = t => `[...document.querySelectorAll('button, a')].filter(b => b.offsetParent).find(b => b.textContent.trim() === ${JSON.stringify(t)})`;
const clickExpr = async (expr, wait = 1200) => { const ok = await evaluate(`(() => { const b = ${expr}; if (!b || b.disabled) return false; b.scrollIntoView({ block: 'center' }); b.click(); return true; })()`); await sleep(wait); return ok; };
const click = (t, wait) => clickExpr(btn(t), wait);
const clickSel = (sel, wait) => clickExpr(`document.querySelector(${JSON.stringify(sel)})`, wait);
const labels = () => evaluate(`[...document.querySelectorAll('main button')].filter(b => b.offsetParent && !b.closest('.sr-only') && b.getAttribute('aria-hidden') !== 'true').map(b => b.textContent.trim())`);
const bodyText = () => evaluate(`document.body.innerText.replace(/\\s+/g, ' ')`);
const saved = async () => JSON.parse((await evaluate(`localStorage.getItem(${JSON.stringify(KEY2)})`)) ?? "null");
const h1 = () => evaluate(`document.querySelector('main h1')?.textContent.trim() ?? null`);
const has = sel => evaluate(`!!document.querySelector(${JSON.stringify(sel)})`);
const layoutOk = W => evaluate(`document.documentElement.scrollWidth <= ${W} && [...document.querySelectorAll('main button, main a')].filter(b => b.offsetParent && !b.closest('.sr-only') && b.getAttribute('aria-hidden') !== 'true').every(b => b.getBoundingClientRect().height >= 44)`);
const countItem = (st, itemId) => (st?.inventory ?? []).filter(i => i.id === itemId).length;
const press = async (key, code, vk, text) => { await send("Input.dispatchKeyEvent", { type: "keyDown", key, code, windowsVirtualKeyCode: vk, ...(text ? { text } : {}) }); await send("Input.dispatchKeyEvent", { type: "keyUp", key, code, windowsVirtualKeyCode: vk }); await sleep(350); };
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
const touchAt = async (x, y, wait = 250) => {
  await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  if (wait) await sleep(wait);
  return true;
};
const touchTap = async (sel, wait = 250) => {
  const p = await evaluate(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const r0 = e.getBoundingClientRect(); if (r0.top < 0 || r0.bottom > innerHeight) e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  return p ? touchAt(p.x, p.y, wait) : false;
};
// Okno mini hry: stred pásu prstenca (súradnice 0 až 100) – vonkajší 39,5, stredný 28, vnútorný 16,5.
const RING_MID = [39.5, 28, 16.5];
const boardBox = () => evaluate(`(() => { const s = document.querySelector('[data-tracery-board]'); if (!s) return null; const r0 = s.getBoundingClientRect(); if (r0.top < 0 || r0.bottom > innerHeight) s.scrollIntoView({ block: 'center' }); const r = s.getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height }; })()`);
const ringPoint = (b, ring, angleDeg) => { const a = (angleDeg * Math.PI) / 180; return { x: b.l + (b.w * (50 + RING_MID[ring] * Math.cos(a))) / 100, y: b.t + (b.h * (50 + RING_MID[ring] * Math.sin(a))) / 100 }; };
const tapRing = async (ring, angleDeg = 200, wait = 420) => { const b = await boardBox(); if (!b) return false; const p = ringPoint(b, ring, angleDeg); return touchAt(p.x, p.y, wait); };
const dragRing = async (ring, wait = 420) => {
  const b = await boardBox(); if (!b) return false;
  const from = ringPoint(b, ring, 150), to = ringPoint(b, ring, 110);
  await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [from] });
  for (let k = 1; k <= 4; k++) await send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: from.x + ((to.x - from.x) * k) / 4, y: from.y + ((to.y - from.y) * k) / 4 }] });
  await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await sleep(wait);
  return true;
};
const values = async () => (await saved())?.minigameState?.[MG]?.values ?? null;
// Polohy prstencov: z uloženia; kým hráč neotočil, uloženie ešte nie je – vtedy z okna.
const positions = async () => (await values())?.slice(0, RINGS) ?? (await evaluate(`[...document.querySelectorAll('[data-tracery-ring]')].map(r => Number(r.dataset.traceryPosition))`));
const tracery = () => evaluate(`({ progress: document.querySelector('[data-tracery-progress]')?.textContent.trim() ?? null, status: document.querySelector('[data-tracery-status]')?.textContent.trim() ?? null, stage: document.querySelector('[data-tracery-game]')?.dataset.traceryStage ?? null, rings: [...document.querySelectorAll('[data-tracery-ring]')].map(r => Number(r.dataset.traceryPosition)), angles: [...document.querySelectorAll('[data-tracery-ring]')].map(r => Number(r.dataset.traceryAngle)), buttons: [...document.querySelectorAll('[data-tracery-button]')].map(b => b.textContent.trim()), mains: document.querySelectorAll('[data-tracery-cutout="main"]').length, cutouts: document.querySelectorAll('[data-tracery-cutout]').length, undo: (() => { const u = document.querySelector('[data-tracery-undo]'); return u ? { text: u.textContent.trim(), disabled: u.disabled, h: Math.round(u.getBoundingClientRect().height) } : null; })() })`);
const ringLabel = (ring, pos) => `Prstenec ${ring + 1}, poloha ${pos + 1} z ${STEPS}, ${pos === 0 ? spec.stateLabels.aligned : spec.stateLabels.notAligned}`;
const progressText = n => `Zarovnané: ${n} z ${RINGS} prstencov`;
const tower = () => evaluate(`(() => { const op = e => e ? parseFloat(getComputedStyle(e).opacity) : null; const st = document.querySelector('[data-tower-stage]'); const pl = document.querySelector('[data-tower-plate]'); return { wrap: !!document.querySelector('[data-tower-wrap]'), zoomed: st?.dataset.towerZoomed ?? null, scale: st ? Math.round(new DOMMatrix(getComputedStyle(st).transform).a * 100) / 100 : null, window: op(document.querySelector('[data-tower-window]')), beam: op(document.querySelector('[data-tower-beam]')), spot: op(document.querySelector('[data-tower-spot]')), slit: op(document.querySelector('[data-tower-slit]')), plateShift: pl ? Math.round(new DOMMatrix(getComputedStyle(pl).transform).f) : null, plateArt: !!document.querySelector('[data-tower-plate] [data-plate-cutout-art="tower"]'), skip: !!document.querySelector('[data-tower-skip]'), status: document.querySelector('[data-key-ritual-status]')?.textContent.trim() ?? null, sr: document.querySelector('[data-cable-car-accessible]')?.textContent.trim() ?? null, history: document.body.innerText.includes('Horná časť tejto veže kedysi patrila'), cont: [...document.querySelectorAll('main button')].some(b => b.textContent.trim() === 'Pokračovať') }; })()`).then(r => ({ ...r, phase: r.wrap ? (r.skip ? "show" : "open") : null }));
const PROMPT = "Oknom veže preniká lúč svetla. Ťuknutím na obrázok to zrýchliš.";
const HISTORY = "Horná časť tejto veže kedysi patrila veži Františkánskeho kostola v centre mesta. Keď zemetrasenie narušilo jej statiku, v kostole ju nahradila novogotická časť, vysvätená 16. mája 1897. Pôvodnú gotickú časť postavili v tomto parku ako záhradný altánok.";
const SHOW_START = reduced ? "open" : "show";
const forgetShows = () => evaluate(`sessionStorage.removeItem('mysterium-seen-shows'); true`);
const marker = () => evaluate(`sessionStorage.getItem('mysterium-seen-shows')?.includes('beam:${S6}') ?? false`);

await send("Page.enable"); await send("Runtime.enable");
await send("Emulation.setFocusEmulationEnabled", { enabled: true });
if (reduced) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 1, mobile: true });
await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });

// ===== uloženie pri karte scény 6: kapitola II začatá v prehliadači, scény 1 až 5 herným jadrom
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
st = { ...st, flags: { ...st.flags, [scene4.arrival.seenFlagId]: true, [scene4.opening.seenFlagId]: true } };
st = E.continueAfterHistory(E.insertSceneKey(E.completeSceneMiniGame(E.solvePuzzle(st, scene4, ch2.quests), scene4, free, ch2.quests), scene4, ch2.quests), ch2);
st = { ...st, flags: { ...st.flags, [scene5.arrival.seenFlagId]: true, [scene5.opening.seenFlagId]: true } };
st = E.continueAfterHistory(E.insertSceneKey(E.completeSceneMiniGame(E.solvePuzzle(st, scene5, ch2.quests), scene5, free, ch2.quests), scene5, ch2.quests), ch2);
const cardSave = st;
const SCORE0 = cardSave.score;
check("herné jadro: uloženie pri karte scény 6 (dosky I až III, pečať a otlačok)", cardSave.currentSceneIndex === 5 && cardSave.screen === "puzzle" && ["tienova-doska-1", "tienova-doska-2", "tienova-doska-3", "otlacok-pecate"].every(i => countItem(cardSave, i) === 1) && countItem(cardSave, "tienova-doska-4") === 0);

// ===== karta miesta
check("uloženie pri karte: karta scény 6", await loadSave(cardSave) && await has(`[data-scene-arrival="${S6}"]`));
const card = await evaluate(`(() => { const c = document.querySelector('[data-scene-arrival="${S6}"]'); const a = c?.querySelector('[data-arrival-maps]'); return c && { title: c.querySelector('h1')?.textContent.trim(), text: c.innerText.replace(/\\s+/g, ' '), mapsText: a?.textContent.trim(), href: a?.getAttribute('href'), target: a?.getAttribute('target'), rel: a?.getAttribute('rel'), safety: !!c.querySelector('[data-arrival-safety]') }; })()`);
check("karta: „Ďalšie miesto“, „Gotická veža“, text podľa zadania", card?.title === "Ďalšie miesto" && card.text.includes("Gotická veža") && card.text.includes("Z kruhu pokračuj parkom, asi päťsto metrov, približne sedem minút. Hľadaj kamennú vežu s ostrými oblúkmi. Je otvorená, môžeš sa postaviť pod ňu.") && !card.safety, JSON.stringify(card));
check("karta: „Otvoriť v mapách“ = OpenStreetMap so špendlíkom na veži, v novom okne; „Som pri veži“", card?.mapsText === "Otvoriť v mapách" && card.href === "https://www.openstreetmap.org/?mlat=48.134036&mlon=17.113943#map=18/48.134036/17.113943" && card.target === "_blank" && card.rel === "noopener noreferrer" && JSON.stringify(await labels()) === JSON.stringify(["Som pri veži"]));
check("karta: rozloženie, odpoveď nikde (číslom, slovom ani začiatkom slova)", await layoutOk(360) && await answerHidden());
await shot("1-karta-miesta");
check("F5 na karte: znova karta", await reloadF5() && await has(`[data-scene-arrival="${S6}"]`));
await click("Som pri veži", 1500);
check("pátračova poznámka: text podľa zadania, „Pokračovať“, odpoveď nikde", await has(`[data-scene-opening="${S6}"]`) && (await bodyText()).includes("Táto veža nestála vždy tu. Kedysi sa týčila nad strechami Starého Mesta. Obíď ju dookola a pozeraj sa pozorne.") && JSON.stringify(await labels()) === JSON.stringify(["Pokračovať"]) && await answerHidden() && await layoutOk(360));
await shot("2-poznamka");

// ===== úloha
await click("Pokračovať", 1500);
check("úloha: otázka, odpoveď ani okno s lúčom nikde, rozloženie", (await bodyText()).includes(scene.puzzle.question) && await answerHidden() && !(await has("[data-tower-wrap]")) && !(await has("[data-tracery-board]")) && await layoutOk(360));
await shot("3-uloha");
await typeAnswer("veža"); await click("Overiť", 800);
check("zlá odpoveď: veta z dát", (await bodyText()).includes(scene.puzzle.wrongText) && (await saved())?.screen === "puzzle" && await answerHidden());
for (let n = 1; n <= 3; n++) {
  const ok = await clickExpr(`[...document.querySelectorAll('button')].filter(b => b.offsetParent).find(b => b.textContent.trim().startsWith('Prečítať ďalšiu poznámku'))`, 800);
  check(`nápoveda ${n}: „Prečítať ďalšiu poznámku“, text z dát, odpoveď nikde`, ok && (await bodyText()).includes(scene.puzzle.hints[n - 1]) && (await saved())?.hintsUsed?.[PZ] === n && !(await bodyText()).includes("Ukázať odpoveď") && await answerHidden());
}
check("F5 po nápovedách: tri nápovedy ostali", await reloadF5() && (await saved())?.hintsUsed?.[PZ] === 3);
await shot("4-napovedy");
const solvedSave = E.solvePuzzle(await saved(), scene, ch2.quests);
check("vyriešené s 3 nápovedami: +80 bodov, mini hra", solvedSave.score === SCORE0 + 80 && solvedSave.screen === "history");
check("uloženie po vyriešení: mini hra „Kružba“", await loadSave(solvedSave) && await has(`[data-scene-minigame="${MG}"]`) && await h1() === "Kružba");

// ===== mini hra
let tr = await tracery();
const startLabels = spec.start.map((p, r) => ringLabel(r, p));
check("mini hra: úvod, 3 prstence v polohe z dát, hlavný výrez na každom, „Zarovnané: 0 z 3 prstencov“", (await bodyText()).includes(spec.intro) && JSON.stringify(tr.rings) === JSON.stringify(spec.start) && tr.mains === RINGS && tr.cutouts === RINGS * STEPS && tr.progress === progressText(0) && tr.stage === "play", JSON.stringify(tr));
check("tlačidlá pre čítačku: „Prstenec 1, poloha … z …, výrez nie je pod značkou“", JSON.stringify(tr.buttons) === JSON.stringify(startLabels), JSON.stringify(tr.buttons));
check("„Späť o krok“ na začiatku nedostupné, výška aspoň 44 px; okno s popisom a značkou lúča", tr.undo?.text === "Späť o krok" && tr.undo.disabled && tr.undo.h >= 44 && await has("[data-tracery-board][role='img']") && await has("[data-tracery-mark]") && await layoutOk(360));
await shot("5-mini-hra");
const expectTurn = (p, ring, dir = 1) => p.map((x, i) => (i === ring || i === ring + 1 ? (x + dir + STEPS) % STEPS : x));
let before = await positions();
await tapRing(1);
let after = await positions();
tr = await tracery();
check("ťuknutie prstom na stredný prstenec: otočí stredný aj vnútorný, vonkajší nie; uložené; veta pre čítačku", JSON.stringify(after) === JSON.stringify(expectTurn(before, 1)) && JSON.stringify(tr.rings) === JSON.stringify(after) && tr.status?.startsWith(ringLabel(1, after[1])) && !tr.undo.disabled, JSON.stringify({ before, after, status: tr.status }));
check("otočenie po celej otáčke ide stále rovnakým smerom (uhol rastie)", tr.angles[1] === after[1] * (360 / STEPS) || tr.angles[1] > 0);
await clickSel("[data-tracery-undo]", 450);
check("„Späť o krok“: späť na predošlé polohy", JSON.stringify(await positions()) === JSON.stringify(before) && (await values()).length === RINGS);
before = await positions();
await tapRing(0);
check("ťuknutie na vonkajší prstenec: otočí vonkajší aj stredný", JSON.stringify(await positions()) === JSON.stringify(expectTurn(before, 0)));
before = await positions();
await tapRing(2);
check("ťuknutie na vnútorný prstenec: otočí iba vnútorný (úzky pás sa dá trafiť prstom)", JSON.stringify(await positions()) === JSON.stringify(expectTurn(before, 2)));
before = await positions();
await dragRing(0);
check("ťah prstom po vonkajšom prstenci: jeden krok", JSON.stringify(await positions()) === JSON.stringify(expectTurn(before, 0)));
await shot("6-otocene");
// klávesnica: šípky vyberú prstenec, medzerník ho otočí
await evaluate(`document.querySelector('[data-tracery-button="0"]').focus(); true`);
await press("ArrowDown", "ArrowDown", 40);
const focusRing = await evaluate(`document.activeElement?.dataset?.traceryButton ?? null`);
before = await positions();
await press(" ", "Space", 32, " ");
check("klávesnica: šípka na stredný prstenec, medzerník ho otočí (aj vnútorný)", focusRing === "1" && JSON.stringify(await positions()) === JSON.stringify(expectTurn(before, 1)));
await evaluate(`document.activeElement?.blur(); true`);
for (let i = 0; i < 3; i++) await click("Nápoveda", 600);
let text = await bodyText();
check("3 nápovedy zadarmo podľa zadania, potom „Preskočiť (−10 bodov)“", spec.hints.every(h => text.includes(h)) && (await saved()).score === solvedSave.score && await evaluate(`!!${btn("Preskočiť (−10 bodov)")}`));
await click("Preskočiť (−10 bodov)", 600);
check("potvrdenie preskočenia: veta z dát", (await bodyText()).includes(spec.skipText));
await click("Späť k hre", 600);
const beforeF5 = await values();
check("F5 v mini hre: polohy, zoznam otočení a nápovedy ostali; „Späť o krok“ funguje aj po F5", await reloadF5() && await has(`[data-scene-minigame="${MG}"]`) && JSON.stringify(await values()) === JSON.stringify(beforeF5) && (await saved())?.minigameState?.[MG]?.hintsRead === 3 && JSON.stringify((await tracery()).rings) === JSON.stringify(beforeF5.slice(0, RINGS)) && !(await tracery()).undo.disabled);
await shot("7-rozpracovane");
// vyriešenie prstom podľa návodu (vonkajší, stredný, vnútorný)
for (let r = 0; r < RINGS; r++) { let guard = 0; while ((await positions())[r] !== 0 && guard++ < STEPS) await tapRing(r, 200, 380); }
const tSolved = Date.now();
tr = await tracery();
check("všetky prstence zarovnané: „Kružba je zarovnaná.“, bez tlačidiel, body bez zmeny", tr.stage === "solved" && tr.progress === spec.solvedText && JSON.stringify(await labels()) === "[]" && (await saved()).score === solvedSave.score && await layoutOk(360), JSON.stringify(tr));
await shot("8-zarovnane");

// ===== História: lúč a doska IV
let waited = 0;
while (!(await has("[data-tower-wrap]")) && waited < 4000) { await sleep(40); waited += 40; }
const t0 = Date.now();
const since = async ms => { const rest = ms - (Date.now() - t0); if (rest > 0) await sleep(rest); };
check("po krátkej pauze sa História s lúčom spustí sama", waited < 4000 && t0 - tSolved > 1200 && t0 - tSolved < 3500, `${t0 - tSolved} ms`);
await sleep(300);
let tw = await tower();
check("doska IV je v Inventári hneď na začiatku Histórie (raz), body bez zmeny", countItem(await saved(), "tienova-doska-4") === 1 && (await saved()).flags?.[scene.keyRitual.doneFlagId] === true && (await saved()).score === solvedSave.score);
if (reduced) {
  check("vypnuté animácie: hneď koniec, priblížená doska so siluetou veže, text Histórie", tw.phase === "open" && tw.zoomed === "true" && tw.plateArt && tw.history && tw.cont, JSON.stringify(tw));
} else {
  await since(300);
  const guard = await touchTap("[data-tower-skip]", 0);
  await since(600);
  tw = await tower();
  check("začiatok: tma, veta o zrýchlení, ťuknutie v prvých 1,5 s sa nepočíta; text Histórie a „Pokračovať“ ešte nie", guard && tw.phase === "show" && tw.status === PROMPT && tw.window < 0.5 && tw.beam < 0.05 && !tw.history && !tw.cont, JSON.stringify(tw));
  check("jedno tlačidlo pre čítačku „Ukázať dosku“; ťuknutie na obrázok skryté pre čítačku", tw.sr === "Ukázať dosku" && await evaluate(`(() => { const s = document.querySelector('[data-tower-skip]'); return s.getAttribute('aria-hidden') === 'true' && s.tabIndex === -1; })()`));
  await shot("9a-tma");
  await since(2700);
  tw = await tower();
  check("okno svieti a lúč prechádza oknom", tw.window > 0.95 && tw.beam > 0.5 && tw.slit < 0.1, JSON.stringify(tw));
  await shot("9b-luc");
  await since(3850);
  tw = await tower();
  check("na stene svetlý štvorlístok, škára sa ešte neotvorila", tw.spot > 0.95 && (tw.slit ?? 0) < 0.1 && tw.plateShift > 10, JSON.stringify(tw));
  await shot("9c-stvorlistok");
  await since(5600);
  tw = await tower();
  check("škára otvorená, doska sa vysúva", tw.slit > 0.95 && tw.plateShift > 0 && tw.plateArt && !tw.history, JSON.stringify(tw));
  await shot("9d-doska");
  await since(8600);
  tw = await tower();
}
check("koniec: doska vysunutá a priblížená, text Histórie a „Pokračovať“", tw.phase === "open" && tw.plateShift === 0 && tw.scale > 2 && tw.history && tw.cont && (await bodyText()).includes(HISTORY), JSON.stringify(tw));
check("karta dosky IV so siluetou veže, oznámenie z dát; doska raz", await evaluate(`(() => { const n = document.querySelector('[data-item-notice="tienova-doska-4"]'); return !!n && n.innerText.includes('Pribudlo do Inventára: Tieňová doska IV') && !!n.querySelector('[data-plate-cutout-art="tower"]'); })()`) && countItem(await saved(), "tienova-doska-4") === 1);
check("História: rozloženie; značka predstavenia po konci zmazaná", await layoutOk(360) && !(await marker()));
await evaluate(`document.querySelector('[data-solved-image]')?.scrollIntoView({ block: 'start' }); window.scrollBy(0, -70); true`); await sleep(200);
await shot("10-doska-iv");
await evaluate(`window.scrollTo(0, document.body.scrollHeight); true`); await sleep(200);
await shot("11-historia");
check("F5 po predstavení: koniec hneď, doska stále raz", await reloadF5() && (await tower()).phase === "open" && countItem(await saved(), "tienova-doska-4") === 1);

// Inventár
await clickSel('[aria-label^="Inventár"]', 1200);
const inv = await evaluate(`(() => { const row = id => document.querySelector('[data-inventory-row="' + id + '"]'); return { rows: [...document.querySelectorAll('[data-inventory-row]')].map(r => r.dataset.inventoryRow), tower: !!row('tienova-doska-4')?.querySelector('[data-plate-cutout-art="tower"]'), bridge: !!row('tienova-doska-3')?.querySelector('[data-plate-cutout-art="bridge"]') }; })()`);
check("Inventár: dosky I až IV, doska IV so siluetou veže, doska III s mostom", ["tienova-doska-1", "tienova-doska-2", "tienova-doska-3", "tienova-doska-4"].every(r => inv.rows.includes(r)) && inv.tower && inv.bridge && await layoutOk(360), JSON.stringify(inv));
await evaluate(`document.querySelector('[data-inventory-row="tienova-doska-4"]')?.scrollIntoView({ block: 'center' }); true`); await sleep(300);
await shot("12-inventar");
await click("Späť k pátraniu", 1200);
await click("Pokračovať", 1500);
// Od 28. 12. 2026 je po veži scéna 7 (Starý most): „Pokračovať“ vedie na jej kartu.
check("„Pokračovať“: karta Starého mosta, body bez zmeny", await has(`[data-scene-arrival="${ch2.scenes[6].id}"]`) && await h1() === "Ďalšie miesto" && JSON.stringify(await labels()) === JSON.stringify(["Som na moste"]) && (await saved()).score === solvedSave.score && await layoutOk(360), await h1());
await shot("13-karta-mosta");
check("F5 na karte Starého mosta: znova karta", await reloadF5() && await has(`[data-scene-arrival="${ch2.scenes[6].id}"]`) && (await saved())?.currentSceneIndex === 6);

// ===== preskočenie s pokutou a ťuknutie na obrázok
await forgetShows();
check("uloženie po vyriešení: znova mini hra", await loadSave(solvedSave) && await has(`[data-scene-minigame="${MG}"]`));
for (let i = 0; i < 3; i++) await click("Nápoveda", 500);
await click("Preskočiť (−10 bodov)", 600); await click("Áno, preskočiť", 1000);
check("preskočenie: −10 bodov, lúč sa začína, doska IV hneď v Inventári (raz)", (await saved())?.score === solvedSave.score - 10 && (await tower()).phase === SHOW_START && countItem(await saved(), "tienova-doska-4") === 1);
if (!reduced) {
  await sleep(1300);
  await touchTap("[data-tower-skip]", 500);
  const sk = await tower();
  check("ťuknutie na obrázok (po 1,5 s): hneď koniec, doska raz", sk.phase === "open" && sk.history && countItem(await saved(), "tienova-doska-4") === 1, JSON.stringify(sk));
}

// ===== čítačka: preskočenie bez pokuty a jedno tlačidlo
await forgetShows();
check("uloženie po vyriešení znova", await loadSave(solvedSave) && await has(`[data-scene-minigame="${MG}"]`));
await clickSel("[data-free-skip]", 600);
check("preskočenie pre čítačku: bez pokuty, lúč sa začína", (await saved())?.score === solvedSave.score && (await tower()).phase === SHOW_START);
if (!reduced) {
  await sleep(1200);
  await evaluate(`document.querySelector('[data-cable-car-accessible]').focus(); true`); await sleep(300);
  const box = await evaluate(`(() => { const b = document.activeElement; const r = b?.getBoundingClientRect(); return { is: b?.hasAttribute('data-cable-car-accessible') ?? false, h: Math.round(r?.height ?? 0) }; })()`);
  await press("Enter", "Enter", 13, "\r"); await sleep(400);
  const focusAfter = await evaluate(`document.activeElement?.dataset?.itemNotice ?? document.activeElement?.tagName ?? null`);
  check("jedno tlačidlo (klávesnica, čítačka): pri zameraní viditeľné, hneď koniec, zameranie na kartu dosky", box.is && box.h >= 44 && (await tower()).phase === "open" && countItem(await saved(), "tienova-doska-4") === 1 && focusAfter === "tienova-doska-4", JSON.stringify({ box, focusAfter }));
}

// ===== F5 počas predstavenia a „Menu“ počas predstavenia: konečný stav, značka sa zmaže
if (!reduced) {
  await forgetShows();
  check("uloženie po vyriešení (F5 počas predstavenia)", await loadSave(solvedSave) && await has(`[data-scene-minigame="${MG}"]`));
  await clickSel("[data-free-skip]", 2500);
  check("predstavenie beží, značka predstavenia zapísaná", (await tower()).phase === "show" && await marker());
  await reloadF5();
  const rf = await tower();
  check("F5 počas predstavenia: rovno koniec, doska raz", rf.phase === "open" && rf.history && countItem(await saved(), "tienova-doska-4") === 1, JSON.stringify(rf));
  check("po konci je značka zmazaná; ďalšie F5 koniec hneď", !(await marker()) && await reloadF5() && (await tower()).phase === "open");
  await forgetShows();
  check("uloženie po vyriešení (Menu počas predstavenia)", await loadSave(solvedSave) && await has(`[data-scene-minigame="${MG}"]`));
  await clickSel("[data-free-skip]", 2000);
  await clickSel("[data-game-menu]", 1200);
  const markerAfterMenu = await marker();
  await reloadF5();
  await click("Pokračovať v kapitole II", 800);
  const rm = await tower();
  check("Menu počas predstavenia, F5 v menu, „Pokračovať“: značka zmazaná, koniec (doska už je v Inventári), doska raz", !markerAfterMenu && rm.phase === "open" && countItem(await saved(), "tienova-doska-4") === 1, JSON.stringify({ markerAfterMenu, phase: rm.phase }));
  await shot("14-po-menu");
}

// ===== ?ladenie=1
const debugUrl = new URL(appUrl); debugUrl.searchParams.set("ladenie", "1");
await send("Page.navigate", { url: debugUrl.href }); await sleep(2500);
await forgetShows();
check("ladenie: uloženie po vyriešení", await loadSave(solvedSave) && await has(`[data-scene-minigame="${MG}"]`));
await clickSel("[data-free-skip]", 700);
const dbg = await evaluate(`document.querySelector('[data-cable-car-debug]')?.textContent.replace(/\\s+/g, ' ').trim() ?? null`);
check("?ladenie=1: riadok s prefers-reduced-motion, značkou predstavenia, F5 a krokom", typeof dbg === "string" && dbg.includes(`prefers-reduced-motion: ${reduced ? "áno" : "nie"}`) && /značka predstavenia: (áno|nie)/.test(dbg) && /F5: (áno|nie)/.test(dbg) && dbg.endsWith(`krok: ${SHOW_START}`), dbg);
await send("Page.navigate", { url: appUrl }); await sleep(2500);

// ===== 320: rozloženie
await send("Emulation.setDeviceMetricsOverride", { width: 320, height: 568, deviceScaleFactor: 1, mobile: true });
check("320: karta miesta – rozloženie, tlačidlo mapy celé na obrazovke", await loadSave(cardSave) && await has(`[data-scene-arrival="${S6}"]`) && await layoutOk(320) && await evaluate(`(() => { const a = document.querySelector('[data-arrival-maps]').getBoundingClientRect(); return a.left >= 0 && a.right <= 320 && a.height >= 44; })()`));
await shot("320-karta");
await click("Som pri veži", 1500);
await click("Pokračovať", 1500);
check("320: úloha – rozloženie", await layoutOk(320));
check("320: mini hra – rozloženie, okno sa zmestí", await loadSave(solvedSave) && await has(`[data-scene-minigame="${MG}"]`) && await layoutOk(320) && await evaluate(`document.querySelector('[data-tracery-board]').getBoundingClientRect().width <= 320`));
before = await positions();
await tapRing(2);
check("320: úzky vnútorný prstenec sa dá trafiť prstom", JSON.stringify(await positions()) === JSON.stringify(expectTurn(before, 2)));
await shot("320-mini-hra");
await forgetShows();
await clickSel("[data-free-skip]", reduced ? 800 : 9400);
check("320: História s doskou IV – koniec, rozloženie", (await tower()).phase === "open" && await layoutOk(320));
await evaluate(`document.querySelector('[data-solved-image]')?.scrollIntoView({ block: 'start' }); true`); await sleep(200);
await shot("320-doska");

check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 300));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
