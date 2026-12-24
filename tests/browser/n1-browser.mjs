// Prehliadač: N1 – scéna 9, mini hra „dátum na číselníkoch“ + tajná schránka, nápovedy, „Preskočiť“ (−10), F5.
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
});
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async expr => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
const shot = async name => { const r = await send("Page.captureScreenshot", { format: "png" }); writeFileSync(`${outDir}/${label}-${name}.png`, Buffer.from(r.result.data, "base64")); };
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const reduced = variant === "reduced";
const ITEM = "evidence-peace-seal";
const FX = await import("../tools/fixtures.mjs");
const DIGIT = FX.itemDigit(ITEM); // číslica zubu z dát (v teste nie je zapísaná)
const btn = t => `[...document.querySelectorAll('button')].find(b => b.textContent.trim() === ${JSON.stringify(t)} || b.getAttribute('aria-label') === ${JSON.stringify(t)})`;
async function tapEl(expr, wait = 400) {
  const c = await evaluate(`(() => { const b = ${expr}; if (!b) return null; b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
  if (!c) return false;
  for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: c[0], y: c[1], button: "left", clickCount: 1 });
  await sleep(wait); return true;
}
const tap = (t, wait) => tapEl(btn(t), wait);
const has = t => evaluate(`!!${btn(t)}`);
const saved = () => evaluate(`JSON.parse(localStorage.getItem('mysterium-progress-v2') || 'null')`);
const dlg = `document.querySelector('[data-minigame]')`;
const dialValues = () => evaluate(`[...document.querySelectorAll('[data-dial-value]')].map(e => e.textContent.trim())`);
const text = () => evaluate(`document.body.innerText.replace(/\\s+/g, ' ')`);
const waitFor = async (expr, ms = 8000) => { for (let i = 0; i < ms / 200; i++) { if (await evaluate(expr)) return true; await sleep(200); } return false; };

const base = JSON.parse(readFileSync(savePath, "utf8"));
const allItems = base.inventory;
const flags = Object.fromEntries(Object.entries(base.flags).filter(([k]) => !k.startsWith("finale-")));
const patch = { screen: "history", currentSceneIndex: 8, currentActId: "act-3", flags, foundCodeItemIds: (base.foundCodeItemIds ?? []).filter(i => i !== ITEM), revealedCodeItemIds: [], skippedCodeItemIds: [], minigameState: {}, score: 900 };
async function load(extra = {}) {
  await send("Page.navigate", { url: appUrl }); await sleep(2500);
  // nová návšteva (aj pamäť karty sa zmaže, od 24. 12. 2026) → úvod „Pokračovať v kapitole I“
  await evaluate(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(JSON.stringify({ ...base, ...patch, ...extra }))}); true`);
  await send("Page.reload"); await sleep(3000);
  await tap("Pokračovať v kapitole I", 2500);
  await evaluate(`window.__vib = []; navigator.vibrate = p => { window.__vib.push(p); return true; }; true`);
}
async function setDials(target) {
  for (let i = 0; i < 3; i++) {
    for (let k = 0; k < 40; k++) {
      const v = (await dialValues())[i];
      if (v === target[i]) break;
      await tapEl(`document.querySelector('[data-dial-index="${i}"] [data-dial-up]')`, 60);
    }
  }
}

await send("Page.enable"); await send("Runtime.enable");
if (reduced) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });

for (const [W, H] of [[320, 568], [360, 740]]) {
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: true });
  await load();
  check(`${W}: obrazovka príbehu miesta s „Prezrieť“`, await has("Prezrieť"));
  await tap("Prezrieť", 1200);
  check(`${W}: otvorí sa mini hra (dialóg)`, await evaluate(`!!${dlg} && ${dlg}.closest('[role=dialog]') !== null`));
  const t = await text();
  check(`${W}: úvod mini hry`, t.includes("Pečať mierovej listiny sa otvorí iba dátumom"));
  const dials = await evaluate(`[...document.querySelectorAll('[data-dial-index]')].map(d => { const u = d.querySelector('[data-dial-up]').getBoundingClientRect(), w = d.querySelector('[data-dial-down]').getBoundingClientRect(); return [Math.round(u.width), Math.round(u.height), Math.round(w.width), Math.round(w.height), d.querySelector('[data-dial-up]').getAttribute('aria-label')]; })`);
  check(`${W}: tri číselníky, šípky aspoň 44 × 44 px s popisom`, dials.length === 3 && dials.every(d => d[0] >= 44 && d[1] >= 44 && d[2] >= 44 && d[3] >= 44 && d[4]), JSON.stringify(dials));
  check(`${W}: bez posúvania do strany`, await evaluate(`document.documentElement.scrollWidth <= ${W}`));
  check(`${W}: „Preskočiť“ ešte nie je (najprv nápovedy)`, !(await has("Preskočiť (−10 bodov)")));
  if (W === 360) await shot("1-ciselniky");
}

