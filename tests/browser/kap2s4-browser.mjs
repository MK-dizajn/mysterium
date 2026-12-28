// Prehliadač: kapitola II, scéna 4 „Most SNP“ (24. 12. 2026).
// Rýchly priechod scénami 1 až 3 → karta miesta (cesta, veta o bezpečnosti, mapy podľa názvu) →
// pátračova poznámka → úloha (zlá odpoveď, nápovedy, únik odpovede, obrázok mosta ešte nie) →
// mini hra „Napni laná“ (ťuknutie v zozname aj v schéme, klávesnica, priveľmi napnutý úsek a
// cyklické povolenie, „Znova“, nápovedy, F5, riešenie prstom) → „Most je vyvážený.“ krátko, most ešte
// tmavý, bez „Pokračovať“ → História sa spustí sama; ťuknutia prstom a Enter v prvých 1,5 s sa nerátajú;
// tmavý záber, lampy od nás k pylónu, laná a UFO, kabínka sa sama spustí a obraz sa pomaly priblíži,
// západka (ťuknutie prstom), priblíženie na dosku, až potom História; doska III raz pri dorazení →
// Inventár (dosky I až III, zväčšené prezretie) → dočasná karta „Sad Janka Kráľa“. Ďalšie priechody:
// preskočenie čítačkou a jedno tlačidlo lanovky, preskočenie s pokutou a ťuknutie na obrázok
// (hneď koniec), F5 počas predstavenia (rovno pri západke). Na 320 px rozloženie. Odpoveď a
// riešenie mini hry sa berú z fixtures.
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

const S1 = "divadlo-svetla-na-javisku", S2 = "ganymedova-fontana", S4 = "most-snp", MG = "kap2-most-lana";
const DIGIT1 = FX.chapterTwoAnswers(S1).find(a => /^\d+$/.test(a));
const ANSWER2 = FX.chapterTwoAnswers(S2)[0] ?? "";
const ANSWERS4 = FX.chapterTwoAnswers(S4);
const LETTER = ANSWERS4.find(a => /^\p{Lu}$/u.test(a)) ?? "";
const LONG_ANSWER = ANSWERS4.find(a => a.includes(" ")) ?? "";
const HINTS4 = FX.fixtures.chapterTwo?.hints?.[S4] ?? [];
const SOL = FX.bridgeSolution(MG);
check("fixtures: odpovede scén 1, 2 a 4, nápovedy a riešenie mini hry", Boolean(DIGIT1) && /^\p{L}+$/u.test(ANSWER2) && Boolean(LETTER) && Boolean(LONG_ANSWER) && HINTS4.length === 3 && Array.isArray(SOL) && SOL.length > 0);
// tvary odpovede slovom (bez diakritiky, malými) – na kontrolu úniku
const WORD_FORMS = [...new Set(ANSWERS4.map(a => a.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z ]/g, "")).filter(a => a.length > 1))];

