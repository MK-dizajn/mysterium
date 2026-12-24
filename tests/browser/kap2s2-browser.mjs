// Prehliadač: kroky 3a a 3b – kapitola II, scéna 2 „Ganymedova fontána“.
// Rýchly priechod scénou 1 → karta miesta „Som pri fontáne“ (bez máp) → staré uloženie na dočasnej
// karte po scéne 1 sa presunie na scénu 2 → pátračova poznámka → úloha (zlá odpoveď, 3 nápovedy,
// odpoveď s preklepom a bez diakritiky) → mini hra „Oživ fontánu“ (pokazené dielce, otáčanie,
// klávesnica, nápovedy, F5, riešenie z fixtures, rozliatie vody, rozsvietenie, prúdy, minca) →
// História miesta s rozsvietenou fontánou a kartami mince a Tieňovej dosky II → Inventár (číslica
// iba pri minci) → karta miesta scény 3 „Rybné námestie“ → menu „Rozohraná“. F5 na každom
// kroku. Na 320 px rozloženie a preskočenie mini hry s pokutou.
// Úprava 23. 12. 2026: voda na plátne (tečie, pri vypnutých animáciách stojí, zastaví sa pri skrytej
// stránke a otvorenom okne mince, asi 40 snímok za sekundu); minca sa otvára ťuknutím aj Tab a Enter
// v mini hre, v Histórii (aj po preskočení) a v Inventári; 3D rubom (180°), ťahanie a šípky; obrázok
// a veta pri vypnutých animáciách a ?bez3d. Číslica sa berie z fixtures.
// Úprava 23. 12. 2026 (nová minca a obrad): okno mince sa otvára lícom (0°), rub s číslicou po
// otočení (Home späť na líce); bez 3D obrázky líca a rubu. Inventár pri minci iba vetu „Na minci je
// ukrytá číslica. Prezri ju pozorne.“. História: najprv výklenok na spodnej obruči (tlačidlo „Vložiť
// mincu“, Tab a Enter aj ťuknutie, aj po preskočení), obrad asi 3 s (pri vypnutých animáciách hneď
// koniec), doska II raz, minca ostáva; text Histórie a „Pokračovať“ až po obrade; F5 pred aj po.
// Odpovede sa berú z fixtures a kontroluje sa, že odpoveď scény 2 nie je pred vyriešením na obrazovke.
const FX = await import("../tools/fixtures.mjs");
const [, , appUrl, outDir, label, , variant = "3d"] = process.argv;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const { writeFileSync } = await import("node:fs");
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

const S1 = "divadlo-svetla-na-javisku", S2 = "ganymedova-fontana";
const DIGIT1 = FX.chapterTwoAnswers(S1).find(a => /^\d+$/.test(a));
const ANSWER = FX.chapterTwoAnswers(S2)[0] ?? "";
const plainText = t => String(t).normalize("NFD").replace(/\p{M}/gu, "");
check("fixtures: odpovede scény 1 a 2", Boolean(DIGIT1) && /^\p{L}+$/u.test(ANSWER) && !/ODPOVED/i.test(ANSWER));
// preklep: chýbajúce písmeno, bez diakritiky, veľké písmená
const TYPO = plainText(ANSWER.slice(0, 2) + ANSWER.slice(3)).toUpperCase();