// ===== nápovedy, F5
check("„Nápoveda“ 1", await tap("Nápoveda", 500) && (await text()).includes("Dátum je na pamätnej tabuli"));
await tapEl(`document.querySelector('[data-dial-index="1"] [data-dial-up]')`, 200);
const afterOne = await dialValues();
// F5 (od 24. 12. 2026) vráti rovno do hry, okno „Prezrieť“ je zavreté
await send("Page.reload"); await sleep(4500);
check("F5 v mini hre: rovno scéna, okno „Prezrieť“ zavreté", !(await text()).includes("Mám kód") && await evaluate(`!document.querySelector('[role="dialog"]')`));
await tap("Prezrieť", 1200);
check("F5: nastavenie číselníkov a prečítaná nápoveda ostali", JSON.stringify(await dialValues()) === JSON.stringify(afterOne) && (await text()).includes("Dátum je na pamätnej tabuli"), JSON.stringify(await dialValues()));
// zlý dátum
await setDials(["26", "XI", "1805"]);
await evaluate(`window.__vib = []; navigator.vibrate = p => { window.__vib.push(p); return true; }; true`);
await tap("Zlomiť pečať", 600);
check("zlý dátum (XI): pečať drží, číslica nie", (await text()).includes("Pečať drží") && !(await saved()).foundCodeItemIds.includes(ITEM));
check("zlý dátum: vibrácia", (await evaluate(`window.__vib.length`)) > 0);
// správny dátum
await setDials(["26", "XII", "1805"]);
check("nastavené 26 · XII · 1805", JSON.stringify(await dialValues()) === JSON.stringify(["26", "XII", "1805"]));
await evaluate(`window.__vib = []; true`);
const openStart = Date.now();
await tap("Zlomiť pečať", 300);
check("tajná schránka sa otvorí", await waitFor(`!!document.querySelector('[data-secret-compartment]')`, 3000));
// O2: nový vzhľad – pečať s vlastným znakom hry, západka, zámok, zub kľúča s vyrytou číslicou
const C = `document.querySelector('[data-secret-compartment]')`;
// Pri vypnutých animáciách sú v schránke dva obrázky (zatvorená a otvorená schránka); kontroluje sa posledný.
const ART = `[...document.querySelectorAll('[data-secret-compartment] svg.casket')].pop()`;
check("schránka: vosková pečať so znakom hry „M“ s kompasom (nie znak mesta)", await evaluate(`!!${ART}.querySelector('[data-compartment-seal] [data-seal-emblem="game"]') && ${ART}.querySelector('[data-seal-emblem]').textContent.includes('M') && !!${ART}.querySelector('[data-seal-emblem] [data-compass]')`));
check("schránka: západka, zámok s dierkou, kovanie s nitmi, pánty", await evaluate(`!!${ART}.querySelector('[data-compartment-latch]') && !!${ART}.querySelector('[data-compartment-lock] [data-keyhole]') && ${ART}.querySelectorAll('[data-rivet]').length >= 8 && ${ART}.querySelectorAll('[data-hinge]').length === 2`));
check("schránka: vnútri zamat a zub kľúča s vyrytou číslicou z dát", await evaluate(`!!${ART}.querySelector('[data-compartment-lining]') && !!${ART}.querySelector('[data-compartment-contents="keyTooth"] [data-key-part]') && ${ART}.querySelector('[data-engraved-digit]')?.textContent.trim() === ${JSON.stringify(DIGIT)}`));
check("schránka: svetlo, lúče a prach (najviac 8 zrniek)", await evaluate(`!!${ART}.querySelector('[data-compartment-glow]') && ${ART}.querySelectorAll('[data-dust]').length > 0 && ${ART}.querySelectorAll('[data-dust]').length <= 8`));
check("schránka sa zmestí na šírku obrazovky (360)", await evaluate(`(() => { const r = ${C}.querySelector('svg').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.width >= 240; })()`));
if (!reduced) {
  await sleep(250); await shot("2a-pecat-praska");
  await sleep(700); await shot("2b-veko");
}
const anim = await evaluate(`getComputedStyle(document.querySelector('[data-secret-compartment] [data-compartment-lid]')).animationName`);
check(reduced ? "vypnuté animácie: schránka bez animácie" : "schránka sa animovane otvára", reduced ? anim === "none" : anim !== "none", anim);
check("otvorenie: vibrácia", (await evaluate(`window.__vib.length`)) > 0);
await shot("2-schranka");
check("po otvorení: číslica z dát a zápis do zápisníka", await waitFor(`document.body.innerText.includes('Zapísané do zápisníka kódov (zámok III, miesto 3)')`, 6000));
const openMs = Date.now() - openStart;
check(reduced ? "vypnuté animácie: otvorenie krátke (do 1,6 s)" : "otvorenie trvá asi 2,6 s", reduced ? openMs <= 1600 : openMs >= 2500 && openMs <= 3600, `${openMs} ms`);
const s1 = await saved();
check("uložené: číslica nájdená, bez pokuty, nie preskočená", s1.foundCodeItemIds.includes(ITEM) && s1.score === 900 && !s1.revealedCodeItemIds.includes(ITEM) && !(s1.skippedCodeItemIds ?? []).includes(ITEM), JSON.stringify([s1.score]));
await shot("3-cislica");
check("„Hotovo“ zatvorí okno", await tap("Hotovo", 600) && !(await evaluate(`!!document.querySelector('[role=dialog]')`)));
await tap("Prezrieť", 1000);
check("znova „Prezrieť“ po nájdení: zub s číslicou, bez mini hry", !(await evaluate(`!!${dlg}`)) && (await text()).includes("Zapísané do zápisníka kódov"));
// 8. 12. 2026 (9a): v truhličke bol predmet, preto sa po hre ukáže zub kľúča, nie pokojná truhlička.
check("scéna 9 po hre: ukáže sa zub kľúča (nie truhlička)", !(await evaluate(`!!document.querySelector('[data-compartment-still]')`)) && await evaluate(`!!document.querySelector('[role=dialog] canvas, [role=dialog] [data-key-part]')`));

