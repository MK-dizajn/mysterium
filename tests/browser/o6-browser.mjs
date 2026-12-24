// Prehliadač: krok T3 – znak hry na veku, rytiny, zamatové vnútro; strop pri zatvorenej aj otvorenej truhlici.
const [, , appUrl, outDir, label, savePath, variant = "3d"] = process.argv;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const { writeFileSync, readFileSync } = await import("node:fs");
for (let i = 0; i < 40; i++) { try { await (await fetch(`http://127.0.0.1:9333/json/version`)).json(); break; } catch { await sleep(250); } }
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const reduced = variant === "reduced";
const base = JSON.parse(readFileSync(savePath, "utf8"));
const LIMITS = { mb: 16, tris: 60000, calls: 150 };
const withinLimits = s => s && s.calls > 0 && s.calls <= LIMITS.calls && s.tris > 0 && s.tris <= LIMITS.tris && s.mb > 0 && s.mb <= LIMITS.mb;
const chestFragment = { id: "torn-photo-fragment-chest", title: "Štvrtý útržok fotografie", icon: "🖼️", description: "Posledný útržok.", actId: "act-3" };
const OPEN_FLAGS = { "finale-lock-open-act-1": true, "finale-lock-open-act-2": true, "finale-lock-open-act-3": true, "finale-key-inserted": true, "finale-chest-opened": true };

async function scenario(name, { query, opened }, body) {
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
  await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 900, deviceScaleFactor: 2, mobile: true });
  if (reduced) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  const save = opened
    ? { ...base, screen: "finaleChest", flags: { ...base.flags, ...OPEN_FLAGS }, inventory: [...base.inventory.filter(i => i.id !== chestFragment.id), chestFragment] }
    : base;
  await send("Page.navigate", { url: appUrl + query }); await sleep(2500);
  await evaluate(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(JSON.stringify(save))}); true`);
  await send("Page.reload"); await sleep(3500);
  await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('Pokračovať'))?.click(); true`); await sleep(1500);
  await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Otvoriť truhlicu')?.click(); true`); await sleep(5000);
  await evaluate(`document.querySelector('canvas')?.scrollIntoView({ block: 'center' }); true`); await sleep(1000);
  const stats = () => evaluate(`(() => { const r = document.querySelector('[data-chest-quality]'); return r ? { quality: r.dataset.chestQuality, calls: +r.dataset.chestCalls, tris: +r.dataset.chestTriangles, mb: +r.dataset.chestTextureMb } : null; })()`);
  console.log(`--- ${name}`);
  await body({ evaluate, send, shot, stats });
  check(`${name}: bez chýb v prehliadači`, errors.length === 0, errors.join(" | ").slice(0, 300));
  ws.close();
  await fetch(`http://127.0.0.1:9333/json/close/${target.id}`).catch(() => {});
}

async function tiltToTop(evaluate, send) {
  const box = await evaluate(`(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.3]; })()`);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: box[0], y: box[1], button: "left", clickCount: 1 });
  for (let i = 1; i <= 10; i++) { await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: box[0], y: box[1] + i * 20, button: "left", buttons: 1 }); await sleep(30); }
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: box[0], y: box[1] + 200, button: "left", clickCount: 1 });
  await sleep(1500);
}

for (const [quality, query] of [["plná", "?truhlica=plna"], ["ľahká", "?truhlica=lahka"]]) {
  await scenario(`${quality}, zatvorená`, { query, opened: false }, async ({ evaluate, send, shot, stats }) => {
    const s = await stats();
    check(`${quality} zatvorená: v strope (≤ 16 MB, ≤ 60 000, ≤ 150)`, withinLimits(s), JSON.stringify(s));
    await shot(`1-${quality === "plná" ? "plna" : "lahka"}-zatvorena`);
    await tiltToTop(evaluate, send);
    check(`${quality} naklonená (vrch veka so znakom): v strope`, withinLimits(await stats()), JSON.stringify(await stats()));
    await shot(`2-${quality === "plná" ? "plna" : "lahka"}-vrch-veka`);
  });
  await scenario(`${quality}, otvorená`, { query, opened: true }, async ({ evaluate, shot, stats }) => {
    check(`${quality} otvorená: obrazovka otvorenej truhlice`, await evaluate(`document.body.innerText.includes('Truhlica je otvorená')`));
    const s = await stats();
    check(`${quality} otvorená (zamat, svetlo, útržok): v strope`, withinLimits(s), JSON.stringify(s));
    await shot(`3-${quality === "plná" ? "plna" : "lahka"}-otvorena`);
  });
}

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
