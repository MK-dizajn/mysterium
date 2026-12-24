// Prehliadač (360 px): 3D truhlica – scéna, otáčanie, tri zámky, záloha.
const FX = await import("../tools/fixtures.mjs");
// režim: "3d" (predvolený), "bez3d" (?bez3d), "webgl" (WebGL nefunguje), "reduced" (vypnuté animácie)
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
const clickText = text => evaluate(`(() => { const b = [...document.querySelectorAll('button')].filter(b => b.textContent.trim() === ${JSON.stringify(text)}).pop(); if (!b) return false; b.scrollIntoView({ block: "center" }); b.click(); return true; })()`);
const text = () => evaluate(`document.body.innerText`);
const labels3d = () => evaluate(`[...document.querySelectorAll('button[aria-pressed]')].filter(b => (b.getAttribute('aria-label') ?? '').startsWith('Zámok ')).map(b => b.getAttribute('aria-label'))`);
const rowState = lock => evaluate(`document.querySelector('[role=group][aria-label^="Zámok ${lock} –"]')?.getAttribute('aria-label') ?? ''`);
async function setDigit(lock, index, value) {
  for (let i = 0; i < 12; i++) {
    const current = await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find(b => (b.getAttribute('aria-label') ?? '').startsWith('Zámok ${lock}, číslica ${index}:')); return b ? Number(b.getAttribute('aria-label').split(': ')[1]) : -1; })()`);
    if (current === value) return;
    await evaluate(`[...document.querySelectorAll('button')].find(b => (b.getAttribute('aria-label') ?? '').startsWith('Zámok ${lock}, číslica ${index}:')).click()`);
    await sleep(30);
  }
}
const unlock = async (lock, code) => { for (let i = 0; i < 3; i++) await setDigit(lock, i + 1, Number(code[i])); await clickText("Odomknúť zámok"); await sleep(300); };
// nová návšteva (aj pamäť karty sa zmaže, od 24. 12. 2026) → úvod „Pokračovať v kapitole I“
const enterChest = async () => { await evaluate(`sessionStorage.clear(); true`); await send("Page.reload"); await sleep(3500); await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Pokračovať v kapitole I')?.click()`); await sleep(1500); if (await clickText("Otvoriť truhlicu")) await sleep(2500); };
const scrollToChest = () => evaluate(`(document.querySelector('canvas') ?? document.querySelector('.finale-chest'))?.scrollIntoView({ block: "center" }); true`);
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };

await send("Page.enable"); await send("Runtime.enable");
// Od videa 3 (Strážca prináša truhlicu): video tu „chýba“ (404), k truhlici sa ide cez textovú náhradu a „Otvoriť truhlicu“.
ws.addEventListener("message", async e => { const m = JSON.parse(e.data); if (m.method !== "Fetch.requestPaused") return; await send("Fetch.fulfillRequest", { requestId: m.params.requestId, responseCode: 404, responseHeaders: [{ name: "Content-Type", value: "text/plain" }], body: "" }); });
await send("Fetch.enable", { patterns: [{ urlPattern: "*/videos/strazca-truhlica.mp4*", requestStage: "Request" }] });
// počítadlo kreslení WebGL (na overenie, že plátno v pokoji nekreslí)
let script = `window.__draws = 0; for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) { if (!C) continue; for (const f of ["drawElements", "drawArrays"]) { const o = C.prototype[f]; C.prototype[f] = function(...a) { window.__draws++; return o.apply(this, a); }; } }`;
if (variant === "webgl") script += `const og = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function(t, ...a) { if (String(t).startsWith("webgl")) return null; return og.call(this, t, ...a); };`;
await send("Page.addScriptToEvaluateOnNewDocument", { source: script });
await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 900, deviceScaleFactor: 1, mobile: true });
if (variant === "reduced") await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
await send("Page.navigate", { url: appUrl }); await sleep(3000);
await evaluate(`localStorage.clear(); localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(readFileSync(savePath, "utf8"))}); true`);
await enterChest();
check("obrazovka truhlice", (await text()).toLowerCase().includes("truhlica starého pátrača"));
const hasCanvas = await evaluate(`!!document.querySelector('canvas')`);

