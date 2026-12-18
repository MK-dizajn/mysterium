// Prehliadač: D3a – zápis od pátrača ako papier v kóde (text v HTML, rukopis, náklon, bez nekonečných animácií).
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
const flags = { ...base.flags, talked_to_michalska_guardian: true }; delete flags.read_detective_note_nulty_bod;
const notePatch = { screen: "puzzle", currentSceneIndex: 0, currentActId: "act-1", flags };
const P = ["Ak toto čítaš, znamená to, že som zlyhal.", "Brána je iba začiatok. Nultý bod ti ukáže smer", "Mesto si pamätá. Počúvaj ticho medzi kameňmi.", "Hľadal som kľúč, ktorý mesto ukrylo po kúskoch."];
const SK = "ľĽťŤďĎňŇôÔŕŔĺĹčČšŠžŽýÝáÁíÍéÉúÚäÄ";

const CONTRAST = `(el) => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
  const parse = c => { if (!c || c === 'transparent') return null; cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const [r, g, b, a] = cx.getImageData(0, 0, 1, 1).data; return { r, g, b, a: a / 255 }; };
  const blend = (t, b) => ({ r: t.r * t.a + b.r * (1 - t.a), g: t.g * t.a + b.g * (1 - t.a), b: t.b * t.a + b.b * (1 - t.a), a: 1 });
  const lum = ({ r, g, b }) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const layers = []; for (let n = el; n; n = n.parentElement) { const c = parse(getComputedStyle(n).backgroundColor); if (c && c.a > 0) layers.push(c); }
  let bg = { r: 3, g: 5, b: 10, a: 1 }; for (const l of layers.reverse()) bg = blend(l, bg);
  const fg = blend(parse(getComputedStyle(el).color), bg); const L1 = lum(fg), L2 = lum(bg);
  return Math.round((Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05) * 100) / 100;
}`;
// uhly náklonu z matice transformácie
const tiltDeg = () => evaluate(`(() => { const el = document.querySelector('[data-paper-tilt]'); if (!el) return null; const t = getComputedStyle(el).transform; if (!t || t === 'none') return { x: 0, y: 0 }; const m = new DOMMatrix(t); return { x: Math.round(Math.asin(Math.max(-1, Math.min(1, -m.m32))) * 1800 / Math.PI) / 10, y: Math.round(Math.asin(Math.max(-1, Math.min(1, m.m31))) * 1800 / Math.PI) / 10 }; })()`);

async function load(patch, w, h) {
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 640 });
  await send("Page.navigate", { url: appUrl }); await sleep(2500);
  await evaluate(`localStorage.clear(); localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(JSON.stringify({ ...base, ...patch }))}); true`);
  await send("Page.reload"); await sleep(3000);
  await evaluate(`[...document.querySelectorAll('button')].find(b => ['Pokračovať', 'Pokračovať v pátraní'].includes(b.textContent.trim()))?.click()`); await sleep(3500);
  // od D3b je pred papierom obrazovka Strážcu
  if (await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Prezrieť zápis'); b?.click(); return !!b; })()`)) await sleep(3000);
}

