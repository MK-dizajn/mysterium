// Prehliadač: krok T5a – nová 2D záloha truhlice (?bez3d): znak hry, tri zámky s okienkami koliesok,
// zlý a správny kód, spony, Zlatý kľúč, otvorenie 4,5 s, útržok, F5; pri vypnutých animáciách okamžite.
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
  const ok = await evaluate(`(() => { const b = ${expr}; if (!b) return false; b.scrollIntoView({ block: "center" }); b.click(); return true; })()`);
  await sleep(wait); return ok;
}
const chest = (attr) => evaluate(`document.querySelector('[data-chest-2d]')?.dataset.${attr} ?? null`);
const plateDigits = n => evaluate(`[...document.querySelectorAll('[data-lock-2d="${n}"] [data-dial-digit]')].map(t => t.textContent).join('')`);
const lockState = n => evaluate(`document.querySelector('[data-lock-2d="${n}"]')?.dataset.lockState ?? null`);

// Uloženie pri Strážcovi + všetky číslice nájdené (zápisník ich ukáže).
const base = JSON.parse(readFileSync(savePath, "utf8"));
const save = { ...base, foundCodeItemIds: base.inventory.filter(i => i.secretCode).map(i => i.id) };

await send("Page.enable"); await send("Runtime.enable");
await send("Fetch.enable", { patterns: [{ urlPattern: "*/videos/strazca-truhlica.mp4*", requestStage: "Request" }] });
await send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__vib = []; navigator.vibrate = p => { window.__vib.push(p); return true; };` });
await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 900, deviceScaleFactor: 1, mobile: true });
if (reduced) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
async function enter(withSave = true) {
  await send("Page.navigate", { url: appUrl + "?bez3d" }); await sleep(2500);
  if (withSave) await evaluate(`localStorage.clear(); localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(JSON.stringify(save))}); true`);
  // nová návšteva (pamäť karty sa zmaže, od 24. 12. 2026) → úvod „Pokračovať v kapitole I“
  await evaluate(`sessionStorage.clear(); true`);
  await send("Page.reload"); await sleep(3500);
  await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('Pokračovať'))?.click(); true`); await sleep(1500);
  await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Otvoriť truhlicu')?.click(); true`); await sleep(2500);
}
await enter();

// 1) vzhľad
check("2D truhlica (bez 3D plátna)", await evaluate(`!!document.querySelector('[data-chest-2d]') && !document.querySelector('canvas')`));
check("znak hry na veku aj vpredu (M s kompasom), nie znak mesta", await evaluate(`!!document.querySelector('[data-chest-emblem="lid"] [data-compass]') && !!document.querySelector('[data-chest-emblem="front"] [data-compass]') && [...document.querySelectorAll('[data-chest-emblem] text')].every(t => t.textContent === 'M')`));
check("tri zámky s tromi okienkami koliesok", await evaluate(`[0,1,2].every(n => document.querySelectorAll('[data-lock-2d="' + n + '"] [data-dial-digit]').length === 3)`));
check("zámok I na rade, II a III zamknuté", (await lockState(0)) === "next" && (await lockState(1)) === "closed" && (await lockState(2)) === "closed");
check("spony zatvorené", (await chest("hasps")) === "closed");
check("bez staršej 2D truhlice (smajlíky 🔒)", !(await text()).includes("🔒"));
const sizes = await evaluate(`[...document.querySelectorAll('[data-lock-button]')].map(b => { const r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; })`);
check("ťukacie plochy zámkov aspoň 44 × 44 px (360 px)", sizes?.length === 3 && sizes.every(([w, h]) => w >= 44 && h >= 44), JSON.stringify(sizes));
await shot("1-zatvorena");

// 2) ťuknutie na zámok II → posun ku kolieskam a zvýraznenie
await tapEl(`document.querySelector('[data-lock-button="1"]')`, 900);
check("ťuknutie na zámok II zvýrazní jeho riadok s kolieskami", await evaluate(`(() => { const r = document.querySelector('[data-lock-row="1"]'); if (!r) return false; const b = r.getBoundingClientRect(); return /ring-4/.test(r.className) && b.top < innerHeight && b.bottom > 0; })()`));

// číslice zo zápisníka
const codes = await evaluate(`["I","II","III"].map(l => [...(document.querySelector('[role=group][aria-label="Zámok ' + l + '"]')?.querySelectorAll('.sr-only') ?? [])].map(s => s.textContent.split(': ')[1]))`);
check("zápisník ukazuje číslice všetkých troch zámkov", codes?.every(c => c.length === 3 && c.every(d => /^\d$/.test(d))));
async function setDigits(lockLabel, digits) {
  for (let w = 0; w < 3; w++) {
    for (let k = 0; k < 10; k++) {
      const v = await evaluate(`(() => { const e = [...document.querySelectorAll('[aria-label^="Zámok ${lockLabel}, číslica ${w + 1}: "]')].pop(); return e ? Number(e.getAttribute('aria-label').split(': ')[1]) : -1; })()`);
      if (v === Number(digits[w])) break;
      await evaluate(`[...document.querySelectorAll('button[aria-label="Zvýšiť: Zámok ${lockLabel}, číslica ${w + 1}"]')].pop()?.click(); true`); await sleep(30);
    }
  }
}

