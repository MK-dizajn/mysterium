// Prehliadač: krok 4 – kapitola II, scéna 3 „Rybné námestie“ (tichá zastávka).
// Rýchly priechod scénami 1 a 2 (mini hry preskočené pre čítačku, bez pokuty) → karta miesta
// s „Otvoriť v mapách“ (iba podľa názvu) a „Som pri pamätníku“ → pátračova poznámka → História
// miesta → tichý okamih → symbol „prázdny rám“ → (od 24. 12. 2026) karta miesta „Most SNP“.
// F5 na každom kroku, body sa nemenia, Zápisník symbolov má 2 symboly, bez úlohy a nápovedí.
// Na 320 px rozloženie každej obrazovky (z uloženia na karte miesta).
// Odpovede scén 1 a 2 sa berú z fixtures.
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

const S1 = "divadlo-svetla-na-javisku", S2 = "ganymedova-fontana", S3 = "rybne-namestie";
const DIGIT1 = FX.chapterTwoAnswers(S1).find(a => /^\d+$/.test(a));
const ANSWER2 = FX.chapterTwoAnswers(S2)[0] ?? "";
check("fixtures: odpovede scén 1 a 2", Boolean(DIGIT1) && /^\p{L}+$/u.test(ANSWER2) && !/ODPOVED/i.test(ANSWER2));

