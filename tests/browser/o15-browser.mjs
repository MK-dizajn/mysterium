// Prehliadač: O15 – scéna 2, posuvné puzzle 3 × 3 (ťuknutie, ťah prstom, šípky), F5, nápovedy s písmenami,
// „Preskočiť“ (−10), bezplatné preskočenie pre čítačku, výklenok v múre so žetónom, zvuky, 320/360 px.
// Číslica sa číta z uloženej hry a z obrazovky, v teste nie je napísaná.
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
const ITEM = "evidence-brass-house-token";
const base = JSON.parse(readFileSync(savePath, "utf8"));
const DIGIT = base.inventory.find(i => i.id === ITEM).secretCode;
const btn = t => `[...document.querySelectorAll('button')].find(b => b.textContent.trim() === ${JSON.stringify(t)} || b.getAttribute('aria-label') === ${JSON.stringify(t)})`;
async function center(expr) {
  return evaluate(`(() => { const b = ${expr}; if (!b) return null; b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
}
async function tapEl(expr, wait = 400) {
  const c = await center(expr);
  if (!c) return false;
  for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: c[0], y: c[1], button: "left", clickCount: 1 });
  await sleep(wait); return true;
}
const tap = (t, wait) => tapEl(btn(t), wait);
const has = t => evaluate(`!!${btn(t)}`);
const saved = () => evaluate(`JSON.parse(localStorage.getItem('mysterium-progress-v2') || 'null')`);
const text = () => evaluate(`document.body.innerText.replace(/\\s+/g, ' ')`);
const waitFor = async (expr, ms = 8000) => { for (let i = 0; i < ms / 200; i++) { if (await evaluate(expr)) return true; await sleep(200); } return false; };
const plays = name => evaluate(`window.__plays.filter(p => p.src.includes('/sounds/${name}.mp3')).length`);
const tileSel = pos => `document.querySelector('[data-sliding-puzzle] [data-pos="${pos}"]')`;
// Stav z obrazovky: stav[pozícia] = dielik (A = 0 … H = 7), voľné miesto = 8.
const readState = async () => {
  const pairs = await evaluate(`[...document.querySelectorAll('[data-sliding-puzzle] [data-tile]')].map(b => [Number(b.dataset.pos), b.dataset.tile.charCodeAt(0) - 65])`);
  if (!pairs || pairs.length !== 8) return null;
  const s = Array(9).fill(8); pairs.forEach(([p, t]) => { s[p] = t; }); return s;
};
const neighbours = s => { const e = s.indexOf(8); return [e - 3, e + 3, e % 3 > 0 ? e - 1 : -1, e % 3 < 2 ? e + 1 : -1].filter(p => p >= 0 && p < 9); };
const moveS = (s, p) => { const n = [...s]; const e = s.indexOf(8); n[e] = s[p]; n[p] = 8; return n; };
// Najkratšie poskladanie (prehľadávanie do šírky) – vráti pozície, na ktoré treba ťuknúť.
const solvePath = start => {
  const goal = "0,1,2,3,4,5,6,7,8"; const prev = new Map([[start.join(), null]]); const q = [start];
  while (q.length) { const cur = q.shift(); const k = cur.join(); if (k === goal) { const path = []; let x = k; while (prev.get(x)) { path.unshift(prev.get(x)[1]); x = prev.get(x)[0]; } return path; }
    for (const p of neighbours(cur)) { const nx = moveS(cur, p); const nk = nx.join(); if (!prev.has(nk)) { prev.set(nk, [k, p]); q.push(nx); } } }
  return null;
};

async function load(extra = {}) {
  await send("Page.navigate", { url: appUrl }); await sleep(2500);
  // nová návšteva (aj pamäť karty sa zmaže, od 24. 12. 2026) → úvod „Pokračovať v kapitole I“
  await evaluate(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(JSON.stringify({ ...base, ...extra }))}); true`);
  await send("Page.reload"); await sleep(3000);
  await tap("Pokračovať v kapitole I", 2500);
  await evaluate(`window.__vib = []; navigator.vibrate = p => { window.__vib.push(p); return true; }; window.__plays.length = 0; true`);
}
async function openPuzzle() {
  await tap("Prezrieť", 1200);
  return waitFor(`!!document.querySelector('[data-sliding-puzzle]')`, 3000);
}

