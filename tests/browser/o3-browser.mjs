// Prehliadač: úprava 3 – útržky fotografie: koniec aktu, Inventár (+ prezretie útržku), skladanie vo finále.
const FX = await import("../tools/fixtures.mjs");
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
const btnExpr = t => `[...document.querySelectorAll('button')].filter(b => b.offsetParent && (b.textContent.trim() === ${JSON.stringify(t)} || b.getAttribute('aria-label') === ${JSON.stringify(t)})).pop()`;
async function tapEl(expr, wait = 400) {
  const c = await evaluate(`(() => { const b = ${expr}; if (!b) return null; b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
  if (!c) return false;
  for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: c[0], y: c[1], button: "left", clickCount: 1 });
  await sleep(wait); return true;
}
const tap = (t, wait) => tapEl(btnExpr(t), wait);
const has = t => evaluate(`!!${btnExpr(t)}`);
const text = () => evaluate(`document.body.innerText.replace(/\\s+/g, ' ')`);
const waitFor = async (expr, ms = 8000) => { const s = Date.now(); while (Date.now() - s < ms) { if (await evaluate(expr)) return Date.now() - s; await sleep(100); } return -1; };
const noHScroll = W => evaluate(`document.documentElement.scrollWidth <= ${W}`);
// Rub (od 23. 11. 2026 znova podľa kroku T3a): prvé dva riadky a podpis smú ísť cez roztrhnutia;
// kontroluje sa iba riadok s miestom (celý v strednom dolnom kuse, bez švu, čitateľný) a že text je celý.
// (Obnovené 21. 12. 2026 z poslednej verzie testu; názov miesta z dát.)
const BACK_PARTS = ["Prešporok ukrýval viac než jeden kľúč.", `Tam, kde sa za oponou skrýva ${FX.answersAt(9)[1]}, nájdeš ďalšiu stopu.`, "— pátrač"];
const PLACE_WORDS = FX.finaleAnswer(0).split(" ");
const backHasText = `(() => { const b = document.querySelector('[data-photo-back]'); if (!b) return false; const t = b.textContent.replace(/\\s+/g, ' '); return ${JSON.stringify(BACK_PARTS)}.every(p => t.includes(p)) && t.includes('Miesto:') && ${JSON.stringify(PLACE_WORDS)}.every(w => t.includes(w)); })()`;
const pieceBackShowsNote = scope => `(() => { const b = ${scope}?.querySelector('[data-photo-back]'); const clip = b?.querySelector('[data-back-clip]'); return !!clip && clip.textContent.trim().length > 0; })()`;
// od O3b je fotografia vo WebP
const IMG = "/images/finale/historicka-fotografia.webp";
const IMG_SMALL = "/images/finale/historicka-fotografia-mala.webp";

const base = JSON.parse(readFileSync(savePath, "utf8")); // uloženie pri Strážcovi (všetky akty hotové)
const act3 = JSON.parse(readFileSync(savePath.replace(/b4b\\after\\save-guardian\.json$/, "b3b\\after\\save-act3.json"), "utf8"));
async function load(state) {
  await send("Page.navigate", { url: appUrl }); await sleep(2500);
  await evaluate(`localStorage.clear(); localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(JSON.stringify(state))}); true`);
  await send("Page.reload"); await sleep(3000);
  // náhrada vibrácie ešte pred „Pokračovať“: skladanie fotografie začne hneď a útržky cvaknú do 2,5 s
  await evaluate(`window.__vib = []; navigator.vibrate = p => { window.__vib.push(p); return true; }; true`);
  await tap("Pokračovať", 2500);
}

await send("Page.enable"); await send("Runtime.enable");
if (reduced) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });

// ===== 1. koniec aktu III: skutočný útržok
for (const W of [320, 360]) {
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: 740, deviceScaleFactor: 1, mobile: true });
  await load(act3);
  await sleep(reduced ? 300 : 2500);
  check(`${W}: koniec aktu III – útržok 3 namiesto ikonky`, await evaluate(`!!document.querySelector('[data-photo-fragment-preview="3"] [data-photo-piece="3"] image')`) && !(await text()).includes("🖼"));
  check(`${W}: útržok je z obrázka v dátach`, await evaluate(`[...document.querySelectorAll('[data-photo-fragment-preview="3"] image')].find(i => !i.closest('pattern'))?.getAttribute('href') === ${JSON.stringify(IMG)}`));
  check(`${W}: obrys fotografie – 3 útržky z 4, tento zvýraznený`, await evaluate(`(() => { const o = document.querySelector('[data-photo-fragment-preview="3"] [data-photo-outline]'); if (!o) return false; const p = [...o.querySelectorAll('[data-outline-piece]')]; return p.length === 4 && p.filter(e => e.dataset.owned === 'true').length === 3 && p.find(e => e.dataset.current === 'true')?.dataset.outlinePiece === '3'; })()`));
  check(`${W}: bez posúvania do strany`, await noHScroll(W));
  if (W === 360) { await evaluate(`document.querySelector('[data-photo-fragment-preview="3"]').scrollIntoView({ block: 'center' }); true`); await shot("1-koniec-aktu"); }
}

// ===== 2. Inventár: útržky namiesto ikoniek, rozbalenie, prezretie (zväčšenie, posun, rub)
await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 1, mobile: true });
const flags9 = Object.fromEntries(Object.entries(base.flags).filter(([k]) => !k.startsWith("finale-") && ![FX.sceneId(8).replace(/-/g, "_") + "_solved", `puzzle-solved-${FX.sceneId(8)}`, "zlaty_presporsky_kluc_solved", "chapter_one_completed", "puzzle-solved-zlaty-presporsky-kluc"].includes(k)));
await load({ ...base, screen: "puzzle", currentSceneIndex: 8, currentActId: "act-3", flags: flags9, inventory: base.inventory.filter(i => !["evidence-peace-seal", "torn-photo-fragment-act-3", "golden-pressburg-key-complete"].includes(i.id)), hintsUsed: {} });
await tapEl(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('Inventár'))`, 1200);
const row1 = `document.querySelector('[data-inventory-row="torn-photo-fragment-act-1"]')`;
check("Inventár: riadok útržku 1 má zmenšeninu útržku namiesto ikonky", await evaluate(`!!${row1}?.querySelector('[data-photo-fragment-thumb] [data-photo-piece="1"]') && !${row1}.textContent.includes('🖼')`));
check("Inventár: malý útržok v riadku je z malej verzie obrázka", await evaluate(`${row1}.querySelector('[data-photo-fragment-thumb] image:not([href^="data:"])')?.getAttribute('href') === ${JSON.stringify(IMG_SMALL)}`));
check("Inventár: aj útržok 2", await evaluate(`!!document.querySelector('[data-inventory-row="torn-photo-fragment-act-2"] [data-photo-fragment-thumb] [data-photo-piece="2"]')`));
await tapEl(`${row1}.querySelector('button[aria-expanded]')`, 500);
check("rozbalený útržok: väčší útržok a obrys (2 z 4)", await evaluate(`(() => { const o = ${row1}.querySelector('[data-photo-fragment-preview="1"] [data-photo-outline]'); return !!o && [...o.querySelectorAll('[data-outline-piece]')].filter(e => e.dataset.owned === 'true').length === 2; })()`));
await shot("2-inventar");
check("útržok má tlačidlo „Prezrieť“", await evaluate(`!!${row1}.querySelector('button[aria-label="Prezrieť: Prvý útržok fotografie"]')`));
await tapEl(`${row1}.querySelector('button[aria-label="Prezrieť: Prvý útržok fotografie"]')`, 800);
const V = `document.querySelector('[role=dialog] [data-photo-viewer]')`;
check("prezretie: okno s útržkom (iba tento útržok, orezaný)", await evaluate(`!!${V} && ${V}.dataset.crop === '1' && ${V}.querySelectorAll('[data-photo-piece]').length === 1`));
// od úpravy „najviac na 60 % výšky“ (úzky útržok, napr. krídlo) sa meria dlhšia strana
const sizeBefore = await evaluate(`(() => { const r = ${V}.querySelector('[role=img]').getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; })()`);
check("prezretie: útržok je zväčšený (aspoň 240 px) a najviac na 60 % výšky", Math.max(...sizeBefore) >= 240 && sizeBefore[1] <= 740 * 0.6 + 1, JSON.stringify(sizeBefore));
check("prezretie: tlačidlá sú na obrazovke bez posúvania", await evaluate(`(() => { const b = ${btnExpr("Otočiť")}; return !!b && b.getBoundingClientRect().bottom <= innerHeight; })()`));
await shot("3a-prezretie");
await tap("Priblížiť", 300);
const z = await evaluate(`${V}.querySelector('[data-photo-zoom]').style.transform`);
check("prezretie: „Priblížiť“ zväčší útržok", /scale\(1\.5\)/.test(z), z);
await tap("Otočiť", reduced ? 200 : 900);
check("prezretie: rub útržku – zrkadlový roztrhnutý kus s časťou poznámky", await evaluate(`(() => { const b = ${V}.querySelector('[data-photo-back]'); if (!b || b.getAttribute('aria-hidden') !== 'false') return false; const parts = b.querySelectorAll('[data-photo-back-piece]'); return parts.length === 1 && parts[0].dataset.photoBackPiece === '1' && !!parts[0].querySelector('[data-photo-back-torn-edge]') && !!b.querySelector('[data-back-clip]')?.style.clipPath; })()`) && (await text()).includes("Zadná strana fotografie"));
check("prezretie kusu 1: rub ukazuje svoj kúsok poznámky (ako v T3a)", await evaluate(pieceBackShowsNote(V)));
await shot("3-prezretie-rub");
check("bez posúvania do strany", await noHScroll(360));
for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
await sleep(400);
check("Escape zatvorí prezretie", !(await evaluate(`!!document.querySelector('[role=dialog] [data-photo-viewer]')`)));