// ===== „Preskočiť“ po troch nápovedách
await load();
await tap("Prezrieť", 1200);
await tap("Nápoveda", 400); await tap("Nápoveda", 400); await tap("Nápoveda", 400);
check("tri stupne nápovedy (3. prezradí dátum)", (await text()).includes("Nastav 26 · XII · 1805."));
check("po 3. nápovede „Preskočiť (−10 bodov)“", await has("Preskočiť (−10 bodov)"));
await tap("Preskočiť (−10 bodov)", 500);
check("potvrdenie preskočenia", (await text()).includes("Preskočiť túto hru?"));
await tap("Áno, preskočiť", 300);
check("po preskočení: schránka a číslica", await waitFor(`document.body.innerText.includes('Zapísané do zápisníka kódov (zámok III, miesto 3)')`, 6000));
const s2 = await saved();
check("uložené: −10 bodov, preskočená, odhalená", s2.score === 890 && (s2.skippedCodeItemIds ?? []).includes(ITEM) && s2.revealedCodeItemIds.includes(ITEM), JSON.stringify([s2.score, s2.skippedCodeItemIds]));
check("pri číselníkoch nie je bezplatné preskočenie pre čítačku", !(await evaluate(`!!document.querySelector('[data-free-skip]')`)));

// ===== O2: 320 px, ťuknutie preskočí animáciu
await send("Emulation.setDeviceMetricsOverride", { width: 320, height: 568, deviceScaleFactor: 1, mobile: true });
await load();
await tap("Prezrieť", 1200);
await setDials(["26", "XII", "1805"]);
await tap("Zlomiť pečať", 150);
check("320: schránka sa otvorí a zmestí na šírku", await waitFor(`(() => { const s = document.querySelector('[data-secret-compartment] svg'); if (!s) return false; const r = s.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; })()`, 2000) && await evaluate(`document.documentElement.scrollWidth <= 320`));
await shot("4-schranka-320");
const skipStart = Date.now();
await tapEl(`document.querySelector('[data-secret-compartment] svg')`, 50);
check("ťuknutie na schránku: hneď koniec (číslica do 1,2 s)", await waitFor(`document.body.innerText.includes('Zapísané do zápisníka kódov (zámok III, miesto 3)')`, 4000) && Date.now() - skipStart <= 1200, `${Date.now() - skipStart} ms`);
const s3 = await saved();
check("po preskočení animácie: číslica nájdená bez pokuty", s3.foundCodeItemIds.includes(ITEM) && s3.score === 900 && !(s3.skippedCodeItemIds ?? []).includes(ITEM));

// ===== O2: plynulosť na spomalenom procesore (4×)
if (!reduced) {
  await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 2, mobile: true });
  await load();
  await tap("Prezrieť", 1200);
  await setDials(["26", "XII", "1805"]);
  await send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await evaluate(`window.__frames = []; (function f(t) { window.__frames.push(t); if (window.__frames.length < 2000) requestAnimationFrame(f); })(performance.now()); true`);
  await tap("Zlomiť pečať", 2400);
  const fr = await evaluate(`(() => { const f = window.__frames; const d = f.slice(1).map((t, i) => t - f[i]).sort((a, b) => a - b); return [d.length, Math.round(d[Math.floor(d.length / 2)]), Math.round(d[Math.floor(d.length * 0.95)]), Math.round(d[d.length - 1])]; })()`);
  await send("Emulation.setCPUThrottlingRate", { rate: 1 });
  check("spomalený procesor 4×: animácia plynulá (medián snímky do 34 ms)", fr && fr[1] <= 34, `snímok ${fr?.[0]}, medián ${fr?.[1]} ms, 95 % ${fr?.[2]} ms, najdlhšia ${fr?.[3]} ms`);
}

check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 300));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