const KEY2 = "mysterium-progress-v2:bratislava-chapter-2", UNLOCKS = "mysterium-unlocks-v1", CH2 = "bratislava-chapter-2";
const UNLOCK2 = JSON.stringify({ version: 1, chapters: { [CH2]: { unlockedAt: "2026-12-23T10:00:00Z", via: "code" } } });
const btn = t => `[...document.querySelectorAll('button, a')].filter(b => b.offsetParent).find(b => b.textContent.trim() === ${JSON.stringify(t)})`;
const clickExpr = async (expr, wait = 1200) => { const ok = await evaluate(`(() => { const b = ${expr}; if (!b || b.disabled) return false; b.scrollIntoView({ block: 'center' }); b.click(); return true; })()`); await sleep(wait); return ok; };
const click = (t, wait) => clickExpr(btn(t), wait);
const clickSel = (sel, wait) => clickExpr(`document.querySelector(${JSON.stringify(sel)})`, wait);
const labels = () => evaluate(`[...document.querySelectorAll('main button')].filter(b => b.offsetParent).map(b => b.textContent.trim())`);
const bodyText = () => evaluate(`document.body.innerText.replace(/\\s+/g, ' ')`);
const saved = async () => JSON.parse((await evaluate(`localStorage.getItem(${JSON.stringify(KEY2)})`)) ?? "null");
const h1 = () => evaluate(`document.querySelector('main h1')?.textContent.trim() ?? null`);
const has = sel => evaluate(`!!document.querySelector(${JSON.stringify(sel)})`);
const layoutOk = W => evaluate(`document.documentElement.scrollWidth <= ${W} && [...document.querySelectorAll('main button, main a')].filter(b => b.offsetParent && !b.classList.contains('sr-only')).every(b => b.getBoundingClientRect().height >= 44)`);
const noPuzzle = async () => !(await evaluate(`!!document.querySelector('main input')`)) && !(await labels()).some(l => /Nápoveda|Overiť|Preskočiť/.test(l));
// Od 24. 12. 2026: F5 počas hry vráti rovno do hry (bez úvodu a bez „Pokračovať“).
async function reloadF5() {
  await send("Page.reload"); await sleep(3000);
  return !(await labels()).includes("Mám kód") && !(await evaluate(`!!document.querySelector('[data-chapter-tile]')`));
}
async function typeAnswer(text) {
  await evaluate(`(() => { const i = document.querySelector('main input[type="text"], main input:not([type])'); i.focus(); i.select(); return true; })()`);
  await send("Input.insertText", { text }); await sleep(300);
}
async function playToSceneThree() {
  await send("Page.navigate", { url: appUrl }); await sleep(2500);
  await evaluate(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem(${JSON.stringify(UNLOCKS)}, ${JSON.stringify(UNLOCK2)}); true`);
  await send("Page.reload"); await sleep(3000);
  await click("Kapitoly");
  await clickExpr(`[...document.querySelector('[data-chapter-tile="II"]').querySelectorAll('button')].find(b => b.textContent.trim() === 'Začať kapitolu')`, 1500);
  await click("Pokračovať", 1000); await click("Prevziať dosku", 1000); await click("Ísť k divadlu", 1000);
  // scéna 1
  await click("Som pri divadle", 1500); await click("Pokračovať", 1500);
  await typeAnswer(DIGIT1); await click("Overiť", 1800);
  await clickSel("[data-free-skip]", 1500); await click("Pokračovať", 1500);
  // scéna 2
  await click("Som pri fontáne", 1500); await click("Pokračovať", 1500);
  await typeAnswer(ANSWER2); await click("Overiť", 1800);
  await clickSel("[data-free-skip]", 1800);
  // od 23. 12. 2026: v Histórii najprv obrad s mincou (výklenok na spodnej obruči), potom „Pokračovať“
  await clickSel("[data-fountain-recess-button]", reduced ? 800 : 3600); await click("Pokračovať", 1500);
}
const arrivalCard = () => evaluate(`(() => { const c = document.querySelector('[data-scene-arrival="${S3}"]'); if (!c) return null; const a = c.querySelector('[data-arrival-maps]'); return { title: c.querySelector('h1')?.textContent.trim(), text: c.innerText.replace(/\\s+/g, ' '), links: c.querySelectorAll('a').length, mapsText: a?.textContent.trim(), href: a?.getAttribute('href'), target: a?.getAttribute('target'), rel: a?.getAttribute('rel'), mapsH: a?.getBoundingClientRect().height }; })()`);
const fadeOk = sel => evaluate(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; const cs = getComputedStyle(e); return ${reduced} ? cs.animationName === 'none' : cs.animationName === 'quiet-reveal-in' && cs.animationDuration === '0.6s'; })()`);
const focusedText = () => evaluate(`document.activeElement?.textContent.trim() ?? null`);

await send("Page.enable"); await send("Runtime.enable");
if (reduced) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
// Zachytí, či by sa niečo pokúsilo vibrovať alebo prehrať zvuk počas tichej zastávky.
const watchQuiet = `(() => { window.__quiet = { vib: 0, audio: 0 }; navigator.vibrate = () => { window.__quiet.vib++; return true; }; const p = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.__quiet.audio++; return p.call(this); }; return true; })()`;

// ===== 360: celý priechod
await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 1, mobile: true });
await playToSceneThree();
let card = await arrivalCard();
const sArr = await saved();
const SCORE = sArr?.score;
check("po scéne 2: karta miesta scény 3, uložená scéna 3, body zo scén 1 a 2", !!card && sArr?.currentSceneIndex === 2 && sArr.screen === "puzzle" && SCORE === 200, JSON.stringify({ card: !!card, i: sArr?.currentSceneIndex, s: sArr?.screen, score: SCORE }));
check("karta miesta: „Ďalšie miesto“, „Rybné námestie“, „Pár minút pešo od fontány.“", card?.title === "Ďalšie miesto" && card.text.includes("Rybné námestie") && card.text.includes("Pár minút pešo od fontány."));
check("karta miesta: „Otvoriť v mapách“ podľa názvu, v novom okne; „Som pri pamätníku“", card?.links === 1 && card.mapsText === "Otvoriť v mapách" && card.href === "https://www.google.com/maps/search/?api=1&query=Rybn%C3%A9%20n%C3%A1mestie%2C%20Bratislava" && card.target === "_blank" && card.rel === "noopener noreferrer" && card.mapsH >= 44 && JSON.stringify(await labels()) === JSON.stringify(["Som pri pamätníku"]), JSON.stringify(card));
check("karta miesta: rozloženie", await layoutOk(360));
await shot("1-karta-miesta");
check("F5 na karte miesta: znova karta", await reloadF5() && !!(await arrivalCard()));
const arrivalSave = await saved();
await evaluate(watchQuiet);

