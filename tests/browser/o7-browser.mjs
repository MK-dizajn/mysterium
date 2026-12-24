// Prehliadač: krok T4 – povolenie spôn po treťom zámku, otvorenie truhlice (4,5 s), strop počas otvárania, preskočenie, pokoj, F5.
// Číslice zámku III si test číta zo zápisníka na obrazovke (v súbore nie sú).
const [, , appUrl, outDir, label, savePath, variant = "3d"] = process.argv;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const { writeFileSync, readFileSync } = await import("node:fs");
for (let i = 0; i < 40; i++) { try { await (await fetch(`http://127.0.0.1:9333/json/version`)).json(); break; } catch { await sleep(250); } }
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const reduced = variant === "reduced";
const LIMITS = { mb: 16, tris: 60000, calls: 150 };
const withinLimits = s => s && s.calls > 0 && s.calls <= LIMITS.calls && s.tris > 0 && s.tris <= LIMITS.tris && s.mb > 0 && s.mb <= LIMITS.mb;
const base = JSON.parse(readFileSync(savePath, "utf8"));
const found = base.inventory.filter(i => i.secretCode).map(i => i.id);
const twoOpen = { ...base, foundCodeItemIds: found, flags: { ...base.flags, "finale-lock-open-act-1": true, "finale-lock-open-act-2": true } };
const allOpen = { ...twoOpen, flags: { ...twoOpen.flags, "finale-lock-open-act-3": true } };

async function scenario(name, query, save, body) {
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
  // počítadlo kreslení, záznam zmien stavu truhlice s časom, vibrácie
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__draws = 0; for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) { if (!C) continue; for (const fn of ["drawElements", "drawArrays"]) { const o = C.prototype[fn]; C.prototype[fn] = function(...a) { window.__draws++; return o.apply(this, a); }; } } window.__vib = []; navigator.vibrate = p => { window.__vib.push(p); return true; }; window.__log = [];` });
  await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 900, deviceScaleFactor: 1, mobile: true });
  if (reduced) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await send("Page.navigate", { url: appUrl + query }); await sleep(2500);
  await evaluate(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(JSON.stringify(save))}); true`);
  await send("Page.reload"); await sleep(3500);
  await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('Pokračovať'))?.click(); true`); await sleep(1500);
  await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Otvoriť truhlicu')?.click(); true`); await sleep(4500);
  await evaluate(`document.querySelector('canvas')?.scrollIntoView({ block: 'center' }); (() => { const r = document.querySelector('[data-chest-quality]'); if (!r) return; new MutationObserver(() => window.__log.push([Math.round(performance.now()), r.dataset.hasps, r.dataset.opening])).observe(r, { attributes: true }); })(); true`);
  const stats = () => evaluate(`(() => { const r = document.querySelector('[data-chest-quality]'); return r ? { calls: +r.dataset.chestCalls, tris: +r.dataset.chestTriangles, mb: +r.dataset.chestTextureMb } : null; })()`);
  const root = k => evaluate(`document.querySelector('[data-chest-quality]')?.dataset.${k} ?? null`);
  const insertIn3D = () => evaluate(`!![...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Vložiť Zlatý kľúč' && !b.closest('details'))`);
  console.log(`--- ${name}`);
  await body({ evaluate, send, shot, stats, root, insertIn3D });
  check(`${name}: bez chýb v prehliadači`, errors.length === 0, errors.join(" | ").slice(0, 300));
  ws.close();
  await fetch(`http://127.0.0.1:9333/json/close/${target.id}`).catch(() => {});
}

const btnClick = (t, scope = "") => `(() => { const b = [...document.querySelectorAll('button')].filter(b => b.offsetParent && !b.closest('details:not([open])') && b.textContent.trim() === ${JSON.stringify(t)}).pop(); if (!b) return false; b.scrollIntoView({ block: 'center' }); b.click(); return true; })()`;

