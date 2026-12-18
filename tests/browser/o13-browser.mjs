// Prehliadač: krok T5b – meranie truhlice (plná a ľahká 3D, 2D) a vypnuté animácie (nič sa nehýbe, nekreslí).
// Variant "3d" = meranie všetkých troch verzií; "reduced" = kontrola vypnutých animácií v 3D aj 2D.
// Číslice kódu si test číta zo zápisníka na obrazovke (v súbore nie sú). Výsledky merania: <outDir>/<label>-meranie.json
const [, , appUrl, outDir, label, savePath, variant = "3d"] = process.argv;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const { writeFileSync, readFileSync } = await import("node:fs");
for (let i = 0; i < 40; i++) { try { await (await fetch(`http://127.0.0.1:9333/json/version`)).json(); break; } catch { await sleep(250); } }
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
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const reduced = variant === "reduced";
const btn = t => `[...document.querySelectorAll('button')].filter(b => b.offsetParent && !b.closest('details:not([open])') && b.textContent.trim() === ${JSON.stringify(t)}).pop()`;
const anyBtn = t => `[...document.querySelectorAll('button')].filter(b => b.textContent.trim() === ${JSON.stringify(t)}).pop()`;
const tap = async (expr, wait = 300) => { const ok = await evaluate(`(() => { const b = ${expr}; if (!b) return false; b.scrollIntoView({ block: "center" }); b.click(); return true; })()`); await sleep(wait); return ok; };

const base = JSON.parse(readFileSync(savePath, "utf8"));
const save = { ...base, foundCodeItemIds: base.inventory.filter(i => i.secretCode).map(i => i.id) };
await send("Page.enable"); await send("Runtime.enable");
await send("Fetch.enable", { patterns: [{ urlPattern: "*/videos/strazca-truhlica.mp4*", requestStage: "Request" }] });
await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 900, deviceScaleFactor: 1, mobile: true });
if (reduced) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });

// údaje truhlice: 3D v [data-chest-quality], 2D v [data-chest-2d]
const R3 = `document.querySelector('[data-chest-quality]')`, R2 = `document.querySelector('[data-chest-2d]')`;
const frames = is2d => evaluate(`Number((${is2d ? R2 : R3})?.dataset.${is2d ? "frames" : "chestFrames"} ?? 0)`);
const heap = () => evaluate(`performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null`);
// bežiace animácie CSS/prvkov na obrazovke (pri vypnutých animáciách nesmú byť žiadne)
const runningAnims = () => evaluate(`document.getAnimations().filter(a => a.playState === 'running').map(a => (a.effect?.target?.className?.baseVal ?? a.effect?.target?.className ?? '') + ':' + (a.animationName ?? a.transitionProperty ?? '')).slice(0, 5)`);

async function enter(query) {
  await send("Page.navigate", { url: appUrl + query }); await sleep(2500);
  await evaluate(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(JSON.stringify(save))}); true`);
  await send("Page.reload"); await sleep(3500);
  await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('Pokračovať'))?.click(); true`); await sleep(1500);
  const t0 = Date.now();
  await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Otvoriť truhlicu')?.click(); true`);
  return t0;
}
async function codes() {
  return evaluate(`["I","II","III"].map(l => [...(document.querySelector('[role=group][aria-label="Zámok ' + l + '"]')?.querySelectorAll('.sr-only') ?? [])].map(s => s.textContent.split(': ')[1]))`);
}
async function setDigits(lockLabel, digits) {
  for (let w = 0; w < 3; w++) for (let k = 0; k < 10; k++) {
    const v = await evaluate(`(() => { const e = [...document.querySelectorAll('[aria-label^="Zámok ${lockLabel}, číslica ${w + 1}: "]')].pop(); return e ? Number(e.getAttribute('aria-label').split(': ')[1]) : -1; })()`);
    if (v === Number(digits[w])) break;
    await evaluate(`[...document.querySelectorAll('button[aria-label="Zvýšiť: Zámok ${lockLabel}, číslica ${w + 1}"]')].pop()?.click(); true`); await sleep(25);
  }
}
/** Otvorí všetky zámky cez 2D ovládanie (v 3D je zbalené v bloku pre klávesnicu) a čaká na kľúč. */
async function unlockAll(is2d) {
  if (!is2d) await evaluate(`(() => { const d = [...document.querySelectorAll('details')].find(x => x.textContent.includes('Ovládanie pre klávesnicu')); if (d) d.open = true; return true; })()`);
  const c = await codes();
  for (const [n, l] of [[0, "I"], [1, "II"], [2, "III"]]) {
    await setDigits(l, c[n]); await sleep(100);
    await evaluate(`${anyBtn("Odomknúť zámok")}?.click(); true`); await sleep(reduced ? 400 : 1600);
  }
  for (let i = 0; i < 50; i++) { if (await evaluate(`!!${anyBtn("Vložiť Zlatý kľúč")}`)) return true; await sleep(100); }
  return false;
}

