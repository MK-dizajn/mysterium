// Prehliadač (360 px): B4c-2 – priblíženie na zámok, kolieska v 3D, zlý/správny kód, Späť, 2D blok, F5, záloha.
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
  wrong: "Zámok sa ani nepohol. Niektorá číslica nesedí.",
  opened: "Gratulujem, zámok sa otvoril. Pokračuj ďalším zámkom.",
  last: "Gratulujem, posledný zámok sa otvoril. Teraz vlož Zlatý kľúč.",
  hint: "Ťukni hore alebo dole na koliesko, alebo ním potiahni prstom.",
  rotate: "Ťahaj a otáčaj truhlicu. Ťukni na zámok.",
  details: "Ovládanie pre klávesnicu a čítačku",
};
const ROOT = `document.querySelector('canvas')?.closest('[role=group]')`;
const labels3d = () => evaluate(`[...document.querySelectorAll('button[aria-pressed]')].filter(b => (b.getAttribute('aria-label') ?? '').startsWith('Zámok ')).map(b => b.getAttribute('aria-label'))`);
const clickLabel = name => evaluate(`(() => { const b = [...document.querySelectorAll('button[aria-pressed]')].find(b => b.getAttribute('aria-label') === ${JSON.stringify(name)}); if (!b) return false; b.click(); return true; })()`);
const rowState = lock => evaluate(`document.querySelector('[role=group][aria-label^="Zámok ${lock} –"]')?.getAttribute('aria-label') ?? ''`);
const overlayButton = name => `[...(${ROOT}?.querySelectorAll('button') ?? [])].find(b => b.textContent.trim() === ${JSON.stringify(name)})`;
const clickOverlay = name => evaluate(`(() => { const b = ${overlayButton(name)}; if (!b) return false; b.focus(); b.click(); return true; })()`);
const wheels = () => evaluate(`[...document.querySelectorAll('[role=spinbutton]')].map(s => ({ v: Number(s.getAttribute('aria-valuenow')), l: s.getAttribute('aria-label'), t: s.getAttribute('aria-valuetext') }))`);
const wheelRect = i => evaluate(`(() => { const r = document.querySelectorAll('[role=spinbutton]')[${i}].getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; })()`);
const draws = () => evaluate(`window.__draws`);
// Počká na text (najviac 5 s – softvérové kreslenie v testovacom prehliadači je pomalé).
async function waitText(str) { for (let t = 0; t < 5000; t += 200) { if ((await text()).includes(str)) return true; await sleep(200); } return false; }
// Počká, kým plátno prestane kresliť (najviac 5 s), a vráti, či je potom 1 s úplný pokoj.
async function settlesToRest() {
  for (let t = 0; t < 5000; t += 250) { const a = await draws(); await sleep(250); if ((await draws()) === a) break; }
  const a = await draws(); await sleep(1000); return (await draws()) - a;
}
// truhlica tesne pod pevnú hlavičku (161 px)
const scrollToChest = () => evaluate(`(() => { const el = document.querySelector('canvas') ?? document.querySelector('.finale-chest'); if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 176); return true; })()`);
async function tap(x, y) {
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
  await sleep(60);
}
async function tapWheel(i, half, times = 1) {
  const [x, y, w, h] = await wheelRect(i);
  for (let k = 0; k < times; k++) await tap(x + w / 2, half === "top" ? y + h * 0.2 : y + h * 0.8);
}
async function dragWheel(i, dy) {
  const [x, y, w, h] = await wheelRect(i);
  const cx = x + w / 2, cy = y + h / 2;
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: cx, y: cy, button: "left", clickCount: 1 });
  for (let k = 1; k <= 10; k++) { await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: cx, y: cy + (dy * k) / 10, button: "left", buttons: 1 }); await sleep(16); }
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: cx, y: cy + dy, button: "left", clickCount: 1 });
  await sleep(80);
}
async function key(name, code) {
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: name, code: name, windowsVirtualKeyCode: code });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: name, code: name, windowsVirtualKeyCode: code });
  await sleep(40);
}
async function keyWheel(i, name, times) {
  await evaluate(`document.querySelectorAll('[role=spinbutton]')[${i}].focus(); true`);
  for (let k = 0; k < times; k++) await key(name, name === "ArrowUp" ? 38 : 40);
}
async function setDigit2D(lock, index, value) {
  for (let i = 0; i < 12; i++) {
    const current = await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find(b => (b.getAttribute('aria-label') ?? '').startsWith('Zámok ${lock}, číslica ${index}:')); return b ? Number(b.getAttribute('aria-label').split(': ')[1]) : -1; })()`);
    if (current === value) return;
    await evaluate(`[...document.querySelectorAll('button')].find(b => (b.getAttribute('aria-label') ?? '').startsWith('Zámok ${lock}, číslica ${index}:')).click()`);
    await sleep(30);
  }
}
const digit2D = (lock, index) => evaluate(`(() => { const b = [...document.querySelectorAll('button')].find(b => (b.getAttribute('aria-label') ?? '').startsWith('Zámok ${lock}, číslica ${index}:')); return b ? Number(b.getAttribute('aria-label').split(': ')[1]) : -1; })()`);
const click2DUnlock = () => evaluate(`(() => { const b = [...document.querySelectorAll('button')].filter(b => b.textContent.trim() === 'Odomknúť zámok' && !${ROOT}?.contains(b)).find(b => b.checkVisibility()); if (!b) return false; b.click(); return true; })()`);
// nová návšteva (aj pamäť karty sa zmaže, od 24. 12. 2026) → úvod „Pokračovať v kapitole I“
const enterChest = async () => { await evaluate(`sessionStorage.clear(); true`); await send("Page.reload"); await sleep(3500); await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Pokračovať v kapitole I')?.click()`); await sleep(1500); if (await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Otvoriť truhlicu'); b?.click(); return !!b; })()`)) await sleep(2500); };
const save = () => evaluate(`localStorage.getItem("mysterium-progress-v2")`);
const noCodes = async () => !FX.anyLockCodeRegex().test((await text()).replace(/\n/g, " "));

await send("Page.enable"); await send("Runtime.enable");
// Od videa 3 (Strážca prináša truhlicu): video tu „chýba“ (404), k truhlici sa ide cez textovú náhradu a „Otvoriť truhlicu“.
ws.addEventListener("message", async e => { const m = JSON.parse(e.data); if (m.method !== "Fetch.requestPaused") return; await send("Fetch.fulfillRequest", { requestId: m.params.requestId, responseCode: 404, responseHeaders: [{ name: "Content-Type", value: "text/plain" }], body: "" }); });
await send("Fetch.enable", { patterns: [{ urlPattern: "*/videos/strazca-truhlica.mp4*", requestStage: "Request" }] });
let script = `window.__draws = 0; for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) { if (!C) continue; for (const f of ["drawElements", "drawArrays"]) { const o = C.prototype[f]; C.prototype[f] = function(...a) { window.__draws++; return o.apply(this, a); }; } }`;
if (variant === "webgl") script += `const og = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function(t, ...a) { if (String(t).startsWith("webgl")) return null; return og.call(this, t, ...a); };`;
await send("Page.addScriptToEvaluateOnNewDocument", { source: script });
await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 1, mobile: true });
const reduced = variant === "reduced";
if (reduced) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
await send("Page.navigate", { url: appUrl }); await sleep(3000);
await evaluate(`localStorage.clear(); localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(readFileSync(savePath, "utf8"))}); true`);
await enterChest();
check("obrazovka truhlice", (await text()).toLowerCase().includes("truhlica starého pátrača"));