const KEY2 = "mysterium-progress-v2:bratislava-chapter-2", UNLOCKS = "mysterium-unlocks-v1", CH2 = "bratislava-chapter-2";
const UNLOCK2 = JSON.stringify({ version: 1, chapters: { [CH2]: { unlockedAt: "2026-12-23T10:00:00Z", via: "code" } } });
const btn = t => `[...document.querySelectorAll('button, a')].filter(b => b.offsetParent).find(b => b.textContent.trim() === ${JSON.stringify(t)})`;
const btnStart = t => `[...document.querySelectorAll('button')].filter(b => b.offsetParent).find(b => b.textContent.trim().startsWith(${JSON.stringify(t)}))`;
const clickExpr = async (expr, wait = 1200) => { const ok = await evaluate(`(() => { const b = ${expr}; if (!b || b.disabled) return false; b.scrollIntoView({ block: 'center' }); b.click(); return true; })()`); await sleep(wait); return ok; };
const click = (t, wait) => clickExpr(btn(t), wait);
const clickSel = (sel, wait) => clickExpr(`document.querySelector(${JSON.stringify(sel)})`, wait);
// Tlačidlá s textom (minca na obrázku fontány je tlačidlo bez textu, s popisom pre čítačku).
const labels = () => evaluate(`[...document.querySelectorAll('main button')].filter(b => b.offsetParent && !b.hasAttribute('data-fountain-coin-button')).map(b => b.textContent.trim())`);
const bodyText = () => evaluate(`document.body.innerText.replace(/\\s+/g, ' ')`);
const saved = async () => JSON.parse((await evaluate(`localStorage.getItem(${JSON.stringify(KEY2)})`)) ?? "null");
const h1 = () => evaluate(`document.querySelector('h1')?.textContent.trim() ?? null`);
const tileInfo = n => evaluate(`(() => { const t = document.querySelector('[data-chapter-tile="${n}"]'); if (!t) return null; return { text: t.innerText.replace(/\\s+/g, ' '), state: t.dataset.chapterState }; })()`);
const layoutOk = W => evaluate(`document.documentElement.scrollWidth <= ${W} && [...document.querySelectorAll('main button, main a')].filter(b => b.offsetParent && !b.classList.contains('sr-only')).every(b => b.getBoundingClientRect().height >= 44)`);
// odpoveď scény 2 (aj tvar bez diakritiky, aj začiatok slova) nikde na obrazovke ani v textoch pre čítačku
// Kmene všetkých prijímaných odpovedí (bez poslednej hlásky, aby sa chytili aj tvary slova):
// s diakritikou na začiatku slova; bez diakritiky iba kmene so 4 a viac písmenami.
const ALL_ANSWERS = FX.chapterTwoAnswers(S2);
const STEMS = [...new Set(ALL_ANSWERS.map(a => a.toLowerCase().slice(0, -1)))];
const PLAIN_STEMS = [...new Set(STEMS.map(plainText).filter(s => s.length >= 4))];
const answerHidden = () => evaluate(`(() => { const t = (document.body.innerText + ' ' + [...document.querySelectorAll('[aria-label], [alt]')].map(e => (e.getAttribute('aria-label') ?? '') + ' ' + (e.getAttribute('alt') ?? '')).join(' ')).toLowerCase(); const p = t.normalize('NFD').replace(/\\p{M}/gu, ''); const at = (s, x) => new RegExp('(?<!\\\\p{L})' + x, 'u').test(s); return !${JSON.stringify(STEMS)}.some(x => at(t, x)) && !${JSON.stringify(PLAIN_STEMS)}.some(x => at(p, x)); })()`);
check("fixtures: 6 odpovedí scény 2, kontrola úniku ich pozná", ALL_ANSWERS.length === 6 && STEMS.length === 6);
// Od 24. 12. 2026: F5 počas hry vráti rovno do hry (bez úvodu a bez „Pokračovať“).
async function reloadF5() {
  await send("Page.reload"); await sleep(3000);
  return !(await labels()).includes("Mám kód") && !(await evaluate(`!!document.querySelector('[data-chapter-tile]')`));
}
async function typeAnswer(text) {
  await evaluate(`(() => { const i = document.querySelector('main input[type="text"], main input:not([type])'); i.focus(); i.select(); return true; })()`);
  await send("Input.insertText", { text }); await sleep(300);
}
async function startAtCard() {
  await send("Page.navigate", { url: appUrl }); await sleep(2500);
  await evaluate(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem(${JSON.stringify(UNLOCKS)}, ${JSON.stringify(UNLOCK2)}); true`);
  await send("Page.reload"); await sleep(3000);
  await click("Kapitoly");
  await clickExpr(`[...document.querySelector('[data-chapter-tile="II"]').querySelectorAll('button')].find(b => b.textContent.trim() === 'Začať kapitolu')`, 1500);
  await click("Pokračovať", 1000); await click("Prevziať dosku", 1000); await click("Ísť k divadlu", 1000);
}
// scéna 1 rýchlo: odpoveď číslom, mini hra preskočená pre čítačku (bez pokuty), História → „Pokračovať“
async function playSceneOne() {
  await startAtCard();
  await click("Som pri divadle", 1500);
  await click("Pokračovať", 1500);
  await typeAnswer(DIGIT1); await click("Overiť", 1800);
  await clickSel("[data-free-skip]", 1500);
  await click("Pokračovať", 1500);
}
const arrivalCard = () => evaluate(`(() => { const c = document.querySelector('[data-scene-arrival="${S2}"]'); if (!c) return null; return { title: c.querySelector('h1')?.textContent.trim(), text: c.innerText.replace(/\\s+/g, ' '), links: c.querySelectorAll('a').length }; })()`);
const fountain = () => evaluate(`(() => { const a = document.querySelector('[data-solved-image] [data-fountain-art]'); if (!a) return null; const shade = a.querySelector('[data-fountain-shade]'); const img = a.querySelector('image'); const cs = getComputedStyle(shade); return { label: a.getAttribute('aria-label'), lit: a.dataset.fountainLit, opacity: cs.opacity, fill: cs.fill, transition: cs.transitionDuration, href: img?.getAttribute('href'), text: a.querySelectorAll('text').length, water: (() => { const w = a.parentElement?.querySelector('[data-fountain-water]'); return w ? { mode: w.dataset.waterMode, running: w.dataset.waterRunning, hidden: w.getAttribute('aria-hidden') } : null; })(), coin: a.querySelector('[data-fountain-coin]')?.dataset.fountainCoin ?? null }; })()`);
// Voda (plátno): stav a či sa obraz mení (dva obrázky plátna po sebe).
const waterOf = sel => evaluate(`(() => { const w = document.querySelector(${JSON.stringify(sel)} + ' [data-fountain-water]'); return w ? { mode: w.dataset.waterMode, running: w.dataset.waterRunning, frames: Number(w.dataset.waterFrames ?? 0), w: w.width, cw: w.clientWidth } : null; })()`);
const waterPixels = sel => evaluate(`document.querySelector(${JSON.stringify(sel)} + ' [data-fountain-water]')?.toDataURL() ?? ''`);
async function waterMoves(sel) { const a = await waterPixels(sel); await sleep(350); const b = await waterPixels(sel); return a.length > 1000 && a !== b; }
async function waterStill(sel) { const a = await waterPixels(sel); await sleep(500); const b = await waterPixels(sel); return a.length > 1000 && a === b; }
// Skrytá stránka (ako prepnutie aplikácie): voda sa má zastaviť a po návrate rozbehnúť.
const setHidden = h => evaluate(`(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => ${h} }); document.dispatchEvent(new Event('visibilitychange')); return true; })()`);
// Okno mince
const coinViewer = () => evaluate(`(() => { const v = document.querySelector('[data-coin-viewer]'); if (!v) return null; const t = v.querySelector('[data-coin-digit-text]'); const s = v.querySelector('[data-coin-3d]'); return { mode: v.dataset.coinMode, text: t?.textContent.trim(), textVisible: !!t && !t.classList.contains('sr-only'), image: !!v.querySelector('[data-coin-image]'), faces: [...v.querySelectorAll('[data-coin-image]')].filter(i => i.complete && i.naturalWidth > 0).map(i => i.dataset.coinImage).join(','), canvas: !!v.querySelector('[data-coin-3d] canvas'), yaw: s?.dataset.coinYaw ?? null, focus: document.activeElement === s || document.activeElement === t, title: v.querySelector('h2')?.textContent.trim(), dialog: v.querySelector('[role=dialog]')?.getAttribute('aria-modal') }; })()`);
async function pressKey(key, code = key) {
  const vk = { Enter: 13, Tab: 9, ArrowRight: 39, Home: 36, Escape: 27 }[key] ?? 0;
  await send("Input.dispatchKeyEvent", { type: "rawKeyDown", key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
  if (key === "Enter") await send("Input.dispatchKeyEvent", { type: "char", key, code, text: "\r", unmodifiedText: "\r", windowsVirtualKeyCode: vk });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
}
// Otvorí mincu klávesnicou: zameranie na prvok pred mincou, Tab na mincu, Enter.
async function openCoinByKeyboard(scope) {
  const ok = await evaluate(`(() => { const b = document.querySelector(${JSON.stringify(scope)} + ' [data-fountain-coin-button]'); if (!b) return false; b.scrollIntoView({ block: 'center' }); const all = [...document.querySelectorAll('button, a[href], [tabindex]:not([tabindex="-1"])')].filter(e => e.offsetParent !== null || e === b); const i = all.indexOf(b); (all[i - 1] ?? document.body).focus(); return true; })()`);
  await pressKey("Tab"); await sleep(150);
  const focused = await evaluate(`document.activeElement?.hasAttribute('data-fountain-coin-button') ?? false`);
  await pressKey("Enter"); await sleep(reduced ? 800 : 3000);
  return ok && focused;
}
// Obrad s mincou na spodnej obruči (výklenok, kus bočnej steny, doska II).
const ritualOf = () => evaluate(`(() => { const k = document.querySelector('[data-solved-image] [data-fountain-key]'); if (!k) return null; const st = document.querySelector('[data-solved-image] [data-fountain-stage]'); const b = document.querySelector('[data-fountain-recess-button]'); const r = b?.getBoundingClientRect(); const s = document.querySelector('[data-key-ritual-status]'); const coinImg = k.querySelector('[data-fountain-ritual-coin] img'); return { phase: k.dataset.fountainKey, zoomed: st?.dataset.fountainZoomed, button: b ? { label: b.getAttribute('aria-label'), w: Math.round(r.width), h: Math.round(r.height) } : null, status: s?.textContent.trim() ?? null, statusRole: s?.getAttribute('role') ?? null, ritualCoin: !!coinImg, ritualCoinReverse: !!coinImg && decodeURIComponent(coinImg.getAttribute('src') ?? '').includes('data-coin-digit'), poolCoin: !!document.querySelector('[data-solved-image] [data-fountain-coin]'), poolCoinButton: !!document.querySelector('[data-solved-image] [data-fountain-coin-button]'), historyText: document.body.innerText.includes('Fontánu v roku 1888'), continueBtn: [...document.querySelectorAll('button')].some(x => x.textContent.trim() === 'Pokračovať'), plateNotice: !!document.querySelector('[data-item-notice="tienova-doska-2"]'), focusOnPlate: document.activeElement?.getAttribute('data-item-notice') === 'tienova-doska-2', slab: getComputedStyle(k.querySelector('[data-fountain-slab]')).transform }; })()`);
// Vloží mincu klávesnicou: zameranie na prvok pred výklenkom, Tab na výklenok, Enter.
async function insertCoinByKeyboard() {
  const ok = await evaluate(`(() => { const b = document.querySelector('[data-fountain-recess-button]'); if (!b) return false; b.scrollIntoView({ block: 'center' }); const all = [...document.querySelectorAll('button, a[href], [tabindex]:not([tabindex="-1"])')].filter(e => e.offsetParent !== null || e === b); const i = all.indexOf(b); (all[i - 1] ?? document.body).focus(); return true; })()`);
  await pressKey("Tab"); await sleep(150);
  const focused = await evaluate(`document.activeElement?.hasAttribute('data-fountain-recess-button') ?? false`);
  await pressKey("Enter");
  return ok && focused;
}
const countItem = (st, id) => (st?.inventory ?? []).filter(i => i.id === id).length;
async function dragCoin(dx) {
  const r = await evaluate(`(() => { const b = document.querySelector('[data-coin-3d]')?.getBoundingClientRect(); return b ? { x: b.x + b.width / 2, y: b.y + b.height / 2 } : null; })()`);
  if (!r) return false;
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: r.x, y: r.y, button: "left", clickCount: 1 });
  for (let i = 1; i <= 6; i++) { await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: r.x + (dx * i) / 6, y: r.y, button: "left", buttons: 1 }); await sleep(16); }
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: r.x + dx, y: r.y, button: "left", clickCount: 1 });
  await sleep(1200);
  return true;
}
const mgShown = () => evaluate(`!!document.querySelector('[data-scene-minigame="kap2-fontana-oziv"]')`);
// Číslica mince je iba v Inventári (v podrobnostiach mince); v teste sa nepíše, berie sa z fixtures.
const DIGIT2 = FX.chapterTwoItemDigit("minca-z-fontany");
check("fixtures: číslica mince (jedna číslica)", /^\d$/.test(DIGIT2 ?? ""));
const digitHidden = () => evaluate(`!document.querySelector('[data-item-digit]') && !document.querySelector('[data-coin-viewer]') && !document.body.innerText.includes('Vyrytá číslica:') && !document.body.innerText.includes('vyrytá číslica:')`);

await send("Page.enable"); await send("Runtime.enable");
if (reduced) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });

// ===== 360: celý priechod
await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 1, mobile: true });
await playSceneOne();
let card = await arrivalCard();
const sArr = await saved();
check("po scéne 1: karta miesta scény 2, uložená scéna 2 (úloha), 100 bodov", !!card && sArr?.currentSceneIndex === 1 && sArr.screen === "puzzle" && sArr.score === 100, JSON.stringify({ card: !!card, i: sArr?.currentSceneIndex, s: sArr?.screen, score: sArr?.score }));
check("karta miesta: „Ďalšie miesto“, „Ganymedova fontána“, veta, iba „Som pri fontáne“, bez máp a adresy", card?.title === "Ďalšie miesto" && card.text.includes("Ganymedova fontána") && card.text.includes("Stojí priamo pred historickou budovou divadla.") && card.links === 0 && !/Otvoriť v mapách|Adresa/i.test(card.text) && JSON.stringify(await labels()) === JSON.stringify(["Som pri fontáne"]), JSON.stringify({ card, labels: await labels() }));
check("karta miesta: odpoveď nikde, fontána ešte nie, rozloženie", await answerHidden() && !(await evaluate(`!!document.querySelector('[data-fountain-art]')`)) && await layoutOk(360));
await shot("1-karta-miesta");
check("F5 na karte miesta: znova karta", await reloadF5() && !!(await arrivalCard()));

// staré uloženie: dočasná karta po scéne 1 (pred krokom 3a) → po načítaní karta miesta scény 2
const old = await saved();
await evaluate(`localStorage.setItem(${JSON.stringify(KEY2)}, ${JSON.stringify(JSON.stringify({ ...old, currentSceneIndex: 0, screen: "finish" }))}); true`);
const reloadedOld = await reloadF5();
const sMig = await saved();
check("staré uloženie na dočasnej karte po scéne 1: po načítaní karta miesta scény 2 (nie dočasná karta)", reloadedOld && !!(await arrivalCard()) && !(await evaluate(`!!document.querySelector('[data-chapter-upcoming]')`)) && sMig?.currentSceneIndex === 1 && sMig.screen === "puzzle" && sMig.score === 100, JSON.stringify({ i: sMig?.currentSceneIndex, s: sMig?.screen }));

// pátračova poznámka
await click("Som pri fontáne", 1500);
const sNote = await saved();
check("„Som pri fontáne“: príznak uložený, pátračova poznámka", sNote?.flags?.kap2_fontana_prichod === true && await evaluate(`!!document.querySelector('[data-scene-opening="${S2}"]')`) && await h1() === "Ganymedova fontána");
check("poznámka: text podľa zadania, „Pokračovať“, odpoveď nikde, rozloženie", (await bodyText()).includes("Najvyššia postava fontány niečo dvíha k oblohe. Postav sa tak, aby si ju dobre videl, a pozri sa jej do ruky.") && JSON.stringify(await labels()) === JSON.stringify(["Pokračovať"]) && await answerHidden() && await layoutOk(360));
await shot("2-poznamka");
check("F5 na poznámke: znova poznámka (nie karta miesta)", await reloadF5() && await evaluate(`!!document.querySelector('[data-scene-opening="${S2}"]')`) && !(await arrivalCard()));

// úloha
await click("Pokračovať", 1500);
let text = await bodyText();
check("úloha: otázka, odpoveď nikde, fontána ešte nie, rozloženie", text.includes("Čo drží Ganymedes v zdvihnutej ruke? Napíš jedno slovo.") && await answerHidden() && !(await evaluate(`!!document.querySelector('[data-fountain-art]')`)) && await layoutOk(360));
await shot("3-uloha");
await typeAnswer("orol"); await click("Overiť", 800);
check("zlá odpoveď: „Pozri sa na vrch fontány ešte raz.“, História nie, odpoveď nikde", (await bodyText()).includes("Pozri sa na vrch fontány ešte raz.") && !(await bodyText()).includes("Fontánu v roku 1888") && (await saved())?.screen === "puzzle" && await answerHidden());
await clickExpr(btnStart("Prečítať ďalšiu poznámku"), 800);
check("nápoveda 1 (−5)", (await bodyText()).includes("Ganymedes sedí na orlovi úplne hore. Pozri sa, čo dvíha nad hlavu.") && (await saved())?.hintsUsed?.["kap2-fontana-ganymedes"] === 1);
await clickExpr(btnStart("Prečítať ďalšiu poznámku"), 800);
check("nápoveda 2 (−5), odpoveď stále nikde", (await bodyText()).includes("Je to nádoba na pitie.") && await answerHidden());
check("tlačidlo 3. nápovedy: „Ukázať odpoveď (−10 bodov)“", await evaluate(`!!${btnStart("Ukázať odpoveď")} && ${btnStart("Ukázať odpoveď")}.textContent.includes('−10 bodov')`));
await clickExpr(btnStart("Ukázať odpoveď"), 800);
check("nápoveda 3 ukáže odpoveď; História až po napísaní", (await bodyText()).includes(`Odpoveď: ${ANSWER}.`) && (await saved())?.screen === "puzzle");
check("F5 po nápovedách: tri nápovedy ostali", await reloadF5() && (await saved())?.hintsUsed?.["kap2-fontana-ganymedes"] === 3);

// odpoveď s preklepom, bez diakritiky, veľkými písmenami
await typeAnswer(TYPO); await click("Overiť", 1800);
const sM = await saved();
text = await bodyText();
check("odpoveď s drobným preklepom a bez diakritiky: prijatá, 100 + 80 = 180 bodov, mini hra (História až po nej)", sM?.screen === "history" && sM.score === 180 && await mgShown() && !text.includes("Fontánu v roku 1888"), JSON.stringify({ s: sM?.screen, score: sM?.score }));

// ===== mini hra „Oživ fontánu“
check("mini hra: „Oživ fontánu“, úvod podľa zadania, mriežka a lišta s 5 dielcami", await h1() === "Oživ fontánu" && text.includes("Priveď vodu od bazéna až k poháru v Ganymedovej ruke. Ťukni na rúru a otočíš ju. Dielce z lišty polož do prázdnych polí.") && (await evaluate(`document.querySelectorAll('[data-tray-piece]').length`)) === 5 && (await evaluate(`document.querySelectorAll('[data-pipe-cell]').length`)) === 10);
check("mini hra: fontána ešte nie, minca ani číslica nikde, doska ani minca ešte nie v Inventári", !(await evaluate(`!!document.querySelector('[data-fountain-art]')`)) && await digitHidden() && !(await saved()).inventory.some(i => i.id === "minca-z-fontany" || i.id === "tienova-doska-2"));
check("mini hra: rozloženie, polia aspoň 44 px", await layoutOk(360) && await evaluate(`[...document.querySelectorAll('[data-pipe-cell]')].every(b => b.getBoundingClientRect().width >= 44)`));
await shot("4-mini-hra");
const SLOT = await evaluate(`document.querySelector('[data-pipe-type="slot"]').dataset.pipeCell`);
await clickSel(`[data-pipe-cell="${SLOT}"]`, 500);
check("prázdne pole bez vybraného dielca: „Najprv ťukni na dielec v lište.“", (await bodyText()).includes("Najprv ťukni na dielec v lište."));
for (const kind of ["cracked", "blind"]) {
  await clickSel(`[data-tray-kind="${kind}"]`, 300);
  check(`dielec „${kind}“ vybraný (aria-pressed)`, await evaluate(`document.querySelector('[data-tray-kind="${kind}"]').getAttribute('aria-pressed') === 'true'`));
  await clickSel(`[data-pipe-cell="${SLOT}"]`, 600);
  check(`pokazený dielec „${kind}“: „Táto rúra vodu neprevedie.“, pole ostane prázdne, dielec v lište`, (await bodyText()).includes("Táto rúra vodu neprevedie.") && await evaluate(`document.querySelector('[data-pipe-cell="${SLOT}"]').dataset.pipeKind === 'empty' && !!document.querySelector('[data-tray-kind="${kind}"]')`));
}
const PIPE = await evaluate(`document.querySelector('[data-pipe-type="pipe"]').dataset.pipeCell`);
const rotOf = key => evaluate(`Number(document.querySelector('[data-pipe-cell="${key}"]').dataset.pipeRotation)`);
const r0 = await rotOf(PIPE);
await clickSel(`[data-pipe-cell="${PIPE}"]`, 500);
check("ťuknutie na rúru ju otočí o 90° a uloží sa", await rotOf(PIPE) === (r0 + 1) % 4 && Array.isArray((await saved())?.minigameState?.["kap2-fontana-oziv"]?.values));
await evaluate(`document.querySelector('[data-pipe-cell="${PIPE}"]').focus(); true`); await sleep(200);
const label0 = await evaluate(`document.activeElement?.dataset?.pipeCell ?? null`);
await send("Input.dispatchKeyEvent", { type: "keyDown", key: "ArrowRight", code: "ArrowRight", windowsVirtualKeyCode: 39 }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: "ArrowRight", code: "ArrowRight", windowsVirtualKeyCode: 39 }); await sleep(300);
const label1 = await evaluate(`document.activeElement?.dataset?.pipeCell ?? null`);
check("klávesnica: šípka presunie na ďalšie pole, polia majú popis pre čítačku bez číslic", label0 === PIPE && label1 !== null && label1 !== label0 && await evaluate(`[...document.querySelectorAll('[data-pipe-cell]')].every(b => /riadok zhora, .* stĺpec zľava/.test(b.getAttribute('aria-label')) && !/\\d/.test(b.getAttribute('aria-label')))`), `${label0} → ${label1}`);
for (let i = 0; i < 3; i++) await click("Nápoveda", 600);
text = await bodyText();
check("3 nápovedy zadarmo, potom „Preskočiť (−10 bodov)“", text.includes("Voda začína dole pri bazéne. Sleduj ju odspodu nahor.") && text.includes("Prasknutá ani zaslepená rúra vodu neprevedie. Tie nechaj v lište.") && text.includes("Od bazéna:") && (await saved())?.score === 180 && await evaluate(`!!${btn("Preskočiť (−10 bodov)")}`));
check("F5 v mini hre: znova mini hra, otočenie a nápovedy ostali", await reloadF5() && await mgShown() && await rotOf(PIPE) === (r0 + 1) % 4 && (await saved())?.minigameState?.["kap2-fontana-oziv"]?.hintsRead === 3);

// riešenie (z fixtures, nájdené herným jadrom)
const SOL = FX.pipesSolution("kap2-fontana-oziv");
check("fixtures: riešenie mriežky", Boolean(SOL));
for (const p of SOL.pipes) { for (let i = 0; i < 4 && await rotOf(p.cell) !== p.rotation; i++) await clickSel(`[data-pipe-cell="${p.cell}"]`, 150); }
for (const [n, sl] of SOL.slots.entries()) {
  await clickSel(`[data-tray-piece="${sl.tray}"]`, 150);
  await clickSel(`[data-pipe-cell="${sl.cell}"]`, n === SOL.slots.length - 1 && sl.rotation === 0 ? 0 : 200);
  for (let i = 0; i < 4 && await evaluate(`!document.querySelector('[data-pipes-fountain]')`) && await rotOf(sl.cell) !== sl.rotation; i++) await clickSel(`[data-pipe-cell="${sl.cell}"]`, 0);
}
await sleep(250);
const early = await evaluate(`({ fountain: !!document.querySelector('[data-pipes-fountain]'), wet: document.querySelectorAll('[data-pipe-wet="true"]').length })`);
check(reduced ? "vypnuté animácie: fontána hneď (bez rozlievania)" : "voda dotiekla: najprv sa rozleje po rúrach (fontána ešte nie)", reduced ? early.fountain : !early.fountain && early.wet >= 8, JSON.stringify(early));
await sleep(reduced ? 600 : 2600);
const fz = await evaluate(`(() => { const a = document.querySelector('[data-pipes-fountain] [data-fountain-art]'); if (!a) return null; const coin = a.querySelector('[data-fountain-coin]'); return { lit: a.dataset.fountainLit, opacity: getComputedStyle(a.querySelector('[data-fountain-shade]')).opacity, coin: coin?.dataset.fountainCoin ?? null, coinAnim: coin ? getComputedStyle(coin).animationName : null, coinDur: coin ? getComputedStyle(coin).animationDuration : null, label: a.getAttribute('aria-label'), text: a.querySelectorAll('text').length, oldStreams: a.querySelectorAll('.fountain-stream').length }; })()`);
const PF = "[data-pipes-fountain]";
let wz = await waterOf(PF);
check("fontána ožila: rozsvietená, voda na plátne, padajúca minca, bez textu v kresbe", fz?.lit === "true" && parseFloat(fz.opacity) < 0.01 && fz.coin === "falling" && fz.text === 0 && fz.oldStreams === 0 && Boolean(fz.label) && wz?.cw > 200 && wz.w <= Math.ceil(wz.cw * 1.5) + 1, JSON.stringify({ fz, wz }));
check(reduced ? "vypnuté animácie: minca bez pádu, voda jeden pokojný obrázok (nehýbe sa, neprekresľuje)" : "minca padá 1 s, voda tečie (obraz sa mení)", reduced ? fz?.coinAnim === "none" && wz?.mode === "still" && wz.running === "false" && await waterStill(PF) : fz?.coinAnim === "fountain-coin-fall" && fz.coinDur === "1s" && wz?.mode === "flow" && wz.running === "true" && await waterMoves(PF), JSON.stringify({ fz, wz }));
if (!reduced) {
  const before = (await waterOf(PF)).frames;
  await setHidden(true); await sleep(700);
  const hid = await waterOf(PF);
  await sleep(500);
  const hid2 = await waterOf(PF);
  check("skrytá stránka: voda sa zastaví (žiadne nové snímky)", hid?.running === "false" && hid2.frames === hid.frames && before > 0, JSON.stringify({ before, hid, hid2 }));
  await setHidden(false); await sleep(800);
  check("späť na stránke: voda sa rozbehne", (await waterOf(PF))?.running === "true" && await waterMoves(PF));
  // asi 40 snímok za sekundu (nie viac)
  const f0 = (await waterOf(PF)).frames; await sleep(2000); const f1 = (await waterOf(PF)).frames;
  check("voda: najviac asi 40 snímok za sekundu", f1 - f0 <= 90 && f1 - f0 >= 20, String(f1 - f0));
}
text = await bodyText();
check("text po oživení, iba „Pokračovať“ (bez nápovedy a preskočenia), číslica nikde", text.includes("Fontána ožila. Z fontány vypadla minca s vyrytou číslicou.") && JSON.stringify(await labels()) === JSON.stringify(["Pokračovať"]) && await digitHidden() && await layoutOk(360));
await evaluate(`document.querySelector('[data-pipes-fountain]')?.scrollIntoView({ block: 'start' }); window.scrollBy(0, -70); true`); await sleep(300);
await shot("5-fontana-ozila");
await sleep(400);
await shot("5b-fontana-o-chvilu");

// minca v mini hre: ťuknutie klávesnicou (Tab a Enter) otvorí okno mince
check("minca v mini hre: tlačidlo „Prezrieť: Minca z fontány“, 44 px a viac", await evaluate(`(() => { const b = document.querySelector('[data-pipes-fountain] [data-fountain-coin-button]'); const r = b?.getBoundingClientRect(); return !!b && b.getAttribute('aria-label') === 'Prezrieť: Minca z fontány' && r.width >= 44 && r.height >= 44; })()`));
check("Tab a Enter na minci otvoria okno mince", await openCoinByKeyboard(PF) && !!(await coinViewer()));
let cv = await coinViewer();
const DIGIT_SENTENCE = `Na rube mince je vyrytá číslica: ${DIGIT2}`;
check(reduced ? "vypnuté animácie: obrázky líca a rubu (rub s číslicou) a viditeľná veta (bez 3D)" : "3D minca (plátno), otočená lícom (0°), veta s číslicou pre čítačku", cv?.dialog === "true" && cv.title?.includes("Minca z fontány") && cv.text === DIGIT_SENTENCE && cv.focus && (reduced ? cv.mode === "2d" && cv.faces === "obverse,reverse" && !cv.canvas && cv.textVisible : cv.mode === "3d" && cv.canvas && !cv.image && !cv.textVisible && cv.yaw === "0"), JSON.stringify({ ...cv, text: cv?.text === DIGIT_SENTENCE }));
check("okno mince: voda za ním stojí", (await waterOf(PF))?.running === "false");
check("okno mince: rozloženie", await evaluate(`document.documentElement.scrollWidth <= 360`));
await shot(reduced ? "10-minca-obrazky" : "10-minca-lice");
if (!reduced) {
  await dragCoin(140);
  cv = await coinViewer();
  check("ťahanie otočí mincu", cv?.yaw !== "0" && cv?.yaw !== null, cv?.yaw);
  await evaluate(`document.querySelector('[data-coin-3d]')?.focus(); true`);
  await pressKey("Home"); await sleep(1200);
  const homeYaw = (((Number((await coinViewer())?.yaw) % 360) + 360) % 360);
  check("Home vráti mincu na líce (0°)", homeYaw < 3 || homeYaw > 357, String(homeYaw));
  for (let i = 0; i < 12; i++) await pressKey("ArrowRight");
  await sleep(1500);
  cv = await coinViewer();
  check("šípky otočia mincu na rub s číslicou (12 × 15° = 180°)", Math.abs(((Number(cv?.yaw) % 360) + 360) % 360 - 180) < 3, cv?.yaw);
  await shot("11-minca-rub");
}
await click("Zavrieť", 600);
check("Zavrieť: okno preč, zameranie späť na mincu, voda znova tečie", !(await coinViewer()) && await evaluate(`document.activeElement?.hasAttribute('data-fountain-coin-button') ?? false`) && (reduced || (await waterOf(PF))?.running === "true"));
check("F5 po oživení: znova oživená fontána a „Pokračovať“", await reloadF5() && await evaluate(`!!document.querySelector('[data-pipes-fountain]')`) && (await saved())?.score === 180);
await click("Pokračovať", 1500);

// ===== História miesta
const sH = await saved();
let rt = await ritualOf();
check("História po mini hre: 180 bodov, minca v Inventári (raz), doska II ešte nie, číslica nájdená", sH?.screen === "history" && sH.score === 180 && countItem(sH, "minca-z-fontany") === 1 && countItem(sH, "tienova-doska-2") === 0 && sH.foundCodeItemIds.includes("minca-z-fontany") && !sH.flags?.kap2_fontana_vyklenok_otvoreny, JSON.stringify({ s: sH?.screen, score: sH?.score }));
check("obrad pred textom Histórie: veta o výklenku (čítačka), text Histórie, karty ani „Pokračovať“ ešte nie", rt?.phase === "waiting" && rt.status === "Na obruči fontány sa objavil okrúhly výklenok. Ťukni naň." && rt.statusRole === "status" && !rt.historyText && !rt.continueBtn && !rt.plateNotice, JSON.stringify(rt));
check("obrad: výklenok je tlačidlo „Vložiť mincu“ (44 px a viac), minca leží v bazéne", rt?.button?.label === "Vložiť mincu" && rt.button.w >= 44 && rt.button.h >= 44 && rt.poolCoin && rt.poolCoinButton && !rt.ritualCoin, JSON.stringify(rt));
check("obrad: rozloženie, číslica nikde", await layoutOk(360) && await digitHidden());
await evaluate(`document.querySelector('[data-solved-image]')?.scrollIntoView({ block: 'start' }); window.scrollBy(0, -70); true`); await sleep(400);
await shot("6-obrad-vyklenok");
let f = await fountain();
check("História: fontána s popisom pre čítačku, obrázok WebP, bez textu", f?.label === "Ganymedova fontána pred historickou budovou divadla" && f.href === "/images/chapter-two/fontana-ganymed.webp" && f.text === 0, JSON.stringify(f));
check("História: fontána rozsvietená (stmavenie priehľadné), voda na plátne (skrytá pre čítačku), minca leží v bazéne", f?.lit === "true" && parseFloat(f.opacity) < 0.01 && f.water?.hidden === "true" && f.water.mode === (reduced ? "still" : "flow") && f.coin === "resting", JSON.stringify(f));
const SI = "[data-solved-image]";
check(reduced ? "História: voda stojí (pokojný obrázok)" : "História: voda tečie", reduced ? await waterStill(SI) : await waterMoves(SI));
check("História: na mincu v bazéne sa dá ťuknúť (Tab a Enter), okno mince s vetou z dát", await openCoinByKeyboard(SI) && (await coinViewer())?.text === DIGIT_SENTENCE && (await coinViewer())?.mode === (reduced ? "2d" : "3d"));
await pressKey("Escape"); await sleep(500);
check("Escape zavrie okno mince, zameranie späť na mincu", !(await coinViewer()) && await evaluate(`document.activeElement?.hasAttribute('data-fountain-coin-button') ?? false`));
check(reduced ? "vypnuté animácie: stmavenie bez prechodu" : "stmavenie s prechodom 0,8 s", reduced ? parseFloat(f?.transition ?? "1") <= 0.01 : f?.transition === "0.8s", f?.transition);
check("obrázok fontány sa načíta", await evaluate(`fetch('/images/chapter-two/fontana-ganymed.webp').then(r => r.ok && r.headers.get('content-type')?.includes('image/webp'))`));
check("F5 pred obradom: znova výklenok, doska ešte nie", await reloadF5() && (await ritualOf())?.phase === "waiting" && countItem(await saved(), "tienova-doska-2") === 0);

// Obrad: Tab a Enter na výklenku (vloženie sa uloží hneď), asi 3 s, iba líce mince.
check("Tab a Enter na výklenku vložia mincu", await insertCoinByKeyboard());
await sleep(reduced ? 600 : 250);
const sK = await saved();
rt = await ritualOf();
check("vloženie uložené hneď: príznak, doska II raz, minca ostáva (raz), body bez zmeny", sK?.flags?.kap2_fontana_vyklenok_otvoreny === true && countItem(sK, "tienova-doska-2") === 1 && countItem(sK, "minca-z-fontany") === 1 && sK.score === 180, JSON.stringify({ f: sK?.flags?.kap2_fontana_vyklenok_otvoreny, score: sK?.score }));
if (reduced) {
  check("vypnuté animácie: hneď koniec obradu (bez priblíženia a pohybu), kus steny odsunutý", rt?.phase === "open" && rt.zoomed === "false" && !rt.ritualCoin && rt.slab !== "none", JSON.stringify(rt));
} else {
  check("obrad prebieha: priblíženie k obruči, minca lícom (bez rubu a číslice), veta pre čítačku", rt?.phase === "playing" && rt.zoomed === "true" && rt.ritualCoin && !rt.ritualCoinReverse && !rt.poolCoin && !rt.poolCoinButton && !rt.button && rt.status === "Minca zapadla do výklenku. Kus kamennej steny sa odsúva." && !rt.continueBtn && await digitHidden(), JSON.stringify(rt));
  // Snímky v presnom okamihu: pohyb sa na chvíľu zastaví v danom čase obradu (časovač obrazovky beží ďalej).
  const freezeAt = ms => evaluate(`(() => { document.getAnimations().forEach(a => { a.pause(); a.currentTime = ${ms}; }); return true; })()`);
  await freezeAt(1750); await sleep(100);
  await shot("6b-obrad-minca-vo-vyklenku");
  await freezeAt(2650); await sleep(100);
  check("obrad: za odsunutým kusom steny je doska II (fontána vo výreze)", await evaluate(`!!document.querySelector('[data-fountain-plate] [data-plate-cutout-art="fountain"]')`));
  await shot("6c-obrad-doska-v-skryse");
  await evaluate(`(() => { document.getAnimations().forEach(a => a.play()); return true; })()`);
  await sleep(3200);
}
rt = await ritualOf();
check("po obrade: skrýša otvorená, minca z bazéna preč (je v Inventári), text Histórie, karty a „Pokračovať“", rt?.phase === "open" && rt.zoomed === "false" && !rt.poolCoin && !rt.poolCoinButton && !rt.button && rt.historyText && rt.continueBtn && rt.plateNotice && rt.slab !== "none", JSON.stringify(rt));
check("po obrade: zameranie na kartu dosky II (klávesnica a čítačka)", rt?.focusOnPlate === true, JSON.stringify(rt));
text = await bodyText();
check("História: text podľa zadania, bez artefaktu a „Ďalšej stopy“", text.includes("Fontánu v roku 1888 mestu darovala Prvá bratislavská") && text.includes(`Pôvodný prúd vody z ${ANSWER}a v Ganymedovej ruke sa po poslednej rekonštrukcii nezachoval.`) && !text.includes("Získaný artefakt") && !text.includes("Ďalšia stopa"));
check("karta: „Minca z fontány sa vrátila do Inventára“ (bez číslice)", await evaluate(`(() => { const n = document.querySelector('[data-item-notice="minca-z-fontany"]'); return !!n && n.querySelector('p')?.textContent.trim() === 'Minca z fontány sa vrátila do Inventára'; })()`) && await digitHidden());
check("karta: „Pribudlo do Inventára: Tieňová doska II“ s doskou (fontána vo výreze, ryba)", await evaluate(`(() => { const n = document.querySelector('[data-item-notice="tienova-doska-2"]'); return !!n && n.querySelector('p')?.textContent.trim() === 'Pribudlo do Inventára: Tieňová doska II' && !!n.querySelector('[data-shadow-plate="II"] [data-plate-cutout-art="fountain"]') && !!n.querySelector('[data-plate-rim-symbol="fish"]'); })()`));
check("História: rozloženie", await layoutOk(360));
await evaluate(`document.querySelector('[data-solved-image]')?.scrollIntoView({ block: 'start' }); window.scrollBy(0, -70); true`); await sleep(500);
await shot("6d-historia-po-obrade");
await evaluate(`document.querySelector('[data-item-notice]')?.scrollIntoView({ block: 'center' }); true`); await sleep(300);
await shot("7-historia-predmety");
await evaluate(`window.scrollTo(0, 0); true`);
check("F5 na Histórii po obrade: koniec obradu (bez opakovania), body sa nepripočítali, minca a doska raz", await reloadF5() && (await saved())?.screen === "history" && (await saved())?.score === 180 && countItem(await saved(), "tienova-doska-2") === 1 && countItem(await saved(), "minca-z-fontany") === 1 && (await ritualOf())?.phase === "open" && (await ritualOf())?.continueBtn === true);

// Inventár: obe dosky, doska II s fontánou a rybou
await clickSel('[aria-label^="Inventár"]', 1200);
const inv = await evaluate(`(() => { const rows = [...document.querySelectorAll('[data-inventory-row]')].map(r => r.dataset.inventoryRow); const r2 = document.querySelector('[data-inventory-row="tienova-doska-2"]'); return { rows, title: r2?.innerText.includes('Tieňová doska II'), plate: !!r2?.querySelector('[data-plate-cutout-art="fountain"]') && !!r2?.querySelector('[data-plate-rim-symbol="fish"]'), plate1: !document.querySelector('[data-inventory-row="tienova-doska-1"] [data-plate-cutout-art]'), digit: !!r2?.innerText.includes('Číslica nájdená') }; })()`);
check("Inventár: Tieňová doska I aj II; doska II s fontánou a rybou, doska I bez nich, bez číslice", inv.rows.includes("tienova-doska-1") && inv.rows.includes("tienova-doska-2") && inv.title && inv.plate && inv.plate1 && !inv.digit, JSON.stringify(inv));
await clickExpr(`document.querySelector('[data-inventory-row="tienova-doska-2"] button')`, 600);
check("Inventár: popis dosky II podľa Miloša", (await bodyText()).includes("Druhá doska. Výrez ukazuje fontánu. Na okraji je vyrytá ryba."));
const coinRow = () => evaluate(`(() => { const r = document.querySelector('[data-inventory-row="minca-z-fontany"]'); if (!r) return null; const h = r.querySelector('[data-item-coin-hint]'); return { text: r.innerText.replace(/\\s+/g, ' '), hintShown: !!h && h.offsetParent !== null, hint: h?.textContent.trim() ?? null, digitRow: !!r.querySelector('[data-item-digit]') }; })()`);
let cr = await coinRow();
check("Inventár: „Minca z fontány“ s „Číslica nájdená“ (po obrade ostáva v Inventári)", cr?.text.includes("Minca z fontány") && cr.text.includes("Číslica nájdená") && !cr.hintShown, JSON.stringify(cr));
await clickExpr(`document.querySelector('[data-inventory-row="minca-z-fontany"] button')`, 600);
cr = await coinRow();
check("Inventár: po otvorení popis mince a veta „Na minci je ukrytá číslica. Prezri ju pozorne.“ – číslica nikde", cr?.text.includes("Stará minca. Na líci je fontána, na rube priečelie divadla.") && cr.hintShown && cr.hint === "Na minci je ukrytá číslica. Prezri ju pozorne." && !cr.digitRow && !/\d/.test(cr.text) && !cr.text.includes("Vyrytá číslica"), JSON.stringify({ ...cr, text: cr?.text.length }));
check("Inventár: žiadny riadok s číslicou (ani pri doskách), rozloženie", await evaluate(`document.querySelectorAll('[data-item-digit]').length === 0`) && await layoutOk(360));
await evaluate(`document.querySelector('[data-inventory-row="minca-z-fontany"]')?.scrollIntoView({ block: 'center' }); true`); await sleep(300);
await shot("8-inventar-minca");
check("Inventár: „Prezrieť“ pri minci", await evaluate(`(() => { const b = document.getElementById('inventory-coin-minca-z-fontany'); return !!b && b.getAttribute('aria-label') === 'Prezrieť: Minca z fontány' && b.textContent.trim() === 'Prezrieť'; })()`));
await clickSel("#inventory-coin-minca-z-fontany", reduced ? 800 : 3000);
cv = await coinViewer();
check("Inventár: to isté okno mince (líce, číslica z dát iba vo vete okna)", cv?.text === DIGIT_SENTENCE && (reduced ? cv.mode === "2d" && cv.faces === "obverse,reverse" : cv.mode === "3d" && cv.canvas && cv.yaw === "0"), JSON.stringify({ ...cv, text: cv?.text === DIGIT_SENTENCE }));
await shot("12-inventar-okno-mince");
await click("Zavrieť", 600);
check("Inventár: po zatvorení zameranie späť na „Prezrieť“", await evaluate(`document.activeElement?.id === 'inventory-coin-minca-z-fontany'`));
await click("Späť k pátraniu", 1200);

// ďalej scéna 3 (karta miesta Rybného námestia)
const s3Card = () => evaluate(`!!document.querySelector('[data-scene-arrival="rybne-namestie"]')`);
await click("Pokračovať", 1500);
check("„Pokračovať“: karta miesta scény 3 „Rybné námestie“ (nie dočasná karta)", await s3Card() && !(await evaluate(`!!document.querySelector('[data-chapter-upcoming]')`)) && (await saved())?.currentSceneIndex === 2 && await layoutOk(360));
await shot("9-scena-3");
check("F5 na karte scény 3: znova karta", await reloadF5() && await s3Card() && (await saved())?.currentSceneIndex === 2);
// „Menu“ v hornej lište: úvod „Kapitola II“ a „Pokračovať v kapitole II“, F5 tam ostane
const beforeMenu = JSON.stringify(await saved());
check("„Menu“ v hornej lište (kapitola II): úvod „Kapitola II“ a „Pokračovať v kapitole II“", await clickSel("header [data-game-menu]", 1500) && (await labels())[0] === "Pokračovať v kapitole II" && (await evaluate(`document.querySelector('[data-landing-chapter]')?.textContent.trim()`)) === "Kapitola II", JSON.stringify(await labels()));
await shot("9b-menu-uvod");
await send("Page.reload"); await sleep(3000);
check("F5 na úvode po „Menu“: ostáva úvod, uloženie bez zmeny", (await labels())[0] === "Pokračovať v kapitole II" && JSON.stringify(await saved()) === beforeMenu);
await click("Kapitoly", 1200);
const t2 = await tileInfo("II");
check("menu: kapitola II „Rozohraná“ (nie „Dokončená“), 180 bodov", t2?.state === "inProgress" && t2.text.includes("Rozohraná") && t2.text.includes("180 bodov") && !t2.text.includes("Dokončená"), JSON.stringify(t2));
check("menu „Pokračovať“: znova karta scény 3", await clickExpr(`[...document.querySelector('[data-chapter-tile="II"]').querySelectorAll('button')].find(b => b.textContent.trim() === 'Pokračovať')`, 1500) && await s3Card());

// ===== 320: rozloženie, odpoveď presne bez nápovedí (100 bodov)
await send("Emulation.setDeviceMetricsOverride", { width: 320, height: 568, deviceScaleFactor: 1, mobile: true });
await playSceneOne();
check("320: karta miesta – rozloženie", !!(await arrivalCard()) && await layoutOk(320));
await shot("320-karta");
await click("Som pri fontáne", 1500);
check("320: poznámka – rozloženie", await layoutOk(320));
await click("Pokračovať", 1500);
check("320: úloha – rozloženie", await layoutOk(320) && await answerHidden());
await typeAnswer(ANSWER); await click("Overiť", 1800);
check("320: odpoveď bez nápovedí – 200 bodov, mini hra – rozloženie", (await saved())?.score === 200 && await mgShown() && await layoutOk(320));
await shot("320-mini-hra");
// preskočenie s pokutou: po 3 nápovedách „Preskočiť (−10 bodov)“, číslicu dostane aj tak
for (let i = 0; i < 3; i++) await click("Nápoveda", 500);
await click("Preskočiť (−10 bodov)", 600);
check("320: potvrdenie „Číslicu dostaneš, ale strhne sa 10 bodov.“", (await bodyText()).includes("Číslicu dostaneš, ale strhne sa 10 bodov.") && await layoutOk(320));
await click("Áno, preskočiť", 1500);
const sSkip = await saved();
check("320: preskočené – 190 bodov, História s rozsvietenou fontánou a výklenkom, minca (doska II až po obrade), číslica odhalená", sSkip?.score === 190 && sSkip.screen === "history" && (await fountain())?.lit === "true" && countItem(sSkip, "minca-z-fontany") === 1 && countItem(sSkip, "tienova-doska-2") === 0 && sSkip.revealedCodeItemIds.includes("minca-z-fontany") && (await ritualOf())?.phase === "waiting" && await layoutOk(320), JSON.stringify({ score: sSkip?.score, s: sSkip?.screen }));
await shot("320-historia");
check("320: po preskočení sa dá na mincu v bazéne ťuknúť (okno mince, rozloženie)", await openCoinByKeyboard(SI) && (await coinViewer())?.text === DIGIT_SENTENCE && await evaluate(`document.documentElement.scrollWidth <= 320`));
await shot("320-okno-mince");
await click("Zavrieť", 600);
// Ťuknutie na výklenok (prstom, nie klávesnicou) aj po preskočení mini hry.
check("320: ťuknutie na výklenok vloží mincu aj po preskočení", await clickSel("[data-fountain-recess-button]", reduced ? 800 : 3600));
const sSkipKey = await saved();
rt = await ritualOf();
check("320: po obrade doska II raz, minca ostáva, body bez zmeny, „Pokračovať“, rozloženie", countItem(sSkipKey, "tienova-doska-2") === 1 && countItem(sSkipKey, "minca-z-fontany") === 1 && sSkipKey.score === 190 && rt?.phase === "open" && rt.continueBtn && await layoutOk(320), JSON.stringify({ rt, score: sSkipKey?.score }));
await shot("320-po-obrade");

// ?bez3d: okno mince z Inventára (po obrade minca v bazéne už neleží) – obrázky líca a rubu a veta
// v tej istej karte (pamäť karty „v hre“): adresa s ?bez3d otvorí rovno hru ako F5
await send("Page.navigate", { url: `${appUrl}?bez3d` }); await sleep(3000);
check("?bez3d: rovno História po obrade, bez úvodu (F5 nič nezopakuje)", !(await labels()).includes("Mám kód") && (await ritualOf())?.phase === "open" && countItem(await saved(), "tienova-doska-2") === 1);
await clickSel('[aria-label^="Inventár"]', 1200);
await clickSel("#inventory-coin-minca-z-fontany", 1000);
check("?bez3d: minca sa otvorí ako obrázky líca a rubu s viditeľnou vetou", await (async () => { const v = await coinViewer(); return v?.mode === "2d" && v.faces === "obverse,reverse" && !v.canvas && v.textVisible && v.text === DIGIT_SENTENCE; })(), JSON.stringify(await coinViewer()));
await shot("13-minca-bez3d");
await click("Zavrieť", 600);

check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 300));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