if (!reduced) {
  // ===== meranie: plná 3D, ľahká 3D, 2D =====
  const results = {};
  for (const [name, query, is2d] of [["plna", "?truhlica=plna", false], ["lahka", "?truhlica=lahka", false], ["2d", "?bez3d", true]]) {
    const t0 = await enter(query);
    let firstMs = -1;
    for (let i = 0; i < 200; i++) { if (await evaluate(is2d ? `!!${R2}` : `Number(${R3}?.dataset.chestCalls ?? 0) > 0`)) { firstMs = Date.now() - t0; break; } await sleep(50); }
    await sleep(1500);
    const idle0 = await frames(is2d); await sleep(1500); const idle1 = await frames(is2d);
    const ok = await unlockAll(is2d);
    await sleep(2500);
    const before = await frames(is2d); const tOpen = Date.now();
    await evaluate(`${anyBtn("Vložiť Zlatý kľúč")}?.click(); true`);
    // údaje scény uprostred otvárania (otvorené veko, svetlo, prach, útržok)
    await sleep(3000);
    const stats = is2d ? null : await evaluate(`(() => { const d = ${R3}.dataset; return { calls: +d.chestCalls, triangles: +d.chestTriangles, textureMB: +d.chestTextureMb }; })()`);
    for (let i = 0; i < 120; i++) { if (await evaluate(`!!${btn("Prijať útržok")}`)) break; await sleep(100); }
    const openMs = Date.now() - tOpen; const after = await frames(is2d);
    results[name] = { firstDrawMs: firstMs, idleFramesIn1500ms: idle1 - idle0, unlocked: ok, openingMs: openMs, openingFrames: after - before, openingFps: Math.round(((after - before) * 1000) / Math.max(1, openMs)), heapMB: await heap(), ...stats };
    console.log(`MERANIE ${name}: ${JSON.stringify(results[name])}`);
    check(`${name}: truhlica sa nakreslí do 10 s`, firstMs >= 0 && firstMs <= 10000, `${firstMs} ms`);
    check(`${name}: v pokoji sa nekreslí (0 snímok za 1,5 s)`, idle1 - idle0 === 0, String(idle1 - idle0));
    check(`${name}: počas otvárania sa kreslí (aspoň 10 snímok)`, after - before >= 10, String(after - before));
    if (!is2d) check(`${name}: v strope (≤ 150 kreslení, ≤ 60 000 trojuholníkov, ≤ 16 MB)`, stats.calls <= 150 && stats.triangles <= 60000 && stats.textureMB <= 16, JSON.stringify(stats));
    check(`${name}: pamäť JS do 150 MB`, results[name].heapMB === null || results[name].heapMB <= 150, String(results[name].heapMB));
    check(`${name}: ladiaci text sa bez ?ladenie=1 neukáže`, !(await evaluate(`!!document.querySelector('[data-chest-debug]')`)));
  }
  writeFileSync(`${outDir}/${label}-meranie.json`, JSON.stringify(results, null, 2));
  // ladiaci text na mobile
  await enter("?bez3d&ladenie=1"); await sleep(1500);
  const dbg = await evaluate(`document.querySelector('[data-chest-debug]')?.textContent ?? null`);
  check("2D s ?ladenie=1: ladiaci text (verzia, snímky)", !!dbg && dbg.includes("2D") && /snímk/.test(dbg), dbg);
} else {
  // ===== vypnuté animácie: nič sa nehýbe ani neprekresľuje =====
  for (const [name, query, is2d] of [["3D", "?truhlica=plna", false], ["2D", "?bez3d", true]]) {
    await enter(query); await sleep(4000);
    const f0 = await frames(is2d); await sleep(1500); const f1 = await frames(is2d);
    check(`${name}: v pokoji sa nekreslí`, f1 - f0 === 0, String(f1 - f0));
    check(`${name}: žiadna bežiaca animácia na obrazovke`, (await runningAnims()).length === 0, JSON.stringify(await runningAnims()));
    const ok = await unlockAll(is2d);
    check(`${name}: zámky otvorené, kľúč pripravený`, ok);
    const f2 = await frames(is2d);
    await evaluate(`${anyBtn("Vložiť Zlatý kľúč")}?.click(); true`); await sleep(700);
    check(`${name}: truhlica otvorená hneď`, await evaluate(`!!${btn("Prijať útržok")}`));
    await sleep(1000);
    const f3 = await frames(is2d); await sleep(1500); const f4 = await frames(is2d);
    check(`${name}: otvorenie bez animácie (najviac 12 snímok na prepnutie stavu)`, f3 - f2 <= 12, String(f3 - f2));
    check(`${name}: po otvorení sa nekreslí`, f4 - f3 === 0, String(f4 - f3));
    check(`${name}: po otvorení žiadna bežiaca animácia`, (await runningAnims()).length === 0, JSON.stringify(await runningAnims()));
    if (is2d) check("2D: prach sa pri vypnutých animáciách nekreslí", !(await evaluate(`!!document.querySelector('[data-chest-2d] [data-dust]')`)));
    else check("3D: prach vypnutý", await evaluate(`${R3}?.dataset.dustEnabled === '0'`));
  }
}

check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 300));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close(); process.exit(0);
