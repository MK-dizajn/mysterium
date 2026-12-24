// Prehliadač: H2 – „Prečítať nahlas“ na obrazovke úlohy (rozprávač a Hlas pátrača), jeden hlas naraz,
// zastavenie pri odchode, prepínač zvuku, chýbajúci súbor. Skutočné ťuknutia (prehliadač bez povolenia autoplay).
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

const N = "/audio/hlas-009-rozpravac.mp3", P = "/audio/hlas-010-patrac.mp3";
const vb = src => `document.querySelector('[data-voice-src="${src}"]')`;
const info = src => evaluate(`(() => { const b = ${vb(src)}; if (!b) return null; const r = b.getBoundingClientRect(); return { label: b.getAttribute('aria-label'), pressed: b.getAttribute('aria-pressed'), state: b.dataset.voiceState, progress: Number(b.dataset.voiceProgress || 0), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), top: Math.round(r.top) }; })()`);
const playing = () => evaluate(`document.documentElement.dataset.voicePlaying || ""`);
async function tapEl(expr, wait = 1200) {
  const c = await evaluate(`(() => { const b = ${expr}; if (!b) return null; b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
  if (!c) return false;
  for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: c[0], y: c[1], button: "left", clickCount: 1 });
  await sleep(wait); return true;
}
const btn = t => `[...document.querySelectorAll('button')].find(b => b.textContent.trim().includes(${JSON.stringify(t)}) || b.getAttribute('aria-label') === ${JSON.stringify(t)})`;
const waitFor = async (expr, ms = 8000) => { for (let i = 0; i < ms / 250; i++) { if (await evaluate(expr)) return true; await sleep(250); } return false; };

let block = null;
listeners.push(async m => {
  if (m.method !== "Fetch.requestPaused") return;
  const p = m.params;
  if (block && p.request.url.includes(block)) {
    await send("Fetch.fulfillRequest", { requestId: p.requestId, responseCode: 404, responseHeaders: [{ name: "Content-Type", value: "text/plain" }], body: "" });
    return;
  }
  await send("Fetch.continueRequest", { requestId: p.requestId });
});

const base = JSON.parse(readFileSync(savePath, "utf8"));
const patch = { screen: "puzzle", currentSceneIndex: 0, currentActId: "act-1", returnScreen: undefined };
async function load({ muted = false } = {}) {
  await send("Page.navigate", { url: appUrl }); await sleep(2500);
  // nová návšteva (aj pamäť karty sa zmaže, od 24. 12. 2026) → úvod „Pokračovať v kapitole I“
  await evaluate(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(JSON.stringify({ ...base, ...patch }))}); ${muted ? `localStorage.setItem("mysterium-sound-muted", "true");` : ""} true`);
  await send("Page.reload"); await sleep(3000);
  await tapEl(btn("Pokračovať v kapitole I"), 3000);
}

await send("Page.enable"); await send("Runtime.enable");
await send("Fetch.enable", { patterns: [{ urlPattern: "*/audio/*", requestStage: "Request" }] });
if (variant === "reduced") await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });

for (const [W, H] of [[320, 568], [360, 740]]) {
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: true });
  await load();
  const n = await info(N), p = await info(P);
  check(`${W}: dve tlačidlá „Prečítať nahlas“ (rozprávač, Hlas pátrača), 44 × 44 px`, n && p && n.label === "Prečítať nahlas" && p.label === "Prečítať nahlas" && n.w >= 44 && n.h >= 44 && p.w >= 44 && p.h >= 44, JSON.stringify([n, p]));
  check(`${W}: tlačidlá na obrazovke, bez posúvania do strany`, n.right <= W && p.right <= W && await evaluate(`document.documentElement.scrollWidth <= ${W}`));
  check(`${W}: text ostáva zobrazený`, await evaluate(`document.body.innerText.includes('Pod klenbou Michalskej brány') && document.body.innerText.includes('Nehľadaj značku')`));
  check(`${W}: nič sa nespustí samo`, (await playing()) === "" && n.pressed === "false" && p.pressed === "false");
  if (W === 360) await shot("1-tlacidla");
}

// prehranie rozprávača
check("ťuknutie: rozprávač hrá", await tapEl(vb(N), 1500) && (await playing()) === N && (await info(N)).pressed === "true" && (await info(N)).label === "Zastaviť čítanie");
check("priebeh rastie", await waitFor(`Number(${vb(N)}.dataset.voiceProgress) > 0.05`));
await shot("2-hra");
// druhý hlas zastaví prvý
check("Hlas pátrača zastaví rozprávača (jeden hlas naraz)", await tapEl(vb(P), 1500) && (await playing()) === P && (await info(N)).pressed === "false" && (await info(P)).pressed === "true");
check("druhé ťuknutie zastaví hlas", await tapEl(vb(P), 800) && (await playing()) === "" && (await info(P)).label === "Prečítať nahlas");
// odchod z obrazovky
await tapEl(vb(N), 1200);
check("pred odchodom hrá rozprávač", (await playing()) === N);
await tapEl(btn("Inventár"), 1500);
check("odchod do Inventára hlas zastaví", (await playing()) === "");
await tapEl(btn("Späť k pátraniu"), 1500);
check("po návrate nič nehrá", (await playing()) === "" && (await info(N))?.pressed === "false");
// prepínač zvuku
await tapEl(vb(N), 1200);
check("vypnutie zvuku v lište hlas zastaví", await tapEl(btn("Vypnúť zvuk"), 800) && (await playing()) === "");
// F5 (od 24. 12. 2026) vráti rovno do hry; hlas sa potom spustí ťuknutím na „Prečítať nahlas“
await send("Page.reload"); await sleep(4500);
check("vypnutý zvuk sa pamätá po F5", await evaluate(`!!${btn("Zapnúť zvuk")}`) && (await playing()) === "");
check("„Prečítať nahlas“ pri vypnutom zvuku zvuk zapne a prehrá", await tapEl(vb(P), 1500) && (await playing()) === P && await evaluate(`!!${btn("Vypnúť zvuk")}`));
await tapEl(vb(P), 600);
// chýbajúci súbor
block = "hlas-009-rozpravac.mp3";
await load();
await tapEl(vb(N), 2000);
check("chýbajúci súbor: tlačidlo zmizne, text ostane, nič nehrá", !(await evaluate(`!!${vb(N)}`)) && await evaluate(`document.body.innerText.includes('Pod klenbou Michalskej brány')`) && (await playing()) === "" && !!(await info(P)));
block = null;
// vypnuté animácie: krúžok priebehu bez prechodu
if (variant === "reduced") {
  await load(); await tapEl(vb(N), 1000);
  check("vypnuté animácie: krúžok bez plynulého prechodu", (await evaluate(`getComputedStyle(${vb(N)}.querySelector('[data-voice-ring]')).transitionDuration`)) === "0s" || (await evaluate(`parseFloat(getComputedStyle(${vb(N)}.querySelector('[data-voice-ring]')).transitionDuration)`)) < 0.05);
  await tapEl(vb(N), 500);
}

check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 300));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
