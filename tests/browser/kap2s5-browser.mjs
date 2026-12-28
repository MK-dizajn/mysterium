// Prehliadač: kapitola II, scéna 5 „Sad Janka Kráľa“ (27. 12. 2026).
// Uloženie pri karte miesta pripraví herné jadro (scény 1 až 4 ako v hre) → karta (orientačný bod,
// pevný odkaz OpenStreetMap) → pátračova poznámka → úloha (zlá odpoveď, 3 nápovedy „Prečítať ďalšiu
// poznámku“, F5) → vyriešenie herným jadrom (test odpoveď nepozná, v dátach je iba odtlačok) →
// mini hra „Hviezdna mapa“ (ťuknutie prstom na hviezdy, chybná dvojica zhasne bez trestu, už svietiaca,
// klávesnica a zoznam pre čítačku, nápovedy, F5) → po vyriešení sama História → pečatenie (číslica
// pred odhalením nikde, priblíženie na vosk, odhalenie, predmety raz) → Inventár (pečať, otlačok so
// zväčšením) → karta Gotickej veže (scéna 6). Ďalšie priechody: preskočenie s pokutou
// a ťuknutie na obrázok, čítačka a jedno tlačidlo, F5 počas predstavenia, druhý prechod v tej istej
// karte, ?ladenie=1, 320 px. Únik odpovede: každé slovo na stránke sa zahašuje a porovná s odtlačkami.
const FX = await import("../tools/fixtures.mjs");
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
const [scene1, scene2, scene3, scene4, scene] = ch2.scenes;
const S5 = "sad-janka-krala", MG = "kap2-sad-hviezdy", PZ = "kap2-sad-gula";
const spec = scene.minigame.spec;
const DIGIT = FX.chapterTwoItemDigit("otlacok-pecate");
const DIGIT1 = FX.chapterTwoAnswers(scene1.id).find(a => /^\d+$/.test(a));
check("fixtures a dáta: číslica otlačku, scéna 5 s odtlačkami odpovede", /^\d$/.test(DIGIT ?? "") && Boolean(DIGIT1) && scene.id === S5 && scene.puzzle.acceptedAnswerHashes.length === 3 && scene.puzzle.acceptedAnswers.length === 0);
// Únik odpovede: slovo alebo dvojica susedných slov s odtlačkom z dát.
const HASHES = new Set(scene.puzzle.acceptedAnswerHashes);
const answerHash = t => createHash("sha256").update("mysterium-odpoved:" + E.normalizeFreeText(t).replace(/ /g, "")).digest("hex");
const leakCount = text => { const w = String(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean); let n = 0; for (let i = 0; i < w.length; i++) if (HASHES.has(answerHash(w[i])) || HASHES.has(answerHash(w[i] + (w[i + 1] ?? "")))) n++; return n; };
const pageWords = () => evaluate(`(() => { const t = document.body.innerText + ' ' + [...document.querySelectorAll('[aria-label], [alt], [title], [data-star], [id]')].map(e => [e.getAttribute('aria-label'), e.getAttribute('alt'), e.getAttribute('title'), e.id].join(' ')).join(' ') + ' ' + location.href; return t; })()`);
const answerHidden = async () => leakCount(await pageWords()) === 0;
// Číslica pred odhalením: nie je v obrázku ani vo vete pre čítačku.
const digitAbsent = () => evaluate(`!document.querySelector('[data-seal-digit]') && !document.querySelector('[data-seal-reveal]') && !document.querySelector('[data-seal-imprint-art] text')`);

