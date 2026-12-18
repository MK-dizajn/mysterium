// Prehliadač (dev server, 360 px): truhlica s tromi zámkami.
const FX = await import("../tools/fixtures.mjs");
const [, , appUrl, outDir, label, savePath, reduced] = process.argv;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const { writeFileSync, readFileSync } = await import("node:fs");
for (let i = 0; i < 40; i++) { try { await (await fetch(`http://127.0.0.1:9333/json/version`)).json(); break; } catch { await sleep(250); } }
const target = await (await fetch(`http://127.0.0.1:9333/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener("open", r));
let id = 0; const pending = new Map();
ws.addEventListener("message", e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } if (m.method === "Runtime.exceptionThrown") console.log("CHYBA V PREHLIADACI:", m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text); });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async expr => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
const shot = async name => { const r = await send("Page.captureScreenshot", { format: "png" }); writeFileSync(`${outDir}/${label}-${name}.png`, Buffer.from(r.result.data, "base64")); };
const clickText = text => evaluate(`(() => { const b = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === ${JSON.stringify(text)}); if (!b) return false; b.scrollIntoView({ block: "center" }); b.click(); return true; })()`);
const text = () => evaluate(`document.body.innerText`);
const scrollTo = sel => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); el?.scrollIntoView({ block: "center" }); return !!el; })()`);
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const lockState = lock => evaluate(`document.querySelector('[role=group][aria-label^="Zámok ${lock} –"]')?.getAttribute('aria-label') ?? ''`);
async function setDigit(lock, index, target) {
  for (let i = 0; i < 12; i++) {
    const current = await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find(b => (b.getAttribute('aria-label') ?? '').startsWith('Zámok ${lock}, číslica ${index}:')); return b ? Number(b.getAttribute('aria-label').split(': ')[1]) : -1; })()`);
    if (current === target) return true;
    await evaluate(`[...document.querySelectorAll('button')].find(b => (b.getAttribute('aria-label') ?? '').startsWith('Zámok ${lock}, číslica ${index}:')).click()`);
    await sleep(40);
  }
  return false;
}
const setCode = async (lock, code) => { for (let i = 0; i < 3; i++) await setDigit(lock, i + 1, Number(code[i])); };
const CHEST_TITLE = "truhlica starého pátrača";

await send("Page.enable"); await send("Runtime.enable");
// Od videa 3 (Strážca prináša truhlicu): video tu „chýba“ (404), k truhlici sa ide cez textovú náhradu a „Otvoriť truhlicu“.
ws.addEventListener("message", async e => { const m = JSON.parse(e.data); if (m.method !== "Fetch.requestPaused") return; await send("Fetch.fulfillRequest", { requestId: m.params.requestId, responseCode: 404, responseHeaders: [{ name: "Content-Type", value: "text/plain" }], body: "" }); });
await send("Fetch.enable", { patterns: [{ urlPattern: "*/videos/strazca-truhlica.mp4*", requestStage: "Request" }] });
await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 900, deviceScaleFactor: 1, mobile: true });
if (reduced === "reduced") await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
await send("Page.navigate", { url: appUrl }); await sleep(3000);
await evaluate(`localStorage.clear(); localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(readFileSync(savePath, "utf8"))}); true`);
await send("Page.reload"); await sleep(3000);
await evaluate(`[...document.querySelectorAll('button')].find(b => ['Pokračovať', 'Pokračovať v pátraní'].includes(b.textContent.trim()))?.click()`); await sleep(1000);
await clickText("Otvoriť truhlicu"); await sleep(1200);
check("„Otvoriť truhlicu“ vedie na obrazovku truhlice", (await text()).toLowerCase().includes(CHEST_TITLE));
check("úvod z dát", (await text()).includes("Tri zámky, tri trojice číslic."));
check("kódy sa nikde nezobrazujú", !FX.anyLockCodeRegex().test((await text()).replace(/\n/g, " ")) || false);
// od B4c-1 má zámok na rade pre čítačku stav „na rade“
check("na začiatku: zámok I na rade (nie odomknutý), zámok III sa nedá meniť", (await lockState("I")).includes("na rade") && await evaluate(`[...document.querySelectorAll('button')].filter(b => (b.getAttribute('aria-label') ?? '').includes('Zámok III, číslica')).every(b => b.disabled)`));
const small = await evaluate(`[...document.querySelectorAll('main button, button')].filter(b => b.offsetParent && !b.closest('header')).map(b => { const r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), (b.getAttribute('aria-label') ?? b.textContent).trim().slice(0, 30)]; }).filter(([w, h]) => w < 44 || h < 44)`);
check("všetky tlačidlá na obrazovke aspoň 44 × 44 px", small.length === 0, JSON.stringify(small.slice(0, 4)));
check("bez vodorovného posúvania na 360 px", await evaluate(`document.documentElement.scrollWidth <= 360`));
await evaluate(`window.scrollTo(0, 0); true`); await shot("1-truhlica");

// zlý kód
await clickText("Odomknúť zámok"); await sleep(400);
const wrongText = await text();
check("zlý kód: „Zámok sa ani nepohol. Niektorá číslica nesedí.“", wrongText.includes("Zámok sa ani nepohol. Niektorá číslica nesedí."));
check("zlý kód: zámok I ostal neodomknutý (na rade) a nič neoznačuje zlú číslicu", (await lockState("I")).includes("na rade") && !(await evaluate(`!!document.querySelector('[aria-invalid="true"]')`)));
await scrollTo('[role=group][aria-label^="Zámok I –"]'); await shot("2-zly-kod");

// správny kód I
await setCode("I", FX.lockCode("I")); await clickText("Odomknúť zámok"); await sleep(400);
// od B4c-2 nový text hlášky
check("správny kód I: „Gratulujem, zámok sa otvoril. Pokračuj ďalším zámkom.“, zámok I odomknutý", (await text()).includes("Gratulujem, zámok sa otvoril. Pokračuj ďalším zámkom.") && (await lockState("I")).includes("odomknutý"));
await send("Page.reload"); await sleep(3000);
await evaluate(`[...document.querySelectorAll('button')].find(b => ['Pokračovať', 'Pokračovať v pátraní'].includes(b.textContent.trim()))?.click()`); await sleep(1000);
check("F5: obrazovka truhlice, zámok I ostal odomknutý, na rade II", (await text()).toLowerCase().includes(CHEST_TITLE) && (await lockState("I")).includes("odomknutý") && await evaluate(`[...document.querySelectorAll('button')].some(b => (b.getAttribute('aria-label') ?? '').startsWith('Zámok II, číslica 1') && !b.disabled)`));

// zápisník: Prezrieť
const inspectBtn = await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find(b => (b.getAttribute('aria-label') ?? '').startsWith('Prezrieť:')); if (!b) return ''; const l = b.getAttribute('aria-label'); b.scrollIntoView({ block: "center" }); return l; })()`);
await shot("3-zapisnik");
await evaluate(`[...document.querySelectorAll('button')].find(b => (b.getAttribute('aria-label') ?? '').startsWith('Prezrieť:'))?.click()`); await sleep(1800);
check("zápisník na obrazovke truhlice: „Prezrieť“ otvorí predmet", inspectBtn !== "" && await evaluate(`!!document.querySelector('[role=dialog]')`), inspectBtn);
await evaluate(`[...document.querySelectorAll('[role=dialog] button')].find(b => b.textContent.trim() === 'Zavrieť')?.click()`); await sleep(600);
check("po zatvorení predmetu je hráč stále pri truhlici", !(await evaluate(`!!document.querySelector('[role=dialog]')`)) && (await text()).toLowerCase().includes(CHEST_TITLE));