await click("Som pri pamätníku", 1500);
check("pátračova poznámka: text podľa zadania, „Pokračovať“, bez úlohy", await has(`[data-scene-opening="${S3}"]`) && (await bodyText()).includes("Niektoré miesta sa nepýtajú. Pýtajú si ticho. Postav sa pred pamätník a chvíľu sa len pozeraj.") && (await bodyText()).toLowerCase().includes("pátračova poznámka") && JSON.stringify(await labels()) === JSON.stringify(["Pokračovať"]) && await noPuzzle() && await layoutOk(360));
await shot("2-poznamka");
check("F5 na poznámke: znova poznámka", await reloadF5() && await has(`[data-scene-opening="${S3}"]`));
await evaluate(watchQuiet);

await click("Pokračovať", 1500);
const HISTORY = "Na tomto mieste stála neologická synagóga, postavená v rokoch 1893 až 1894 podľa návrhu Dezidera Milcha. V roku 1969 ju zbúrali, aby mohol vzniknúť Most SNP. Dnes tu stojí pamätník holokaustu.";
let sH = await saved();
check("História miesta: text podľa zadania, bez úlohy, bez symbolu, body bez zmeny", (await bodyText()).includes(HISTORY) && (await bodyText()).includes("História miesta") && sH?.screen === "history" && sH.score === SCORE && await noPuzzle() && !(await has("[data-symbol-reward]")) && !(await has("[data-quiet-moment]")) && await layoutOk(360), JSON.stringify({ s: sH?.screen, score: sH?.score }));
await shot("3-historia");
check("F5 na Histórii: znova História", await reloadF5() && (await bodyText()).includes(HISTORY) && !(await has("[data-quiet-moment]")));
await evaluate(watchQuiet);

await click("Pokračovať", 1500);
check("tichý okamih: „Ak chceš, zostaň tu chvíľu ticho.“ a iba „Pokračovať“", await has(`[data-quiet-moment="${S3}"]`) && (await bodyText()).includes("Ak chceš, zostaň tu chvíľu ticho.") && JSON.stringify(await labels()) === JSON.stringify(["Pokračovať"]) && await layoutOk(360));
check("tichý okamih: text sa pomaly objaví (pri vypnutých animáciách hneď), zameraný pre čítačku", await fadeOk("[data-quiet-moment]") && await focusedText() === "Ak chceš, zostaň tu chvíľu ticho.");
check("tichý okamih: symbol ešte nie je, body bez zmeny", !(await saved()).flags["puzzle-solved-rybne-namestie"] && (await saved()).score === SCORE);
await shot("4-ticho");
check("F5 v tichom okamihu: znova tichý okamih", await reloadF5() && await has(`[data-quiet-moment="${S3}"]`));
await evaluate(watchQuiet);

await click("Pokračovať", 1500);
const symInfo = await evaluate(`(() => { const s = document.querySelector('[data-quiet-symbol="${S3}"]'); if (!s) return null; const art = s.querySelector('[data-symbol-reward="prazdny-ram"] [data-symbol-art="emptyFrame"]'); return { art: !!art, hidden: art?.getAttribute('aria-hidden'), text: s.innerText.replace(/\\s+/g, ' ').trim() }; })()`);
check("symbol: prázdny rám (kresba skrytá pre čítačku) a „Do Zápisníka pribudol symbol: prázdny rám.“", symInfo?.art && symInfo.hidden === "true" && symInfo.text.includes("Do Zápisníka pribudol symbol: prázdny rám.") && JSON.stringify(await labels()) === JSON.stringify(["Pokračovať"]) && await layoutOk(360), JSON.stringify(symInfo));
check("symbol: text sa pomaly objaví, zameraný; body bez zmeny", await fadeOk("[data-quiet-symbol]") && await focusedText() === "Do Zápisníka pribudol symbol: prázdny rám." && (await saved()).score === SCORE);
await shot("5-symbol");
check("tichá zastávka: žiadna vibrácia ani zvuk", JSON.stringify(await evaluate(`window.__quiet`)) === JSON.stringify({ vib: 0, audio: 0 }), JSON.stringify(await evaluate(`window.__quiet`)));
check("F5 pri symbole: znova symbol", await reloadF5() && await has(`[data-quiet-symbol="${S3}"]`));