const KEY2 = "mysterium-progress-v2:bratislava-chapter-2", UNLOCKS = "mysterium-unlocks-v1", CH2 = "bratislava-chapter-2";
const UNLOCK2 = JSON.stringify({ version: 1, chapters: { [CH2]: { unlockedAt: "2026-12-27T10:00:00Z", via: "code" } } });
const btn = t => `[...document.querySelectorAll('button, a')].filter(b => b.offsetParent).find(b => b.textContent.trim() === ${JSON.stringify(t)})`;
const clickExpr = async (expr, wait = 1200) => { const ok = await evaluate(`(() => { const b = ${expr}; if (!b || b.disabled) return false; b.scrollIntoView({ block: 'center' }); b.click(); return true; })()`); await sleep(wait); return ok; };
const click = (t, wait) => clickExpr(btn(t), wait);
const clickSel = (sel, wait) => clickExpr(`document.querySelector(${JSON.stringify(sel)})`, wait);
// Viditeľné tlačidlá (bez zoznamu hviezd a tlačidiel iba pre čítačku).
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
// Ťuknutie prstom na hviezdu (index z dát: súhvezdie, potom klamlivé) presne na jej miesto na oblohe.
const POINTS = [...spec.stars, ...spec.decoys];
const tapStar = async (index, wait = 250) => {
  const r = await evaluate(`(() => { const s = document.querySelector('[data-star-board]'); if (!s) return null; const r0 = s.getBoundingClientRect(); if (r0.top < 0 || r0.bottom > innerHeight) s.scrollIntoView({ block: 'center' }); const r = s.getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height }; })()`);
  if (!r) return false;
  return touchAt(r.l + (r.w * POINTS[index].x) / 100, r.t + (r.h * POINTS[index].y) / 100, wait);
};
const values = async () => (await saved())?.minigameState?.[MG]?.values ?? null;
const starState = () => evaluate(`({ progress: document.querySelector('[data-star-progress]')?.textContent.trim() ?? null, status: document.querySelector('[data-star-status]')?.textContent.trim() ?? null, edges: document.querySelectorAll('[data-star-edge]').length, wrong: !!document.querySelector('[data-star-wrong]'), pulse: !!document.querySelector('[data-star-pulse]'), selected: [...document.querySelectorAll('[data-star][data-star-selected="true"]')].map(g => Number(g.dataset.star)), stars: document.querySelectorAll('[data-star]').length, buttons: document.querySelectorAll('[data-star-button]').length, stage: document.querySelector('[data-star-game]')?.dataset.starStage ?? null })`);
// Číslica a veta s ňou sa vo výpise testu nepíšu: iba „z-dat“ (sedí s dátami) alebo „ina“.
const seal = async () => { const r = await sealRaw(); return { ...r, digit: r.digit === null ? null : r.digit === DIGIT ? "z-dat" : "ina", reveal: r.reveal === null ? null : r.reveal === REVEAL ? "z-dat" : "ina", phase: r.phase ?? (r.wrap ? (r.skip ? "show" : "open") : null) }; };
const sealRaw = () => evaluate(`(() => { const op = e => e ? parseFloat(getComputedStyle(e).opacity) : null; const st = document.querySelector('[data-seal-stage]'); return { wrap: !!document.querySelector('[data-seal-wrap]'), zoomed: st?.dataset.sealZoomed ?? null, scale: st ? Math.round(new DOMMatrix(getComputedStyle(st).transform).a * 100) / 100 : null, letter: op(document.querySelector('[data-seal-letter]')), wax: op(document.querySelector('[data-seal-wax]')), imprint: op(document.querySelector('[data-seal-imprint]')), stamp: op(document.querySelector('[data-seal-stamp]')), skip: !!document.querySelector('[data-seal-skip]'), digit: document.querySelector('[data-seal-digit] text:last-child')?.textContent ?? null, reveal: document.querySelector('[data-seal-reveal]')?.textContent.trim() ?? null, status: document.querySelector('[data-key-ritual-status]')?.textContent.trim() ?? null, phase: document.querySelector('[data-key-ritual-status]')?.dataset.keyRitualStatus ?? null, sr: document.querySelector('[data-cable-car-accessible]')?.textContent.trim() ?? null, history: document.body.innerText.includes('Dvanásť rovnako tvarovaných gúľ'), cont: [...document.querySelectorAll('main button')].some(b => b.textContent.trim() === 'Pokračovať') }; })()`);
// Cifra je v kartuši: stred textu číslice pri strede kartuše (200, 310 v kresbe vosku).
const digitInCartouche = () => evaluate(`(() => { const t = document.querySelector('[data-seal-wax] [data-seal-digit] text:last-child')?.getBoundingClientRect(); const k = document.querySelector('[data-seal-wax] #wax-kartusa')?.getBoundingClientRect(); if (!t || !k) return null; const x = t.left + t.width / 2, y = t.top + t.height / 2; return x > k.left && x < k.right && y > k.top && y < k.bottom && t.height < k.height; })()`);
const PROMPT = "Na starom liste sa chystá pečať. Ťuknutím na obrázok to zrýchliš.";
const REVEAL = `V kartuši otlačku sa objavila číslica ${DIGIT}.`;
const HISTORY = "Dvanásť rovnako tvarovaných gúľ so znameniami zverokruhu vytvoril v rokoch 1977 až 1981 sochár Rastislav Miklánek. Sú z červeného andezitu a podľa pôvodného zámeru mali symbolizovať jednotlivé mesiace roka. Park, v ktorom stoja, vznikol v rokoch 1774 až 1776 a je najstarším verejným parkom v strednej Európe.";
const SHOW_START = reduced ? "open" : "show";
const forgetShows = () => evaluate(`sessionStorage.removeItem('mysterium-seen-shows'); true`);

await send("Page.enable"); await send("Runtime.enable");
await send("Emulation.setFocusEmulationEnabled", { enabled: true });
if (reduced) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 1, mobile: true });
await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });

// ===== uloženie pri karte scény 5: kapitola II začatá v prehliadači, scény 1 až 4 herným jadrom
await send("Page.navigate", { url: appUrl }); await sleep(2500);
await evaluate(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem(${JSON.stringify(UNLOCKS)}, ${JSON.stringify(UNLOCK2)}); true`);
await send("Page.reload"); await sleep(3000);
await click("Kapitoly");
await clickExpr(`[...document.querySelector('[data-chapter-tile="II"]').querySelectorAll('button')].find(b => b.textContent.trim() === 'Začať kapitolu')`, 1500);
await click("Pokračovať", 1000); await click("Prevziať dosku", 1000); await click("Ísť k divadlu", 1000);
await click("Som pri divadle", 1500);
const base = await saved();
check("kapitola II začatá v prehliadači (scéna 1, pátračova poznámka)", base?.currentChapterIndex === 1 && base.currentSceneIndex === 0 && base.screen === "puzzle" && await has(`[data-scene-opening="${scene1.id}"]`), JSON.stringify({ c: base?.currentChapterIndex, i: base?.currentSceneIndex, s: base?.screen }));
let st = { ...base, flags: { ...base.flags, [scene1.opening.seenFlagId]: true } };
st = E.continueAfterHistory(E.completeSceneMiniGame(E.solvePuzzle(st, scene1, ch2.quests), scene1, { skipped: true, free: true }, ch2.quests), ch2);
st = { ...st, flags: { ...st.flags, [scene2.arrival.seenFlagId]: true, [scene2.opening.seenFlagId]: true } };
st = E.continueAfterHistory(E.insertSceneKey(E.completeSceneMiniGame(E.solvePuzzle(st, scene2, ch2.quests), scene2, { skipped: true, free: true }, ch2.quests), scene2, ch2.quests), ch2);
st = { ...st, flags: { ...st.flags, [scene3.arrival.seenFlagId]: true } };
st = E.continueAfterHistory(E.completeQuietStop(E.readQuietHistory(E.enterQuietStop(st, scene3), scene3), scene3), ch2);
st = { ...st, flags: { ...st.flags, [scene4.arrival.seenFlagId]: true, [scene4.opening.seenFlagId]: true } };
st = E.continueAfterHistory(E.insertSceneKey(E.completeSceneMiniGame(E.solvePuzzle(st, scene4, ch2.quests), scene4, { skipped: true, free: true }, ch2.quests), scene4, ch2.quests), ch2);
const cardSave = st;
const SCORE0 = cardSave.score;
check("herné jadro: uloženie pri karte scény 5 (dosky I až III)", cardSave.currentSceneIndex === 4 && cardSave.screen === "puzzle" && ["tienova-doska-1", "tienova-doska-2", "tienova-doska-3"].every(i => countItem(cardSave, i) === 1));

// ===== karta miesta
check("uloženie pri karte: karta scény 5", await loadSave(cardSave) && await has(`[data-scene-arrival="${S5}"]`));
const card = await evaluate(`(() => { const c = document.querySelector('[data-scene-arrival="${S5}"]'); const a = c?.querySelector('[data-arrival-maps]'); return c && { title: c.querySelector('h1')?.textContent.trim(), text: c.innerText.replace(/\\s+/g, ' '), mapsText: a?.textContent.trim(), href: a?.getAttribute('href'), target: a?.getAttribute('target'), rel: a?.getAttribute('rel'), safety: !!c.querySelector('[data-arrival-safety]') }; })()`);
check("karta: „Ďalšie miesto“, „Sad Janka Kráľa“, cesta s orientačným bodom", card?.title === "Ďalšie miesto" && card.text.includes("Sad Janka Kráľa") && card.text.includes("Prejdi cez Most SNP pešo na druhý breh. Z konca mosta choď chodníkom okolo bistra, asi 250 metrov, približne štyri minúty. Hľadaj kruh s lavičkou a kamennou guľou v strede. Kruh stojí po pravej strane chodníka. Spočiatku ho zakrýva biely betónový múr, prejdi k jeho otvoru.") && !card.safety, JSON.stringify(card));
check("karta: „Otvoriť v mapách“ = OpenStreetMap pri vstupe do parku, v novom okne; „Som pri kruhu“", card?.mapsText === "Otvoriť v mapách" && card.href === "https://www.openstreetmap.org/?mlat=48.13615&mlon=17.10487#map=16/48.13615/17.10487" && card.target === "_blank" && card.rel === "noopener noreferrer" && JSON.stringify(await labels()) === JSON.stringify(["Som pri kruhu"]));
check("karta: rozloženie, odpoveď nikde", await layoutOk(360) && await answerHidden());
await shot("1-karta-miesta");
check("F5 na karte: znova karta", await reloadF5() && await has(`[data-scene-arrival="${S5}"]`));
await click("Som pri kruhu", 1500);
check("pátračova poznámka: text podľa zadania, „Pokračovať“, odpoveď nikde", await has(`[data-scene-opening="${S5}"]`) && (await bodyText()).includes("Nie každá stopa je napísaná. Niektoré sú vytesané do kameňa. Dvanásť kruhov, dvanásť znamení. Postav sa k najbližšiemu a pozeraj sa pozorne.") && JSON.stringify(await labels()) === JSON.stringify(["Pokračovať"]) && await answerHidden() && await layoutOk(360));
await shot("2-poznamka");

// ===== úloha
await click("Pokračovať", 1500);
check("úloha: otázka, odpoveď ani pečať nikde, rozloženie", (await bodyText()).includes(scene.puzzle.question) && await answerHidden() && !(await has("[data-seal-wrap]")) && await layoutOk(360));
await shot("3-uloha");
await typeAnswer("kruh"); await click("Overiť", 800);
check("zlá odpoveď: „Pozri sa na guľu ešte raz, na jej šikmú plochu.“", (await bodyText()).includes("Pozri sa na guľu ešte raz, na jej šikmú plochu.") && (await saved())?.screen === "puzzle" && await answerHidden());
for (let n = 1; n <= 3; n++) {
  const ok = await clickExpr(`[...document.querySelectorAll('button')].filter(b => b.offsetParent).find(b => b.textContent.trim().startsWith('Prečítať ďalšiu poznámku'))`, 800);
  check(`nápoveda ${n}: tlačidlo „Prečítať ďalšiu poznámku“ (nie „Ukázať odpoveď“), text z dát, odpoveď nikde`, ok && (await bodyText()).includes(scene.puzzle.hints[n - 1]) && (await saved())?.hintsUsed?.[PZ] === n && !(await bodyText()).includes("Ukázať odpoveď") && await answerHidden());
}
check("F5 po nápovedách: tri nápovedy ostali", await reloadF5() && (await saved())?.hintsUsed?.[PZ] === 3);
await shot("4-napovedy");
// Vyriešenie herným jadrom (rovnaká funkcia ako po správnej odpovedi v hre).
const solvedSave = E.solvePuzzle(await saved(), scene, ch2.quests);
check("vyriešené s 3 nápovedami: +80 bodov, mini hra", solvedSave.score === SCORE0 + 80 && solvedSave.screen === "history");
check("uloženie po vyriešení: mini hra „Hviezdna mapa“", await loadSave(solvedSave) && await has(`[data-scene-minigame="${MG}"]`) && await h1() === "Hviezdna mapa");

// ===== mini hra
let ss = await starState();
check("mini hra: úvod, 13 hviezd, 13 tlačidiel pre čítačku, „Spojené: 0 z 10 úsečiek“, najjasnejšia pulzuje", (await bodyText()).includes(spec.intro) && ss.stars === 13 && ss.buttons === 13 && ss.progress === "Spojené: 0 z 10 úsečiek" && ss.pulse && ss.edges === 0, JSON.stringify(ss));
check("mini hra: obloha s popisom a náčrtom v rohu, odpoveď nikde, rozloženie", await has("[data-star-board][role='img']") && await has("[data-star-sketch]") && await answerHidden() && await layoutOk(360));
await shot("5-mini-hra");
await tapStar(0);
ss = await starState();
check("ťuknutie prstom na najjasnejšiu hviezdu: vybraná, pulz zmizne, veta pre čítačku", JSON.stringify(ss.selected) === "[0]" && !ss.pulse && /^Hviezda \d+\. Vybraná\. Ťukni na druhú hviezdu\.$/.test(ss.status ?? ""), JSON.stringify(ss));
await tapStar(spec.stars.length, 150);
ss = await starState();
check("chybná dvojica (klamlivá hviezda): čiara krátko zabliká, nič sa nespojí, bez trestu", ss.wrong && ss.edges === 0 && ss.status?.startsWith("Tieto hviezdy náčrt nespája.") && (await values() ?? [0]).every(v => v === 0) && (await saved()).score === solvedSave.score, JSON.stringify(ss));
await shot("6-chybna-ciara");
await sleep(900);
check("chybná čiara po chvíli zhasne", !(await starState()).wrong);
const [a0, b0] = spec.edges[0];
await tapStar(a0); await tapStar(b0);
ss = await starState();
check("správna dvojica: čiara svieti, uložené, „Spojené: 1 z 10 úsečiek“", ss.edges === 1 && ss.progress === "Spojené: 1 z 10 úsečiek" && (await values())?.[0] === 1, JSON.stringify(ss));
await tapStar(b0); await tapStar(a0);
check("už svietiaca dvojica: „Táto čiara už svieti.“, nič sa nezmení", (await starState()).status?.startsWith("Táto čiara už svieti.") && (await values()).filter(v => v === 1).length === 1);
// blízke hviezdy (H5 a H6) prstom
const close = spec.edges.findIndex(([a, b]) => Math.hypot(spec.stars[a].x - spec.stars[b].x, spec.stars[a].y - spec.stars[b].y) < 11);
await tapStar(spec.edges[close][0]); await tapStar(spec.edges[close][1]);
check("dve blízke hviezdy sa dajú trafiť prstom a spojiť", close >= 0 && (await values())?.[close] === 1);
// klávesnica a čítačka: tlačidlá v zozname
const [a2, b2] = spec.edges[1];
await evaluate(`document.querySelector('[data-star-button="${a2}"]').focus(); true`);
await press("Enter", "Enter", 13, "\r");
const pressed = await evaluate(`document.querySelector('[data-star-button="${a2}"]').getAttribute('aria-pressed')`);
await evaluate(`document.querySelector('[data-star-button="${b2}"]').focus(); true`);
await press(" ", "Space", 32, " ");
check("klávesnica: Enter vyberie hviezdu (aria-pressed), medzerník na druhej spojí", pressed === "true" && (await values())?.[1] === 1);
await evaluate(`document.querySelector('[data-star-button]').focus(); true`);
const firstFocus = await evaluate(`document.activeElement?.dataset?.starButton ?? null`);
await press("ArrowDown", "ArrowDown", 40);
const nextFocus = await evaluate(`document.activeElement?.dataset?.starButton ?? null`);
const btnNames = await evaluate(`[...document.querySelectorAll('[data-star-button]')].map(b => b.textContent.trim())`);
check("zoznam pre čítačku: „Hviezda 1“ až „Hviezda 13“ v poradí, šípka na ďalšiu", JSON.stringify(btnNames) === JSON.stringify(Array.from({ length: 13 }, (_, i) => `Hviezda ${i + 1}`)) && firstFocus !== null && nextFocus !== null && nextFocus !== firstFocus);
await evaluate(`document.activeElement?.blur(); true`);
for (let i = 0; i < 3; i++) await click("Nápoveda", 600);
let text = await bodyText();
check("3 nápovedy zadarmo podľa zadania, potom „Preskočiť (−10 bodov)“", spec.hints.every(h => text.includes(h)) && (await saved()).score === solvedSave.score && await evaluate(`!!${btn("Preskočiť (−10 bodov)")}`) && await answerHidden());
await click("Preskočiť (−10 bodov)", 600);
check("potvrdenie preskočenia: veta z dát", (await bodyText()).includes("Pokračuješ rovno k histórii miesta, ale strhne sa 10 bodov."));
await click("Späť k hre", 600);
check("F5 v mini hre: spojené čiary a nápovedy ostali", await reloadF5() && await has(`[data-scene-minigame="${MG}"]`) && (await values())?.filter(v => v === 1).length === 3 && (await starState()).edges === 3 && (await saved())?.minigameState?.[MG]?.hintsRead === 3);
await shot("7-rozpracovane");
// zvyšok prstom
for (const [i, [a, b]] of spec.edges.entries()) { if ((await values())?.[i] === 1) continue; await tapStar(a, 200); await tapStar(b, 200); }
const tSolved = Date.now();
ss = await starState();
check("všetky čiary: „Hviezdna mapa je hotová.“, bez tlačidiel, body bez zmeny", ss.stage === "solved" && ss.progress === "Hviezdna mapa je hotová." && ss.edges === 10 && JSON.stringify(await labels()) === "[]" && (await saved()).score === solvedSave.score && await layoutOk(360), JSON.stringify(ss));
await shot("8-mapa-hotova");

// ===== História: pečatenie
let waited = 0;
while (!(await has("[data-seal-wrap]")) && waited < 4000) { await sleep(40); waited += 40; }
const t0 = Date.now();
const since = async ms => { const rest = ms - (Date.now() - t0); if (rest > 0) await sleep(rest); };
check("po krátkej pauze sa História s pečatením spustí sama", waited < 4000 && t0 - tSolved > 1200 && t0 - tSolved < 3500, `${t0 - tSolved} ms`);
let sl = await seal();
if (reduced) {
  check("vypnuté animácie: hneď koniec, priblížený vosk, číslica v kartuši, veta pre čítačku", sl.phase === "open" && sl.zoomed === "true" && sl.digit === "z-dat" && sl.reveal === "z-dat" && !sl.skip && sl.history && sl.cont, JSON.stringify(sl));
} else {
  await since(300);
  const guard = await touchTap("[data-seal-skip]", 0);
  await since(500);
  sl = await seal();
  const s0 = await saved();
  check("začiatok: tma, veta o zrýchlení, ťuknutie v prvých 1,5 s sa nepočíta; text Histórie, „Pokračovať“ a predmety ešte nie", guard && sl.phase === "show" && sl.status === PROMPT && sl.letter < 0.2 && sl.skip && !sl.history && !sl.cont && countItem(s0, "otlacok-pecate") === 0 && countItem(s0, "bronzova-pecat") === 0, JSON.stringify(sl));
  check("číslica pred odhalením nie je v stránke ani pre čítačku; odpoveď nikde", await digitAbsent() && await answerHidden());
  check("jedno tlačidlo pre čítačku „Ukázať otlačok pečate“; ťuknutie na obrázok skryté pre čítačku", sl.sr === "Ukázať otlačok pečate" && await evaluate(`(() => { const s = document.querySelector('[data-seal-skip]'); return s.getAttribute('aria-hidden') === 'true' && s.tabIndex === -1; })()`));
  await shot("9a-tma");
  await since(2700);
  sl = await seal();
  check("list sa zjavil a leje sa vosk", sl.letter > 0.95 && sl.wax > 0.3 && await digitAbsent(), JSON.stringify(sl));
  await shot("9b-vosk");
  await since(3950);
  sl = await seal();
  check("pečatidlo je dole (pritlačené), číslica ešte nie", sl.stamp > 0.9 && await digitAbsent(), JSON.stringify(sl));
  await shot("9c-pritlacenie");
  await since(6300);
  sl = await seal();
  check("pečatidlo preč, znak v otlačku, obraz priblížený na vosk; číslica ešte nie", (sl.stamp ?? 0) < 0.1 && sl.imprint > 0.95 && sl.scale > 2.5 && await digitAbsent() && !sl.history, JSON.stringify(sl));
  await shot("9d-otlacok");
  await since(7300);
  sl = await seal();
  check("číslica sa zjavuje v kartuši (z dát), text Histórie ešte nie", sl.digit === "z-dat" && await digitInCartouche() && !sl.history && !sl.cont && countItem(await saved(), "otlacok-pecate") === 0, JSON.stringify(sl));
  await shot("9e-cislica");
  await since(8700);
  sl = await seal();
}
const sEnd = await saved();
check("koniec: veta pre čítačku s číslicou, text Histórie a „Pokračovať“", sl.phase === "open" && sl.reveal === "z-dat" && sl.history && sl.cont && (await bodyText()).includes(HISTORY) && sl.scale > 3.5, JSON.stringify(sl));
check("predmety raz: Bronzová pečať a Otlačok pečate (s číslicou z dát), body bez zmeny", countItem(sEnd, "bronzova-pecat") === 1 && countItem(sEnd, "otlacok-pecate") === 1 && sEnd.inventory.find(i => i.id === "otlacok-pecate").secretCode === DIGIT && sEnd.score === solvedSave.score && sEnd.flags?.kap2_sad_pecat_otlacena === true);
check("karty predmetov: pečatidlo a otlačok s kresbou, oznámenia z dát", await evaluate(`(() => { const p = document.querySelector('[data-item-notice="bronzova-pecat"]'); const o = document.querySelector('[data-item-notice="otlacok-pecate"]'); return !!p && !!o && p.innerText.includes('Pribudlo do Inventára: Bronzová pečať') && o.innerText.includes('Pribudlo do Inventára: Otlačok pečate') && !!p.querySelector('[data-seal-stamp-art]') && !!o.querySelector('[data-seal-imprint-art]'); })()`));
check("História: rozloženie, odpoveď nikde", await layoutOk(360) && await answerHidden());
await evaluate(`document.querySelector('[data-solved-image]')?.scrollIntoView({ block: 'start' }); window.scrollBy(0, -70); true`); await sleep(200);
await shot("10-otlacok-cislica");
await evaluate(`window.scrollTo(0, document.body.scrollHeight); true`); await sleep(200);
await shot("11-historia");
check("F5 po pečatení: koniec hneď, predmety stále raz", await reloadF5() && (await seal()).phase === "open" && countItem(await saved(), "otlacok-pecate") === 1 && countItem(await saved(), "bronzova-pecat") === 1);

// Inventár
await clickSel('[aria-label^="Inventár"]', 1200);
const inv = await evaluate(`(() => { const row = id => document.querySelector('[data-inventory-row="' + id + '"]'); return { rows: [...document.querySelectorAll('[data-inventory-row]')].map(r => r.dataset.inventoryRow), stamp: !!row('bronzova-pecat')?.querySelector('[data-seal-stamp-art]'), imprint: !!row('otlacok-pecate')?.querySelector('[data-seal-imprint-art]') }; })()`);
check("Inventár: Bronzová pečať a Otlačok pečate s kresbami, dosky I až III", ["bronzova-pecat", "otlacok-pecate", "tienova-doska-1", "tienova-doska-2", "tienova-doska-3"].every(r => inv.rows.includes(r)) && inv.stamp && inv.imprint, JSON.stringify(inv));
await clickExpr(`document.querySelector('[data-inventory-row="bronzova-pecat"] button')`, 600);
check("Inventár: popis pečate „Pečať nesie znak, ktorý sa odhalí až v otlačku.“", (await bodyText()).includes("Pečať nesie znak, ktorý sa odhalí až v otlačku."));
await clickExpr(`document.querySelector('[data-inventory-row="otlacok-pecate"] button')`, 600);
check("Inventár: pri otlačku veta „V otlačku je ukrytá číslica. Prezri ho pozorne.“ (bez samotnej číslice v riadku)", await has('[data-item-imprint-hint="otlacok-pecate"]') && (await evaluate(`document.querySelector('[data-item-imprint-hint="otlacok-pecate"]').textContent.trim()`)) === "V otlačku je ukrytá číslica. Prezri ho pozorne." && !(await has('[data-item-digit="otlacok-pecate"]')) && await layoutOk(360));
await evaluate(`document.querySelector('[data-inventory-row="otlacok-pecate"]')?.scrollIntoView({ block: 'center' }); true`); await sleep(300);
await shot("12-inventar");
await clickSel("#inventory-view-otlacok-pecate", 800);
check("zväčšený otlačok: kresba s číslicou v kartuši, popis pre čítačku s číslicou", await evaluate(`(() => { const d = document.querySelector('[role="dialog"]'); const t = d?.querySelector('[data-seal-imprint-art] [data-seal-digit] text:last-child'); return !!t && t.textContent === ${JSON.stringify(DIGIT)} && d.innerHTML.includes(${JSON.stringify(`V kartuši otlačku je číslica ${DIGIT}.`)}); })()`));
await shot("13-otlacok-zblizka");
await click("Zavrieť", 600);
await click("Späť k pátraniu", 1200);
await click("Pokračovať", 1500);
// Od 28. 12. 2026 je po sade scéna 6: „Pokračovať“ vedie na kartu Gotickej veže.
check("„Pokračovať“: karta „Ďalšie miesto“ Gotická veža, body bez zmeny", await has('[data-scene-arrival="goticka-veza"]') && (await bodyText()).includes("Gotická veža") && JSON.stringify(await labels()) === JSON.stringify(["Som pri veži"]) && (await saved()).score === solvedSave.score && await layoutOk(360) && await answerHidden(), await h1());
await shot("14-karta-veze");
check("F5 na karte veže: znova karta", await reloadF5() && await has('[data-scene-arrival="goticka-veza"]') && (await saved())?.currentSceneIndex === 5);

// ===== preskočenie s pokutou a ťuknutie na obrázok
await forgetShows();
check("uloženie po vyriešení: znova mini hra", await loadSave(solvedSave) && await has(`[data-scene-minigame="${MG}"]`));
for (let i = 0; i < 3; i++) await click("Nápoveda", 500);
await click("Preskočiť (−10 bodov)", 600); await click("Áno, preskočiť", 1000);
check("preskočenie: −10 bodov, pečatenie sa začína", (await saved())?.score === solvedSave.score - 10 && (await seal()).phase === SHOW_START);
if (!reduced) {
  await sleep(1000);
  await touchTap("[data-seal-skip]", 500);
  const sk = await seal();
  check("ťuknutie na obrázok (po 1,5 s): hneď koniec s číslicou, predmety raz", sk.phase === "open" && sk.digit === "z-dat" && sk.reveal === "z-dat" && sk.history && countItem(await saved(), "otlacok-pecate") === 1, JSON.stringify(sk));
}
check("po preskočení: pečať a otlačok raz", countItem(await saved(), "otlacok-pecate") === 1 && countItem(await saved(), "bronzova-pecat") === 1 && (await saved()).score === solvedSave.score - 10);

// ===== čítačka: preskočenie bez pokuty a jedno tlačidlo
await forgetShows();
check("uloženie po vyriešení znova", await loadSave(solvedSave) && await has(`[data-scene-minigame="${MG}"]`));
await clickSel("[data-free-skip]", 600);
check("preskočenie pre čítačku: bez pokuty, pečatenie sa začína", (await saved())?.score === solvedSave.score && (await seal()).phase === SHOW_START);
if (!reduced) {
  await sleep(1200);
  await evaluate(`document.querySelector('[data-cable-car-accessible]').focus(); true`); await sleep(300);
  const box = await evaluate(`(() => { const b = document.activeElement; const r = b?.getBoundingClientRect(); return { is: b?.hasAttribute('data-cable-car-accessible') ?? false, h: Math.round(r?.height ?? 0) }; })()`);
  await press("Enter", "Enter", 13, "\r"); await sleep(400);
  const sa = await seal();
  const focusAfter = await evaluate(`document.activeElement?.dataset?.itemNotice ?? document.activeElement?.tagName ?? null`);
  check("jedno tlačidlo (klávesnica, čítačka): pri zameraní viditeľné, hneď koniec, predmety raz, zameranie na kartu predmetu", box.is && box.h >= 44 && sa.phase === "open" && sa.reveal === "z-dat" && countItem(await saved(), "otlacok-pecate") === 1 && ["otlacok-pecate", "bronzova-pecat"].includes(focusAfter), JSON.stringify({ box, focusAfter, phase: sa.phase }));
}

// ===== F5 počas predstavenia: rovno koniec s odhalenou číslicou
if (!reduced) {
  await forgetShows();
  check("uloženie po vyriešení (F5 počas predstavenia)", await loadSave(solvedSave) && await has(`[data-scene-minigame="${MG}"]`));
  await clickSel("[data-free-skip]", 2500);
  check("predstavenie beží, číslica a predmety ešte nie", (await seal()).phase === "show" && await digitAbsent() && countItem(await saved(), "otlacok-pecate") === 0);
  await reloadF5();
  const rf = await seal();
  check("F5 počas predstavenia: rovno koniec, číslica odhalená, predmety raz", rf.phase === "open" && rf.digit === "z-dat" && rf.reveal === "z-dat" && rf.history && countItem(await saved(), "otlacok-pecate") === 1 && countItem(await saved(), "bronzova-pecat") === 1, JSON.stringify(rf));
  check("po konci je značka predstavenia zmazaná; ďalšie F5 koniec hneď", !(await evaluate(`sessionStorage.getItem('mysterium-seen-shows')?.includes('seal:${S5}') ?? false`)) && await reloadF5() && (await seal()).phase === "open");
  await shot("15-po-f5");
}

// ===== druhý prechod v tej istej karte (bez F5) a ?ladenie=1
const debugUrl = new URL(appUrl); debugUrl.searchParams.set("ladenie", "1");
await send("Page.navigate", { url: debugUrl.href }); await sleep(2500);
check("ladenie: uloženie po vyriešení", await loadSave(solvedSave) && await has(`[data-scene-minigame="${MG}"]`));
await clickSel("[data-free-skip]", 700);
const debugLine = () => evaluate(`document.querySelector('[data-cable-car-debug]')?.textContent.replace(/\\s+/g, ' ').trim() ?? null`);
const dbg = await debugLine();
check("?ladenie=1: riadok s prefers-reduced-motion, značkou predstavenia, F5 a krokom", typeof dbg === "string" && dbg.includes(`prefers-reduced-motion: ${reduced ? "áno" : "nie"}`) && /značka predstavenia: (áno|nie)/.test(dbg) && /F5: (áno|nie)/.test(dbg) && dbg.endsWith(`krok: ${SHOW_START}`), dbg);
await evaluate(`document.querySelector('[data-cable-car-debug]')?.scrollIntoView({ block: 'center' }); true`); await sleep(200);
await shot("16-ladenie");
if (!reduced) {
  await sleep(1000);
  const markerBefore = await evaluate(`sessionStorage.getItem('mysterium-seen-shows')?.includes('seal:${S5}') ?? false`);
  await clickSel("[data-game-menu]", 1200);
  await click("Pokračovať v kapitole II", 600);
  const r2 = await seal();
  check("druhý prechod v tej istej karte (bez F5): pečatenie znova od tmy, číslica ešte nie", markerBefore && r2.phase === "show" && r2.letter < 0.5 && await digitAbsent(), JSON.stringify({ markerBefore, r2 }));
  // odchod cez „Menu“ počas pečatenia, F5 v menu, návrat „Pokračovať“: pečatenie od tmy
  await sleep(1200);
  await clickSel("[data-game-menu]", 1200);
  const markerAfterMenu = await evaluate(`sessionStorage.getItem('mysterium-seen-shows')?.includes('seal:${S5}') ?? false`);
  await reloadF5();
  await click("Pokračovať v kapitole II", 600);
  const r3 = await seal();
  check("Menu počas pečatenia, F5 v menu, „Pokračovať“: značka zmazaná, pečatenie od tmy, číslica ešte nie", !markerAfterMenu && r3.phase === "show" && r3.letter < 0.5 && await digitAbsent(), JSON.stringify({ markerAfterMenu, phase: r3.phase, letter: r3.letter }));
}
await send("Page.navigate", { url: appUrl }); await sleep(2500);

// ===== 320: rozloženie
await send("Emulation.setDeviceMetricsOverride", { width: 320, height: 568, deviceScaleFactor: 1, mobile: true });
check("320: karta miesta – rozloženie", await loadSave(cardSave) && await has(`[data-scene-arrival="${S5}"]`) && await layoutOk(320));
const card320 = await evaluate(`(() => { const c = document.querySelector('[data-scene-arrival="${S5}"]'); const a = c.querySelector('[data-arrival-maps]').getBoundingClientRect(); const over = [...c.querySelectorAll('p, h1, h2, a, button, span')].filter(e => e.offsetParent && (e.getBoundingClientRect().right > 320.5 || e.getBoundingClientRect().left < -0.5 || e.scrollWidth > e.clientWidth + 1)).length; return { mapsLeft: Math.round(a.left), mapsRight: Math.round(a.right), mapsH: Math.round(a.height), over }; })()`);
check("320: dlhší text karty – nič nepresahuje okraj, tlačidlo mapy celé na šírku obrazovky", card320.mapsLeft >= 0 && card320.mapsRight <= 320 && card320.mapsH >= 44 && card320.over === 0, JSON.stringify(card320));
await shot("320-karta");
await evaluate(`document.querySelector('[data-arrival-maps]')?.scrollIntoView({ block: 'center' }); true`); await sleep(200);
await shot("320-karta-mapa");
await click("Som pri kruhu", 1500);
await click("Pokračovať", 1500);
check("320: úloha – rozloženie", await layoutOk(320));
check("320: mini hra – rozloženie, obloha sa zmestí", await loadSave(solvedSave) && await has(`[data-scene-minigame="${MG}"]`) && await layoutOk(320) && await evaluate(`document.querySelector('[data-star-board]').getBoundingClientRect().width <= 320`));
await shot("320-mini-hra");
await forgetShows();
await clickSel("[data-free-skip]", reduced ? 800 : 9200);
check("320: História s otlačkom – rozloženie, číslica v kartuši", (await seal()).phase === "open" && (await seal()).digit === "z-dat" && await layoutOk(320));
await evaluate(`document.querySelector('[data-solved-image]')?.scrollIntoView({ block: 'start' }); true`); await sleep(200);
await shot("320-otlacok");

check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 300));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