if (variant === "bez3d" || variant === "webgl") {
  check(`${variant}: 2D truhlica namiesto 3D (bez plátna)`, !hasCanvas && await evaluate(`!!document.querySelector('.finale-chest')`));
  await unlock("I", FX.lockCode("I"));
  check(`${variant}: odomykanie cez 2D funguje`, (await rowState("I")).includes("odomknutý"));
  await scrollToChest(); await shot("2d");
} else {
  check("3D truhlica: plátno, bez 2D kresby", hasCanvas && !(await evaluate(`!!document.querySelector('.finale-chest')`)));
  check("riadok pod 3D: „Ťahaj a otáčaj truhlicu. Ťukni na zámok.“", (await text()).includes("Ťahaj a otáčaj truhlicu. Ťukni na zámok."));
  let l = await labels3d();
  check("pri vstupe natočená k zámku na rade: viditeľný štítok „Zámok I – na rade“", l.length === 1 && l[0] === "Zámok I – na rade", JSON.stringify(l));
  const sizes = await evaluate(`[...document.querySelectorAll('button[aria-pressed]')].map(b => { const r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), Math.round(parseFloat(getComputedStyle(b).fontSize))]; })`);
  check("štítok je tlačidlo aspoň 44 × 44 px s textom 16 px", sizes.every(([w, h, f]) => w >= 44 && h >= 44 && f >= 16), JSON.stringify(sizes));
  const anim = await evaluate(`getComputedStyle([...document.querySelectorAll('button[aria-pressed]')][0]).animationName`);
  if (variant === "reduced") check("vypnuté animácie: 3D ostáva, štítok zámku na rade nepulzuje", hasCanvas && anim === "none", anim);
  else check("zámok na rade jemne pulzuje (štítok)", anim !== "none", anim);
  check("bez vodorovného posúvania na 360 px", await evaluate(`document.documentElement.scrollWidth <= 360`));
  await scrollToChest(); await sleep(400); await shot("1-vstup-zamok-I");

  // výber zámku
  // od B4c-2: ťuknutie na zámok na rade ho aj priblíži (štítky sa skryjú) – potom „Späť“
  await evaluate(`[...document.querySelectorAll('button[aria-pressed]')][0].click()`); await sleep(300);
  check("ťuknutie na štítok vyberie zámok I (zvýrazní jeho 2D riadok) a priblíži ho", await evaluate(`document.querySelector('[role=group][aria-label^="Zámok I –"]').className.includes('ring-4')`) && await evaluate(`document.querySelectorAll('[role=spinbutton]').length === 3`));
  await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Späť')?.click()`); await sleep(2500);

  // plátno v pokoji nekreslí
  await sleep(1200);
  const d0 = await evaluate(`window.__draws`); await sleep(1000); const d1 = await evaluate(`window.__draws`);
  check("plátno v pokoji nekreslí (0 kreslení za 1 s)", d1 - d0 === 0, `${d1 - d0}`);

  // ručné otáčanie ťahaním
  const box = await evaluate(`(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height * 0.85]; })()`);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: box[0], y: box[1], button: "left", clickCount: 1 });
  for (let i = 1; i <= 15; i++) { await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: box[0] - i * 10, y: box[1], button: "left", buttons: 1 }); await sleep(16); }
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: box[0] - 150, y: box[1], button: "left", clickCount: 1 });
  await sleep(1500);
  l = await labels3d();
  check("ťahanie otočí truhlicu (štítok zámku I zmizne z pohľadu)", !l.includes("Zámok I – na rade"), JSON.stringify(l));
  await shot("2-po-otoceni");

  // odomknutie I cez 2D → natočenie k zámku II
  await unlock("I", FX.lockCode("I"));
  await sleep(1500);
  l = await labels3d();
  check("po odomknutí zámku I sa truhlica natočí k zámku II (štítok „Zámok II – na rade“)", l.includes("Zámok II – na rade"), JSON.stringify(l));
  await scrollToChest(); await shot("3-natocena-k-II");

  // F5: zámok I ostal odomknutý, pri vstupe natočená k II
  await enterChest();
  l = await labels3d();
  check("F5: zámok I odomknutý (2D), truhlica natočená k zámku II", (await rowState("I")).includes("odomknutý") && l.includes("Zámok II – na rade"), JSON.stringify(l));

  await unlock("II", FX.lockCode("II")); await sleep(1500);
  l = await labels3d();
  check("po zámku II natočenie k zámku III", l.includes("Zámok III – na rade"), JSON.stringify(l));
  await scrollToChest(); await shot("4-natocena-k-III");
  await unlock("III", FX.lockCode("III")); await sleep(1500);
  l = await labels3d();
  check("všetko odomknuté: natočenie dopredu ku kľúčovej dierke (Zámok II – odomknutý)", l.includes("Zámok II – odomknutý"), JSON.stringify(l));
  // od B4c-3 je otvorenie v 3D animované (3,6 s, v testovacom prehliadači pomalšie) – čakať na text najviac 8 s
  await clickText("Vložiť Zlatý kľúč"); await sleep(400);
  for (let t = 0; t < 8000 && !(await text()).includes("Posledný útržok, ktorý pátrač ukryl pod zámkami."); t += 200) await sleep(200);
  check("vloženie kľúča a otvorenie cez 2D ovládanie funguje aj s 3D (štvrtý útržok)", (await text()).includes("Posledný útržok, ktorý pátrač ukryl pod zámkami."));
  await scrollToChest(); await shot("5-otvorena");
  await enterChest();
  check("F5 po otvorení: 3D truhlica a karta útržku", await evaluate(`!!document.querySelector('canvas')`) && (await text()).includes("Posledný útržok, ktorý pátrač ukryl pod zámkami."));
}
check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 200));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
