// Prehliadač: D4 – lišta „Späť“, kompaktný Inventár, pojmy predmet/artefakt, navigácia.
// režim: "3d" (zapnuté animácie) alebo "reduced"
const [, , appUrl, outDir, label, savePath, variant = "3d"] = process.argv;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const { writeFileSync, readFileSync } = await import("node:fs");
for (let i = 0; i < 40; i++) { try { await (await fetch(`http://127.0.0.1:9333/json/version`)).json(); break; } catch { await sleep(250); } }
const target = await (await fetch(`http://127.0.0.1:9333/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener("open", r));
let id = 0; const pending = new Map(); const errors = [];
ws.addEventListener("message", e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text); });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async expr => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
const shot = async (name, full = false) => {
  let params = { format: "png" };
  if (full) { const lm = await send("Page.getLayoutMetrics"); params = { ...params, captureBeyondViewport: true, clip: { x: 0, y: 0, width: lm.result.cssContentSize.width, height: Math.min(lm.result.cssContentSize.height, 4000), scale: 1 } }; }
  const r = await send("Page.captureScreenshot", params); writeFileSync(`${outDir}/${label}-${name}.png`, Buffer.from(r.result.data, "base64"));
};
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const reduced = variant === "reduced";
const base = JSON.parse(readFileSync(savePath, "utf8"));
const HIDDEN_ID = "evidence-zero-kilometre-token"; // jeden predmet s ešte nenájdenou číslicou
const common = { currentSceneIndex: 0, currentActId: "act-1", returnScreen: "puzzle", foundCodeItemIds: base.inventory.filter(i => i.secretCode && i.id !== HIDDEN_ID).map(i => i.id), revealedCodeItemIds: [] };
const INTRO = "Počas pátrania budeš nachádzať predmety. Prezri si ich pozorne, niektoré skrývajú viac, než sa zdá.";

const findBtn = t => `[...document.querySelectorAll('button')].filter(b => b.offsetParent !== null || getComputedStyle(b).position === 'fixed').filter(b => b.textContent.replace(/\\s+/g, ' ').trim() === ${JSON.stringify(t)})`;
const click = async (t, wait = 1200) => { const ok = await evaluate(`(() => { const b = ${findBtn(t)}[0]; if (!b) return false; b.click(); return true; })()`); await sleep(wait); return ok; };
const bodyText = () => evaluate(`document.body.innerText.replace(/\\s+/g, ' ')`);
const noHScroll = w => evaluate(`document.documentElement.scrollWidth <= ${w}`);
// tlačidlo prilepené dole: viditeľné celé a jeho spodok pri spodku obrazovky
const barInfo = t => evaluate(`(() => { const all = ${findBtn(t)}; const b = all[0]; if (!b) return null; const r = b.getBoundingClientRect(); return { count: all.length, h: Math.round(r.height), w: Math.round(r.width), top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight, inView: r.top >= 0 && r.bottom <= innerHeight, nearBottom: innerHeight - r.bottom <= 40, bg: getComputedStyle(b).backgroundColor }; })()`);
const scrollEnd = async () => { await evaluate(`window.scrollTo(0, document.documentElement.scrollHeight); true`); await sleep(500); };
const scrollTop = async () => { await evaluate(`window.scrollTo(0, 0); true`); await sleep(400); };

async function load(patch, w, h) {
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 640 });
  await send("Page.navigate", { url: appUrl }); await sleep(2500);
  // nová návšteva (aj pamäť karty sa zmaže, od 24. 12. 2026) → úvod „Pokračovať v kapitole I“
  await evaluate(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(JSON.stringify({ ...base, ...common, ...patch }))}); true`);
  await send("Page.reload"); await sleep(3000);
  await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Pokračovať v kapitole I')?.click()`); await sleep(2500);
}
async function checkBar(name, t, w) {
  await scrollTop();
  let b = await barInfo(t);
  check(`${name}: „${t}“ prilepené dole hneď (aspoň 44 px, iba raz)`, b && b.count === 1 && b.inView && b.nearBottom && b.h >= 44, JSON.stringify(b));
  await scrollEnd();
  b = await barInfo(t);
  check(`${name}: „${t}“ viditeľné aj na konci zoznamu`, b && b.inView && b.h >= 44, JSON.stringify(b));
  check(`${name}: bez vodorovného posúvania`, await noHScroll(w));
  return b;
}