// Zápisník symbolov: maska a prázdny rám
await clickSel('[aria-label^="Inventár"]', 1200);
const symbols = await evaluate(`[...document.querySelectorAll('[data-symbol-notebook] [data-symbol]')].map(e => e.dataset.symbol)`);
check("Zápisník symbolov: 2 symboly (maska a prázdny rám), kresba prázdneho rámu", JSON.stringify(symbols) === JSON.stringify(["divadelna-maska", "prazdny-ram"]) && await has('[data-symbol="prazdny-ram"] [data-symbol-art="emptyFrame"]') && await layoutOk(360), JSON.stringify(symbols));
await evaluate(`document.querySelector('[data-symbol="prazdny-ram"]')?.scrollIntoView({ block: 'center' }); true`); await sleep(300);
await shot("6-zapisnik");
await click("Späť k pátraniu", 1200);
check("späť z Inventára: znova symbol", await has(`[data-quiet-symbol="${S3}"]`));

await click("Pokračovať", 1500);
// Od 24. 12. 2026 po scéne 3 karta miesta scény 4 „Most SNP“ (dočasná karta až po moste, test kap2s4).
check("„Pokračovať“: karta miesta scény 4 „Most SNP“ (nie dočasná karta), body bez zmeny", await has('[data-scene-arrival="most-snp"]') && !(await has("[data-chapter-upcoming]")) && (await bodyText()).includes("Most SNP") && JSON.stringify(await labels()) === JSON.stringify(["Som pri moste"]) && (await saved()).score === SCORE && (await saved()).currentSceneIndex === 3 && await layoutOk(360), await h1());
await shot("7-karta-mosta");
check("F5 na karte mosta: znova karta", await reloadF5() && await has('[data-scene-arrival="most-snp"]') && (await saved())?.currentSceneIndex === 3);

// ===== 320: rozloženie každej obrazovky (z uloženia na karte miesta)
await send("Emulation.setDeviceMetricsOverride", { width: 320, height: 568, deviceScaleFactor: 1, mobile: true });
await evaluate(`localStorage.setItem(${JSON.stringify(KEY2)}, ${JSON.stringify(JSON.stringify(arrivalSave))}); true`);
check("320: karta miesta – rozloženie", await reloadF5() && !!(await arrivalCard()) && await layoutOk(320));
await shot("320-karta");
await click("Som pri pamätníku", 1500);
check("320: poznámka – rozloženie", await has(`[data-scene-opening="${S3}"]`) && await layoutOk(320));
await click("Pokračovať", 1500);
check("320: História – rozloženie", (await bodyText()).includes(HISTORY) && await layoutOk(320));
await click("Pokračovať", 1500);
check("320: tichý okamih – rozloženie", await has("[data-quiet-moment]") && await layoutOk(320));
await click("Pokračovať", 1500);
check("320: symbol – rozloženie", await has("[data-quiet-symbol]") && await layoutOk(320));
await shot("320-symbol");
await click("Pokračovať", 1500);
check("320: karta mosta – rozloženie, body bez zmeny", await has('[data-scene-arrival="most-snp"]') && await layoutOk(320) && (await saved()).score === SCORE);

check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 300));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