if (variant === "bez3d" || variant === "webgl") {
  check(`${variant}: 2D truhlica, bez plátna a bez rozbaľovacieho bloku (ovládanie viditeľné)`, !(await evaluate(`!!document.querySelector('canvas')`)) && await evaluate(`!!document.querySelector('.finale-chest')`) && !(await evaluate(`!!document.querySelector('details')`)) && await evaluate(`!![...document.querySelectorAll('button')].find(b => (b.getAttribute('aria-label') ?? '').startsWith('Zámok I, číslica 1:'))?.checkVisibility()`));
  await click2DUnlock(); await sleep(300);
  check(`${variant}: zlý kód – text`, (await text()).includes(T.wrong));
  for (let i = 0; i < 3; i++) await setDigit2D("I", i + 1, Number(FX.lockCode("I")[i]));
  await click2DUnlock(); await sleep(300);
  check(`${variant}: zámok I – nová hláška a odomknutý`, (await text()).includes(T.opened) && (await rowState("I")).includes("odomknutý"));
  for (let i = 0; i < 3; i++) await setDigit2D("II", i + 1, Number(FX.lockCode("II")[i]));
  await click2DUnlock(); await sleep(300);
  for (let i = 0; i < 3; i++) await setDigit2D("III", i + 1, Number(FX.lockCode("III")[i]));
  await click2DUnlock(); await sleep(300);
  check(`${variant}: po treťom zámku hláška o kľúči a tlačidlo „Vložiť Zlatý kľúč“`, (await text()).includes(T.last) && await evaluate(`[...document.querySelectorAll('button')].some(b => b.textContent.trim() === 'Vložiť Zlatý kľúč')`));
  await scrollToChest(); await shot("2d");
} else {
  // zbalený blok
  const det = await evaluate(`(() => { const d = document.querySelector('details'); if (!d) return null; const s = d.querySelector('summary'); const r = s.getBoundingClientRect(); return { open: d.open, text: s.textContent.trim(), h: Math.round(r.height) }; })()`);
  check("2D ovládanie v zbalenom bloku „Ovládanie pre klávesnicu a čítačku“ (aspoň 44 px)", det && !det.open && det.text.includes(T.details) && det.h >= 44, JSON.stringify(det));
  check("v zbalenom bloku sa 2D číselníky nezobrazujú", !(await evaluate(`!![...document.querySelectorAll('button')].find(b => (b.getAttribute('aria-label') ?? '').startsWith('Zámok I, číslica 1:'))?.checkVisibility()`)));
  check("pod truhlicou pokyn na otáčanie", (await text()).includes(T.rotate));

  // priblíženie
  await scrollToChest();
  check("ťuknutie na zámok na rade", await clickLabel("Zámok I – na rade"));
  await sleep(1300);
  let w = await wheels();
  check("priblíženie: tri kolieska pre čítačku „Zámok I, koliesko 1 z 3“", w.length === 3 && w[0].l === "Zámok I, koliesko 1 z 3" && w[2].l === "Zámok I, koliesko 3 z 3" && w[0].t === "číslica 0", JSON.stringify(w));
  check("priblíženie: štítky zámkov skryté", (await labels3d()).length === 0, JSON.stringify(await labels3d()));
  const sizes = await evaluate(`[...document.querySelectorAll('[role=spinbutton]')].map(s => { const r = s.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; })`);
  check("dotyková plocha každého kolieska aspoň 44 × 44 px", sizes.every(([a, b]) => a >= 44 && b >= 44), JSON.stringify(sizes));
  const bh = await evaluate(`["Späť", "Odomknúť zámok"].map(n => { const b = [...(${ROOT}?.querySelectorAll('button') ?? [])].find(b => b.textContent.trim() === n); return b ? Math.round(b.getBoundingClientRect().height) : 0; })`);
  check("tlačidlá „Späť“ a „Odomknúť zámok“ nad scénou, 54 px", bh[0] >= 54 && bh[1] >= 54, JSON.stringify(bh));
  check("pri priblížení pokyn ku koliesku namiesto otáčania", (await text()).includes(T.hint) && !(await text()).includes(T.rotate));
  check("bez vodorovného posúvania na 360 px", await evaluate(`document.documentElement.scrollWidth <= 360`));
  await sleep(800);
  let d0 = await draws(); await sleep(1000);
  check("priblížené plátno v pokoji nekreslí", (await draws()) - d0 === 0, `${(await draws()) - d0}`);
  await shot("1-priblizenie");

  // zlý kód
  const saveBefore = await save();
  await clickOverlay("Odomknúť zámok"); await sleep(100);
  // zatrasenie kreslí nepretržite 0,45 s; jedno prekreslenie po zmene stavu je hneď po ťuknutí
  d0 = await draws(); await sleep(250);
  const shakeDraws = (await draws()) - d0;
  check("zlý kód: text", (await text()).includes(T.wrong));
  check("zlý kód: fokus ostáva na tlačidle „Odomknúť zámok“", await evaluate(`document.activeElement?.textContent.trim() === 'Odomknúť zámok'`));
  if (reduced) check("vypnuté animácie: bez trasenia (0,1–0,35 s po ťuknutí sa nekreslí)", shakeDraws === 0, `${shakeDraws}`);
  else check("zlý kód: zámok sa zatrasie (0,1–0,35 s po ťuknutí sa kreslí)", shakeDraws > 0, `${shakeDraws}`);
  check("zlý kód: nič sa neuloží, zámok I stále na rade, žiadna označená číslica", (await save()) === saveBefore && (await rowState("I")).includes("na rade") && !(await evaluate(`!!document.querySelector('[aria-invalid="true"]')`)));
  check("zlý kód: priblíženie ostáva", (await wheels()).length === 3);
  await sleep(700);
  let rest = await settlesToRest();
  check("po zatrasení plátno prestane kresliť (1 s pokoj)", rest === 0, `${rest}`);
  await scrollToChest(); await shot("2-zly-kod");

  // ťuknutie, ťahanie, klávesy – spoločný stav s 2D
  await tapWheel(0, "top");
  check("ťuknutie na hornú časť kolieska: +1", (await wheels())[0].v === 1, JSON.stringify((await wheels()).map(x => x.v)));
  check("2D číselník ukazuje to isté (spoločný stav)", (await digit2D("I", 1)) === 1);
  check("chybová hláška po zmene číslice zmizne", !(await text()).includes(T.wrong));
  await tapWheel(0, "bottom");
  check("ťuknutie na dolnú časť: −1", (await wheels())[0].v === 0);
  await dragWheel(1, -80);
  check("ťahanie prstom hore o 80 px: +2", (await wheels())[1].v === 2, JSON.stringify((await wheels()).map(x => x.v)));
  await dragWheel(1, 40);
  check("ťahanie dole: −1", (await wheels())[1].v === 1, JSON.stringify((await wheels()).map(x => x.v)));
  await keyWheel(1, "ArrowDown", 2);
  check("klávesa šípka dole na koliesku: 1 → 0 → 9", (await wheels())[1].v === 9, JSON.stringify((await wheels()).map(x => x.v)));
  await keyWheel(1, "ArrowUp", 1);
  check("šípka hore: 9 → 0", (await wheels())[1].v === 0);

  // Späť
  await clickOverlay("Späť"); await sleep(100);
  check("„Späť“: kolieska a tlačidlá zmiznú hneď", (await wheels()).length === 0 && !(await evaluate(`!!(${overlayButton("Späť")})`)));
  // softvérové kreslenie v testovacom prehliadači je pomalé – oddialenie trvá dlhšie
  await sleep(2500);
  check("„Späť“: celý pohľad, štítok „Zámok I – na rade“, nič neodomknuté", (await labels3d()).includes("Zámok I – na rade") && (await rowState("I")).includes("na rade"), JSON.stringify(await labels3d()));
  rest = await settlesToRest();
  check("po oddialení plátno prestane kresliť (1 s pokoj)", rest === 0, `${rest}`);
  // Esc
  await clickLabel("Zámok I – na rade"); await sleep(1200);
  await evaluate(`document.querySelectorAll('[role=spinbutton]')[0].focus(); true`); await key("Escape", 27);
  await sleep(2500);
  check("klávesa Esc oddiali bez odomknutia", (await wheels()).length === 0 && (await labels3d()).includes("Zámok I – na rade"));

  // správny kód I cez 3D (ťuknutia)
  await clickLabel("Zámok I – na rade"); await sleep(1200);
  // kolieska začínajú na 0: číslicu do 5 nastaví ťuknutie hore, väčšiu ťuknutie dole (10 − číslica)
  for (const [k, d] of [...FX.lockCode("I")].map(Number).entries()) await tapWheel(k, d <= 5 ? "top" : "bottom", d <= 5 ? d : 10 - d);
  check("nastavené ťukaním (kód zámku I)", JSON.stringify((await wheels()).map(x => x.v)) === JSON.stringify([...FX.lockCode("I")].map(Number)), JSON.stringify((await wheels()).map(x => x.v)));
  await clickOverlay("Odomknúť zámok");
  await sleep(reduced ? 400 : 150);
  if (!reduced) check("správny kód: kolieska zmiznú, hláška až po oddialení", (await wheels()).length === 0 && !(await text()).includes(T.opened));
  check("správny kód: „Gratulujem, zámok sa otvoril. Pokračuj ďalším zámkom.“", await waitText(T.opened));
  await sleep(reduced ? 300 : 1500);
  check("zámok I odomknutý, truhlica natočená k zámku II", (await rowState("I")).includes("odomknutý") && (await labels3d()).includes("Zámok II – na rade"), JSON.stringify(await labels3d()));
  check("kódy sa nikde nezobrazujú v texte", await noCodes());
  rest = await settlesToRest();
  check("po odomknutí a natočení plátno prestane kresliť (1 s pokoj)", rest === 0, `${rest}`);
  await scrollToChest(); await shot("3-po-odomknuti");

  // F5
  await enterChest();
  check("F5: zámok I odomknutý, na rade II, celý pohľad", (await rowState("I")).includes("odomknutý") && (await labels3d()).includes("Zámok II – na rade") && (await wheels()).length === 0);

  // zámok II cez 2D blok
  await evaluate(`document.querySelector('details summary').click(); true`); await sleep(200);
  check("rozbalenie bloku ukáže 2D číselníky", await evaluate(`document.querySelector('details').open`) && await evaluate(`!![...document.querySelectorAll('button')].find(b => (b.getAttribute('aria-label') ?? '').startsWith('Zámok II, číslica 1:'))?.checkVisibility()`));
  for (let i = 0; i < 3; i++) await setDigit2D("II", i + 1, Number(FX.lockCode("II")[i]));
  await click2DUnlock(); await sleep(300);
  check("2D: zámok II odomknutý, hláška hneď", (await text()).includes(T.opened) && (await rowState("II")).includes("odomknutý"));
  await sleep(1500);
  check("2D: truhlica sa natočí k zámku III", (await labels3d()).includes("Zámok III – na rade"), JSON.stringify(await labels3d()));
  await evaluate(`document.querySelector('details').scrollIntoView({ block: "start" }); true`); await shot("4-2d-blok");
  await enterChest();
  check("F5: zámok II odomknutý", (await rowState("II")).includes("odomknutý"));

  // zámok III cez 3D (klávesy)
  await scrollToChest();
  await clickLabel("Zámok III – na rade"); await sleep(1200);
  for (const [k, d] of [...FX.lockCode("III")].map(Number).entries()) await keyWheel(k, d <= 5 ? "ArrowUp" : "ArrowDown", d <= 5 ? d : 10 - d);
  check("nastavené klávesmi (kód zámku III)", JSON.stringify((await wheels()).map(x => x.v)) === JSON.stringify([...FX.lockCode("III")].map(Number)), JSON.stringify((await wheels()).map(x => x.v)));
  await scrollToChest(); await shot("5-zamok-III");
  await clickOverlay("Odomknúť zámok");
  check("posledný zámok: „Gratulujem, posledný zámok sa otvoril. Teraz vlož Zlatý kľúč.“", await waitText(T.last));
  await sleep(reduced ? 300 : 1500);
  check("objaví sa „Vložiť Zlatý kľúč“, natočenie dopredu", await evaluate(`[...document.querySelectorAll('button')].some(b => b.textContent.trim() === 'Vložiť Zlatý kľúč')`) && (await labels3d()).includes("Zámok II – odomknutý"), JSON.stringify(await labels3d()));
  check("ťuknutie na odomknutý zámok nepriblíži", (await clickLabel("Zámok II – odomknutý")) && (await sleep(600), (await wheels()).length === 0));
  await scrollToChest(); await shot("6-vsetko-odomknute");
  await enterChest();
  check("F5: všetky zámky odomknuté, tlačidlo kľúča", (await rowState("III")).includes("odomknutý") && await evaluate(`[...document.querySelectorAll('button')].some(b => b.textContent.trim() === 'Vložiť Zlatý kľúč')`));
}
check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 300));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
