// Prehliadač (dev server): obrazovka konca aktu III so zloženým kľúčom.
const [, , appUrl, outDir, label, savePath, reduced] = process.argv;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const { writeFileSync, readFileSync } = await import("node:fs");
for (let i = 0; i < 40; i++) { try { await (await fetch(`http://127.0.0.1:9333/json/version`)).json(); break; } catch { await sleep(250); } }
const target = await (await fetch(`http://127.0.0.1:9333/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener("open", r));
let id = 0; const pending = new Map();
ws.addEventListener("message", e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } if (m.method === "Runtime.exceptionThrown") console.log("CHYBA V PREHLIADACI:", m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text); });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async expr => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
const shot = async name => { const r = await send("Page.captureScreenshot", { format: "png" }); writeFileSync(`${outDir}/${label}-${name}.png`, Buffer.from(r.result.data, "base64")); };
const clickText = text => evaluate(`(() => { const b = [...document.querySelectorAll('button')].find(b => b.textContent.trim().includes(${JSON.stringify(text)})); if (!b) return false; b.click(); return true; })()`);
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };

await send("Page.enable"); await send("Runtime.enable");
// Od videa 3 (Strážca prináša truhlicu): video tu „chýba“ (404), k truhlici sa ide cez textovú náhradu a „Otvoriť truhlicu“.
ws.addEventListener("message", async e => { const m = JSON.parse(e.data); if (m.method !== "Fetch.requestPaused") return; await send("Fetch.fulfillRequest", { requestId: m.params.requestId, responseCode: 404, responseHeaders: [{ name: "Content-Type", value: "text/plain" }], body: "" }); });
await send("Fetch.enable", { patterns: [{ urlPattern: "*/videos/strazca-truhlica.mp4*", requestStage: "Request" }] });
await send("Emulation.setDeviceMetricsOverride", { width: 420, height: 1400, deviceScaleFactor: 1, mobile: false });
if (reduced === "reduced") await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
await send("Page.navigate", { url: appUrl }); await sleep(3000);
await evaluate(`sessionStorage.clear(); localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(readFileSync(savePath, "utf8"))}); true`);
await send("Page.reload"); await sleep(3000);
// od F1 (27. 10. 2026) má úvodná obrazovka „Pokračovať“, od 24. 12. 2026 „Pokračovať v kapitole I“
await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Pokračovať v kapitole I')?.click()`); await sleep(1500);
const text = () => evaluate(`document.body.innerText`);
check("obrazovka konca aktu III", (await text()).includes("Akt III"), "");
check("zložený kľúč je na obrazovke (3 časti brady)", await evaluate(`document.querySelectorAll('[data-key-piece]').length === 3`));
const animated = await evaluate(`!!document.querySelector('.key-assembly-animated')`);
const pieceAnim = await evaluate(`getComputedStyle(document.querySelector('[data-key-piece="1"]')).animationName`);
if (reduced === "reduced") check("vypnuté animácie: kľúč je hneď celý (bez animácie)", !animated && pieceAnim === "none", `${animated} | ${pieceAnim}`);
else check("animácia zloženia kľúča beží", animated && pieceAnim === "key-piece-from-left", `${animated} | ${pieceAnim}`);
await shot("1-hned");
await sleep(2500);
await shot("2-po-animacii");
const t = await text();
check("text konca aktu a karta tretieho útržku", t.includes("Tri zuby do seba zapadli bez jedinej škáry") && t.includes("Strážca vie, ktorý.") && t.toLowerCase().includes("tretí útržok fotografie"));
check("nové texty z dát: nadpis „Kľúč je kompletný“ a popis útržku", t.toLowerCase().includes("kľúč je kompletný") && t.includes("ktorý sa objavil v okamihu, keď sa kľúč spojil."));
check("bez riadku „Nasleduje“ (posledný akt)", !(await text()).toLowerCase().includes("nasleduje"));
// Od B4a nasleduje po akte III Strážca (potom truhlica, fotografia, zadanie miesta a záver – celé poradie overuje Node test B7).
await clickText("Prijať útržok"); await sleep(1200); // nápis od D5
const after = await text();
check("po prijatí: Strážca prichádza (nie hneď záverečná obrazovka)", after.toLowerCase().includes("strážca prichádza") && !after.toLowerCase().includes("kapitola dokončená"));
check("Strážca bez videa: iba „Otvoriť truhlicu“ (od D5 bez „Preskočiť“)", await evaluate(`(() => { const t = [...document.querySelectorAll('button')].map(b => b.textContent.trim()); return t.includes('Otvoriť truhlicu') && !t.includes('Preskočiť'); })()`));
check("uložená hra: obrazovka Strážcu", (await evaluate(`JSON.parse(localStorage.getItem("mysterium-progress-v2")).screen`)) === "finaleGuardian");
await shot("3-strazca");
const inv = await evaluate(`JSON.parse(localStorage.getItem("mysterium-progress-v2")).inventory.map(i => i.id)`);
check("uložená hra: tretí útržok práve raz, bez útržku mapy", inv.filter(i => i === "torn-photo-fragment-act-3").length === 1 && !inv.includes("chapter-two-map-fragment"), inv.filter(i => i.startsWith("torn")).join(","));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
