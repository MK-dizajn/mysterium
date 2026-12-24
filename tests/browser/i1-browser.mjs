// Prehliadač: I1 – video 3 (Strážca prináša truhlicu) vo finále, prehrávač Kino, záloha textom.
const [, , appUrl, outDir, label, savePath, variant = "3d"] = process.argv;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const { writeFileSync, readFileSync } = await import("node:fs");
for (let i = 0; i < 40; i++) { try { await (await fetch(`http://127.0.0.1:9333/json/version`)).json(); break; } catch { await sleep(250); } }
const target = await (await fetch(`http://127.0.0.1:9333/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener("open", r));
let id = 0; const pending = new Map(); const errors = []; const listeners = [];
ws.addEventListener("message", e => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text);
  if (m.method) listeners.forEach(l => l(m));
});
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async expr => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
const shot = async name => { const r = await send("Page.captureScreenshot", { format: "png" }); writeFileSync(`${outDir}/${label}-${name}.png`, Buffer.from(r.result.data, "base64")); };
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const W = 360, H = 740;
const SRC = "/videos/strazca-truhlica.mp4";
const V = `document.querySelector('[data-story-video] video')`;
const btn = t => `[...document.querySelectorAll('button')].find(b => b.textContent.trim() === ${JSON.stringify(t)} || b.getAttribute('aria-label') === ${JSON.stringify(t)})`;
async function tap(t, wait = 1500) {
  const c = await evaluate(`(() => { const b = ${btn(t)}; if (!b) return null; b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
  if (!c) return false;
  for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: c[0], y: c[1], button: "left", clickCount: 1 });
  await sleep(wait); return true;
}
const click = async (t, wait = 1500) => { const ok = await evaluate(`(() => { const b = ${btn(t)}; if (!b) return false; b.click(); return true; })()`); await sleep(wait); return ok; };
const has = t => evaluate(`!!${btn(t)}`);
const saved = () => evaluate(`JSON.parse(localStorage.getItem('mysterium-progress-v2') || '{}')`);
const bodyText = () => evaluate(`document.body.innerText.replace(/\\s+/g, ' ')`);
const waitFor = async (expr, ms = 10000) => { for (let i = 0; i < ms / 250; i++) { if (await evaluate(expr)) return true; await sleep(250); } return false; };
const isPlaying = () => waitFor(`(() => { const v = ${V}; return v && !v.paused && v.currentTime > 0.3; })()`);
const atChest = () => waitFor(`document.body.innerText.includes('Truhlica starého pátrača')`, 8000);

let block = false;
listeners.push(async m => {
  if (m.method !== "Fetch.requestPaused") return;
  const p = m.params;
  if (block) { await send("Fetch.fulfillRequest", { requestId: p.requestId, responseCode: 404, responseHeaders: [{ name: "Content-Type", value: "text/plain" }], body: "" }); return; }
  await send("Fetch.continueRequest", { requestId: p.requestId });
});

const base = JSON.parse(readFileSync(savePath, "utf8"));
async function load(patch, tapContinue = true) {
  await send("Page.navigate", { url: appUrl }); await sleep(2500);
  // nová návšteva (aj pamäť karty sa zmaže, od 24. 12. 2026) → úvod „Pokračovať v kapitole I“
  await evaluate(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(JSON.stringify({ ...base, ...patch }))}); true`);
  await send("Page.reload"); await sleep(3000);
  if (tapContinue) await tap("Pokračovať v kapitole I", 2500); else await click("Pokračovať v kapitole I", 2500);
}

await send("Page.enable"); await send("Runtime.enable");
await send("Fetch.enable", { patterns: [{ urlPattern: "*/videos/strazca-truhlica.mp4*", requestStage: "Request" }] });
await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: true });
if (variant === "reduced") await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });

// ===== video po ťuknutí
await load({ screen: "finaleGuardian" });
check("video 3 hneď na celú obrazovku a hrá so zvukom", await isPlaying() && (await evaluate(`${V}.getAttribute('src')`)) === SRC && !(await evaluate(`${V}.muted`)));
const box = await evaluate(`(() => { const d = document.querySelector('[data-story-video]'); const r = d.getBoundingClientRect(); return [r.width, r.height, d.getAttribute('role')]; })()`);
check("celá obrazovka, dialóg", box[0] === W && box[1] === H && box[2] === "dialog", JSON.stringify(box));
check("bez lišty hry (Inventár, Úlohy)", !(await evaluate(`[...document.querySelectorAll('button')].some(b => /Inventár|Úlohy/.test(b.textContent))`)));
check("plagát a titulky", (await evaluate(`${V}.getAttribute('poster')`)) === "/videos/strazca-truhlica.poster.jpg" && (await evaluate(`${V}.querySelector('track')?.getAttribute('src')`)) === "/videos/strazca-truhlica.sk.vtt");
check("nadpis „Strážca prichádza“ a popis pre čítačku", await evaluate(`(() => { const d = document.querySelector('[data-story-video]'); return document.getElementById(d.getAttribute('aria-labelledby'))?.textContent === 'Strážca prichádza' && (document.getElementById(d.getAttribute('aria-describedby'))?.textContent || '').startsWith('Z tmy pod bránou'); })()`));
check("„Preskočiť“ je k dispozícii, bez tlačidla hlasu", await has("Preskočiť") && !(await evaluate(`!!document.querySelector('[data-voice-src]')`)));
await evaluate(`${V}.currentTime = 8.5; true`);
check("titulky – Strážcove slová", await waitFor(`document.querySelector('[data-story-captions]')?.textContent.includes('Pátrač ju uzamkol')`, 6000));
await shot("1-video3");
check("„Preskočiť“ → hneď truhlica", await tap("Preskočiť", 1500) && await atChest() && (await saved()).screen === "finaleChest");
// koniec videa
await load({ screen: "finaleGuardian" });
await isPlaying();
await evaluate(`(() => { const v = ${V}; v.currentTime = Math.max(0, v.duration - 0.4); return true; })()`);
check("koniec videa → hneď truhlica", await atChest() && (await saved()).screen === "finaleChest");
// F5 počas videa
await load({ screen: "finaleGuardian" });
await isPlaying();
// F5 (od 24. 12. 2026) vráti rovno na video Strážcu, bez úvodu a bez ťuknutia
await send("Page.reload"); await sleep(3000);
await waitFor(`!!${V}`); await sleep(1500);
check("F5 počas videa: rovno video od začiatku, bez úvodu", !(await bodyText()).includes("Mám kód") && (await evaluate(`${V}?.currentTime`)) < 1);
check("F5 počas videa: video znova, zablokované → zlatá pečať „Prehrať“", (await evaluate(`${V}?.paused`)) === true && await evaluate(`!!document.querySelector('[data-story-play-seal]')`) && (await saved()).screen === "finaleGuardian");
check("F5: ťuknutie na „Prehrať“ spustí video", await tap("Prehrať video", 800) && await isPlaying());
// staré uloženie: dohraná hra bez finále → presun do finále → video
// (staré uloženie ešte nemá žiadne príznaky finále)
await load({ screen: "finish", flags: Object.fromEntries(Object.entries(base.flags).filter(([k]) => !k.startsWith("finale-"))) });
check("staré uloženie (dohraté pred finále): video 3", await waitFor(`${V}?.getAttribute('src') === '${SRC}'`) && (await saved()).screen === "finaleGuardian");
// chýbajúci súbor
block = true;
await load({ screen: "finaleGuardian" });
check("bez súboru: dnešný text a „Otvoriť truhlicu“", await waitFor(`document.body.innerText.includes('Z tmy pod bránou sa ozvú kroky')`) && await has("Otvoriť truhlicu") && !(await evaluate(`!!document.querySelector('[data-story-video]')`)));
check("bez súboru: lišta hry je späť", await evaluate(`[...document.querySelectorAll('button')].some(b => /Inventár/.test(b.textContent))`));
await shot("2-bez-videa");
check("bez súboru: „Otvoriť truhlicu“ → truhlica", await tap("Otvoriť truhlicu", 1500) && await atChest());
block = false;

check("bez posúvania do strany", await evaluate(`document.documentElement.scrollWidth <= ${W}`));
check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 300));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
