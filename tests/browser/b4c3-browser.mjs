// Prehliadač (360 px): B4c-3 – Zlatý kľúč a otvorenie veka v 3D, F5, opakované ťuknutia, preskočenie, záloha.
const FX = await import("../tools/fixtures.mjs");
// režim: "3d" (predvolený), "reduced" (vypnuté animácie), "bez3d" (?bez3d), "webgl" (WebGL nefunguje)
const [, , appUrl, outDir, label, savePath, variant = "3d"] = process.argv;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const { writeFileSync, readFileSync } = await import("node:fs");
for (let i = 0; i < 40; i++) { try { await (await fetch(`http://127.0.0.1:9333/json/version`)).json(); break; } catch { await sleep(250); } }
const target = await (await fetch(`http://127.0.0.1:9333/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener("open", r));
let id = 0; const pending = new Map(); const errors = [];
ws.addEventListener("message", e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } if (m.method === "Runtime.exceptionThrown") { errors.push(m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async expr => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
const shot = async name => { const r = await send("Page.captureScreenshot", { format: "png" }); writeFileSync(`${outDir}/${label}-${name}.png`, Buffer.from(r.result.data, "base64")); };
const text = () => evaluate(`document.body.innerText`);
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };

const T = {
  insert: "Vložiť Zlatý kľúč",
  turning: "Kľúč zapadol. Pomaly ho otáčaš…",
  hint: "Štvrtý útržok sa vznáša nad truhlicou.",
  opened: "Veko sa pomaly dvíha. Vnútri leží posledný útržok fotografie.",
  card: "Posledný útržok, ktorý pátrač ukryl pod zámkami.",
  cont: "Prijať útržok", // od D5
};
const ROOT = `document.querySelector('canvas')?.closest('[role=group]')`;
const draws = () => evaluate(`window.__draws`);
const labels3d = () => evaluate(`[...document.querySelectorAll('button[aria-pressed]')].filter(b => (b.getAttribute('aria-label') ?? '').startsWith('Zámok ')).map(b => b.getAttribute('aria-label'))`);
const rowState = lock => evaluate(`document.querySelector('[role=group][aria-label^="Zámok ${lock} –"]')?.getAttribute('aria-label') ?? ''`);
const insertButtons = () => evaluate(`[...document.querySelectorAll('button')].filter(b => b.textContent.trim() === ${JSON.stringify(T.insert)}).map(b => ({ in3d: !!${ROOT}?.contains(b), inDetails: !!b.closest('details'), h: Math.round(b.getBoundingClientRect().height) }))`);
const frag4 = () => evaluate(`JSON.parse(localStorage.getItem("mysterium-progress-v2")).inventory.filter(i => i.id === "torn-photo-fragment-chest").length`);
const flags = () => evaluate(`(() => { const f = JSON.parse(localStorage.getItem("mysterium-progress-v2")).flags; return [!!f["finale-key-inserted"], !!f["finale-chest-opened"]]; })()`);
const hasCont = () => evaluate(`[...document.querySelectorAll('button')].some(b => b.textContent.trim() === ${JSON.stringify(T.cont)})`);
const scrollToChest = () => evaluate(`(() => { const el = document.querySelector('canvas') ?? document.querySelector('.finale-chest'); if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 176); return true; })()`);
async function waitFor(pred, ms = 8000) { for (let t = 0; t < ms; t += 200) { if (await pred()) return t; await sleep(200); } return -1; }
async function settlesToRest() {
  // pokoj = 600 ms bez kreslenia (pomalé snímky testovacieho prehliadača bez grafickej karty)
  for (let t = 0; t < 8000; t += 600) { const a = await draws(); await sleep(600); if ((await draws()) === a) break; }
  const a = await draws(); await sleep(1000); return (await draws()) - a;
}
async function setDigit2D(lock, index, value) {
  for (let i = 0; i < 12; i++) {
    const current = await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find(b => (b.getAttribute('aria-label') ?? '').startsWith('Zámok ${lock}, číslica ${index}:')); return b ? Number(b.getAttribute('aria-label').split(': ')[1]) : -1; })()`);
    if (current === value) return;
    await evaluate(`[...document.querySelectorAll('button')].find(b => (b.getAttribute('aria-label') ?? '').startsWith('Zámok ${lock}, číslica ${index}:')).click()`);
    await sleep(30);
  }
}
const click2DUnlock = () => evaluate(`(() => { const b = [...document.querySelectorAll('button')].filter(b => b.textContent.trim() === 'Odomknúť zámok' && !${ROOT}?.contains(b)).find(b => !b.disabled && b.closest('[role=group]')?.getAttribute('aria-label')?.includes('na rade')); if (!b) return false; b.click(); return true; })()`);
// nová návšteva (aj pamäť karty sa zmaže, od 24. 12. 2026) → úvod „Pokračovať v kapitole I“
const enterChest = async () => { await evaluate(`sessionStorage.clear(); true`); await send("Page.reload"); await sleep(3500); await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Pokračovať v kapitole I')?.click()`); await sleep(1500); if (await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Otvoriť truhlicu'); b?.click(); return !!b; })()`)) await sleep(2500); };
const loadSave = async s => { await evaluate(`localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(s)}); true`); await enterChest(); };
// n ťuknutí na tlačidlo kľúča v jednom kroku (prvé nad scénou, ak je)
const tapInsert = n => evaluate(`(() => { const all = [...document.querySelectorAll('button')].filter(b => b.textContent.trim() === ${JSON.stringify(T.insert)}); const b = all.find(b => ${ROOT}?.contains(b)) ?? all.find(b => b.checkVisibility()) ?? all[0]; if (!b) return false; for (let i = 0; i < ${n}; i++) b.click(); return true; })()`);

await send("Page.enable"); await send("Runtime.enable");
// Od videa 3 (Strážca prináša truhlicu): video tu „chýba“ (404), k truhlici sa ide cez textovú náhradu a „Otvoriť truhlicu“.
ws.addEventListener("message", async e => { const m = JSON.parse(e.data); if (m.method !== "Fetch.requestPaused") return; await send("Fetch.fulfillRequest", { requestId: m.params.requestId, responseCode: 404, responseHeaders: [{ name: "Content-Type", value: "text/plain" }], body: "" }); });
await send("Fetch.enable", { patterns: [{ urlPattern: "*/videos/strazca-truhlica.mp4*", requestStage: "Request" }] });
let script = `window.__draws = 0; for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) { if (!C) continue; for (const f of ["drawElements", "drawArrays"]) { const o = C.prototype[f]; C.prototype[f] = function(...a) { window.__draws++; return o.apply(this, a); }; } }`;
if (variant === "webgl") script += `const og = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function(t, ...a) { if (String(t).startsWith("webgl")) return null; return og.call(this, t, ...a); };`;
await send("Page.addScriptToEvaluateOnNewDocument", { source: script });
await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 1, mobile: true });
const reduced = variant === "reduced";
const is3d = variant === "3d" || reduced;
if (reduced) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
await send("Page.navigate", { url: appUrl }); await sleep(3000);
await evaluate(`localStorage.clear(); localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(readFileSync(savePath, "utf8"))}); true`);
await enterChest();

// príprava: tri zámky odomknuté 2D ovládaním (spoločný stav), kľúč ešte nie
for (const [lock, code] of [["I", FX.lockCode("I")], ["II", FX.lockCode("II")], ["III", FX.lockCode("III")]]) {
  for (let i = 0; i < 3; i++) await setDigit2D(lock, i + 1, Number(code[i]));
  await click2DUnlock(); await sleep(400);
}
await sleep(2500);
check("príprava: všetky zámky odomknuté, kľúč ešte nevložený", (await rowState("III")).includes("odomknutý") && JSON.stringify(await flags()) === "[false,false]");
const allOpenSave = await evaluate(`localStorage.getItem("mysterium-progress-v2")`);
await enterChest();

if (!is3d) {
  check(`${variant}: 2D truhlica bez plátna, tlačidlo kľúča pod zámkami`, !(await evaluate(`!!document.querySelector('canvas')`)) && (await insertButtons()).length === 1);
  await tapInsert(4);
  check(`${variant}: po ťuknutí (4×) je útržok v uložení hneď a práve raz`, (await waitFor(async () => (await frag4()) === 1, 1000)) >= 0 && (await frag4()) === 1);
  check(`${variant}: po animácii karta útržku a pokračovanie`, (await waitFor(async () => (await text()).includes(T.card) && await hasCont())) >= 0);
  await scrollToChest(); await shot("2d-otvorena");
  await enterChest();
  check(`${variant}: F5 – otvorená truhlica s kartou, útržok raz`, (await text()).includes(T.card) && await hasCont() && (await frag4()) === 1);
} else {
  // tlačidlo nad scénou aj v bloku
  const ib = await insertButtons();
  check("„Vložiť Zlatý kľúč“ nad scénou (54 px) aj v zbalenom bloku", ib.length === 2 && ib.some(b => b.in3d && b.h >= 54) && ib.some(b => b.inDetails), JSON.stringify(ib));
  check("pred vložením: štítok „Zámok II – odomknutý“", (await labels3d()).includes("Zámok II – odomknutý"), JSON.stringify(await labels3d()));
  await scrollToChest(); await sleep(300); await shot("1-pred-vlozenim");

  // 4 ťuknutia naraz
  const t0 = Date.now();
  await tapInsert(4);
  await sleep(250);
  check("4 ťuknutia: útržok v uložení hneď a práve raz, kľúč vložený a truhlica otvorená", (await frag4()) === 1 && JSON.stringify(await flags()) === "[true,true]", `${await frag4()} ${JSON.stringify(await flags())}`);
  check("tlačidlá kľúča zmiznú", (await insertButtons()).length === 0, JSON.stringify(await insertButtons()));
  if (reduced) {
    check("vypnuté animácie: hneď otvorené – text, karta, pokračovanie", (await text()).includes(T.opened) && (await text()).includes(T.card) && await hasCont());
    check("vypnuté animácie: riadok „Štvrtý útržok sa vznáša…“, bez textu o otáčaní", (await text()).includes(T.hint) && !(await text()).includes(T.turning));
  } else {
    check("počas animácie: „Kľúč zapadol. Pomaly ho otáčaš…“, karta ešte nie", (await text()).includes(T.turning) && !(await text()).includes(T.card) && !(await hasCont()));
    check("počas animácie sa kreslí", await (async () => { const a = await draws(); await sleep(200); return (await draws()) > a; })());
    await sleep(600); await shot("2-dierka");
    await sleep(700); await shot("3-kluc");
    await sleep(800); await shot("4-veko");
    const waited = await waitFor(async () => (await text()).includes(T.card) && await hasCont(), 10000);
    check("po animácii: text otvorenia, karta útržku, pokračovanie", waited >= 0 && (await text()).includes(T.opened), `${((Date.now() - t0) / 1000).toFixed(1)} s`);
    check("po animácii riadok „Štvrtý útržok sa vznáša nad truhlicou.“", (await text()).includes(T.hint) && !(await text()).includes(T.turning));
  }
  check("po otvorení: štítky zámkov skryté", (await labels3d()).length === 0, JSON.stringify(await labels3d()));
  const rest = await settlesToRest();
  check("po otvorení plátno prestane kresliť (1 s pokoj)", rest === 0, `${rest}`);
  await scrollToChest(); await sleep(300); await shot("5-otvorena");

  // F5 po otvorení
  await enterChest();
  check("F5 po otvorení: karta útržku a pokračovanie hneď, bez textu o otáčaní, útržok raz", (await text()).includes(T.card) && await hasCont() && !(await text()).includes(T.turning) && (await frag4()) === 1);
  const rest2 = await settlesToRest();
  check("F5 po otvorení: plátno v pokoji nekreslí (bez opakovanej animácie)", rest2 === 0, `${rest2}`);
  await scrollToChest(); await sleep(300); await shot("6-po-F5");

  if (!reduced) {
    // F5 počas animácie
    await loadSave(allOpenSave);
    await tapInsert(1); await sleep(700);
    await enterChest();
    check("F5 počas animácie: hneď otvorená truhlica s kartou, útržok raz", (await text()).includes(T.card) && await hasCont() && (await frag4()) === 1);

    // preskočenie ťuknutím na scénu
    await loadSave(allOpenSave);
    await scrollToChest();
    await tapInsert(1); await sleep(500);
    const box = await evaluate(`(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: box[0], y: box[1], button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: box[0], y: box[1], button: "left", clickCount: 1 });
    const skip = await waitFor(async () => (await text()).includes(T.card) && await hasCont(), 3000);
    check("ťuknutie na scénu počas animácie ju hneď dokončí", skip >= 0 && skip <= 1000, `${skip} ms`);
    check("po preskočení útržok stále raz", (await frag4()) === 1);
  }

  // pokračovanie
  await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === ${JSON.stringify(T.cont)})?.click()`); await sleep(1200);
  check("„Prijať útržok a pokračovať“ vedie na fotografiu, útržok raz", (await text()).toLowerCase().includes("historická fotografia") && (await frag4()) === 1);
}
check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 300));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
