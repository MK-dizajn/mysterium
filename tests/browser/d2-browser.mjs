// Prehliadač: D2 – hlavička na jeden riadok, lišta s odpoveďou, 44 px plochy, kontrast. Šírky 320, 360, 390, 768.
const [, , appUrl, outDir, label, savePath, copyDir] = process.argv;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const { writeFileSync, readFileSync } = await import("node:fs");
for (let i = 0; i < 40; i++) { try { await (await fetch(`http://127.0.0.1:9333/json/version`)).json(); break; } catch { await sleep(250); } }
const target = await (await fetch(`http://127.0.0.1:9333/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener("open", r));
let id = 0; const pending = new Map(); const errors = [];
ws.addEventListener("message", e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text); });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async expr => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
const shot = async (name, full = false) => {
  let params = { format: "png" };
  if (full) { const lm = await send("Page.getLayoutMetrics"); params = { ...params, captureBeyondViewport: true, clip: { x: 0, y: 0, width: lm.result.cssContentSize.width, height: Math.min(lm.result.cssContentSize.height, 5000), scale: 1 } }; }
  const r = await send("Page.captureScreenshot", params); writeFileSync(`${outDir}/${label}-${name}.png`, Buffer.from(r.result.data, "base64"));
};
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const base = JSON.parse(readFileSync(savePath, "utf8"));
const { mysteriumGame: game } = await import(new URL("./data/mysterium-game.ts", `file:///${copyDir.replace(/\\/g, "/")}/`).href);
const scene2 = game.chapters[0].scenes[1];

// kontrast textu (farby aj v oklch – prevod cez plátno), pozadie zložené z nadradených prvkov
const CONTRAST = `(el) => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
  const parse = c => { if (!c || c === 'transparent') return null; cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const [r, g, b, a] = cx.getImageData(0, 0, 1, 1).data; return { r, g, b, a: a / 255 }; };
  const blend = (t, b) => ({ r: t.r * t.a + b.r * (1 - t.a), g: t.g * t.a + b.g * (1 - t.a), b: t.b * t.a + b.b * (1 - t.a), a: 1 });
  const lum = ({ r, g, b }) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const layers = []; for (let n = el; n; n = n.parentElement) { const c = parse(getComputedStyle(n).backgroundColor); if (c && c.a > 0) layers.push(c); }
  let bg = { r: 3, g: 5, b: 10, a: 1 }; for (const l of layers.reverse()) bg = blend(l, bg);
  const fg = blend(parse(getComputedStyle(el).color), bg); const L1 = lum(fg), L2 = lum(bg);
  return Math.round((Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05) * 100) / 100;
}`;
const contrastOf = expr => evaluate(`(${CONTRAST})(${expr})`);
const byText = t => `[...document.querySelectorAll('p, span, h2, h3')].find(p => p.textContent.trim().startsWith(${JSON.stringify(t)}))`;

async function load(patch, w, h) {
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 640 });
  await send("Page.navigate", { url: appUrl }); await sleep(2500);
  // nová návšteva (aj pamäť karty sa zmaže) → úvod „Pokračovať v kapitole I“
  await evaluate(`localStorage.clear(); sessionStorage.clear(); ${patch ? `localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(JSON.stringify({ ...base, ...patch }))});` : ""} true`);
  await send("Page.reload"); await sleep(3000);
  if (patch) { await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Pokračovať v kapitole I')?.click()`); await sleep(2500); }
}
const typeAnswer = async v => {
  await evaluate(`(() => { const i = document.querySelector('main input'); i.focus(); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, ${JSON.stringify(v)}); i.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
  await sleep(200);
  await evaluate(`(() => { const b = [...document.querySelectorAll('main button')].find(b => /^Overiť/.test(b.textContent.trim())); b?.click(); return !!b; })()`);
  await sleep(500);
};
const inView = expr => evaluate(`(() => { const el = ${expr}; if (!el) return null; const r = el.getBoundingClientRect(); const head = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0; return { top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight, head: Math.round(head), visible: r.top >= head - 1 && r.bottom <= innerHeight + 1 }; })()`);

await send("Page.enable"); await send("Runtime.enable");
// Video Strážcu (B) nahrádza písaný rozhovor; tu „chýba“ (404), aby sa ukázal písaný rozhovor.
ws.addEventListener("message", async e => { const m = JSON.parse(e.data); if (m.method !== "Fetch.requestPaused") return; await send("Fetch.fulfillRequest", { requestId: m.params.requestId, responseCode: 404, responseHeaders: [{ name: "Content-Type", value: "text/plain" }], body: "" }); });
await send("Fetch.enable", { patterns: [{ urlPattern: "*/videos/strazca-michalska-brana.mp4*", requestStage: "Request" }] });
for (const [w, h] of [[320, 568], [360, 740], [390, 844], [768, 1024]]) {
  console.log(`\n--- ${w} × ${h}`);
  await load({ screen: "puzzle", currentSceneIndex: 1, currentActId: "act-1" }, w, h);
  const head = await evaluate(`(() => {
    const hd = document.querySelector('header'); if (!hd) return null; const r = hd.getBoundingClientRect();
    const ctrls = [...hd.querySelectorAll('button')].map(b => { const q = b.getBoundingClientRect(); return { w: Math.round(q.width), h: Math.round(q.height), t: (b.getAttribute('aria-label') || b.textContent).trim().replace(/\\s+/g, ' ').slice(0, 40), top: Math.round(q.top) }; });
    const labels = [...hd.querySelectorAll('button span')].filter(s => s.checkVisibility() && /[a-zA-Zá-ž]{3}/.test(s.textContent)).map(s => parseFloat(getComputedStyle(s).fontSize));
    return { h: Math.round(r.height), ctrls, rows: new Set(ctrls.map(c => c.top)).size, labels, text: hd.innerText.replace(/\\s+/g, ' '), name: hd.getAttribute('aria-label') ?? '' };
  })()`);
  check(`${w}: hlavička najviac 60 px`, head && head.h <= 60, String(head?.h));
  check(`${w}: hlavička v jednom riadku (všetky tlačidlá v jednej výške)`, head && head.rows === 1, JSON.stringify(head?.ctrls.map(c => c.top)));
  check(`${w}: všetky tlačidlá v hlavičke aspoň 44 × 44 px`, head && head.ctrls.length >= 4 && head.ctrls.every(c => c.w >= 44 && c.h >= 44), JSON.stringify(head?.ctrls.map(c => [c.w, c.h])));
  check(`${w}: nápisy pod ikonami aspoň 12 px`, head && head.labels.length >= 3 && head.labels.every(s => s >= 12), JSON.stringify(head?.labels));
  check(`${w}: odznaky – počet predmetov 14, artefakty 10, úlohy splnené (✓)`, head && /14/.test(head.text) && /10/.test(head.text) && head.text.includes("✓"), head?.text);
  check(`${w}: čítačka – názov hlavičky „Denník pátrača“, celé stavy v popisoch`, head && head.name === "Denník pátrača" && head.ctrls.some(c => /Inventár.*14 predmetov/.test(c.t)) && head.ctrls.some(c => /Artefakty.*10 z 10/.test(c.t)) && head.ctrls.some(c => /Úlohy.*splnené/i.test(c.t)), JSON.stringify(head?.ctrls.map(c => c.t)));
  check(`${w}: „Denník pátrača“ nie je vidieť`, head && !head.text.toUpperCase().includes("DENNÍK PÁTRAČA"));
  check(`${w}: bez vodorovného posúvania`, await evaluate(`document.documentElement.scrollWidth <= ${w}`));
  const field = await inView(`document.querySelector('main input')`);
  const btn = await inView(`[...document.querySelectorAll('main button')].find(b => /^Overiť/.test(b.textContent.trim()))`);
  check(`${w}: pole na odpoveď viditeľné hneď po načítaní`, field?.visible, JSON.stringify(field));
  check(`${w}: „Overiť“ viditeľné hneď po načítaní`, btn?.visible, JSON.stringify(btn));
  await shot(`${w}-uloha-zaciatok`);
  await typeAnswer("zle");
  const err = await inView(byText("Táto odpoveď zatiaľ nesedí")); // od D4
  check(`${w}: hlásenie o zlej odpovedi viditeľné (v lište nad poľom)`, err?.visible, JSON.stringify(err));
  await shot(`${w}-uloha-zla`);
  if (w === 360) {
    // lišta na konci obsahu leží pod kartou poznámok
    await evaluate(`window.scrollTo(0, document.documentElement.scrollHeight); true`); await sleep(400);
    const order = await evaluate(`(() => { const f = document.querySelector('main input').getBoundingClientRect(); const notes = ${byText("Pátračove poznámky")}?.closest('section')?.getBoundingClientRect(); return { field: Math.round(f.top), notesBottom: Math.round(notes?.bottom ?? -1) }; })()`);
    check("360: na konci stránky leží lišta pod kartou poznámok (nič nezakrýva)", order.field > order.notesBottom, JSON.stringify(order));
    await shot("360-uloha-cela", true);
    // kontrast
    for (const [name, expr] of [["nadpis karty „Pátračove poznámky“", byText("Pátračove poznámky")], ["„Zatiaľ si neprečítal žiadnu poznámku.“", byText("Zatiaľ si neprečítal")], ["„Poznámka stojí 5 bodov, odpoveď 10 bodov.“ (od 21. 11. 2026)", byText("Poznámka stojí")]]) {
      const c = await contrastOf(expr);
      check(`kontrast ${name} aspoň 4,5 : 1 (cieľ 7)`, c >= 4.5, `${c} : 1`);
    }
    await evaluate(`(() => { const i = document.querySelector('main input'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, ''); i.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
    await evaluate(`window.scrollTo(0, 0); true`); await sleep(300);
    await typeAnswer(scene2.puzzle.acceptedAnswers[0]);
    const ok = await inView(byText("Odpoveď potvrdená. Pátračov záznam")); // od D4
    check("360: hlásenie o správnej odpovedi viditeľné (v lište)", ok?.visible, JSON.stringify(ok));
    await sleep(1500);
    check("360: správna odpoveď vedie na históriu scény", await evaluate(`document.body.innerText.toLowerCase().includes('pátračov zápis')`),(await evaluate(`document.querySelector('main')?.innerText ?? ''`)).replace(/\s+/g, " ").slice(0, 160));
  }
}

// úvodná obrazovka – kontrast
await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 1, mobile: true });
await send("Page.navigate", { url: appUrl }); await sleep(2500); await evaluate(`localStorage.clear(); true`); await send("Page.reload"); await sleep(3000);
for (const [name, t] of [["úvodná obrazovka – druhá veta", "Nájsť miesto má byť"], ["úvodná obrazovka – štítok ukážky", "Ukážková verzia"]]) {
  const c = await contrastOf(byText(t));
  check(`kontrast ${name} aspoň 4,5 : 1`, c >= 4.5, `${c} : 1`);
}
// rozhovor – „Späť k pátraniu“
// od K2: nová hra cez „Kapitoly“ → „Začať kapitolu“ (kapitola I odomknutá)
await evaluate(`localStorage.setItem("mysterium-unlocks-v1", ${JSON.stringify(JSON.stringify({ version: 1, chapters: { "bratislava-chapter-1": { unlockedAt: "2026-10-28T10:00:00Z", via: "code" } } }))}); true`); await send("Page.reload"); await sleep(3000);
await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Kapitoly')?.click(); true`); await sleep(1500);
await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Začať kapitolu')?.click(); true`); await sleep(2000);
// od E2: najprv úvodné video A
await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Preskočiť')?.click(); true`); await sleep(1500);
await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Spustiť kapitolu')?.click(); true`); await sleep(2000);
await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Som pri bráne')?.click(); true`); await sleep(2000);
await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Osloviť Strážcu')?.click(); true`); await sleep(1500);
const back = await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Späť k pátraniu'); if (!b) return null; const r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; })()`);
check("rozhovor: „Späť k pátraniu“ aspoň 44 × 44 px", back && back[0] >= 44 && back[1] >= 44, JSON.stringify(back));
await shot("360-rozhovor");
// Úlohy – „← Späť k pátraniu“
await load({ screen: "quests" }, 360, 740);
const qback = await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find(b => b.textContent.includes('Späť k pátraniu')); if (!b) return null; const r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; })()`);
check("Úlohy: „← Späť k pátraniu“ aspoň 44 × 44 px", qback && qback[0] >= 44 && qback[1] >= 44, JSON.stringify(qback));
// hlavička na ďalších obrazovkách (truhlica, inventár)
await load({ screen: "finaleGuardian" }, 360, 740); await shot("360-strazca");
check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 200));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
