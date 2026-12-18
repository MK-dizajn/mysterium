// Prehliadač: krok T2 – nápoveda pri zámku (2 a 4 zlé pokusy), otvorenie zámku (1,1 s), vibrácie, štítok bez zelenej, F5.
// Číslice kódu si test číta zo zápisníka na obrazovke (v súbore nie sú).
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
const shot = async n => { const r = await send("Page.captureScreenshot", { format: "png" }); writeFileSync(`${outDir}/${label}-${n}.png`, Buffer.from(r.result.data, "base64")); };
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const reduced = variant === "reduced";
const text = () => evaluate(`document.body.innerText.replace(/\\s+/g, ' ')`);
const btn = t => `[...document.querySelectorAll('button')].filter(b => b.offsetParent && b.textContent.trim() === ${JSON.stringify(t)}).pop()`;
async function tapEl(expr, wait = 300) {
  const c = await evaluate(`(() => { const b = ${expr}; if (!b) return null; const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
  if (!c) return false;
  for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: c[0], y: c[1], button: "left", clickCount: 1 });
  await sleep(wait); return true;
}
const lockLabel = n => `[...document.querySelectorAll('button[aria-pressed]')].find(b => (b.getAttribute('aria-label') ?? '').startsWith('Zámok ${n} '))`;
// Tlačidlo „Odomknúť zámok“ nad 3D truhlicou (druhé je v ovládaní pre klávesnicu a čítačku).
const UNLOCK3D = `[...(document.querySelector('canvas')?.closest('[role=group]')?.querySelectorAll('button') ?? [])].find(b => b.textContent.trim() === 'Odomknúť zámok')`;

// Uloženie pri Strážcovi + všetky číslice nájdené (zápisník ich ukáže).
const base = JSON.parse(readFileSync(savePath, "utf8"));
const save = { ...base, foundCodeItemIds: base.inventory.filter(i => i.secretCode).map(i => i.id) };

await send("Page.enable"); await send("Runtime.enable");
await send("Fetch.enable", { patterns: [{ urlPattern: "*/videos/strazca-truhlica.mp4*", requestStage: "Request" }] });
await send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__vib = []; navigator.vibrate = p => { window.__vib.push(p); return true; };` });
await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 900, deviceScaleFactor: 1, mobile: true });
if (reduced) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
async function enter() {
  await send("Page.navigate", { url: appUrl + "?truhlica=plna" }); await sleep(2500);
  await evaluate(`localStorage.clear(); localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(JSON.stringify(save))}); true`);
  await send("Page.reload"); await sleep(3500);
  await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('Pokračovať'))?.click(); true`); await sleep(1500);
  await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Otvoriť truhlicu')?.click(); true`); await sleep(4000);
}
await enter();
check("obrazovka truhlice", (await text()).toLowerCase().includes("truhlica starého pátrača"));
// číslice zámku I zo zápisníka (neukladajú sa, iba sa porovnajú)
const code = await evaluate(`[...document.querySelector('[role=group][aria-label="Zámok I"]').querySelectorAll('.sr-only')].map(s => s.textContent.split(': ')[1])`);
check("zápisník ukazuje tri číslice zámku I", Array.isArray(code) && code.length === 3 && code.every(d => /^\d$/.test(d)));
const wrong = code.map(d => String((Number(d) + 1) % 10));

// priblíženie na zámok I
await tapEl(lockLabel("I"), reduced ? 500 : 1500);
check("priblížený zámok I: kolieska", await evaluate(`document.querySelectorAll('[role=spinbutton]').length === 3`));
async function setWheels(digits) {
  for (let w = 0; w < 3; w++) {
    for (let k = 0; k < 10; k++) {
      const v = await evaluate(`Number(document.querySelectorAll('[role=spinbutton]')[${w}].getAttribute('aria-valuenow'))`);
      if (v === Number(digits[w])) break;
      await evaluate(`document.querySelectorAll('[role=spinbutton]')[${w}].focus(); true`);
      for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: "ArrowUp", code: "ArrowUp", windowsVirtualKeyCode: 38 });
      await sleep(40);
    }
  }
}
await setWheels(wrong);
const HINT_SCENES = "Zámok I: číslice zo scén 1, 2 a 3";
const hintDigitsShown = t => t.includes("Zámok I:") && code.every(d => t.includes(d)) && t.includes(code.join(" "));
for (let attempt = 1; attempt <= 4; attempt++) {
  await tapEl(UNLOCK3D, 500);
  const t = await text();
  if (attempt === 1) check("1. zlý pokus: hláška, bez nápovedy", t.includes("Niektorá číslica nesedí") && !t.includes(HINT_SCENES), JSON.stringify(await evaluate(`[...document.querySelectorAll("button")].filter(b => b.offsetParent).map(b => b.textContent.trim()).filter(s => !/\\d/.test(s))`)));
  if (attempt === 2) { check("2. zlý pokus: „Zámok I: číslice zo scén 1, 2 a 3“", t.includes(HINT_SCENES)); await shot("1-napoveda-sceny"); }
  if (attempt === 3) check("3. zlý pokus: stále scény, ešte nie číslice", t.includes(HINT_SCENES) && !hintDigitsShown(t));
  if (attempt === 4) { check("4. zlý pokus: číslice zo zápisníka", hintDigitsShown(t)); await shot("2-napoveda-cislice"); }
}
check("nápoveda je v oblasti pre čítačku", await evaluate(`[...document.querySelectorAll('[aria-live]')].some(r => r.textContent.includes('Zámok I:'))`));
check("zlé pokusy nestoja body (1010)", await evaluate(`JSON.parse(localStorage.getItem("mysterium-progress-v2")).score === 1010`));