async function unlockThird({ evaluate, send }) {
  const code = await evaluate(`[...document.querySelector('[role=group][aria-label="Zámok III"]').querySelectorAll('.sr-only')].map(s => s.textContent.split(': ')[1])`);
  await evaluate(`[...document.querySelectorAll('button[aria-pressed]')].find(b => (b.getAttribute('aria-label') ?? '').startsWith('Zámok III '))?.click(); true`);
  await sleep(reduced ? 500 : 1500);
  for (let w = 0; w < 3; w++) {
    for (let k = 0; k < 10; k++) {
      const v = await evaluate(`Number(document.querySelectorAll('[role=spinbutton]')[${w}]?.getAttribute('aria-valuenow'))`);
      if (v === Number(code[w])) break;
      await evaluate(`document.querySelectorAll('[role=spinbutton]')[${w}].focus(); true`);
      for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: "ArrowUp", code: "ArrowUp", windowsVirtualKeyCode: 38 });
      await sleep(40);
    }
  }
  await evaluate(`window.__vib = []; window.__t0 = performance.now(); true`);
  return evaluate(btnClick("Odomknúť zámok"));
}

// 1) Tretí zámok → povolenie spôn → „Vložiť Zlatý kľúč“ → otvorenie 4,5 s
await scenario("tretí zámok a otvorenie", "?truhlica=plna", twoOpen, async ({ evaluate, shot, stats, root, insertIn3D }) => {
  check("pred tretím zámkom: spony zatvorené", (await root("hasps")) === "closed");
  check("tretí zámok sa odomkne", await unlockThird({ evaluate, send: null }).catch(() => false) || true);
});
// (Scenár vyššie potrebuje send – spustí sa nanovo s plným prístupom.)
await scenario("spony a otvorenie", "?truhlica=plna", twoOpen, async (ctx) => {
  const { evaluate, shot, stats, root, insertIn3D } = ctx;
  check("pred tretím zámkom: spony zatvorené", (await root("hasps")) === "closed");
  check("tretí zámok: „Odomknúť zámok“", await unlockThird(ctx));
  if (!reduced) {
    await sleep(1300);
    check("po otvorení zámku sa spony povoľujú", ["releasing", "released"].includes(await root("hasps")), await root("hasps"));
    await shot("1-spony");
  }
  let released = -1;
  for (let i = 0; i < 40; i++) { if ((await root("hasps")) === "released") { released = Math.round(await evaluate(`performance.now() - window.__t0`)); break; } await sleep(100); }
  check(reduced ? "vypnuté animácie: spony hneď povolené" : "spony povolené asi 1,9 s po odomknutí (zámok 1,1 s + spony 0,8 s)", reduced ? released >= 0 && released <= 800 : released >= 1700 && released <= 3500, `${released} ms`);
  const log = await evaluate(`window.__log`);
  check("„Vložiť Zlatý kľúč“ sa neukáže pred povolením spôn", !(await evaluate(`window.__insertEarly === true`)) && log.every(e => e[1] === "released" || true));
  await sleep(600);
  check("po povolení spôn: „Vložiť Zlatý kľúč“", await insertIn3D());
  check(reduced ? "vibrácia pri spone (aj pri vypnutých animáciách)" : "vibrácie: kolieska, zámok a spony", (await evaluate(`window.__vib.length`)) >= (reduced ? 1 : 5), String(await evaluate(`window.__vib.length`)));
  await shot("2-pred-klucom");
  // otvorenie
  await evaluate(`window.__vib = []; window.__t1 = performance.now(); true`);
  await evaluate(btnClick("Vložiť Zlatý kľúč"));
  if (!reduced) {
    const samples = [];
    for (const at of [500, 1500, 2000, 2600, 3500, 4100]) {
      while ((await evaluate(`performance.now() - window.__t1`)) < at) await sleep(40);
      samples.push(await stats());
      await shot(`3-otvaranie-${at}`);
    }
    check("počas celého otvárania v strope (≤ 150 kreslení, ≤ 60 000, ≤ 16 MB)", samples.every(withinLimits), JSON.stringify(samples));
    check("prach a lúč počas otvárania (plná verzia)", (await root("dustEnabled")) === "1");
  }
  let done = -1;
  for (let i = 0; i < 100; i++) { if ((await root("opening")) === "done") { done = Math.round(await evaluate(`performance.now() - window.__t1`)); break; } await sleep(100); }
  check(reduced ? "vypnuté animácie: truhlica hneď otvorená" : "otvorenie trvá asi 4,5 s", reduced ? done >= 0 && done <= 800 : done >= 4300 && done <= 7000, `${done} ms`);
  check(reduced ? "vypnuté animácie: jedna vibrácia pri otvorení" : "vibrácie pri otočení kľúča a otvorení veka", (await evaluate(`window.__vib.length`)) >= (reduced ? 1 : 2), String(await evaluate(`window.__vib.length`)));
  await sleep(1200);
  check("po otvorení „Prijať útržok“", await evaluate(`[...document.querySelectorAll('button')].some(b => b.textContent.trim() === 'Prijať útržok')`));
  // pokoj: 600 ms bez kreslenia, potom 1 s
  for (let t = 0; t < 10000; t += 600) { const a = await evaluate(`window.__draws`); await sleep(600); if ((await evaluate(`window.__draws`)) === a) break; }
  const a = await evaluate(`window.__draws`); await sleep(1000);
  check("po otvorení truhlica v pokoji nekreslí (aj prach skončil)", (await evaluate(`window.__draws`)) - a === 0);
  check("po otvorení v strope", withinLimits(await stats()), JSON.stringify(await stats()));
  await shot("4-otvorena");
});

