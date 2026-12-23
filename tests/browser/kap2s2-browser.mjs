// Prehliadač: krok 3a – kapitola II, scéna 2 „Ganymedova fontána“ (bez mini hry).
// Rýchly priechod scénou 1 → karta miesta „Som pri fontáne“ (bez máp) → staré uloženie na dočasnej
// karte po scéne 1 sa presunie na scénu 2 → pátračova poznámka → úloha (zlá odpoveď, 3 nápovedy,
// odpoveď s preklepom a bez diakritiky) → História miesta so stmavenou fontánou (skutočná priehľadnosť
// stmavenia) a kartou Tieňovej dosky II → Inventár (doska II s fontánou a rybou) → dočasná karta
// „Rybné námestie – pripravujeme“ → menu „Rozohraná“. F5 na každom kroku. Na 320 px rozloženie.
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
const labels = () => evaluate(`[...document.querySelectorAll('main button')].filter(b => b.offsetParent).map(b => b.textContent.trim())`);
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
async function reloadAndContinue() {
  await send("Page.reload"); await sleep(3000);
  return (await labels())[0] === "Pokračovať" && await click("Pokračovať", 1500);
}
async function typeAnswer(text) {
  await evaluate(`(() => { const i = document.querySelector('main input[type="text"], main input:not([type])'); i.focus(); i.select(); return true; })()`);
  await send("Input.insertText", { text }); await sleep(300);
}
async function startAtCard() {
  await send("Page.navigate", { url: appUrl }); await sleep(2500);
  await evaluate(`localStorage.clear(); localStorage.setItem(${JSON.stringify(UNLOCKS)}, ${JSON.stringify(UNLOCK2)}); true`);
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
const fountain = () => evaluate(`(() => { const a = document.querySelector('[data-solved-image] [data-fountain-art]'); if (!a) return null; const shade = a.querySelector('[data-fountain-shade]'); const img = a.querySelector('image'); const cs = getComputedStyle(shade); return { label: a.getAttribute('aria-label'), lit: a.dataset.fountainLit, opacity: cs.opacity, fill: cs.fill, transition: cs.transitionDuration, href: img?.getAttribute('href'), text: a.querySelectorAll('text').length }; })()`);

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
check("F5 na karte miesta: znova karta", await reloadAndContinue() && !!(await arrivalCard()));

// staré uloženie: dočasná karta po scéne 1 (pred krokom 3a) → po načítaní karta miesta scény 2
const old = await saved();
await evaluate(`localStorage.setItem(${JSON.stringify(KEY2)}, ${JSON.stringify(JSON.stringify({ ...old, currentSceneIndex: 0, screen: "finish" }))}); true`);
const reloadedOld = await reloadAndContinue();
const sMig = await saved();
check("staré uloženie na dočasnej karte po scéne 1: po načítaní karta miesta scény 2 (nie dočasná karta)", reloadedOld && !!(await arrivalCard()) && !(await evaluate(`!!document.querySelector('[data-chapter-upcoming]')`)) && sMig?.currentSceneIndex === 1 && sMig.screen === "puzzle" && sMig.score === 100, JSON.stringify({ i: sMig?.currentSceneIndex, s: sMig?.screen }));

// pátračova poznámka
await click("Som pri fontáne", 1500);
const sNote = await saved();
check("„Som pri fontáne“: príznak uložený, pátračova poznámka", sNote?.flags?.kap2_fontana_prichod === true && await evaluate(`!!document.querySelector('[data-scene-opening="${S2}"]')`) && await h1() === "Ganymedova fontána");
check("poznámka: text podľa zadania, „Pokračovať“, odpoveď nikde, rozloženie", (await bodyText()).includes("Najvyššia postava fontány niečo dvíha k oblohe. Postav sa tak, aby si ju dobre videl, a pozri sa jej do ruky.") && JSON.stringify(await labels()) === JSON.stringify(["Pokračovať"]) && await answerHidden() && await layoutOk(360));
await shot("2-poznamka");
check("F5 na poznámke: znova poznámka (nie karta miesta)", await reloadAndContinue() && await evaluate(`!!document.querySelector('[data-scene-opening="${S2}"]')`) && !(await arrivalCard()));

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
check("F5 po nápovedách: tri nápovedy ostali", await reloadAndContinue() && (await saved())?.hintsUsed?.["kap2-fontana-ganymedes"] === 3);

// odpoveď s preklepom, bez diakritiky, veľkými písmenami
await typeAnswer(TYPO); await click("Overiť", 1800);
const sH = await saved();
text = await bodyText();
check("odpoveď s drobným preklepom a bez diakritiky: prijatá, 100 + 80 = 180 bodov, História", sH?.screen === "history" && sH.score === 180 && text.includes("Fontánu v roku 1888 mestu darovala Prvá bratislavská"), JSON.stringify({ s: sH?.screen, score: sH?.score }));
check("História: text podľa zadania, bez artefaktu a „Ďalšej stopy“", text.includes(`Pôvodný prúd vody z ${ANSWER}a v Ganymedovej ruke sa po poslednej rekonštrukcii nezachoval.`) && !text.includes("Získaný artefakt") && !text.includes("Ďalšia stopa"));
let f = await fountain();
check("História: fontána s popisom pre čítačku, obrázok WebP, bez textu", f?.label === "Ganymedova fontána pred historickou budovou divadla" && f.href === "/images/chapter-two/fontana-ganymed.webp" && f.text === 0, JSON.stringify(f));
check("História: fontána stmavená (skutočná priehľadnosť stmavenia 0,62, tmavá farba)", f?.lit === "false" && Math.abs(parseFloat(f.opacity) - 0.62) < 0.005 && f.fill === "rgb(4, 6, 11)", JSON.stringify(f));
check(reduced ? "vypnuté animácie: stmavenie bez prechodu" : "stmavenie s prechodom 0,8 s (rozsvieti sa v kroku 3b)", reduced ? parseFloat(f?.transition ?? "1") <= 0.01 : f?.transition === "0.8s", f?.transition);
check("obrázok fontány sa načíta", await evaluate(`fetch('/images/chapter-two/fontana-ganymed.webp').then(r => r.ok && r.headers.get('content-type')?.includes('image/webp'))`));
check("karta: „Pribudlo do Inventára: Tieňová doska II“ s doskou (fontána vo výreze, ryba)", await evaluate(`(() => { const n = document.querySelector('[data-item-notice="tienova-doska-2"]'); return !!n && n.querySelector('p')?.textContent.trim() === 'Pribudlo do Inventára: Tieňová doska II' && !!n.querySelector('[data-shadow-plate="II"] [data-plate-cutout-art="fountain"]') && !!n.querySelector('[data-plate-rim-symbol="fish"]'); })()`));
check("História: rozloženie", await layoutOk(360));
await evaluate(`document.querySelector('[data-solved-image]')?.scrollIntoView({ block: 'start' }); true`); await sleep(500);
await shot("4-historia-fontana");
await evaluate(`document.querySelector('[data-item-notice]')?.scrollIntoView({ block: 'center' }); true`); await sleep(300);
await shot("5-historia-doska");
await evaluate(`window.scrollTo(0, 0); true`);
check("F5 na Histórii: znova História, body sa nepripočítali, doska raz", await reloadAndContinue() && (await saved())?.screen === "history" && (await saved())?.score === 180 && (await saved())?.inventory.filter(i => i.id === "tienova-doska-2").length === 1);

// Inventár: obe dosky, doska II s fontánou a rybou
await clickSel('[aria-label^="Inventár"]', 1200);
const inv = await evaluate(`(() => { const rows = [...document.querySelectorAll('[data-inventory-row]')].map(r => r.dataset.inventoryRow); const r2 = document.querySelector('[data-inventory-row="tienova-doska-2"]'); return { rows, title: r2?.innerText.includes('Tieňová doska II'), plate: !!r2?.querySelector('[data-plate-cutout-art="fountain"]') && !!r2?.querySelector('[data-plate-rim-symbol="fish"]'), plate1: !document.querySelector('[data-inventory-row="tienova-doska-1"] [data-plate-cutout-art]'), digit: !!r2?.innerText.includes('Číslica nájdená') }; })()`);
check("Inventár: Tieňová doska I aj II; doska II s fontánou a rybou, doska I bez nich, bez číslice", inv.rows.includes("tienova-doska-1") && inv.rows.includes("tienova-doska-2") && inv.title && inv.plate && inv.plate1 && !inv.digit, JSON.stringify(inv));
await clickExpr(`document.querySelector('[data-inventory-row="tienova-doska-2"] button')`, 600);
check("Inventár: popis dosky II podľa Miloša", (await bodyText()).includes("Druhá doska. Výrez ukazuje fontánu. Na okraji je vyrytá ryba."));
await shot("6-inventar");
await click("Späť k pátraniu", 1200);

// dočasná karta
await click("Pokračovať", 1500);
check("„Pokračovať“: dočasná karta „Ďalšia zastávka: Rybné námestie – pripravujeme“ a „Späť do menu“", await evaluate(`!!document.querySelector('[data-chapter-upcoming]')`) && await h1() === "Ďalšia zastávka: Rybné námestie – pripravujeme" && JSON.stringify(await labels()) === JSON.stringify(["Späť do menu"]) && await layoutOk(360));
await shot("7-pripravujeme");
check("F5 na dočasnej karte: znova karta (nič sa nepresunie)", await reloadAndContinue() && await evaluate(`!!document.querySelector('[data-chapter-upcoming]')`) && (await saved())?.currentSceneIndex === 1);
await click("Späť do menu", 1200);
const t2 = await tileInfo("II");
check("menu: kapitola II „Rozohraná“ (nie „Dokončená“), 180 bodov", t2?.state === "inProgress" && t2.text.includes("Rozohraná") && t2.text.includes("180 bodov") && !t2.text.includes("Dokončená"), JSON.stringify(t2));
check("menu „Pokračovať“: znova dočasná karta", await clickExpr(`[...document.querySelector('[data-chapter-tile="II"]').querySelectorAll('button')].find(b => b.textContent.trim() === 'Pokračovať')`, 1500) && await evaluate(`!!document.querySelector('[data-chapter-upcoming]')`));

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
check("320: odpoveď bez nápovedí – 200 bodov, História – rozloženie", (await saved())?.score === 200 && !!(await fountain()) && await layoutOk(320));
await shot("320-historia");

check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 300));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