// ===== 3. finále: skladanie fotografie
const chestFragment = { id: "torn-photo-fragment-chest", title: "Štvrtý útržok fotografie", icon: "🖼️", description: "Posledný útržok.", actId: "act-3" };
const photoState = { ...base, screen: "finalePhoto", flags: { ...base.flags, "finale-key-inserted": true, "finale-chest-opened": true }, inventory: [...base.inventory.filter(i => i.id !== chestFragment.id), chestFragment] };
const ready = `!!${btnExpr("Otočiť")}`;
await load(photoState);
check("štyri útržky z jedného obrázka v dátach", await evaluate(`(() => { const im = [...document.querySelectorAll('[data-photo-piece-layer] image')].filter(i => !i.closest('pattern')); return im.length === 4 && im.every(i => i.getAttribute('href') === ${JSON.stringify(IMG)}); })()`));
check("tiene útržkov bez filtra (plynulosť)", await evaluate(`[...document.querySelectorAll('[data-photo-piece-layer]')].every(e => getComputedStyle(e).filter === 'none')`));
if (reduced) {
  check("vypnuté animácie: fotografia je hneď celá a pripravená", await evaluate(ready) && await evaluate(`[...document.querySelectorAll('[data-photo-piece-layer]')].every(e => getComputedStyle(e).transform === 'none')`));
  check("vypnuté animácie: nič sa nehýbe", await evaluate(`document.getAnimations().filter(a => a.playState === 'running').length === 0`));
} else {
  check("útržky priletia jeden po druhom (rôzne oneskorenie)", await evaluate(`(() => { const d = [...document.querySelectorAll('[data-photo-piece-layer]')].map(e => getComputedStyle(e).animationDelay); return getComputedStyle(document.querySelector('[data-photo-piece-layer]')).animationName.includes('photo-piece-fly') && new Set(d).size === 4; })()`));
  await sleep(700); await shot("4-skladanie");
  const t0 = Date.now();
  const tReady = await waitFor(ready, 8000);
  const total = Date.now() - t0 + 700 + 2500;
  check("celé skladanie asi 4 s, potom „Otočiť“", tReady >= 0 && total >= 3300 && total <= 6500, `${total} ms`);
  check("vyvolanie fotografie a pruh svetla prebehli", await evaluate(`!!document.querySelector('[data-photo-develop]') && !!document.querySelector('[data-photo-sweep]')`));
  check("4 cvaknutia útržkov: vibrácia", (await evaluate(`window.__vib.length`)) >= 4, String(await evaluate(`window.__vib.length`)));
  check("„Otočiť“ jemne bliká, kým hráč neotočí", await evaluate(`${btnExpr("Otočiť")}.className.includes('animate-pulse')`));
  await shot("5-hotova");
  // ťuknutie preskočí skladanie
  await load(photoState);
  await sleep(500);
  const t1 = Date.now();
  await tapEl(`document.querySelector('[data-photo-viewer] [role=img]')`, 50);
  const tSkip = await waitFor(ready, 3000);
  check("ťuknutie na fotografiu: skladanie hneď skončí", tSkip >= 0 && Date.now() - t1 <= 1200, `${Date.now() - t1} ms`);
}
check("text z dát po zložení", (await text()).includes("Štyri útržky sa samy spojili."));
await tap("Otočiť", reduced ? 200 : 900);
check("rub celej fotografie: poznámka a „Miesto: (názov z dát)“", (await text()).includes(`Miesto: ${FX.finaleAnswer(0)}`) && await evaluate(`(() => { const b = document.querySelector('[data-photo-back]'); return !!b && !b.style.clipPath && !b.querySelector('[data-back-clip]')?.style.clipPath; })()`));
const back = await evaluate(`(() => { const b = document.querySelector('[data-photo-back]'); const parts = [...b.querySelectorAll('[data-photo-back-piece]')]; return { n: parts.length, tones: new Set(parts.map(p => p.dataset.tone)).size, edges: parts.every(p => p.querySelector('[data-photo-back-torn-edge]')) }; })()`);
check("rub zo 4 útržkov s rôznym odtieňom kartónu a roztrhnutými okrajmi", back.n === 4 && back.tones === 4 && back.edges, JSON.stringify(back));
const placeFit = async () => evaluate(`(() => { const b = document.querySelector('[data-photo-back]').getBoundingClientRect(); const el = document.querySelector('[data-back-place]'); const [l, r, t, bo] = el.dataset.safeBox.split(',').map(Number); const box = { left: b.left + b.width * l / 100, right: b.left + b.width * r / 100, top: b.top + b.height * t / 100, bottom: b.top + b.height * bo / 100 }; const rects = [...el.querySelectorAll('[data-back-place-line]')].map(s => s.getBoundingClientRect()); return { ok: rects.length >= 3 && rects.every(x => x.left >= box.left - 0.5 && x.right <= box.right + 0.5 && x.top >= box.top - 0.5 && x.bottom <= box.bottom + 0.5), rects: rects.map(x => [Math.round(x.left), Math.round(x.right), Math.round(x.top), Math.round(x.bottom)]), box: [box.left, box.right, box.top, box.bottom].map(Math.round) }; })()`);
const fit = await placeFit();
check("„Miesto: …“ celé v rube útržku z truhlice – žiadny šev ho nepretína", fit.ok, JSON.stringify(fit));
check("rub: celá poznámka (prvé dva riadky hore, miesto, podpis) – ostatný text smie ísť cez roztrhnutie", await evaluate(backHasText));
await shot("6-rub");
check("po otočení už nebliká", !(await evaluate(`${btnExpr("Otočiť")}.className.includes('animate-pulse')`)));
for (const W of [320, 360]) {
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: 740, deviceScaleFactor: 1, mobile: true });
  await sleep(300);
  check(`${W}: fotografia bez posúvania do strany`, await noHScroll(W));
  const f = await placeFit();
  check(`${W}: na rube „Miesto: …“ celé v jednom útržku a čitateľné (aspoň 12 px)`, f.ok && await evaluate(`parseFloat(getComputedStyle(document.querySelector('[data-back-place-line]')).fontSize) >= 12`), JSON.stringify(f));
}
await send("Page.reload"); await sleep(3000); await tap("Pokračovať", 2500);
check("F5: fotografia hneď celá (bez opakovaného skladania)", await evaluate(ready));