await send("Page.enable"); await send("Runtime.enable");
// Video Strážcu (B) nahrádza písaný rozhovor; tu „chýba“ (404), aby sa ukázal písaný rozhovor.
ws.addEventListener("message", async e => { const m = JSON.parse(e.data); if (m.method !== "Fetch.requestPaused") return; await send("Fetch.fulfillRequest", { requestId: m.params.requestId, responseCode: 404, responseHeaders: [{ name: "Content-Type", value: "text/plain" }], body: "" }); });
await send("Fetch.enable", { patterns: [{ urlPattern: "*/videos/strazca-michalska-brana.mp4*", requestStage: "Request" }] });
if (reduced) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
const sizes = reduced ? [[360, 740]] : [[320, 568], [360, 740], [768, 1024]];
for (const [w, h] of sizes) {
  console.log(`\n--- ${w} × ${h}${reduced ? " (vypnuté animácie)" : ""}`);
  // ===== Inventár
  await load({ screen: "inventory" }, w, h);
  const height = await evaluate(`document.documentElement.scrollHeight`);
  console.log(`     výška Inventára: ${height} px`);
  if (w === 360) check("Inventár: výška pod 2 000 px (dnes asi 6 900)", height < 2000, `${height} px`);
  let t = await bodyText();
  check(`${w}: Inventár – „Nájdené predmety“ a úvodná veta`, t.toLowerCase().includes("nájdené predmety") && t.includes(INTRO), t.slice(0, 120));
  check(`${w}: Inventár – bez „Tajný údaj“, „Dôkaz“, „skrytá“, „Ťukni na predmet“`, !/Tajný údaj|Dôkaz|skrytá|Ťukni na predmet/i.test(t));
  await checkBar("Inventár", "Späť k pátraniu", w);
  await scrollTop();
  if (w === 360) await shot("inventar"), await shot("inventar-cely", true);
  if (w !== 360) { await shot(`${w}-inventar`); continue; }
  // riadky
  try {
  const rows = await evaluate(`[...document.querySelectorAll('[aria-expanded]')].length`);
  check("Inventár: jeden rozbaľovací riadok na predmet", rows === base.inventory.length, `${rows} z ${base.inventory.length}`);
  const rowInfo = await evaluate(`(() => { const out = {}; document.querySelectorAll('[data-inventory-row]').forEach(r => out[r.getAttribute('data-inventory-row')] = r.innerText.replace(/\\s+/g, ' ')); return out; })()`);
  const codeIds = base.inventory.filter(i => i.secretCode).map(i => i.id);
  const foundShown = codeIds.filter(i => i !== HIDDEN_ID).every(i => (rowInfo?.[i] ?? "").includes("Číslica nájdená"));
  check("Inventár: „Číslica nájdená“ pri každom predmete s nájdenou číslicou", foundShown, JSON.stringify(codeIds.filter(i => !(rowInfo?.[i] ?? "").includes("Číslica nájdená"))));
  check("Inventár: pri nenájdenej číslici žiadny stav (nič o číslici)", rowInfo?.[HIDDEN_ID] !== undefined && !/Číslica/i.test(rowInfo[HIDDEN_ID]), rowInfo?.[HIDDEN_ID]);
  check("Inventár: predmety bez číslice nemajú stav", base.inventory.filter(i => !i.secretCode).every(i => !/Číslica/.test(rowInfo?.[i.id] ?? "x")));
  // rozbalenie ťuknutím
  const toggle = id => `document.querySelector('[data-inventory-row="${id}"] [aria-expanded]')`;
  await evaluate(`${toggle(HIDDEN_ID)}.click(); true`); await sleep(400);
  let row = await evaluate(`({ exp: ${toggle(HIDDEN_ID)}.getAttribute('aria-expanded'), text: document.querySelector('[data-inventory-row="${HIDDEN_ID}"]').innerText.replace(/\\s+/g, ' ') })`);
  const desc = base.inventory.find(i => i.id === HIDDEN_ID).description.slice(0, 30);
  check("Inventár: ťuknutie rozbalí podrobnosti (druh, popis)", row.exp === "true" && row.text.includes(desc) && /Predmet|Dokument|Symbol|Útržok/i.test(row.text), row.text.slice(0, 120));
  await shot("inventar-rozbaleny");
  await evaluate(`${toggle(HIDDEN_ID)}.click(); true`); await sleep(400);
  row = await evaluate(`({ exp: ${toggle(HIDDEN_ID)}.getAttribute('aria-expanded'), text: document.querySelector('[data-inventory-row="${HIDDEN_ID}"]').innerText })`);
  check("Inventár: druhé ťuknutie zbalí", row.exp === "false" && !row.text.includes(desc));
  // klávesnica
  await evaluate(`${toggle(HIDDEN_ID)}.focus(); true`);
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 }); await sleep(400);
  check("Inventár: rozbalenie klávesou Enter", (await evaluate(`${toggle(HIDDEN_ID)}.getAttribute('aria-expanded')`)) === "true");
  // „Stopa: …“ v podrobnostiach
  await evaluate(`document.querySelectorAll('[aria-expanded="false"]').forEach(b => b.click()); true`); await sleep(500);
  check("Inventár: podrobnosti ukazujú „Stopa: …“", (await bodyText()).includes("Stopa:"));
  await evaluate(`document.querySelectorAll('[aria-expanded="true"]').forEach(b => b.click()); true`); await sleep(400);
  // tlačidlá v riadku aspoň 44 px
  const small = await evaluate(`[...document.querySelectorAll('[data-inventory-row] button')].map(b => Math.round(b.getBoundingClientRect().height)).filter(x => x > 0 && x < 44)`);
  check("Inventár: všetky tlačidlá v riadkoch aspoň 44 px", small.length === 0, JSON.stringify(small));
  // Prezrieť
  const pr = await evaluate(`(() => { const b = [...document.querySelectorAll('[data-inventory-row="${HIDDEN_ID}"] button')].find(b => b.textContent.trim() === 'Prezrieť'); if (!b) return false; b.click(); return true; })()`); await sleep(2000);
  check("Inventár: „Prezrieť“ v riadku otvorí okno predmetu", pr && (await evaluate(`!!${findBtn("Zavrieť")}[0] || !!${findBtn("Hotovo")}[0]`)));
  await click("Zavrieť", 1200);
  // Prečítať zápis
  await click("Prečítať zápis", 1500);
  check("Inventár: „Prečítať zápis“ otvorí papier", await evaluate(`!!document.querySelector('[role=dialog] [data-detective-paper]')`));
  await evaluate(`[...document.querySelectorAll('[role=dialog] button')].find(b => b.textContent.trim() === 'Zavrieť')?.click(); true`); await sleep(800);
  } catch (err) { check("Inventár: riadky (časť testu spadla)", false, String(err).slice(0, 120)); }
  // späť
  check("Inventár: lišta vráti na úlohu", await click("Späť k pátraniu", 2000) && (await bodyText()).toLowerCase().includes("tvoja úloha"));

  // ===== Artefakty
  await load({ screen: "artifacts" }, w, h);
  check("Artefakty: „Prečítať príbeh miesta“", (await bodyText()).toLowerCase().includes("prečítať príbeh miesta"));
  await checkBar("Artefakty", "Späť k pátraniu", w);
  await scrollTop(); await shot("artefakty");
  await evaluate(`document.querySelector('main button')?.click(); true`); await sleep(400);
  const ab = await barInfo("Späť na artefakty");
  check("Detail artefaktu: „Späť na artefakty“ hneď (nie po 1,5 s), prilepené dole, aspoň 44 px", ab && ab.inView && ab.nearBottom && ab.h >= 44, JSON.stringify(ab));
  await sleep(2000); // po dobehnutí prechodov
  // Známy nález P2 z auditu D1 (3D prechod stránky artefaktu), nie súčasť D4 – iba výpis.
  console.log(`INFO Detail artefaktu: šírka stránky ${await evaluate(`document.documentElement.scrollWidth`)} px pri ${w} px (známy nález z auditu)`);
  await sleep(1500); await shot("artefakt-detail");
  check("Detail artefaktu: „Späť na artefakty“ vráti na zoznam", await click("Späť na artefakty", 1500) && (await bodyText()).toLowerCase().includes("prečítať príbeh miesta"));
  check("Artefakty: lišta vráti na úlohu", await click("Späť k pátraniu", 2000) && (await bodyText()).toLowerCase().includes("tvoja úloha"));

  // ===== Úlohy
  await load({ screen: "quests" }, w, h);
  check("Úlohy: bez horného „← Späť k pátraniu“", !(await bodyText()).includes("←"));
  await checkBar("Úlohy", "Späť k pátraniu", w);
  await scrollTop(); await shot("ulohy");
  check("Úlohy: lišta vráti na úlohu", await click("Späť k pátraniu", 2000) && (await bodyText()).toLowerCase().includes("tvoja úloha"));

  // ===== Rozhovor
  const flags = { ...base.flags }; delete flags.talked_to_michalska_guardian; delete flags.read_detective_note_nulty_bod;
  await load({ screen: "puzzle", flags }, w, h);
  await click("Osloviť Strážcu", 2500);
  const nb = await checkBar("Rozhovor", "Späť k pátraniu", w);
  const primaryBg = await evaluate(`(() => { const b = document.createElement('button'); b.className = 'bg-amber-400'; document.body.appendChild(b); const c = getComputedStyle(b).backgroundColor; b.remove(); return c; })()`);
  check("Rozhovor: lišta v nevýraznom štýle (nie zlaté tlačidlo)", nb && nb.bg !== primaryBg, `${nb?.bg} vs ${primaryBg}`);
  await scrollTop(); await shot("rozhovor");
  check("Rozhovor: lišta vráti k pátraniu (Brána mlčí)", await click("Späť k pátraniu", 1500) && (await bodyText()).includes("Brána mlčí"));

  // ===== História scény: rozlíšiteľné ikony
  await load({ screen: "history" }, w, h);
  const icons = await evaluate(`(() => { const find = t => { const h = [...document.querySelectorAll('h2,h3,p,span')].find(e => e.textContent.trim() === t); if (!h) return null; let c = h; for (let i = 0; i < 6 && c; i++) { c = c.parentElement; const ic = c?.querySelector('[aria-hidden="true"]'); if (ic && ic.textContent.trim()) return ic.textContent.trim(); } return null; }; return { art: find('Získaný artefakt'), item: find('Nový predmet'), old: !!find('Nová odmena') }; })()`);
  check("História: karty „Získaný artefakt“ 📖 a „Nový predmet“ 🔎 majú rôzne ikony", icons.art === "📖" && icons.item === "🔎" && !icons.old, JSON.stringify(icons));
  await shot("historia", true);

  // ===== Koniec etapy (1 predmet → správny tvar)
  const act1 = ["evidence-zero-kilometre-token", "evidence-brass-house-token"];
  await load({ screen: "actTransition", inventory: base.inventory.filter(i => !act1.includes(i.id)) }, w, h);
  t = await bodyText();
  check("Koniec etapy: „Predmety zhromaždené“ a „…našiel 1 predmet. Každý z nich ukrýva jednu číslicu kódu.“", /predmety zhromaždené/i.test(t) && t.includes("našiel 1 predmet.") && t.includes("Každý z nich ukrýva jednu číslicu kódu.") && !/dôkaz/i.test(t), t.slice(t.indexOf("V tejto etape"), t.indexOf("V tejto etape") + 90));
  await load({ screen: "actTransition" }, w, h);
  t = await bodyText();
  check("Koniec etapy: „…našiel 3 predmety.“", t.includes("našiel 3 predmety."));
  await shot("koniec-etapy", true);

  // ===== Úloha: zlá odpoveď
  await load({ screen: "puzzle" }, w, h);
  await evaluate(`(() => { const i = document.querySelector('input'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, 'Praha'); i.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`); await sleep(300);
  await click("Overiť", 800);
  check("Úloha: „Táto odpoveď zatiaľ nesedí.“", (await bodyText()).includes("Táto odpoveď zatiaľ nesedí."));
}
check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 200));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