// 3) zlý kód zámku I
const wrong = codes[0].map(d => String((Number(d) + 1) % 10));
await setDigits("I", wrong); await sleep(200);
check("okienka zámku I ukazujú nastavené číslice", (await plateDigits(0)) === wrong.join(""), await plateDigits(0));
// najväčšie vychýlenie zámku I počas pokusu (sledovanie zmien kresby)
await evaluate(`(() => { window.__shake = 0; const read = () => { const g = document.querySelector('[data-lock-2d="0"]'); const x = Math.abs(parseFloat((g?.getAttribute('transform') ?? '').slice(10))) || 0; if (x > window.__shake) window.__shake = x; }; new MutationObserver(read).observe(document.querySelector('[data-chest-2d]'), { attributes: true, childList: true, subtree: true }); return true; })()`);
await tapEl(btn("Odomknúť zámok"), 700);
const maxShake = await evaluate(`window.__shake`);
check("zlý kód: hláška, zámok ostáva zamknutý", (await text()).includes("Niektorá číslica nesedí") && (await lockState(0)) === "next");
check(reduced ? "vypnuté animácie: zámok sa netrasie" : "zlý kód: zámok sa zatrasie", reduced ? maxShake === 0 : maxShake >= 1, String(maxShake));
check("po zatrasení zámok znova v pokoji", (await evaluate(`document.querySelector('[data-lock-2d="0"]')?.getAttribute('transform')`)) === "translate(0.00 0.00)");

// 4) správne kódy I, II, III
const t0 = {};
for (const [n, l] of [[0, "I"], [1, "II"], [2, "III"]]) {
  await setDigits(l, codes[n]); await sleep(150);
  await evaluate(`window.__vib = []; true`);
  await tapEl(btn("Odomknúť zámok"), 60);
  t0[n] = Date.now();
  if (n === 0 && !reduced) { await sleep(400); await shot("2-otvaranie-zamku"); }
  await sleep(reduced ? 300 : 1300);
  check(`zámok ${l}: odomknutý`, (await lockState(n)) === "open");
}
// spony: po treťom zámku (1,1 s) sa povolia (0,8 s), až potom „Vložiť Zlatý kľúč“
let tReleased = -1;
const keyBtnEarly = await evaluate(`!!${btn("Vložiť Zlatý kľúč")}`);
for (let i = 0; i < 60; i++) { if ((await chest("hasps")) === "released") { tReleased = Date.now() - t0[2]; break; } await sleep(100); }
check(reduced ? "vypnuté animácie: spony povolené hneď" : "spony sa povolia asi 1,9 s po treťom zámku", reduced ? tReleased >= 0 && tReleased <= 700 : tReleased >= 1500 && tReleased <= 3500, `${tReleased} ms`);
check("„Vložiť Zlatý kľúč“ až po povolení spôn", reduced || !keyBtnEarly);
await sleep(300);
check("tlačidlo „Vložiť Zlatý kľúč“", await evaluate(`!!${btn("Vložiť Zlatý kľúč")}`));
await shot("3-spony");

// 5) otvorenie
await evaluate(`window.__vib = []; window.__anim = []; true`);
const tOpen = Date.now();
await tapEl(btn("Vložiť Zlatý kľúč"), 50);
if (!reduced) {
  await sleep(1000); check("kľúč pri dierke", await evaluate(`!!document.querySelector('[data-chest-key]')`)); await shot("4-kluc");
  await sleep(1600); await shot("5-veko");
}
let tDone = -1;
for (let i = 0; i < 90; i++) { if ((await chest("opening")) === "open" && (await evaluate(`!!${btn("Prijať útržok")}`))) { tDone = Date.now() - tOpen; break; } await sleep(100); }
check(reduced ? "vypnuté animácie: truhlica otvorená hneď" : "otvorenie trvá asi 4,5 s", reduced ? tDone >= 0 && tDone <= 900 : tDone >= 4300 && tDone <= 8000, `${tDone} ms`);
check("štvrtý útržok fotografie nad truhlicou", await evaluate(`!!document.querySelector('[data-chest-fragment] [data-photo-piece]')`));
check("svetlo zvnútra svieti", Number(await evaluate(`document.querySelector('[data-chest-light]')?.getAttribute('opacity')`)) === 1);
check(reduced ? "vypnuté animácie: vibrácia otvorenia ostáva" : "vibrácie počas otvárania (kľúč, veko)", (await evaluate(`window.__vib.length`)) >= (reduced ? 1 : 2), String(await evaluate(`window.__vib.length`)));
check("po otvorení už žiadna animácia nebeží", (await chest("animating")) === "0");
await shot("6-otvorena");

// 6) F5: otvorená truhlica ostáva otvorená (od 24. 12. 2026 rovno, bez úvodu)
await send("Page.reload"); await sleep(6000);
check("F5: truhlica otvorená, bez animácie", (await chest("opening")) === "open" && (await chest("animating")) === "0" && !(await evaluate(`!!document.querySelector('[data-lock-button]')`)));

// 7) úzky telefón 320 px: plochy zámkov
await send("Emulation.setDeviceMetricsOverride", { width: 320, height: 800, deviceScaleFactor: 1, mobile: true });
await enter(); await sleep(500);
const sizes320 = await evaluate(`[...document.querySelectorAll('[data-lock-button]')].map(b => { const r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; })`);
check("320 px: ťukacie plochy zámkov aspoň 44 × 44 px, bez vodorovného posúvania", sizes320?.length === 3 && sizes320.every(([w, h]) => w >= 44 && h >= 44) && await evaluate(`document.documentElement.scrollWidth <= innerWidth`), JSON.stringify(sizes320));

check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 300));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close(); process.exit(0);
