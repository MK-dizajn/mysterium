// Prehliadač: D5 – zvyšné nálezy z auditu (presah, rozhovor, nápisy, texty podľa stavu, truhlica, kontrast).
const FX = await import("../tools/fixtures.mjs");
// režim: "3d" (zapnuté animácie) alebo "reduced"
const [, , appUrl, outDir, label, savePath, variant = "3d"] = process.argv;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const { writeFileSync, readFileSync } = await import("node:fs");
const zlib = await import("node:zlib");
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
const baseText = readFileSync(savePath, "utf8");
const base = JSON.parse(baseText);
const T = {
  dialogueStart: "Každý deň tadiaľto prejdú stovky ľudí.",
  hint: "Ťukni na text a zobrazí sa celý.",
  introAllOpen: "Všetky tri zámky povolili. Zostáva posledný krok: Zlatý kľúč.",
  introOpened: "Truhlica je otvorená. Pátrač ti v nej nechal posledný útržok.",
  intro: "Tri zámky, tri trojice číslic.",
  rotateAll: "Ťahaj a otáčaj truhlicu.",
  rotate: "Ťahaj a otáčaj truhlicu. Ťukni na zámok.",
  next1: "Meno najbližšieho mesta odkrylo prvú vetu denníka.",
  next10: "Kľúč máš. Zostáva otvoriť to, čo pátrač zamkol.",
};
const findBtn = t => `[...document.querySelectorAll('button')].filter(b => b.textContent.replace(/\\s+/g, ' ').trim() === ${JSON.stringify(t)})`;
const has = t => evaluate(`${findBtn(t)}.some(b => b.checkVisibility())`);
const bodyText = () => evaluate(`document.body.innerText.replace(/\\s+/g, ' ')`);
// počet riadkov textu v prvku
const lines = expr => evaluate(`(() => { const el = ${expr}; if (!el) return -1; const r = document.createRange(); r.selectNodeContents(el); const rects = [...r.getClientRects()].filter(x => x.width > 1); const tops = new Set(rects.map(x => Math.round(x.top))); return tops.size; })()`);
const CONTRAST = `(fgC, bgC) => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
  const parse = c => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const [r, g, b, a] = cx.getImageData(0, 0, 1, 1).data; return { r, g, b, a: a / 255 }; };
  const blend = (t, b) => ({ r: t.r * t.a + b.r * (1 - t.a), g: t.g * t.a + b.g * (1 - t.a), b: t.b * t.a + b.b * (1 - t.a), a: 1 });
  const lum = ({ r, g, b }) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const bg = blend(parse(bgC), { r: 3, g: 5, b: 10, a: 1 }); const fg = blend(parse(fgC), bg); const L1 = lum(fg), L2 = lum(bg);
  return Math.round((Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05) * 100) / 100;
}`;

// --- jednoduché čítanie PNG (8-bit RGB/RGBA, bez prekladania) na meranie truhlice
function decodePng(buf) {
  let pos = 8, width = 0, height = 0, colorType = 6; const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos), type = buf.toString("ascii", pos + 4, pos + 8), data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === "IHDR") { width = data.readUInt32BE(0); height = data.readUInt32BE(4); colorType = data[9]; }
    if (type === "IDAT") idat.push(data);
    pos += 12 + len;
  }
  const bpp = colorType === 6 ? 4 : 3, raw = zlib.inflateSync(Buffer.concat(idat)), stride = width * bpp, out = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)], row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? out[y * stride + x - bpp] : 0, b = y > 0 ? out[(y - 1) * stride + x] : 0, c = x >= bpp && y > 0 ? out[(y - 1) * stride + x - bpp] : 0;
      let v = row[x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      out[y * stride + x] = v & 255;
    }
  }
  return { width, height, bpp, px: out };
}
// ohraničenie truhlice v rámčeku: pixely výrazne svetlejšie než pozadie rámčeka (rohy)
async function chestBox(name) {
  const box = await evaluate(`(() => { const c = document.querySelector('canvas'); if (!c) return null; const r = c.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; })()`);
  if (!box) return null;
  const r = await send("Page.captureScreenshot", { format: "png", clip: { x: box.x, y: box.y, width: box.w, height: box.h, scale: 1 } });
  const buf = Buffer.from(r.result.data, "base64"); writeFileSync(`${outDir}/${label}-${name}.png`, buf);
  const { width, height, bpp, px } = decodePng(buf);
  const at = (x, y) => { const i = (y * width + x) * bpp; return [px[i], px[i + 1], px[i + 2]]; };
  const corners = [at(2, 2), at(width - 3, 2), at(2, height - 3), at(width - 3, height - 3)];
  const bg = [0, 1, 2].map(k => Math.max(...corners.map(c => c[k])));
  let minX = width, minY = height, maxX = -1, maxY = -1;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) { const p = at(x, y); if (Math.max(p[0] - bg[0], p[1] - bg[1], p[2] - bg[2]) > 28) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; } }
  if (maxX < 0) return { empty: true };
  return { w: Math.round((maxX - minX + 1) / width * 100), h: Math.round((maxY - minY + 1) / height * 100), top: Math.round(minY / height * 100), bottom: Math.round((height - 1 - maxY) / height * 100), left: Math.round(minX / width * 100), right: Math.round((width - 1 - maxX) / width * 100) };
}