// zámky II a III, kľúč
await setCode("II", FX.lockCode("II")); await clickText("Odomknúť zámok"); await sleep(300);
await setCode("III", FX.lockCode("III")); await clickText("Odomknúť zámok"); await sleep(300);
check("všetky zámky odomknuté, objaví sa „Vložiť Zlatý kľúč“", (await lockState("III")).includes("odomknutý") && await evaluate(`[...document.querySelectorAll('button')].some(b => b.textContent.trim() === 'Vložiť Zlatý kľúč')`));
await clickText("Vložiť Zlatý kľúč"); await sleep(250);
if (reduced === "reduced") {
  check("vypnuté animácie: veko je hneď otvorené a útržok hneď viditeľný", (await text()).includes("Posledný útržok, ktorý pátrač ukryl pod zámkami."));
  check("vypnuté animácie: nič sa nehýbe", await evaluate(`document.getAnimations().filter(a => a.playState === 'running').length === 0`), String(await evaluate(`document.getAnimations().filter(a => a.playState === 'running').length`)));
} else {
  await scrollTo('.finale-chest'); await sleep(500); await shot("4-kluc-veko");
  await sleep(2200);
  // od B4c-3 je otvorenie v 3D animované (3,6 s, v testovacom prehliadači pomalšie) – čakať najviac 8 s
  for (let t = 0; t < 8000 && !(await text()).includes("Posledný útržok, ktorý pátrač ukryl pod zámkami."); t += 200) await sleep(200);
}
check("otvorenie: text a štvrtý útržok z dát", (await text()).includes("Veko sa pomaly dvíha.") && (await text()).includes("Posledný útržok, ktorý pátrač ukryl pod zámkami."));
await scrollTo('.finale-chest'); await shot("5-otvorena");
const frag4 = async () => evaluate(`JSON.parse(localStorage.getItem("mysterium-progress-v2")).inventory.filter(i => i.id === "torn-photo-fragment-chest").length`);
check("štvrtý útržok v uložení práve raz", (await frag4()) === 1);
await send("Page.reload"); await sleep(3000);
await evaluate(`[...document.querySelectorAll('button')].find(b => ['Pokračovať', 'Pokračovať v pátraní'].includes(b.textContent.trim()))?.click()`); await sleep(1200);
check("F5 po otvorení: otvorená truhlica s útržkom a tlačidlom pokračovania", (await text()).includes("Posledný útržok, ktorý pátrač ukryl pod zámkami.") && await evaluate(`[...document.querySelectorAll('button')].some(b => b.textContent.trim() === 'Prijať útržok')`)); // nápis od D5
await clickText("Prijať útržok"); await sleep(1000);
check("„Prijať útržok a pokračovať“ vedie na fotografiu (od B5), útržok stále raz", (await text()).toLowerCase().includes("historická fotografia") && (await frag4()) === 1);
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