// správny kód → otvorenie zámku
await setWheels(code);
await evaluate(`window.__vib = []; true`);
const t0 = Date.now();
await tapEl(UNLOCK3D, 50);
if (!reduced) {
  check("otvorenie zámku beží (údaj pre test)", await evaluate(`document.querySelector('[data-chest-quality]')?.dataset.unlockingLock === '0'`));
  await sleep(450); await shot("3-otvaranie-pruzina");
  await sleep(300); await shot("4-otvaranie-oblúk");
  const s = await evaluate(`(() => { const r = document.querySelector('[data-chest-quality]').dataset; return [+r.chestCalls, +r.chestTriangles, +r.chestTextureMb]; })()`);
  check("počas otvárania v strope (≤ 150 kreslení, ≤ 60 000 trojuholníkov, ≤ 16 MB)", s[0] <= 150 && s[1] <= 60000 && s[2] <= 16, JSON.stringify(s));
}
let tOut = -1;
for (let i = 0; i < 60; i++) { if (await evaluate(`document.querySelectorAll('[role=spinbutton]').length === 0 && !document.querySelector('[data-chest-quality]')?.dataset.unlockingLock`)) { tOut = Date.now() - t0; break; } await sleep(100); }
check(reduced ? "vypnuté animácie: pohľad sa oddiali hneď" : "pohľad sa oddiali až po otvorení zámku (asi 1,1 s)", reduced ? tOut >= 0 && tOut <= 900 : tOut >= 1050 && tOut <= 3500, `${tOut} ms`);
const vib = await evaluate(`window.__vib.length`);
// pri vypnutých animáciách iba jedna vibrácia (cvak zámku), inak 3 cvaky koliesok a cvak zámku
check(reduced ? "vibrácie: cvak zámku" : "vibrácie: 3 cvaky koliesok a cvak zámku", reduced ? vib >= 1 : vib >= 4, String(vib));
await sleep(800);
// Štítok zámku I nad 3D truhlicou po otočení k ďalšiemu zámku nevidno: vtedy sa číta riadok zámku I v ovládaní pre klávesnicu a čítačku.
const lbl = await evaluate(`(() => { const b = ${lockLabel("I")} ?? document.querySelector('[role=group][aria-label^="Zámok I "]'); return b ? [b.getAttribute('aria-label'), b.className, b.textContent] : null; })()`);
check("štítok: odomknutý, zlatý s ✓ (nie zelený)", lbl && lbl[0].includes("odomknutý") && !/emerald|green/.test(lbl[1]) && lbl[2].includes("✓"), JSON.stringify(lbl));
check("hláška o otvorení bez zelenej", await evaluate(`![...document.querySelectorAll('[aria-live] p')].some(p => /emerald/.test(p.className))`));
check("po otvorení zmizla nápoveda", !(await text()).includes("Zámok I: číslice"));
await shot("5-odomknuty");

// F5: zámok I hneď otvorený
await send("Page.reload"); await sleep(3500);
await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('Pokračovať'))?.click(); true`); await sleep(3000);
check("F5: zámok I ostáva odomknutý, bez animácie", await evaluate(`(() => { const b = ${lockLabel("I")}; const r = document.querySelector('[data-chest-quality]'); return (!b || b.getAttribute('aria-label').includes('odomknutý')) && !r?.dataset.unlockingLock; })()`) && await evaluate(`JSON.parse(localStorage.getItem("mysterium-progress-v2")).flags["finale-lock-act-1"] === true || Object.keys(JSON.parse(localStorage.getItem("mysterium-progress-v2")).flags).some(k => k.includes("lock") && k.includes("act-1"))`));

check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 300));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