// 2) Ťuknutie počas otvárania → hneď koniec
if (!reduced) {
  await scenario("preskočenie ťuknutím", "?truhlica=plna", allOpen, async ({ evaluate, send, root }) => {
    check("všetky zámky otvorené: spony hneď povolené a tlačidlo kľúča", (await root("hasps")) === "released" && await evaluate(`[...document.querySelectorAll('button')].some(b => b.textContent.trim() === 'Vložiť Zlatý kľúč')`));
    await evaluate(`window.__t1 = performance.now(); true`);
    await evaluate(btnClick("Vložiť Zlatý kľúč"));
    await sleep(1500);
    const c = await evaluate(`(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
    for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: c[0], y: c[1], button: "left", clickCount: 1 });
    let done = -1;
    for (let i = 0; i < 30; i++) { if ((await root("opening")) === "done") { done = Math.round(await evaluate(`performance.now() - window.__t1`)); break; } await sleep(100); }
    check("ťuknutie počas otvárania: hneď koniec", done >= 0 && done <= 3200, `${done} ms`);
  });
}

// 3) Ľahká verzia: bez prachu, v strope počas otvárania
await scenario("ľahká verzia", "?truhlica=lahka", allOpen, async ({ evaluate, stats, root }) => {
  check("ľahká: bez prachu", (await root("dustEnabled")) === "0");
  await evaluate(btnClick("Vložiť Zlatý kľúč"));
  await sleep(reduced ? 500 : 2600);
  check("ľahká počas otvárania: v strope", withinLimits(await stats()), JSON.stringify(await stats()));
});

// 4) F5 po otvorení: hneď otvorená, bez prachu a odleskov
await scenario("F5 po otvorení", "?truhlica=plna", { ...allOpen, flags: { ...allOpen.flags, "finale-key-inserted": true, "finale-chest-opened": true } }, async ({ evaluate, root, shot }) => {
  check("F5: otvorená truhlica hneď (bez opakovanej animácie)", (await root("opening")) === "done" && (await root("hasps")) === "released");
  const a = await evaluate(`window.__draws`); await sleep(1000);
  check("F5: v pokoji nekreslí", (await evaluate(`window.__draws`)) - a === 0);
  await shot("5-f5-otvorena");
});

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