await send("Page.enable"); await send("Runtime.enable");
await send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__plays = []; const p = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.__plays.push({ src: this.currentSrc || this.src || this.getAttribute('src') || '', t: performance.now() }); return p.call(this); };` });
if (reduced) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });

// ===== 320 a 360 px
for (const [W, H] of [[320, 568], [360, 740]]) {
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: true });
  await load();
  check(`${W}: príbeh miesta s „Prezrieť“`, await has("Prezrieť"));
  check(`${W}: otvorí sa posuvné puzzle v dialógu`, await openPuzzle() && await evaluate(`!!document.querySelector('[data-minigame]').closest('[role=dialog]')`));
  check(`${W}: úvod mini hry`, (await text()).includes("Pátrač rozstrihal obraz najužšieho domu na dieliky"));
  const tiles = await evaluate(`[...document.querySelectorAll('[data-sliding-puzzle] [data-tile]')].map(b => { const r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), b.getAttribute('aria-label')]; })`);
  check(`${W}: 8 dielikov, každý aspoň 44 × 44 px, s popisom pre čítačku`, tiles.length === 8 && tiles.every(t => t[0] >= 44 && t[1] >= 44 && /^Dielik [A-H], riadok \d, stĺpec \d/.test(t[2])), JSON.stringify(tiles.map(t => t.slice(0, 2))));
  check(`${W}: dieliky sú výrezy kresby najužšieho domu`, await evaluate(`document.querySelectorAll('[data-sliding-puzzle] [data-tile] svg[data-art="narrow-house"]').length === 8`));
  check(`${W}: bez posúvania do strany`, await evaluate(`document.documentElement.scrollWidth <= ${W}`));
  const s0 = await readState();
  check(`${W}: začiatok nie je poskladaný a je riešiteľný`, s0 && s0.join() !== "0,1,2,3,4,5,6,7,8" && solvePath(s0) !== null, `${solvePath(s0)?.length} ťahov`);
  check(`${W}: bez písmen na dielikoch a bez „Preskočiť“ (najprv nápovedy)`, !(await evaluate(`[...document.querySelectorAll('[data-tile] span')].some(s => /^[A-H]$/.test(s.textContent))`)) && !(await has("Preskočiť (−10 bodov)")));
  if (W === 360) await shot("1-puzzle");
}

// ===== ťuknutie, nesusedný dielik, šípka, ťah prstom
let s = await readState();
const far = [0, 1, 2, 3, 4, 5, 6, 7, 8].find(p => s[p] !== 8 && !neighbours(s).includes(p));
await tapEl(tileSel(far), 300);
check("ťuknutie na nesusedný dielik: nič sa nepohne", (await readState()).join() === s.join());
const near = neighbours(s)[0];
await evaluate(`window.__plays.length = 0; window.__vib = []; true`);
await tapEl(tileSel(near), 400);
let s1 = await readState();
check("ťuknutie na dielik pri voľnom mieste: posunie sa", s1.join() === moveS(s, near).join());
check("posun: zvuk (šúchnutie alebo „ťing“ na správnom mieste) a vibrácia", (await plays("tile-slide")) + (await plays("minigame-correct-step")) === 1 && (await evaluate(`window.__vib.length`)) > 0);
check("posun: ohlásenie pre čítačku", /Dielik [A-H] posunutý (doľava|doprava|hore|dole)\./.test(await text()));
const dur = await evaluate(`getComputedStyle(${tileSel(0)} ?? ${tileSel(1)}).transitionDuration`);
check(reduced ? "vypnuté animácie: dielik bez pohybu (skok)" : "dielik sa posúva plynulo (150 ms)", reduced ? parseFloat(dur) <= 0.01 : dur === "0.15s", dur);
// šípka
s = s1;
const e = s.indexOf(8);
const [key, code, posK] = e % 3 < 2 ? ["ArrowLeft", 37, e + 1] : ["ArrowRight", 39, e - 1];
await evaluate(`${tileSel(posK)}.focus(); true`);
for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key, code: key, windowsVirtualKeyCode: code });
await sleep(400);
s1 = await readState();
check(`šípka (${key}) posunie dielik do voľného miesta`, s1.join() === moveS(s, posK).join(), s1.join());
// ťah prstom (myšou): dielik vedľa voľného miesta potiahnuť smerom k nemu
s = s1;
const ePos = s.indexOf(8);
const swipePos = neighbours(s).find(p => p !== posK) ?? neighbours(s)[0];
const dx = ((ePos % 3) - (swipePos % 3)) * 40, dy = (Math.floor(ePos / 3) - Math.floor(swipePos / 3)) * 40;
const c = await center(tileSel(swipePos));
await send("Input.dispatchMouseEvent", { type: "mousePressed", x: c[0], y: c[1], button: "left", clickCount: 1 });
for (let k = 1; k <= 4; k++) await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: c[0] + dx * k / 4, y: c[1] + dy * k / 4, button: "left" });
await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: c[0] + dx, y: c[1] + dy, button: "left", clickCount: 1 });
await sleep(400);
s1 = await readState();
check("ťah prstom k voľnému miestu posunie dielik (raz, nie dvakrát)", s1.join() === moveS(s, swipePos).join(), s1.join());
// ťah opačným smerom nič neurobí
s = s1;
const back = neighbours(s)[0];
const bdx = ((s.indexOf(8) % 3) - (back % 3)) * -40, bdy = (Math.floor(s.indexOf(8) / 3) - Math.floor(back / 3)) * -40;
const c2 = await center(tileSel(back));
await send("Input.dispatchMouseEvent", { type: "mousePressed", x: c2[0], y: c2[1], button: "left", clickCount: 1 });
await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: c2[0] + bdx, y: c2[1] + bdy, button: "left" });
await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: c2[0] + bdx, y: c2[1] + bdy, button: "left", clickCount: 1 });
await sleep(400);
check("ťah od voľného miesta: nič sa nepohne", (await readState()).join() === s.join());
const n2 = neighbours(s)[0];
await tapEl(tileSel(n2), 400);
check("ťuknutie po ťahu funguje hneď (ťah nezablokuje ďalšie ťuknutie)", (await readState()).join() === moveS(s, n2).join());

// ===== nápoveda a F5
check("„Nápoveda“ 1 (zadarmo)", await tap("Nápoveda", 500) && (await text()).includes("vrchol veže patrí do ľavého horného rohu"));
const beforeF5 = await readState();
await send("Page.reload"); await sleep(4500); // F5 (od 24. 12. 2026) rovno do hry, bez úvodu
await openPuzzle();
check("F5: rozloženie dielikov a prečítaná nápoveda ostali", (await readState())?.join() === beforeF5.join() && (await text()).includes("vrchol veže patrí do ľavého horného rohu"));
check("F5: body bez zmeny (nápovedy mini hry sú zadarmo)", (await saved()).score === 300);

// ===== poskladanie
await evaluate(`window.__plays.length = 0; window.__vib = []; true`);
const path = solvePath(await readState());
let lastTap = 0;
for (const p of path) { await tapEl(tileSel(p), reduced ? 120 : 220); lastTap = Date.now(); }
check("poskladané: obraz je celý, text po poskladaní", await waitFor(`document.querySelector('[data-sliding-puzzle]')?.dataset.solved === 'true'`, 1500) && (await text()).includes("Obraz je celý. V múre domu niečo zaškrípalo."), `${path.length} ťahov`);
check("poskladané: zvuk puzzle-success a „ťing“ pri dosadnutí dielikov", (await plays("puzzle-success")) === 1 && (await plays("minigame-correct-step")) >= 1, `success ${await plays("puzzle-success")}, ťing ${await plays("minigame-correct-step")}, šúchnutie ${await plays("tile-slide")}`);
await shot("2-poskladane");
check("po chvíli sa otvorí výklenok v múre", await waitFor(`!!document.querySelector('[data-secret-compartment] svg.niche')`, 2500));
const nicheAt = Date.now() - lastTap;
check(reduced ? "vypnuté animácie: výklenok skôr (do 1 s)" : "poskladaný obraz ostane asi 0,9 s", reduced ? nicheAt <= 1000 : nicheAt >= 700 && nicheAt <= 1800, `${nicheAt} ms`);
const N = `document.querySelector('[data-secret-compartment] svg.niche')`;
check("výklenok: kameň, dutina, svetlo, mosadzný žetón s číslicou zo hry", await evaluate(`!!${N}.querySelector('[data-compartment-lid]') && !!${N}.querySelector('[data-compartment-lining]') && !!${N}.querySelector('[data-compartment-glow]') && ${N}.querySelector('[data-compartment-contents="digit"] [data-engraved-digit]')?.textContent.trim() === ${JSON.stringify(DIGIT)}`));
check("výklenok: text o žetóne", (await text()).includes("Kameň v múre povolil. Vo výklenku leží mosadzný žetón s vyrytou číslicou."));
const anim = await evaluate(`getComputedStyle(document.querySelector('[data-secret-compartment] .niche-stone')).animationName`);
check(reduced ? "vypnuté animácie: kameň bez animácie" : "kameň sa animovane vysúva", reduced ? anim === "none" : /niche-slide-out/.test(anim), anim);
check("výklenok sa zmestí na šírku (360)", await evaluate(`(() => { const r = ${N}.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.width >= 240; })()`));
if (!reduced) { await sleep(900); await shot("3a-kamen"); await sleep(1300); await shot("3b-vyklenok"); }
check("číslica do zápisníka kódov", await waitFor(`document.body.innerText.includes('Zapísané do zápisníka kódov')`, 6000));
check("zvuky schránky: otvorenie a odhalenie číslice", (await plays("compartment-open")) === 1 && (await plays("digit-reveal")) === 1);
await shot("3-zeton");
const sv = await saved();
check("uložené: číslica nájdená, bez pokuty, nie preskočená", sv.foundCodeItemIds.includes(ITEM) && sv.score === 300 && !sv.revealedCodeItemIds.includes(ITEM) && !(sv.skippedCodeItemIds ?? []).includes(ITEM), JSON.stringify([sv.score]));
// 8. 12. 2026: po hre ostane pokojný otvorený výklenok, stará mapa sa neukáže.
const STILL = `document.querySelector('[role=dialog] [data-compartment-still] svg.niche.niche--open')`;
const noMap = `(() => { const d = document.querySelector('[role=dialog]'); return !d.querySelector('canvas') && !d.innerHTML.includes('STARÝ PREŠPOROK') && !d.querySelector('[data-count-element]'); })()`;
// V nápisoch kresieb v okne nie je žiadne číslo okrem číslice na žetóne (číslo domu sa neukáže).
const onlyDigit = `[...document.querySelectorAll('[role=dialog] svg text')].every(t => !/[0-9]/.test(t.textContent) || t.textContent.trim() === ${JSON.stringify(DIGIT)})`;
check("po hre: pokojný otvorený výklenok so žetónom, bez starej mapy", await evaluate(`!!${STILL}`) && await evaluate(noMap) && await evaluate(`${STILL}.querySelector('[data-engraved-digit]')?.textContent.trim() === ${JSON.stringify(DIGIT)}`));
check("po hre: pokojný obrázok bez animácie", await evaluate(`${STILL}.getAnimations({ subtree: true }).length === 0 && getComputedStyle(${STILL}.querySelector('.niche-stone')).opacity === '0'`));
check("po hre: v kresbách okna nie je číslo domu (iba číslica žetónu)", await evaluate(onlyDigit));
await shot("3c-po-hre");
check("„Hotovo“ zatvorí okno", await tap("Hotovo", 600) && !(await evaluate(`!!document.querySelector('[role=dialog]')`)));
await evaluate(`window.__plays.length = 0; window.__vib = []; true`);
await tap("Prezrieť", 1500);
check("znova „Prezrieť“: bez mini hry, text zo schránky", !(await evaluate(`!!document.querySelector('[data-sliding-puzzle]')`)) && (await text()).includes("Kameň v múre povolil"));
check("znova „Prezrieť“: opäť pokojný výklenok, bez mapy, bez zvuku a vibrácie", await evaluate(`!!${STILL}`) && await evaluate(noMap) && (await plays("compartment-open")) === 0 && (await plays("digit-reveal")) === 0 && (await evaluate(`window.__vib.length`)) === 0);
check("znova „Prezrieť“: číslo domu nikde v kresbách", await evaluate(onlyDigit));

// ===== tri nápovedy, písmená, „Preskočiť“ (−10)
await send("Emulation.setDeviceMetricsOverride", { width: 320, height: 568, deviceScaleFactor: 1, mobile: true });
await load();
await openPuzzle();
await tap("Nápoveda", 400); await tap("Nápoveda", 400); await tap("Nápoveda", 400);
check("3. nápoveda: písmená A až H a poradie", (await text()).includes("Na dielikoch sa ukážu písmená A až H"));
const letters = await evaluate(`[...document.querySelectorAll('[data-sliding-puzzle] [data-tile]')].map(b => b.querySelector('span')?.textContent.trim() === b.dataset.tile)`);
check("po 3. nápovede sú na všetkých dielikoch písmená", letters.length === 8 && letters.every(Boolean));
check("320: bez posúvania do strany aj s nápovedami", await evaluate(`document.documentElement.scrollWidth <= 320`));
await shot("4-pismena-320");
check("po 3. nápovede „Preskočiť (−10 bodov)“", await has("Preskočiť (−10 bodov)"));
await tap("Preskočiť (−10 bodov)", 500);
await tap("Áno, preskočiť", 300);
check("po preskočení: výklenok a číslica", await waitFor(`document.body.innerText.includes('Zapísané do zápisníka kódov')`, 6000) && await evaluate(`!!document.querySelector('[data-secret-compartment] svg.niche') || document.body.innerText.includes('Kameň v múre povolil')`));
check("po preskočení: tiež pokojný výklenok, bez mapy", await waitFor(`!!${STILL}`, 3000) && await evaluate(noMap));
const sk = await saved();
check("uložené: −10 bodov, preskočená, odhalená", sk.score === 290 && (sk.skippedCodeItemIds ?? []).includes(ITEM) && sk.revealedCodeItemIds.includes(ITEM), JSON.stringify([sk.score]));

// ===== bezplatné preskočenie pre čítačku
await load();
await openPuzzle();
check("pre čítačku je tlačidlo „Preskočiť bez pokuty“ (skryté pre oči)", await evaluate(`(() => { const b = document.querySelector('[data-free-skip]'); return !!b && b.getBoundingClientRect().width <= 1; })()`));
await evaluate(`document.querySelector('[data-free-skip]').click(); true`);
check("bez pokuty: číslica zapísaná, body bez zmeny", await waitFor(`document.body.innerText.includes('Zapísané do zápisníka kódov')`, 6000) && (await saved()).score === 300);

check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 300));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
