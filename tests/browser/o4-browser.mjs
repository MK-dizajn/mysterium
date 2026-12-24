// Prehliadač: krok T1 – vzhľad tela truhlice, plná a ľahká verzia, strop pamäte, ladiaci text.
const [, , appUrl, outDir, label, savePath, variant = "3d"] = process.argv;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const { writeFileSync, readFileSync } = await import("node:fs");
for (let i = 0; i < 40; i++) { try { await (await fetch(`http://127.0.0.1:9333/json/version`)).json(); break; } catch { await sleep(250); } }
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const reduced = variant === "reduced";
const base = readFileSync(savePath, "utf8");
const LIMITS = { mb: 16, tris: 60000, calls: 150 };

// Každý scenár v novej karte (vlastné nastavenie zariadenia).
async function scenario(name, { query = "", memory = 8, cores = 8, throttle = 1 }, body) {
  const target = await (await fetch(`http://127.0.0.1:9333/json/new?about:blank`, { method: "PUT" })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener("open", r));
  let id = 0; const pending = new Map(); const errors = [];
  ws.addEventListener("message", e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text);
    if (m.method === "Fetch.requestPaused") send("Fetch.fulfillRequest", { requestId: m.params.requestId, responseCode: 404, responseHeaders: [{ name: "Content-Type", value: "text/plain" }], body: "" });
  });
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const evaluate = async expr => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
  const shot = async n => { const r = await send("Page.captureScreenshot", { format: "png" }); writeFileSync(`${outDir}/${label}-${n}.png`, Buffer.from(r.result.data, "base64")); };
  await send("Page.enable"); await send("Runtime.enable");
  await send("Fetch.enable", { patterns: [{ urlPattern: "*/videos/strazca-truhlica.mp4*", requestStage: "Request" }] });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `Object.defineProperty(navigator, 'deviceMemory', { get: () => ${memory} }); Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => ${cores} });` });
  await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 900, deviceScaleFactor: 2, mobile: true });
  if (reduced) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await send("Page.navigate", { url: appUrl + query }); await sleep(2500);
  await evaluate(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(base)}); true`);
  if (throttle > 1) await send("Emulation.setCPUThrottlingRate", { rate: throttle });
  await send("Page.reload"); await sleep(3500 * Math.min(throttle, 2));
  await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('Pokračovať'))?.click(); true`); await sleep(1500 * Math.min(throttle, 2));
  await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Otvoriť truhlicu')?.click(); true`); await sleep(5000 * Math.min(throttle, 2));
  await evaluate(`document.querySelector('canvas')?.scrollIntoView({ block: 'center' }); true`); await sleep(800);
  const stats = () => evaluate(`(() => { const r = document.querySelector('[data-chest-quality]'); return r ? { quality: r.dataset.chestQuality, reason: r.dataset.chestQualityReason, env: r.dataset.chestEnv, calls: +r.dataset.chestCalls, tris: +r.dataset.chestTriangles, mb: +r.dataset.chestTextureMb, textures: +r.dataset.chestTextures } : null; })()`);
  console.log(`--- ${name}`);
  await body({ evaluate, send, shot, stats });
  check(`${name}: bez chýb v prehliadači`, errors.length === 0, errors.join(" | ").slice(0, 300));
  await send("Emulation.setCPUThrottlingRate", { rate: 1 });
  ws.close();
  await fetch(`http://127.0.0.1:9333/json/close/${target.id}`).catch(() => {});
}
const withinLimits = s => s && s.calls > 0 && s.calls <= LIMITS.calls && s.tris > 0 && s.tris <= LIMITS.tris && s.mb > 0 && s.mb <= LIMITS.mb;
const debugText = evaluate => evaluate(`document.querySelector('[data-chest-debug]')?.textContent ?? null`);

// 1) Plná verzia (vynútená, aby ju testovací prehliadač bez grafickej karty nezmenil meraním).
await scenario("plná", { query: "?truhlica=plna&ladenie=1" }, async ({ evaluate, send, shot, stats }) => {
  const s = await stats();
  check("plná: truhlica hlási plnú verziu s odleskami okolia", s?.quality === "full" && s.env === "1", JSON.stringify(s));
  check(`plná: v strope (≤ ${LIMITS.mb} MB, ≤ ${LIMITS.tris} trojuholníkov, ≤ ${LIMITS.calls} kreslení)`, withinLimits(s), JSON.stringify(s));
  check("plná: ostrosť až 1,5× (plátno na displeji 2×)", await evaluate(`(() => { const c = document.querySelector('canvas'); return c.width / c.clientWidth >= 1.45; })()`));
  const t = await debugText(evaluate);
  check("ladiaci text: „Truhlica: plná verzia“", t?.includes("Truhlica: plná verzia"), t);
  await shot("1-plna");
  // otočenie truhlice (ťahanie) – ostane v strope
  const box = await evaluate(`(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
  // Skutočné ťahanie cez prehliadač (truhlica si ukazovateľ zachytí až po posune; umelý PointerEvent to nedovolí).
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: box[0], y: box[1], button: "left", clickCount: 1 });
  for (let i = 1; i <= 8; i++) await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: box[0] + i * 14, y: box[1], button: "left", buttons: 1 });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: box[0] + 112, y: box[1], button: "left", clickCount: 1 });
  await sleep(1500); await shot("2-plna-otocena");
  check("plná: po otočení stále v strope", withinLimits(await stats()), JSON.stringify(await stats()));
});

// 2) Slabý telefón (4 GB, 4 jadrá): ľahká verzia bez merania.
await scenario("slabý telefón", { query: "?ladenie=1", memory: 4, cores: 4 }, async ({ evaluate, shot, stats }) => {
  const s = await stats();
  check("slabý telefón: ľahká verzia (podľa výbavy)", s?.quality === "light" && s.reason === "vybava" && s.env === "0", JSON.stringify(s));
  check("ľahká: v strope", withinLimits(s), JSON.stringify(s));
  check("ľahká: ostrosť 1× (plátno ako na obrazovke)", await evaluate(`(() => { const c = document.querySelector('canvas'); return Math.abs(c.width / c.clientWidth - 1) < 0.05; })()`));
  const t = await debugText(evaluate);
  check("ladiaci text: „Truhlica: ľahká verzia“", t?.includes("Truhlica: ľahká verzia"), t);
  await shot("3-lahka");
});

// 3) Bez ?ladenie: bez ladiaceho textu, údaje pre test ostanú.
await scenario("bez ladenia", { query: "?truhlica=plna" }, async ({ evaluate, stats }) => {
  check("bez ?ladenie=1 nie je ladiaci text", (await debugText(evaluate)) === null);
  check("údaje pre testy sú aj bez ladenia", (await stats())?.quality === "full");
});

// 4) Výbava dobrá, ale pomalé snímky (procesor 6× spomalený): meranie prepne na ľahkú.
if (!reduced) {
  await scenario("pomalé snímky", { query: "?ladenie=1", throttle: 6 }, async ({ stats }) => {
    const s = await stats();
    check("meranie snímok: pomalý telefón prepne na ľahkú verziu", s?.quality === "light" && s.reason === "meranie", JSON.stringify(s));
  });
}

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