const KEY2 = "mysterium-progress-v2:bratislava-chapter-2", UNLOCKS = "mysterium-unlocks-v1", CH2 = "bratislava-chapter-2";
const UNLOCK2 = JSON.stringify({ version: 1, chapters: { [CH2]: { unlockedAt: "2026-12-24T10:00:00Z", via: "code" } } });
const btn = t => `[...document.querySelectorAll('button, a')].filter(b => b.offsetParent).find(b => b.textContent.trim() === ${JSON.stringify(t)})`;
const btnStart = t => `[...document.querySelectorAll('button')].filter(b => b.offsetParent).find(b => b.textContent.trim().startsWith(${JSON.stringify(t)}))`;
const clickExpr = async (expr, wait = 1200) => { const ok = await evaluate(`(() => { const b = ${expr}; if (!b || b.disabled) return false; b.scrollIntoView({ block: 'center' }); b.click(); return true; })()`); await sleep(wait); return ok; };
const click = (t, wait) => clickExpr(btn(t), wait);
const clickSel = (sel, wait) => clickExpr(`document.querySelector(${JSON.stringify(sel)})`, wait);
const labels = () => evaluate(`[...document.querySelectorAll('main button')].filter(b => b.offsetParent && !b.classList.contains('sr-only') && b.getAttribute('aria-hidden') !== 'true').map(b => b.textContent.trim())`);
const bodyText = () => evaluate(`document.body.innerText.replace(/\\s+/g, ' ')`);
const saved = async () => JSON.parse((await evaluate(`localStorage.getItem(${JSON.stringify(KEY2)})`)) ?? "null");
const h1 = () => evaluate(`document.querySelector('main h1')?.textContent.trim() ?? null`);
const has = sel => evaluate(`!!document.querySelector(${JSON.stringify(sel)})`);
const layoutOk = W => evaluate(`document.documentElement.scrollWidth <= ${W} && [...document.querySelectorAll('main button, main a')].filter(b => b.offsetParent && !b.classList.contains('sr-only')).every(b => b.getBoundingClientRect().height >= 44)`);
const countItem = (st, itemId) => (st?.inventory ?? []).filter(i => i.id === itemId).length;
const press = async (key, code, vk, text) => { await send("Input.dispatchKeyEvent", { type: "keyDown", key, code, windowsVirtualKeyCode: vk, ...(text ? { text } : {}) }); await send("Input.dispatchKeyEvent", { type: "keyUp", key, code, windowsVirtualKeyCode: vk }); await sleep(350); };
// Odpoveď nie je v texte ani v popisoch pre čítačku: písmeno samostatne veľkým, ani tvary slovom.
const answerHidden = () => evaluate(`(() => { const main = document.querySelector('main'); const t = (main?.innerText ?? '') + ' ' + [...(main?.querySelectorAll('[aria-label], [alt], [title]') ?? [])].map(e => [e.getAttribute('aria-label'), e.getAttribute('alt'), e.getAttribute('title')].join(' ')).join(' '); const p = t.normalize('NFD').replace(/\\p{M}/gu, '').toLowerCase().replace(/-/g, ''); return !new RegExp('(?<!\\\\p{L})${LETTER}(?!\\\\p{L})', 'u').test(t) && !${JSON.stringify(WORD_FORMS)}.some(w => new RegExp('(?<![a-z])' + w + '(?![a-z])').test(p)); })()`);
// Obrázok mosta (je na ňom tvar pylónu) sa nesmie ani stiahnuť pred vyriešením úlohy.
const imageAbsent = () => evaluate(`!document.querySelector('[data-bridge-art]') && !performance.getEntriesByType('resource').some(e => e.name.includes('most-snp'))`);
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
async function playToSceneFour() {
  await send("Page.navigate", { url: appUrl }); await sleep(2500);
  await evaluate(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem(${JSON.stringify(UNLOCKS)}, ${JSON.stringify(UNLOCK2)}); true`);
  await send("Page.reload"); await sleep(3000);
  await click("Kapitoly");
  await clickExpr(`[...document.querySelector('[data-chapter-tile="II"]').querySelectorAll('button')].find(b => b.textContent.trim() === 'Začať kapitolu')`, 1500);
  await click("Pokračovať", 1000); await click("Prevziať dosku", 1000); await click("Ísť k divadlu", 1000);
  await click("Som pri divadle", 1500); await click("Pokračovať", 1500);
  await typeAnswer(DIGIT1); await click("Overiť", 1800);
  await clickSel("[data-free-skip]", 1500); await click("Pokračovať", 1500);
  await click("Som pri fontáne", 1500); await click("Pokračovať", 1500);
  await typeAnswer(ANSWER2); await click("Overiť", 1800);
  await clickSel("[data-free-skip]", 1800);
  await clickSel("[data-fountain-recess-button]", reduced ? 800 : 3600); await click("Pokračovať", 1500);
  await click("Som pri pamätníku", 1500); await click("Pokračovať", 1500);
  await click("Pokračovať", 1500); await click("Pokračovať", 1500); await click("Pokračovať", 1500);
}
const arrivalCard = () => evaluate(`(() => { const c = document.querySelector('[data-scene-arrival="${S4}"]'); if (!c) return null; const a = c.querySelector('[data-arrival-maps]'); return { title: c.querySelector('h1')?.textContent.trim(), text: c.innerText.replace(/\\s+/g, ' '), safety: c.querySelector('[data-arrival-safety]')?.textContent.trim(), mapsText: a?.textContent.trim(), href: a?.getAttribute('href'), target: a?.getAttribute('target'), rel: a?.getAttribute('rel') }; })()`);
const cables = () => evaluate(`[...document.querySelectorAll('[data-bridge-cable]')].map(b => ({ name: b.getAttribute('aria-label'), state: b.dataset.bridgeCableState, label: b.querySelector('[data-bridge-cable-label]')?.textContent.trim(), h: b.getBoundingClientRect().height, tab: b.tabIndex }))`);
const values = async () => (await saved())?.minigameState?.[MG]?.values ?? null;
const tapCable = (i, wait = 250) => clickSel(`[data-bridge-cable="${i}"]`, wait);
const ritual = () => evaluate(`(() => { const w = document.querySelector('[data-bridge-cable-car]'); return { phase: w?.dataset.bridgeCableCar ?? null, zoomed: document.querySelector('[data-bridge-stage]')?.dataset.bridgeZoomed, capsule: document.querySelector('[data-bridge-capsule]')?.dataset.bridgeCapsule, lever: !!document.querySelector('[data-bridge-lever-button]'), skip: !!document.querySelector('[data-bridge-skip]'),latch: !!document.querySelector('[data-bridge-latch-button]'), status: document.querySelector('[data-key-ritual-status]')?.textContent.trim() ?? null, sr: document.querySelector('[data-cable-car-accessible]')?.textContent.trim() ?? null, history: document.body.innerText.includes('Most Slovenského národného povstania postavili'), cont: [...document.querySelectorAll('main button')].some(b => b.textContent.trim() === 'Pokračovať') }; })()`);
// Ťuknutie prstom (dotyková emulácia): touchStart a touchEnd v strede prvku, prehliadač z toho urobí click.
const touchTap = async (sel, wait = 250) => {
  const p = await evaluate(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const r0 = e.getBoundingClientRect(); if (r0.top < 0 || r0.bottom > innerHeight) e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  if (!p) return false;
  await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: p.x, y: p.y }] });
  await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  if (wait) await sleep(wait);
  return true;
};
// Zväčšenie javiska (aj počas animácie).
const stageScale = () => evaluate(`(() => { const s = document.querySelector('[data-bridge-stage]'); return s ? Math.round(new DOMMatrix(getComputedStyle(s).transform).a * 1000) / 1000 : null; })()`);
// Doska v kabínke: celá v obraze a aká veľká je oproti obrázku.
const plateInView = () => evaluate(`(() => { const p = document.querySelector('[data-bridge-plate] [data-shadow-plate]')?.getBoundingClientRect(); const w = document.querySelector('[data-bridge-wrap]')?.getBoundingClientRect(); if (!p || !w) return null; return { inside: p.top >= w.top - 1 && p.bottom <= w.bottom + 1 && p.left >= w.left - 1 && p.right <= w.right + 1, ratio: Math.round((p.height / w.height) * 100) / 100 }; })()`);
const HISTORY = "Most Slovenského národného povstania postavili v rokoch 1967 až 1972 a otvorili ho 26. augusta 1972. Je dlhý 430,8 metra a visí na jedinom pylóne vysokom 84,6 metra, ktorý stojí na dvoch šikmých nohách. V koryte Dunaja nestojí žiadna podpera. Navrhli ho architekti Jozef Lacko, Ladislav Kušnír a Ivan Slameň a statik Arpád Tesár. Do roku 2012 sa volal Nový most.";

await send("Page.enable"); await send("Runtime.enable");
// Bezhlavý prehliadač: stránka sa správa ako aktívne okno (aby fungovalo :focus pri tlačidle pre klávesnicu).
await send("Emulation.setFocusEmulationEnabled", { enabled: true });
if (reduced) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });

// ===== 360: celý priechod
await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 1, mobile: true });
// Dotyková obrazovka ako na mobile (ťuknutia prstom cez Input.dispatchTouchEvent).
await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
await playToSceneFour();
let card = await arrivalCard();
const sArr = await saved();
check("po scéne 3: karta miesta scény 4, uložená scéna 4, body 200", !!card && sArr?.currentSceneIndex === 3 && sArr.screen === "puzzle" && sArr.score === 200, JSON.stringify({ card: !!card, i: sArr?.currentSceneIndex, score: sArr?.score }));
check("karta miesta: „Ďalšie miesto“, „Most SNP“, cesta od morového stĺpa", card?.title === "Ďalšie miesto" && card.text.includes("Most SNP") && card.text.includes("Choď k morovému stĺpu so sochami na Rybnom námestí a pozri sa k rieke. Nad stromami uvidíš vežu mosta s UFO. Potom choď po schodoch hore k mostu a zastav sa na ich konci, pred vstupom na chodník mosta."));
check("karta miesta: veta o bezpečnosti v samostatnom riadku", card?.safety === "Pozeraj bezpečne a drž sa chodníka.");
check("karta miesta: „Otvoriť v mapách“ podľa názvu, v novom okne; „Som pri moste“", card?.mapsText === "Otvoriť v mapách" && card.href === "https://www.google.com/maps/search/?api=1&query=Morov%C3%BD%20st%C4%BAp%20Rybn%C3%A9%20n%C3%A1mestie%2C%20Bratislava" && card.target === "_blank" && card.rel === "noopener noreferrer" && JSON.stringify(await labels()) === JSON.stringify(["Som pri moste"]), JSON.stringify(card));
check("karta miesta: rozloženie, odpoveď ani obrázok mosta nikde", await layoutOk(360) && await answerHidden() && await imageAbsent());
await shot("1-karta-miesta");
check("F5 na karte miesta: znova karta", await reloadF5() && !!(await arrivalCard()));
const cardSave = await saved();

await click("Som pri moste", 1500);
check("pátračova poznámka: text podľa zadania, „Pokračovať“, odpoveď nikde", await has(`[data-scene-opening="${S4}"]`) && (await bodyText()).includes("Tento most visí na jedinom pylóne. Pozri sa naňho. Jeho tvar ti niečo pripomenie.") && JSON.stringify(await labels()) === JSON.stringify(["Pokračovať"]) && await answerHidden() && await imageAbsent() && await layoutOk(360));
await shot("2-poznamka");
check("F5 na poznámke: znova poznámka", await reloadF5() && await has(`[data-scene-opening="${S4}"]`));

// úloha
await click("Pokračovať", 1500);
check("úloha: otázka, odpoveď ani obrázok mosta nikde, rozloženie", (await bodyText()).includes("Pozri sa na pylón s UFO na vrchole. Ktoré písmeno abecedy pripomína jeho tvar?") && await answerHidden() && await imageAbsent() && await layoutOk(360));
await shot("3-uloha");
const wrongLetter = "BCDEFGHIJKLMNOPRSTUVXYZ".split("").find(l => l !== LETTER);
await typeAnswer(wrongLetter); await click("Overiť", 800);
check("zlá odpoveď: „Pozri sa na tvar pylónu ešte raz.“, odpoveď nikde", (await bodyText()).includes("Pozri sa na tvar pylónu ešte raz.") && (await saved())?.screen === "puzzle" && await answerHidden());
await clickExpr(btnStart("Prečítať ďalšiu poznámku"), 800);
check("nápoveda 1 (−5)", (await bodyText()).includes(HINTS4[0]) && (await saved())?.hintsUsed?.["kap2-most-pylon"] === 1);
await clickExpr(btnStart("Prečítať ďalšiu poznámku"), 800);
check("nápoveda 2 (−5), odpoveď a obrázok stále nikde", (await bodyText()).includes(HINTS4[1]) && await answerHidden() && await imageAbsent());
await clickExpr(btnStart("Ukázať odpoveď"), 800);
check("nápoveda 3 ukáže odpoveď; História až po napísaní", (await bodyText()).includes(HINTS4[2]) && (await saved())?.screen === "puzzle");
check("F5 po nápovedách: tri nápovedy ostali, obrázok mosta ešte nie", await reloadF5() && (await saved())?.hintsUsed?.["kap2-most-pylon"] === 3 && await imageAbsent());
await typeAnswer(LONG_ANSWER.toLowerCase()); await click("Overiť", 1800);
const sMg = await saved();
check("odpoveď iným tvarom (malými písmenami): prijatá, 200 + 80 = 280 bodov, mini hra", sMg?.screen === "history" && sMg.score === 280 && await has(`[data-scene-minigame="${MG}"]`), JSON.stringify({ s: sMg?.screen, score: sMg?.score }));

// ===== mini hra „Napni laná“
let cs = await cables();
check("mini hra: „Napni laná“, úvod, schéma s popisom, laná s menami, všetky „prehnuté“", await h1() === "Napni laná" && (await bodyText()).includes("Mostovka sa prehýba. Napni laná tak, aby ležala rovno.") && await has("[data-bridge-board][role='img']") && cs.length === SOL.length && cs[0].name === "Lano pri brehu, úsek prehnuté" && cs.every(c => c.state === "sag" && c.label === "▼ prehnuté" && c.h >= 44) && cs.filter(c => c.tab === 0).length === 1, JSON.stringify(cs.map(c => c.name)));
check("mini hra: mená lán bez čísel, obrázok mosta ešte nie, rozloženie", cs.every(c => !/\d/.test(c.name)) && await imageAbsent() && await layoutOk(360));
await shot("4-mini-hra");
await tapCable(0);
check("ťuknutie na lano: napne ho (uložené), čítačka ohlási stav a rovné úseky slovom", JSON.stringify(await values()) === JSON.stringify(SOL.map((_, i) => (i === 0 ? 1 : 0))) && /^Lano pri brehu: úsek .+\. Rovno: .+\.$/.test(await evaluate(`document.querySelector('[data-bridge-status]')?.textContent.trim()`)) && !/\d/.test(await evaluate(`document.querySelector('[data-bridge-status]')?.textContent`)));
await evaluate(`document.querySelector('[data-bridge-cable="0"]').focus(); true`);
await press("ArrowDown", "ArrowDown", 40);
const focusedCable = await evaluate(`document.activeElement?.dataset?.bridgeCable ?? null`);
await press("Enter", "Enter", 13, "\r");
check("klávesnica: šípka na ďalšie lano, Enter ho napne", focusedCable === "1" && (await values())?.[1] === 1, `${focusedCable} ${JSON.stringify(await values())}`);
await press(" ", "Space", 32, " ");
check("klávesnica: medzerník ho napne znova", (await values())?.[1] === 2);
await clickSel("[data-bridge-reset]", 300);
check("„Znova“: všetky laná povolené", (await values())?.every(v => v === 0));
// priveľmi napnutý úsek: lano pri brehu stále ďalej
let tight = null;
for (let i = 0; i < 4 && !tight; i++) { await tapCable(0); cs = await cables(); if (cs[0].state === "tight") tight = cs[0]; }
check("priveľmi napnutý úsek: oranžová kontrolka so značkou ▲ a textom „príliš napnuté“", tight?.label === "▲ príliš napnuté" && tight.name === "Lano pri brehu, úsek príliš napnuté" && await evaluate(`document.querySelector('[data-bridge-segment="0"]')?.dataset.bridgeState === 'tight'`), JSON.stringify(tight));
await evaluate(`document.querySelector('[data-bridge-board]')?.scrollIntoView({ block: 'start' }); true`); await sleep(300);
await shot("5-prilis-napnute");
const before = (await values())[0];
for (let i = 0; i < 4 && (await values())[0] !== 0; i++) await tapCable(0);
check("napnutie je cyklické: ďalšie ťuknutia lano povolia (bez „Znova“)", before > 0 && (await values())[0] === 0 && (await cables())[0].state !== "tight");
await clickSel("[data-bridge-reset]", 300);
await evaluate(`document.querySelector('[data-bridge-hit="2"]').dispatchEvent(new MouseEvent('click', { bubbles: true })); true`); await sleep(300);
check("ťuknutie na lano v schéme ho napne", (await values())?.[2] === 1);
await clickSel("[data-bridge-reset]", 300);
for (let i = 0; i < 3; i++) await click("Nápoveda", 600);
let text = await bodyText();
check("3 nápovedy zadarmo, potom „Preskočiť (−10 bodov)“", text.includes("Každé lano nadvihne svoje miesto a trochu aj susedné.") && text.includes("Začni od lana najďalej od pylónu.") && text.includes("Po „Znova“ ťukni:") && (await saved())?.score === 280 && await evaluate(`!!${btn("Preskočiť (−10 bodov)")}`));
await click("Preskočiť (−10 bodov)", 600);
check("potvrdenie preskočenia: „Pokračuješ rovno k histórii miesta, ale strhne sa 10 bodov.“", (await bodyText()).includes("Pokračuješ rovno k histórii miesta, ale strhne sa 10 bodov.") && !(await bodyText()).includes("Číslicu dostaneš"));
await click("Späť k hre", 600);
await tapCable(SOL.length - 1);
check("F5 v mini hre: stav lán a nápovedy ostali", await reloadF5() && await has(`[data-scene-minigame="${MG}"]`) && (await values())?.[SOL.length - 1] === 1 && (await cables())[SOL.length - 1].state !== undefined && (await saved())?.minigameState?.[MG]?.hintsRead === 3);
await clickSel("[data-bridge-reset]", 300);
// riešenie z fixtures (od brehu), ťuknutím prstom (dotyková emulácia)
let touchOk = true;
for (const [i, n] of SOL.entries()) for (let k = 0; k < n; k++) touchOk = (await touchTap(`[data-bridge-cable="${i}"]`, 200)) && touchOk;
const tSolved = Date.now();
await sleep(150);
const dark = await evaluate(`(() => { const a = document.querySelector('[data-bridge-solved-stage] [data-bridge-art]'); if (!a) return null; return { lit: a.dataset.bridgeLit, shade: parseFloat(getComputedStyle(a.querySelector('[data-bridge-shade]')).opacity), lights: parseFloat(getComputedStyle(a.querySelector('[data-bridge-lights]')).opacity), label: a.getAttribute('aria-label'), text: a.querySelectorAll('text').length }; })()`);
check("most vyvážený: obrázok ešte bez svetiel (rozsvieti sa až v Histórii), bez textu v obrázku", dark?.lit === "false" && dark.shade > 0.55 && dark.lights < 0.05 && Boolean(dark.label) && dark.text === 0, JSON.stringify(dark));
check("riešenie ťuknutím prstom (dotyková emulácia); text po vyrovnaní „Most je vyvážený.“, bez tlačidla „Pokračovať“, body bez zmeny", touchOk && (await evaluate(`document.querySelector('[data-bridge-solved]')?.textContent.trim()`)) === "Most je vyvážený." && JSON.stringify(await labels()) === "[]" && (await saved())?.score === 280 && await layoutOk(360), JSON.stringify(await labels()));
await evaluate(`document.querySelector('[data-bridge-solved-stage]')?.scrollIntoView({ block: 'start' }); window.scrollBy(0, -70); true`);
await shot("6-most-vyvazeny");
// ťuknutie prstom hneď po vyriešení (na obrázok vyrovnaného mosta), ešte pred Históriou
const tapAfterSolve = await touchTap("[data-bridge-solved-stage] [data-bridge-art]", 0);
const stillSolved = await has("[data-bridge-solved-stage]");
check("„Most je vyvážený.“ sa ukáže len krátko (ešte tam je), ťuknutie naň nič nepokazí", tapAfterSolve && stillSolved && Date.now() - tSolved < 1500, `${Date.now() - tSolved} ms`);

// ===== História s lanovkou: sama sa spustí, rozsvietenie, kabínka sa sama spustí, západka
const lights = () => evaluate(`(() => { const a = document.querySelector('[data-solved-image] [data-bridge-art]'); const op = e => e ? parseFloat(getComputedStyle(e).opacity) : null; const lamps = [...a.querySelectorAll('[data-bridge-lamp]')].map(op); return { shade: op(a.querySelector('[data-bridge-shade]')), first: lamps[0], last: lamps[lamps.length - 1], lamps: lamps.length, ufo: op(a.querySelector('[data-bridge-ufo-led]')), cables: op(a.querySelector('[data-bridge-cable-lights]')), ufoLines: a.querySelectorAll('[data-bridge-ufo-band]').length, ufoOther: a.querySelectorAll('[data-bridge-ufo-led] circle, [data-bridge-ufo-led] line').length, cableDots: a.querySelectorAll('[data-bridge-cable-lights] circle').length }; })()`);
const PROMPT = "Na moste sa rozsvecujú svetlá. Ťuknutím na obrázok to zrýchliš.";
// História sa spustí sama (bez „Pokračovať“); čas predstavenia od jej objavenia.
let waited = 0;
while (!(await has("[data-bridge-cable-car]")) && waited < 4000) { await sleep(40); waited += 40; }
const t0 = Date.now();
const since = async ms => { const rest = ms - (Date.now() - t0); if (rest > 0) await sleep(rest); };
const autoAfter = t0 - tSolved;
check("po krátkej pauze sa História s predstavením spustí sama", waited < 4000 && autoAfter > 1200 && autoAfter < 3500, `${autoAfter} ms`);
let guardTaps = true;
if (!reduced) {
  // Ťuknutia prstom a kláves v prvých 1,5 s predstavenia sa nerátajú.
  await since(100); guardTaps = (await touchTap("[data-bridge-skip]", 0)) && guardTaps;
  await since(450); guardTaps = (await touchTap("[data-bridge-skip]", 0)) && guardTaps;
  await since(800);
  await evaluate(`document.querySelector('[data-cable-car-accessible]').focus(); true`);
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
  await evaluate(`document.activeElement?.blur(); true`);
}
await since(1100);
let rt = await ritual();
const sH = await saved();
let lt = await lights();
if (reduced) {
  check("História (vypnuté animácie): hneď všetko svieti, kabínka visí pri západke, doska III v Inventári (raz)", rt.phase === "latch" && rt.capsule === "down" && rt.latch && !rt.skip && rt.status === "Kapsula dorazila. Ťukni na západku a otvor ju." && lt.shade < 0.3 && lt.first > 0.95 && lt.last > 0.95 && lt.ufo > 0.95 && countItem(sH, "tienova-doska-3") === 1 && !rt.history && !rt.cont, JSON.stringify({ rt, lt }));
  await shot("7-zapadka-hned");
  await clickSel("[data-bridge-latch-button]", 400);
  rt = await ritual();
} else {
  check("ťuknutia prstom (0,1 a 0,45 s) a Enter (0,8 s) na začiatku predstavenia sa nerátajú: predstavenie beží ďalej", guardTaps && rt.phase === "show" && lt.shade > 0.55, JSON.stringify({ guardTaps, phase: rt.phase }));
  check("História: tmavý záber, veta o zrýchlení, kabínka ešte hore, text Histórie, „Pokračovať“ a doska III ešte nie", rt.phase === "show" && rt.capsule === "top" && rt.skip && !rt.lever && rt.status === PROMPT && lt.shade > 0.55 && lt.first < 0.05 && lt.last < 0.05 && lt.ufo < 0.05 && !rt.history && !rt.cont && countItem(sH, "tienova-doska-3") === 0 && sH.score === 280, JSON.stringify({ rt, lt }));
  check("lanovka: jedno tlačidlo pre čítačku „Otvoriť kapsulu“; ťuknutie na obrázok skryté pre čítačku a cez celý obrázok", rt.sr === "Otvoriť kapsulu" && await evaluate(`(() => { const s = document.querySelector('[data-bridge-skip]'); const i = document.querySelector('[data-solved-image]').getBoundingClientRect(); const r = s.getBoundingClientRect(); return s.getAttribute('aria-hidden') === 'true' && s.tabIndex === -1 && r.width >= i.width - 2 && r.height >= i.height - 2; })()`));
  check("UFO: jeden súvislý pás po obruči, laná bez bodiek", lt.ufoLines === 1 && lt.ufoOther === 0 && lt.cableDots === 0, JSON.stringify(lt));
  check("História: rozloženie", await layoutOk(360));
  await shot("7a-tma");
  await since(2900);
  lt = await lights();
  check("lampy sa rozsvecujú od nás: najbližšia svieti, najvzdialenejšia ešte nie, UFO ešte nie", lt.first > 0.95 && lt.last < 0.05 && lt.ufo < 0.05, JSON.stringify(lt));
  await shot("7b-lampy");
  await since(5650);
  lt = await lights();
  rt = await ritual();
  check("potom svietia všetky lampy, laná aj UFO; kabínka ešte hore", lt.first > 0.95 && lt.last > 0.95 && lt.cables > 0.95 && lt.ufo > 0.9 && rt.phase === "show" && rt.capsule === "top", JSON.stringify({ lt, phase: rt.phase }));
  await shot("7c-ufo");
  await since(6300);
  const zoomEarly = await stageScale();
  await since(7500);
  rt = await ritual();
  const zoomMid = await stageScale();
  check("kabínka sa sama spúšťa a obraz sa pomaly približuje (asi 3 s), veta pre čítačku, doska III ešte nie", rt.phase === "playing" && rt.zoomed === "true" && zoomEarly < 1.3 && zoomMid > 1.2 && zoomMid < 2.4 && zoomMid > zoomEarly && rt.status === "Z UFO sa po lane spúšťa mosadzná kapsula. Ťuknutím na obrázok to zrýchliš." && countItem(await saved(), "tienova-doska-3") === 0, JSON.stringify({ rt, zoomEarly, zoomMid }));
  await shot("7d-spustanie");
  await since(9700);
  check("na konci spúšťania priblíženie asi 2,6-krát", Math.abs((await stageScale()) - 2.6) < 0.05, String(await stageScale()));
  rt = await ritual();
  const sArrive = await saved();
  check("zatvorená kabínka z kresby: západka „zapadka“ pod tlačidlom, kolesá otočené podľa lana", await evaluate(`(() => { const z = document.querySelector('#cabin-zapadka')?.getBoundingClientRect(); const btn = document.querySelector('[data-bridge-latch-button]')?.getBoundingClientRect(); const w = document.querySelector('[data-bridge-pulley]')?.getAttribute('transform') ?? ''; if (!z || !btn) return false; const zx = z.left + z.width / 2, zy = z.top + z.height / 2; return document.querySelector('[data-bridge-cabin]')?.dataset.bridgeCabin === 'closed' && zx > btn.left && zx < btn.right && zy > btn.top && zy < btn.bottom && /^rotate\\(5\\d\\.\\d+ 160 70\\)$/.test(w); })()`));
  check("kabínka dorazila: čaká na západku, doska III zapísaná (raz) pri dorazení", rt.phase === "latch" && rt.capsule === "down" && rt.latch && !rt.skip && rt.status === "Kapsula dorazila. Ťukni na západku a otvor ju." && !rt.history && countItem(sArrive, "tienova-doska-3") === 1 && sArrive.flags?.kap2_most_lanovka_otvorena === true && sArrive.score === 280, JSON.stringify(rt));
  await shot("8-zapadka");
  check("ťuknutie prstom na západku", await touchTap("[data-bridge-latch-button]", 650));
  await shot("8c-kabinka-sa-otvara");
  rt = await ritual();
  check("západka: otvorená kabínka (kresba sa vymenila), v obdĺžniku doska III, nevysúva sa", rt.phase === "opening" && rt.status === "Západka cvakla a kapsula sa otvára." && await has("[data-bridge-cabin='open'] [data-bridge-plate] [data-plate-cutout-art='bridge']") && await evaluate(`(() => { const p = document.querySelector('[data-bridge-plate]').getBoundingClientRect(); const c = document.querySelector('[data-bridge-capsule]').getBoundingClientRect(); return p.top > c.top && p.bottom < c.bottom && p.left > c.left && p.right < c.right; })()`), JSON.stringify(rt));
  check("počas otvárania ešte bez textu Histórie a „Pokračovať“", !rt.history && !rt.cont, JSON.stringify(rt));
  await sleep(1000);
  rt = await ritual();
}
const plateView = await plateInView();
check("po otvorení: obraz priblížený na dosku v kabínke (dosku dobre vidno, celá v obraze)", rt.phase === "open" && rt.zoomed === "true" && plateView?.inside && plateView.ratio > 0.25 && (await stageScale()) > 10, JSON.stringify(plateView));
await evaluate(`document.querySelector('[data-solved-image]')?.scrollIntoView({ block: 'start' }); window.scrollBy(0, -70); true`); await sleep(200);
await shot("8d-doska-zblizka");
check("až potom text Histórie, karta dosky III a „Pokračovať“", rt.history && rt.cont && (await bodyText()).includes(HISTORY), JSON.stringify(rt));
check("karta: „Pribudlo do Inventára: Tieňová doska III“ so siluetou mosta, zameraná", await evaluate(`(() => { const n = document.querySelector('[data-item-notice="tienova-doska-3"]'); return !!n && n.querySelector('p')?.textContent.trim() === 'Pribudlo do Inventára: Tieňová doska III' && !!n.querySelector('[data-plate-cutout-art="bridge"]') && document.activeElement === n; })()`));
check("doska III iba raz, body bez zmeny (280)", countItem(await saved(), "tienova-doska-3") === 1 && (await saved()).score === 280 && await layoutOk(360));
await shot("9-historia");
check("F5 po lanovke: koniec hneď, doska stále raz", await reloadF5() && (await ritual()).phase === "open" && countItem(await saved(), "tienova-doska-3") === 1);

// Inventár: dosky I až III, zväčšené prezretie dosky III
await clickSel('[aria-label^="Inventár"]', 1200);
const inv = await evaluate(`(() => { const rows = [...document.querySelectorAll('[data-inventory-row]')].map(r => r.dataset.inventoryRow); const p = id => document.querySelector('[data-inventory-row="' + id + '"] [data-shadow-plate]'); return { rows, p1: !!p('tienova-doska-1') && !p('tienova-doska-1').querySelector('[data-plate-cutout-art]'), p2: !!p('tienova-doska-2')?.querySelector('[data-plate-cutout-art="fountain"]') && !!p('tienova-doska-2')?.querySelector('[data-plate-rim-symbol="fish"]'), p3: !!p('tienova-doska-3')?.querySelector('[data-plate-cutout-art="bridge"]') && !p('tienova-doska-3')?.querySelector('[data-plate-rim-symbol]') }; })()`);
check("Inventár: dosky I až III; I tmavá, II fontána a ryba, III most", ["tienova-doska-1", "tienova-doska-2", "tienova-doska-3"].every(r => inv.rows.includes(r)) && inv.p1 && inv.p2 && inv.p3, JSON.stringify(inv));
await clickExpr(`document.querySelector('[data-inventory-row="tienova-doska-3"] button')`, 600);
check("Inventár: popis dosky III", (await bodyText()).includes("Tretia doska. Výrez ukazuje most zavesený na pylóne.") && await layoutOk(360));
await evaluate(`document.querySelector('[data-inventory-row="tienova-doska-3"]')?.scrollIntoView({ block: 'center' }); true`); await sleep(300);
await shot("10-inventar");
await clickSel("#inventory-view-tienova-doska-3", 800);
check("zväčšené prezretie dosky III: silueta mosta, popis pre čítačku", await evaluate(`(() => { const d = document.querySelector('[role="dialog"]'); return !!d && !!d.querySelector('[data-plate-cutout-art="bridge"]') && d.innerHTML.includes('so siluetou mosta'); })()`));
await shot("11-doska-zblizka");
await click("Zavrieť", 600);
await click("Späť k pátraniu", 1200);

await click("Pokračovať", 1500);
check("„Pokračovať“: karta miesta scény 5 „Sad Janka Kráľa“, body bez zmeny", await has('[data-scene-arrival="sad-janka-krala"]') && !(await has("[data-chapter-upcoming]")) && JSON.stringify(await labels()) === JSON.stringify(["Som pri kruhu"]) && (await saved()).score === 280 && (await saved()).currentSceneIndex === 4 && await layoutOk(360), await h1());
await shot("12-sad-janka-krala");
check("F5 na karte scény 5: znova karta", await reloadF5() && await has('[data-scene-arrival="sad-janka-krala"]') && (await saved())?.currentSceneIndex === 4);

// ===== preskočenie pre čítačku (bez pokuty) a jedno tlačidlo lanovky
// Pamäť predstavení v karte sa zmaže, aby sa rozsvietenie znova spustilo (pamäť „v hre“ ostane).
const forgetShows = () => evaluate(`sessionStorage.removeItem('mysterium-seen-shows'); true`);
const SHOW_START = reduced ? "latch" : "show";
await forgetShows();
check("uloženie z mini hry: znova mini hra", await loadSave(sMg) && await has(`[data-scene-minigame="${MG}"]`));
await clickSel("[data-free-skip]", 600);
check("preskočenie pre čítačku: bez pokuty (280), lanovka sa začína", (await saved())?.score === 280 && (await ritual()).phase === SHOW_START);
// po prvých 1,5 s predstavenia (vtedy sa kláves ešte nepočíta)
await sleep(1200);
await evaluate(`document.querySelector('[data-cable-car-accessible]').focus(); true`); await sleep(300);
const srBox = await evaluate(`(() => { const b = document.activeElement; const r = b?.getBoundingClientRect(); return { is: b?.hasAttribute('data-cable-car-accessible') ?? false, h: Math.round(r?.height ?? 0), w: Math.round(r?.width ?? 0) }; })()`);
await press("Enter", "Enter", 13, "\r"); await sleep(400);
rt = await ritual();
const focusAfter = await evaluate(`document.activeElement?.dataset?.itemNotice ?? document.activeElement?.tagName ?? null`);
check("jedno tlačidlo (klávesnica, čítačka): pri zameraní viditeľné, hneď koniec, doska III raz, zameranie na kartu dosky", srBox.is && srBox.h >= 44 && srBox.w > 100 && rt.phase === "open" && rt.history && countItem(await saved(), "tienova-doska-3") === 1 && focusAfter === "tienova-doska-3", JSON.stringify({ srBox, focusAfter, phase: rt.phase }));

// ===== preskočenie s pokutou
await forgetShows();
check("uloženie z mini hry znova", await loadSave(sMg) && await has(`[data-scene-minigame="${MG}"]`));
for (let i = 0; i < 3; i++) await click("Nápoveda", 500);
await click("Preskočiť (−10 bodov)", 600); await click("Áno, preskočiť", 1000);
check("preskočenie: −10 bodov (270), lanovka sa začína", (await saved())?.score === 270 && (await ritual()).phase === SHOW_START);
if (!reduced) {
  // Ťuknutie prstom na obrázok počas rozsvecovania (po prvých 1,5 s): hneď koniec (všetko svieti, kabínka pri západke).
  await sleep(1000);
  await touchTap("[data-bridge-skip]", 400);
  const rs = await ritual(), ls = await lights();
  check("ťuknutie na obrázok: hneď všetko svieti, kabínka visí pri západke, doska III raz", rs.phase === "latch" && rs.capsule === "down" && rs.latch && !rs.skip && ls.first > 0.95 && ls.last > 0.95 && ls.ufo > 0.95 && countItem(await saved(), "tienova-doska-3") === 1, JSON.stringify({ rs, ls }));
}
await clickSel("[data-bridge-latch-button]", reduced ? 400 : 1600);
check("po preskočení: lanovka dá dosku III raz", (await ritual()).phase === "open" && countItem(await saved(), "tienova-doska-3") === 1 && (await saved()).score === 270);

// ===== F5 počas rozsvecovania: rovno kabínka pri západke (bez tmy a rozsvecovania)
if (!reduced) {
  await forgetShows();
  check("uloženie z mini hry (F5 počas predstavenia)", await loadSave(sMg) && await has(`[data-scene-minigame="${MG}"]`));
  await clickSel("[data-free-skip]", 1200);
  check("predstavenie beží, doska ešte nie", (await ritual()).phase === "show" && countItem(await saved(), "tienova-doska-3") === 0);
  await reloadF5();
  const rf = await ritual(), lf = await lights();
  check("F5 počas predstavenia: rovno kabínka pri západke, všetko svieti, doska III raz", rf.phase === "latch" && rf.capsule === "down" && !rf.skip && lf.shade < 0.3 && lf.first > 0.95 && lf.last > 0.95 && lf.ufo > 0.95 && countItem(await saved(), "tienova-doska-3") === 1, JSON.stringify({ rf, lf }));
  await shot("8b-po-f5");
  check("F5 pri západke: znova kabínka pri západke, doska stále raz", await reloadF5() && (await ritual()).phase === "latch" && countItem(await saved(), "tienova-doska-3") === 1);
  await touchTap("[data-bridge-latch-button]", 1800);
  check("po F5: západka otvorí kabínku, priblíženie na dosku, potom História", (await ritual()).phase === "open" && (await plateInView())?.inside && (await ritual()).history);
  check("po otvorení F5: koniec hneď (pamäť predstavenia zmazaná)", await reloadF5() && (await ritual()).phase === "open" && countItem(await saved(), "tienova-doska-3") === 1);
}

// ===== druhý prechod scénou 4 v tej istej karte (bez F5) a ladiaci riadok (?ladenie=1)
const debugUrl = new URL(appUrl); debugUrl.searchParams.set("ladenie", "1");
await send("Page.navigate", { url: debugUrl.href }); await sleep(2500);
check("ladenie: uloženie z mini hry", await loadSave(sMg) && await has(`[data-scene-minigame="${MG}"]`));
await clickSel("[data-free-skip]", 700);
const debugLine = () => evaluate(`document.querySelector('[data-cable-car-debug]')?.textContent.replace(/\\s+/g, ' ').trim() ?? null`);
const dbg1 = await debugLine();
check("?ladenie=1: riadok s prefers-reduced-motion, značkou predstavenia, F5 a krokom", typeof dbg1 === "string" && dbg1.includes(`prefers-reduced-motion: ${reduced ? "áno" : "nie"}`) && /značka predstavenia: (áno|nie)/.test(dbg1) && /F5: (áno|nie)/.test(dbg1) && dbg1.endsWith(`krok: ${SHOW_START}`), dbg1);
await evaluate(`document.querySelector('[data-cable-car-debug]')?.scrollIntoView({ block: 'center' }); true`); await sleep(200);
await shot("13-ladenie");
if (!reduced) {
  // predstavenie beží (značka tejto stránky), hráč odíde cez „Menu“ a vráti sa „Pokračovať v kapitole II“
  await sleep(1000);
  const markerBefore = await evaluate(`sessionStorage.getItem('mysterium-seen-shows')?.includes('cable-car:${S4}') ?? false`);
  await clickSel("[data-game-menu]", 1200);
  await click("Pokračovať v kapitole II", 600);
  const r2 = await ritual(), l2 = await lights(), dbg2 = await debugLine();
  check("druhý prechod v tej istej karte (bez F5): predstavenie znova od tmy, nie pri západke", markerBefore && r2.phase === "show" && r2.capsule === "top" && l2.shade > 0.55 && l2.first < 0.05 && dbg2?.includes("krok: show"), JSON.stringify({ markerBefore, phase: r2.phase, shade: l2.shade, dbg2 }));
  await shot("14-druhy-prechod-tma");
  // odchod cez „Menu“ počas predstavenia, F5 v menu, návrat „Pokračovať“: predstavenie od tmy
  await sleep(1200);
  await clickSel("[data-game-menu]", 1200);
  const markerAfterMenu = await evaluate(`sessionStorage.getItem('mysterium-seen-shows')?.includes('cable-car:${S4}') ?? false`);
  await reloadF5();
  await click("Pokračovať v kapitole II", 600);
  const r3 = await ritual(), l3 = await lights();
  check("Menu počas predstavenia, F5 v menu, „Pokračovať“: značka zmazaná, predstavenie od tmy, nie pri západke", !markerAfterMenu && r3.phase === "show" && r3.capsule === "top" && l3.shade > 0.55, JSON.stringify({ markerAfterMenu, phase: r3.phase, shade: l3.shade }));
  // starý tvar značky (zoznam mien, ako na mobile pred opravou): nepoužije sa
  await clickSel("[data-game-menu]", 1200);
  await evaluate(`sessionStorage.setItem('mysterium-seen-shows', JSON.stringify(['cable-car:${S4}'])); true`);
  await click("Pokračovať v kapitole II", 600);
  check("stará značka v karte: predstavenie aj tak od tmy", (await ritual()).phase === "show" && (await lights()).shade > 0.55);
  // F5 počas tohto predstavenia: kabínka pri západke (značka od predošlej stránky)
  await sleep(1200);
  await reloadF5();
  check("F5 počas druhého predstavenia: kabínka pri západke", (await ritual()).phase === "latch" && (await debugLine())?.includes("F5: áno"));
  await touchTap("[data-bridge-latch-button]", 1800);
  check("po otvorení značka zmazaná", (await ritual()).phase === "open" && !(await evaluate(`sessionStorage.getItem('mysterium-seen-shows')?.includes('cable-car:${S4}') ?? false`)));
}
await send("Page.navigate", { url: appUrl }); await sleep(2500);

// ===== 320: rozloženie
await send("Emulation.setDeviceMetricsOverride", { width: 320, height: 568, deviceScaleFactor: 1, mobile: true });
check("320: karta miesta – rozloženie", await loadSave(cardSave) && !!(await arrivalCard()) && await layoutOk(320));
await shot("320-karta");
await click("Som pri moste", 1500);
check("320: poznámka – rozloženie", await layoutOk(320));
await click("Pokračovať", 1500);
check("320: úloha – rozloženie", await layoutOk(320));
check("320: mini hra – rozloženie (aj s priveľmi napnutým úsekom)", await loadSave(sMg) && await has(`[data-scene-minigame="${MG}"]`) && await layoutOk(320));
for (let i = 0; i < 3; i++) await tapCable(0, 200);
check("320: najdlhší stav lana sa zmestí", (await cables()).some(c => c.state === "tight") && await layoutOk(320));
await shot("320-mini-hra");
await clickSel("[data-free-skip]", 1500);
check("320: História s lanovkou – rozloženie", ["show", "latch"].includes((await ritual()).phase) && await layoutOk(320));
await shot("320-lanovka");

check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 300));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