// Inventár: prezretie každého zo 4 kusov (všetky útržky v inventári)
await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 1, mobile: true });
await load({ ...base, screen: "puzzle", currentSceneIndex: 9, currentActId: "act-3", flags: Object.fromEntries(Object.entries(base.flags).filter(([k]) => !k.startsWith("finale-") && !["zlaty_presporsky_kluc_solved", "chapter_one_completed", "puzzle-solved-zlaty-presporsky-kluc"].includes(k))), inventory: [...base.inventory.filter(i => i.id !== chestFragment.id), chestFragment], hintsUsed: {} });
await tapEl(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('Inventár'))`, 1200);
for (const [n, title] of [[1, "Prvý útržok fotografie"], [2, "Druhý útržok fotografie"], [3, "Tretí útržok fotografie"], [4, "Štvrtý útržok fotografie"]]) {
  const opened = await tapEl(`document.querySelector('button[aria-label="Prezrieť: ${title}"]')`, 800);
  if (!opened) { check(`Inventár: kus ${n} má „Prezrieť“`, false); continue; }
  await tap("Otočiť", reduced ? 200 : 900);
  check(`Inventár, rub kusu ${n}: ukazuje svoj kúsok poznámky (ako v T3a)`, await evaluate(pieceBackShowsNote(V)));
  if (n === 3) await shot("7-rub-kusu-3");
  for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await sleep(400);
}

check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 300));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