async function load(patch, w, h, cont = true) {
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 640 });
  await send("Page.navigate", { url: appUrl }); await sleep(2500);
  // nová návšteva (aj pamäť karty sa zmaže, od 24. 12. 2026) → úvod „Pokračovať v kapitole I“
  await evaluate(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(JSON.stringify({ ...base, currentSceneIndex: 0, currentActId: "act-1", returnScreen: "puzzle", ...patch }))}); true`);
  await send("Page.reload"); await sleep(3000);
  if (cont) { await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Pokračovať v kapitole I')?.click()`); await sleep(2500); }
}
async function setDigit2D(lock, index, value) {
  for (let i = 0; i < 12; i++) {
    const current = await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find(b => (b.getAttribute('aria-label') ?? '').startsWith('Zámok ${lock}, číslica ${index}:')); return b ? Number(b.getAttribute('aria-label').split(': ')[1]) : -1; })()`);
    if (current === value) return;
    await evaluate(`[...document.querySelectorAll('button')].find(b => (b.getAttribute('aria-label') ?? '').startsWith('Zámok ${lock}, číslica ${index}:')).click()`);
    await sleep(30);
  }
}
const click2DUnlock = () => evaluate(`(() => { const b = [...document.querySelectorAll('details button')].filter(b => b.textContent.trim() === 'Odomknúť zámok').find(b => b.closest('[role=group]')?.getAttribute('aria-label')?.includes('na rade')); if (!b) return false; b.click(); return true; })()`);
const chestIntro = () => evaluate(`document.querySelector('main header p')?.textContent.trim() ?? ''`);
const chestHint = () => evaluate(`(() => { const c = document.querySelector('canvas'); const p = c?.closest('.mt-8')?.querySelector('p[aria-live]'); return p?.textContent.trim() ?? ''; })()`);

await send("Page.enable"); await send("Runtime.enable");
// Od videa 3 (Strážca prináša truhlicu): video tu „chýba“ (404), k truhlici sa ide cez textovú náhradu a „Otvoriť truhlicu“.
ws.addEventListener("message", async e => { const m = JSON.parse(e.data); if (m.method !== "Fetch.requestPaused") return; await send("Fetch.fulfillRequest", { requestId: m.params.requestId, responseCode: 404, responseHeaders: [{ name: "Content-Type", value: "text/plain" }], body: "" }); });
await send("Fetch.enable", { patterns: [{ urlPattern: "*/videos/strazca-truhlica.mp4*", requestStage: "Request" }, { urlPattern: "*/videos/strazca-michalska-brana.mp4*", requestStage: "Request" }] });
if (reduced) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
// D5_ONLY_CHEST=1: iba časť s truhlicou (na ladenie veľkosti)
const ONLY = process.env.D5_ONLY_CHEST === "1";
const sizes = reduced || ONLY ? [[360, 740]] : [[320, 568], [360, 740], [768, 1024]];
for (const [w, h] of sizes) {
  console.log(`\n--- ${w} × ${h}${reduced ? " (vypnuté animácie)" : ""}`);
  if (!ONLY) {
  // ===== 1) šírka: detail artefaktu a úvod kapitoly
  await load({ screen: "artifacts" }, w, h);
  await evaluate(`document.querySelector('main button')?.click(); true`); await sleep(3000);
  const sw = await evaluate(`document.documentElement.scrollWidth`);
  check(`${w}: detail artefaktu presne na šírku (bez posúvania do strany)`, sw <= w, `${sw} px`);
  // od E2: obrazovka „Vydaj sa k Michalskej bráne“ (video A už videné)
  await load({ screen: "intro", flags: { ...base.flags, seen_intro_city_video: true } }, w, h, false);
  await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Pokračovať v kapitole I')?.click()`); await sleep(3500);
  const isw = await evaluate(`document.documentElement.scrollWidth`);
  check(`${w}: úvod kapitoly presne na šírku`, isw <= w, `${isw} px`);
  // ===== 2) nápisy na jeden riadok (360 a 768)
  const introBtn = `${findBtn("Som pri bráne")}[0]`;
  check(`${w}: úvod – „Som pri bráne“${w >= 360 ? " na jednom riadku" : ""}`, await evaluate(`!!${introBtn}`) && (w < 360 || (await lines(introBtn)) === 1), String(await lines(introBtn)));
  if (w === 360) await shot("uvod");
  await load({ screen: "actTransition" }, w, h);
  const accBtn = `${findBtn("Prijať útržok")}[0]`;
  check(`${w}: koniec aktu – „Prijať útržok“${w >= 360 ? " na jednom riadku" : ""}`, await evaluate(`!!${accBtn}`) && (w < 360 || (await lines(accBtn)) === 1), String(await lines(accBtn)));
  await load({ screen: "artifacts" }, w, h);
  const link = `[...document.querySelectorAll('main p')].find(p => p.textContent.trim() === 'Prečítať príbeh miesta')`;
  check(`${w}: Artefakty – „Prečítať príbeh miesta“ bežnými písmenami${w >= 360 ? ", na jednom riadku" : ""}`, (w < 360 || (await lines(link)) === 1) && (await evaluate(`getComputedStyle(${link}).textTransform`)) !== "uppercase", `${await lines(link)} riadky`);
  if (w === 360) await shot("artefakty");
  if (w !== 360) continue;

  // ===== 2 + 6) rozhovor
  const flags = { ...base.flags }; delete flags.talked_to_michalska_guardian; delete flags.read_detective_note_nulty_bod;
  await load({ screen: "puzzle", flags }, w, h);
  await evaluate(`${findBtn("Osloviť Strážcu")}[0]?.click(); true`); await sleep(reduced ? 600 : 500);
  const tw = `[...document.querySelectorAll('button')].find(b => b.textContent.includes('Každý deň') || b.textContent.includes('${T.dialogueStart.slice(0, 5)}'))`;
  const twInfo = await evaluate(`(() => { const b = ${tw}; if (!b) return null; const vis = b.querySelector('[aria-hidden="true"]'); const sr = b.querySelector('.sr-only'); return { aria: b.getAttribute('aria-label'), sr: sr?.textContent ?? '', vis: vis?.textContent ?? '', body: document.body.innerText.includes(${JSON.stringify(T.hint)}) }; })()`);
  if (reduced) {
    check("rozhovor (vypnuté animácie): celý text hneď, bez pokynu", twInfo && twInfo.vis.startsWith(T.dialogueStart) && twInfo.vis.length >= twInfo.sr.length - 1 && !twInfo.body, JSON.stringify(twInfo)?.slice(0, 160));
  } else {
    check("rozhovor: počas vypisovania pokyn „Ťukni na text a zobrazí sa celý.“", twInfo?.body === true, JSON.stringify(twInfo)?.slice(0, 160));
    await shot("rozhovor-vypisovanie");
  }
  check("rozhovor: čítačka dostane celý text (bez prekrývajúceho aria-label)", twInfo && !twInfo.aria && twInfo.sr.startsWith(T.dialogueStart) && twInfo.sr.length > 100, JSON.stringify({ aria: twInfo?.aria, sr: twInfo?.sr.slice(0, 40) }));
  await evaluate(`${tw}?.click(); true`); await sleep(500);
  const after = await evaluate(`(() => { const b = ${tw}; return { vis: b?.querySelector('[aria-hidden="true"]')?.textContent ?? '', sr: b?.querySelector('.sr-only')?.textContent ?? '', hint: document.body.innerText.includes(${JSON.stringify(T.hint)}) }; })()`);
  check("rozhovor: ťuknutie ukáže celý text a pokyn zmizne", after.vis.length >= after.sr.length - 1 && after.sr.length > 0 && !after.hint, JSON.stringify({ v: after.vis.length, s: after.sr.length, hint: after.hint }));
  for (let i = 0; i < 20 && !(await has("Čo mám hľadať pod bránou?")); i++) await sleep(300);
  const choice = await evaluate(`(() => { const b = ${findBtn("Čo mám hľadať pod bránou?")}[0]; if (!b) return null; const s = getComputedStyle(b); return { tt: s.textTransform, ls: s.letterSpacing, h: Math.round(b.getBoundingClientRect().height) }; })()`);
  check("rozhovor: otázky bežnými písmenami, bez rozostupov, aspoň 44 px", choice && choice.tt === "none" && (choice.ls === "normal" || parseFloat(choice.ls) <= 0.5) && choice.h >= 44, JSON.stringify(choice));
  await shot("rozhovor");

  // ===== 5) vypnuté „Overiť“
  await load({ screen: "puzzle" }, w, h);
  const dis = await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find(b => /^Overiť/.test(b.textContent.trim())); if (!b) return null; const s = getComputedStyle(b); let bar = b.parentElement; while (bar && getComputedStyle(bar).backgroundColor === 'rgba(0, 0, 0, 0)') bar = bar.parentElement; return { disabled: b.disabled, opacity: s.opacity, color: s.color, bg: s.backgroundColor, border: s.borderTopColor, barBg: bar ? getComputedStyle(bar).backgroundColor : 'rgb(3,5,10)' }; })()`);
  const textC = dis && await evaluate(`(${CONTRAST})(${JSON.stringify(dis.color)}, ${JSON.stringify(dis.bg)})`);
  const borderC = dis && await evaluate(`(${CONTRAST})(${JSON.stringify(dis.border)}, ${JSON.stringify(dis.barBg)})`);
  check("vypnuté „Overiť“: ostáva vypnuté, bez priesvitnosti", dis?.disabled === true && Number(dis.opacity) === 1, JSON.stringify(dis));
  check("vypnuté „Overiť“: písmo aspoň 4,5 : 1", textC >= 4.5, `${textC} : 1`);
  check("vypnuté „Overiť“: okraj tlačidla aspoň 3 : 1 voči lište", borderC >= 3, `${borderC} : 1`);
  await evaluate(`(() => { const i = document.querySelector('main input'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, 'x'); i.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`); await sleep(300);
  const en = await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find(b => /^Overiť/.test(b.textContent.trim())); return { disabled: b.disabled, bg: getComputedStyle(b).backgroundColor }; })()`);
  check("„Overiť“ po napísaní odpovede je aktívne a vyzerá inak (zlaté)", !en.disabled && en.bg !== dis?.bg, JSON.stringify(en));
  await evaluate(`(() => { const i = document.querySelector('main input'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, ''); i.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`); await sleep(300);
  await evaluate(`window.scrollTo(0, 0); true`); await shot("uloha-vypnute-overit");

  // ===== 3) Ďalšia stopa
  await load({ screen: "history", currentSceneIndex: 0 }, w, h);
  check("história scény 1: „Meno najbližšieho mesta odkrylo prvú vetu denníka.“", (await bodyText()).includes(T.next1));
  await load({ screen: "history", currentSceneIndex: 9, currentActId: "act-3" }, w, h);
  const t10 = await bodyText();
  check("história scény 10: „Kľúč máš. Zostáva otvoriť to, čo pátrač zamkol.“", t10.includes(T.next10) && !t10.includes("Prvý prípad sa skončil"));
  }

  // ===== 3) Strážca bez videa + 4) truhlica
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 640 });
  await send("Page.navigate", { url: appUrl }); await sleep(2500);
  await evaluate(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(baseText)}); true`);
  await send("Page.reload"); await sleep(3000);
  await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Pokračovať v kapitole I')?.click()`); await sleep(2000);
  check("Strážca bez videa: iba „Otvoriť truhlicu“, bez „Preskočiť“", await has("Otvoriť truhlicu") && !(await has("Preskočiť")));
  await shot("strazca");
  await evaluate(`${findBtn("Otvoriť truhlicu")}[0]?.click(); true`); await sleep(4000);
  await evaluate(`(() => { const c = document.querySelector('canvas'); if (c) window.scrollTo(0, c.getBoundingClientRect().top + window.scrollY - 120); return true; })()`); await sleep(1500);
  check("truhlica: úvod pred otvorením zámkov bez zmeny", (await chestIntro()).startsWith(T.intro) && (await chestHint()) === T.rotate, `${await chestIntro()} | ${await chestHint()}`);
  let cb = await chestBox("truhlica");
  check("truhlica: zaberá aspoň 65 % šírky rámčeka", cb && cb.w >= 65, JSON.stringify(cb));
  check("truhlica: hore najviac 15 % prázdna, nič sa neodreže o okraj", cb && cb.top <= 15 && cb.top >= 1 && cb.bottom >= 1 && cb.left >= 1 && cb.right >= 1, JSON.stringify(cb));
  // otáčanie ťahaním
  const cbox = await evaluate(`(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return [r.left + r.width * 0.2, r.top + r.height * 0.85]; })()`);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: cbox[0], y: cbox[1], button: "left", clickCount: 1 });
  // doprava a nahor až po najväčší náklon
  for (let i = 1; i <= 10; i++) { await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: cbox[0] + i * 18, y: cbox[1] - i * 16, button: "left", buttons: 1 }); await sleep(30); }
  await sleep(300);
  cb = await chestBox("truhlica-otocena");
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: cbox[0] + 176, y: cbox[1] - 32, button: "left", clickCount: 1 });
  check("truhlica: pri otáčaní sa nič neodreže o okraj", cb && cb.top >= 1 && cb.bottom >= 1 && cb.left >= 1 && cb.right >= 1, JSON.stringify(cb));
  await sleep(1500);
  // opačný smer: doľava a nadol
  const cbox2 = await evaluate(`(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return [r.left + r.width * 0.8, r.top + r.height * 0.3]; })()`);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: cbox2[0], y: cbox2[1], button: "left", clickCount: 1 });
  // až po najväčší náklon (35°)
  for (let i = 1; i <= 10; i++) { await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: cbox2[0] - i * 18, y: cbox2[1] + i * 20, button: "left", buttons: 1 }); await sleep(30); }
  await sleep(300);
  cb = await chestBox("truhlica-otocena-2");
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: cbox2[0] - 176, y: cbox2[1] + 48, button: "left", clickCount: 1 });
  check("truhlica: pri otáčaní opačným smerom sa nič neodreže o okraj", cb && cb.top >= 1 && cb.bottom >= 1 && cb.left >= 1 && cb.right >= 1, JSON.stringify(cb));
  await sleep(1500);
  // všetky zámky otvorené (2D ovládanie v rozbaľovacom bloku)
  await evaluate(`document.querySelector('details')?.setAttribute('open', ''); true`); await sleep(300);
  for (const [lock, code] of [["I", FX.lockCode("I")], ["II", FX.lockCode("II")], ["III", FX.lockCode("III")]]) {
    for (let i = 0; i < 3; i++) await setDigit2D(lock, i + 1, Number(code[i]));
    await click2DUnlock(); await sleep(500);
  }
  await sleep(1500);
  check("truhlica: po otvorení zámkov nový úvod", (await chestIntro()) === T.introAllOpen, await chestIntro());
  check("truhlica: po otvorení zámkov pokyn „Ťahaj a otáčaj truhlicu.“ (bez „Ťukni na zámok“)", (await chestHint()) === T.rotateAll, await chestHint());
  await evaluate(`(() => { const c = document.querySelector('canvas'); if (c) window.scrollTo(0, c.getBoundingClientRect().top + window.scrollY - 120); return true; })()`); await sleep(800);
  await shot("truhlica-zamky-otvorene");
  // kľúč a veko
  await evaluate(`(() => { const all = ${findBtn("Vložiť Zlatý kľúč")}; const b = all.find(b => b.checkVisibility()) ?? all[0]; b?.click(); return !!b; })()`);
  for (let t = 0; t < 15000 && !(await has("Prijať útržok")); t += 500) await sleep(500);
  await sleep(800);
  check("truhlica: po otvorení veka nový úvod", (await chestIntro()) === T.introOpened, await chestIntro());
  await evaluate(`(() => { const c = document.querySelector('canvas'); if (c) window.scrollTo(0, c.getBoundingClientRect().top + window.scrollY - 120); return true; })()`); await sleep(800);
  cb = await chestBox("truhlica-otvorena");
  check("otvorená truhlica s útržkom: nič sa neodreže o okraj", cb && cb.top >= 1 && cb.bottom >= 1 && cb.left >= 1 && cb.right >= 1, JSON.stringify(cb));
  check("otvorená truhlica: tlačidlo „Prijať útržok“", await has("Prijať útržok"));
}
check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 200));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