await send("Page.enable"); await send("Runtime.enable"); await send("DOM.enable"); await send("CSS.enable");
if (reduced) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
for (const [w, h] of reduced ? [[360, 740]] : [[320, 568], [360, 740], [768, 1024]]) {
  console.log(`\n--- ${w} × ${h}${reduced ? " (vypnuté animácie)" : ""}`);
  await load(notePatch, w, h);
  const info = await evaluate(`(() => { const p = document.querySelector('[data-detective-paper]'); return { paper: !!p, img: !!document.querySelector('.journal-reveal img'), text: (p?.innerText ?? '').replace(/\\s+/g, ' ') }; })()`);
  check(`${w}: papier je v kóde, bez obrázka s textom`, info.paper && !info.img, JSON.stringify({ paper: info.paper, img: info.img }));
  check(`${w}: skutočný text – „Zápis č. 1“, „Brána je iba začiatok“, štyri odseky, podpis`, /Zápis č\. 1/.test(info.text) && info.text.includes("Brána je iba začiatok") && P.every(p => info.text.includes(p)) && info.text.includes("Starý pátrač"), info.text.slice(0, 80));
  check(`${w}: bez vodorovného posúvania`, await evaluate(`document.documentElement.scrollWidth <= ${w} && (document.querySelector('.journal-reveal')?.scrollWidth ?? 0) <= ${w}`));
  if (h > 720) {
    // úvodná veta nad papierom sa pri dlhom zápise nesmie odrezať (po posunutí na začiatok je vidieť)
    await sleep(1500);
    await evaluate(`document.querySelector('.journal-reveal')?.scrollTo(0, 0); true`); await sleep(300);
    const intro = await evaluate(`(() => { const p = document.querySelector('.journal-reveal-intro'); if (!p) return null; const r = p.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), op: getComputedStyle(p).opacity }; })()`);
    check(`${w}: úvodná veta „Strážca ti podáva…“ viditeľná na začiatku (nie odrezaná)`, intro && intro.top >= 0 && intro.bottom <= h && Number(intro.op) > 0.9, JSON.stringify(intro));
  }
  const paperBox = await evaluate(`(() => { const p = document.querySelector('[data-detective-paper]'); if (!p) return null; const r = p.getBoundingClientRect(); const bg = getComputedStyle(p).backgroundColor; return { left: Math.round(r.left), right: Math.round(r.right), bg }; })()`);
  check(`${w}: papier sa zmestí do šírky a jeho obal nemá tmavé pozadie (žiadny obdĺžnik)`, paperBox && paperBox.left >= 0 && paperBox.right <= w && /rgba\(0, 0, 0, 0\)|transparent/.test(paperBox.bg), JSON.stringify(paperBox));
  if (w === 360) {
    // písmo: všetky slovenské znaky vykreslené rukopisným písmom
    await evaluate(`(() => { const p = document.querySelector('[data-detective-paper] p'); const s = document.createElement('span'); s.id = 'sk-glyphs'; s.textContent = ${JSON.stringify(SK)}; p.appendChild(s); return true; })()`);
    await sleep(300);
    const doc = await send("DOM.getDocument", { depth: -1 });
    const node = await send("DOM.querySelector", { nodeId: doc.result.root.nodeId, selector: "#sk-glyphs" });
    const fonts = node.result?.nodeId ? (await send("CSS.getPlatformFontsForNode", { nodeId: node.result.nodeId })).result?.fonts ?? [] : [];
    check("písmo: všetky slovenské znaky (ľ ť ď ň ô ŕ ĺ č š ž ý á í é ú ä) jedným rukopisným písmom", fonts.length === 1 && /Patrick Hand|Caveat/.test(fonts[0].familyName), JSON.stringify(fonts));
    await evaluate(`document.getElementById('sk-glyphs')?.remove(); true`);
    const fs = await evaluate(`parseFloat(getComputedStyle(document.querySelector('[data-detective-paper] p')).fontSize)`);
    check("písmo textu aspoň 18 px", fs >= 18, `${fs} px`);
    const c = await evaluate(`(${CONTRAST})(document.querySelector('[data-detective-paper] p'))`);
    check("kontrast atramentu aspoň 4,5 : 1 (cieľ 7)", c >= 4.5, `${c} : 1`);
    // náklon pri ťahaní
    await evaluate(`document.querySelector('[data-detective-paper]')?.scrollIntoView({ block: 'center' }); true`); await sleep(1800);
    const box = await evaluate(`(() => { const r = document.querySelector('[data-detective-paper]')?.getBoundingClientRect(); return r ? [r.left + r.width / 2, Math.max(80, Math.min(innerHeight - 80, r.top + r.height / 2))] : null; })()`);
    if (box) {
      await send("Input.dispatchMouseEvent", { type: "mousePressed", x: box[0], y: box[1], button: "left", clickCount: 1 });
      for (let i = 1; i <= 6; i++) { await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: box[0] + i * 20, y: box[1] + i * 10, button: "left", buttons: 1 }); await sleep(30); }
      await sleep(300);
      const t = await tiltDeg();
      if (reduced) check("vypnuté animácie: papier sa pri ťahaní nenakláňa", t && Math.abs(t.x) < 0.2 && Math.abs(t.y) < 0.2, JSON.stringify(t));
      else check("ťahanie nakloní papier (viditeľne, najviac 8°)", t && (Math.abs(t.x) > 1 || Math.abs(t.y) > 1) && Math.abs(t.x) <= 8.05 && Math.abs(t.y) <= 8.05, JSON.stringify(t));
      await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: box[0] + 120, y: box[1] + 60, button: "left", clickCount: 1 });
      await sleep(900);
      const back = await tiltDeg();
      check("po pustení sa papier vráti", back && Math.abs(back.x) < 0.3 && Math.abs(back.y) < 0.3, JSON.stringify(back));
      check("ťahanie neoznačí text", (await evaluate(`window.getSelection().toString()`)) === "", await evaluate(`window.getSelection().toString().slice(0, 40)`));
    } else check("papier nájdený na náklon", false);
    // žiadne nekonečné animácie: po dobehnutí úvodu nebeží nič
    let running = -1;
    for (let t = 0; t < 30000; t += 1000) { running = await evaluate(`document.getAnimations().filter(a => a.playState === 'running').length`); if (running === 0) break; await sleep(1000); }
    check("po dobehnutí úvodu nebeží žiadna animácia (stôl, prach sa zastavia)", running === 0, String(running));
    await evaluate(`window.scrollTo(0, 0); document.querySelector('.journal-reveal')?.scrollTo(0, 0); true`); await sleep(300);
    await shot("360-zapis");
    await shot("360-zapis-cely", true);
    // pokračovanie na úlohu a F5
    await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Preskúmať nultý bod'); b?.scrollIntoView({ block: 'center' }); return !!b; })()`); await sleep(400);
    const btn = await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Preskúmať nultý bod'); if (!b) return null; const r = b.getBoundingClientRect(); return { visible: r.top >= 0 && r.bottom <= innerHeight, h: Math.round(r.height) }; })()`);
    check("tlačidlo „Preskúmať nultý bod“ dosiahnuteľné (po posunutí viditeľné, aspoň 44 px)", btn?.visible && btn.h >= 44, JSON.stringify(btn));
    await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Preskúmať nultý bod')?.click(); true`); await sleep(1500);
    check("pokračuje na úlohu (Tvoja úloha)", await evaluate(`document.body.innerText.toLowerCase().includes('tvoja úloha')`));
    await send("Page.reload"); await sleep(3000);
    await evaluate(`[...document.querySelectorAll('button')].find(b => ['Pokračovať', 'Pokračovať v pátraní'].includes(b.textContent.trim()))?.click()`); await sleep(2500);
    check("F5: zápis sa znova neukáže, hráč je pri úlohe", !(await evaluate(`!!document.querySelector('[data-detective-paper]')`)) && await evaluate(`document.body.innerText.toLowerCase().includes('tvoja úloha')`));
    // Inventár: „Prečítať zápis“
    await load({ screen: "inventory" }, w, h);
    // najmenšia karta (section), ktorá obsahuje zápis
    // od D4: riadok predmetu, popis po ťuknutí
    await evaluate(`document.querySelector('[data-inventory-row="detective-note-nulty-bod"] [aria-expanded="false"]')?.click(); true`); await sleep(500);
    const card = await evaluate(`(() => { const c = document.querySelector('[data-inventory-row="detective-note-nulty-bod"]'); return c ? c.innerText.replace(/\\s+/g, ' ') : ''; })()`);
    check("Inventár: karta „Pátračov zápis č. 1 – Brána je iba začiatok“ s novým popisom", card.toLowerCase().includes("pátračov zápis č. 1 – brána je iba začiatok") && card.includes("hľadať to, čo je najbližšie"), card.slice(0, 120));
    const opened = await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Prečítať zápis'); if (!b) return false; b.click(); return true; })()`);
    await sleep(1500);
    const dlg = await evaluate(`(() => { const p = document.querySelector('[role=dialog] [data-detective-paper]'); return p ? p.innerText.replace(/\\s+/g, ' ') : ''; })()`);
    check("Inventár: „Prečítať zápis“ otvorí ten istý papier s rovnakým textom", opened && P.every(p => dlg.includes(p)) && dlg.includes("Starý pátrač"), dlg.slice(0, 80));
    await shot("360-inventar-zapis");
    const closed = await evaluate(`(() => { const b = [...document.querySelectorAll('[role=dialog] button')].find(b => b.textContent.trim() === 'Zavrieť'); if (!b) return false; b.click(); return true; })()`);
    await sleep(800);
    check("Inventár: „Zavrieť“ zatvorí zápis", closed && !(await evaluate(`!!document.querySelector('[role=dialog] [data-detective-paper]')`)));
  } else {
    await sleep(1800); await shot(`${w}-zapis`);
  }
}
check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 200));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
