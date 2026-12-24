// Prehliadač: O20 – scéna 5, tajný atrament: obrátenie mapy (paper-flip), ťahanie sviečky myšou aj prstom
// (plameň nad prstom), šípky, čiara → vzor → stred, oznámenia, zvuky a vibrácia, F5 uprostred hry,
// 3 nápovedy (žiara stredu), „Preskočiť (−10)“, bezplatné preskočenie, poškodený stav, pokojný obrázok,
// číslica nikde mimo stredu ružice, 320/360 px. Číslica sa číta z uloženej hry, v teste nie je napísaná.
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
const ITEM = "evidence-nyary-crest-seal";
const base = JSON.parse(readFileSync(savePath, "utf8"));
const baseItem = base.inventory.find(i => i.id === ITEM);
const DIGIT = baseItem.secretCode;
// Hra berie predmet z čerstvých dát; uložená hra je staršia, nové texty nápovied (overené v Node O20) sa doplnia.
const MG = { flipHint: "Ťukni a obráť mapu", flameHint: "Plameň je nad prstom", ...baseItem.minigame };
const SCORE = base.score;
const ROSE = { x: 286, y: 196 };
const TRAIL_START = [22, 92];
const SEGS = [[[62, 70], [96, 120], [128, 104]], [[160, 88], [176, 58], [204, 96]], [[232, 134], [214, 176], [170, 198]], [[126, 220], [150, 262], [204, 260]], [[258, 258], [236, 222], [226, 196]]];
const trailPts = []; { let p = TRAIL_START; for (const [a, b, c] of SEGS) { for (let k = 0; k <= 14; k++) { const t = k / 14, u = 1 - t; trailPts.push([u*u*u*p[0] + 3*u*u*t*a[0] + 3*u*t*t*b[0] + t*t*t*c[0], u*u*u*p[1] + 3*u*u*t*a[1] + 3*u*t*t*b[1] + t*t*t*c[1]]); } p = c; } }
const ringPts = r => Array.from({ length: 33 }, (_, k) => [ROSE.x + Math.cos(k / 32 * Math.PI * 2) * r, ROSE.y + Math.sin(k / 32 * Math.PI * 2) * r]);

const btn = t => `[...document.querySelectorAll('button')].find(b => b.textContent.trim() === ${JSON.stringify(t)} || b.getAttribute('aria-label') === ${JSON.stringify(t)})`;
async function tapEl(expr, wait = 300) {
  const c = await evaluate(`(() => { const b = ${expr}; if (!b) return null; b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
  if (!c) return false;
  for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: c[0], y: c[1], button: "left", clickCount: 1 });
  await sleep(wait); return true;
}
const tap = (t, wait) => tapEl(btn(t), wait);
const has = t => evaluate(`!!${btn(t)}`);
const saved = () => evaluate(`JSON.parse(localStorage.getItem('mysterium-progress-v2') || 'null')`);
const waitFor = async (expr, ms = 8000) => { for (let i = 0; i < ms / 200; i++) { if (await evaluate(expr)) return true; await sleep(200); } return false; };
const plays = name => evaluate(`window.__plays.filter(p => p.src.includes('/sounds/${name}.mp3')).length`);
const G = `document.querySelector('[data-secret-ink-game]')`;
const P = `document.querySelector('[data-secret-ink-paper]')`;
const stage = () => evaluate(`Number(${G}?.dataset.stage ?? -1)`);
const cells = () => evaluate(`document.querySelectorAll('[data-heat-cell]').length`);
const said = () => evaluate(`document.querySelector('[data-secret-ink-announcement]')?.textContent ?? ''`);
const key = async (k, code) => { for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: k, code: k, windowsVirtualKeyCode: code }); await sleep(60); };
// Číslica nesmie byť v okne nikde (text ani kresba) okrem stredu ružice po odhalení.
// „Nápoveda N:“, „−10 bodov“ a „(zámok II, miesto N)“ sú popisy, nie číslica predmetu.
const digitVisible = `(() => { const d = document.querySelector('[role=dialog]'); if (!d) return false; const t = d.innerText.replace(/Nápoveda \\d/gi, '').replace(/−10 bodov/gi, '').replace(/\\(zámok [IV]+, miesto \\d\\)/gi, ''); const svgT = [...d.querySelectorAll('svg text')].map(x => x.textContent).join(' '); return t.includes(${JSON.stringify(DIGIT)}) || svgT.includes(${JSON.stringify(DIGIT)}); })()`;
const toScreen = async ([x, y]) => evaluate(`(() => { if (!${P}) return null; const r = ${P}.getBoundingClientRect(); return [r.left + ${x} * r.width / 400, r.top + ${y} * r.height / 300]; })()`);
async function mouseDrag(points, { release = true } = {}) {
  await evaluate(`${P}.scrollIntoView({ block: 'center' }); true`); await sleep(150);
  const first = await toScreen(points[0]);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: first[0], y: first[1], button: "left", clickCount: 1 });
  // Po zohriatí stredu sa hneď začne odhalenie a mapa zmizne – ťah sa tam skončí.
  let last = first;
  for (const p of points.slice(1)) { const s = await toScreen(p); if (!s) break; last = s; await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: s[0], y: s[1], button: "left", buttons: 1 }); }
  await sleep(120);
  if (release) { await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: last[0], y: last[1], button: "left", clickCount: 1 }); await sleep(300); }
}
async function load(extra = {}) {
  await send("Page.navigate", { url: appUrl }); await sleep(2500);
  // nová návšteva (aj pamäť karty sa zmaže, od 24. 12. 2026) → úvod „Pokračovať v kapitole I“
  await evaluate(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(JSON.stringify({ ...base, ...extra }))}); true`);
  await send("Page.reload"); await sleep(3000);
  await tap("Pokračovať v kapitole I", 2500);
  await evaluate(`window.__vib = []; navigator.vibrate = p => { window.__vib.push(p); return true; }; window.__plays.length = 0; true`);
}
async function openGame() { await tap("Prezrieť", 1200); return waitFor(`!!${G}`, 3000); }

await send("Page.enable"); await send("Runtime.enable");
await send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__plays = []; const p = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.__plays.push({ src: this.currentSrc || this.src || this.getAttribute('src') || '', el: this }); return p.call(this); };` });
if (reduced) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });

// ===== 320 a 360 px: otvorenie, predná strana, obrátenie
for (const [W, H] of [[320, 568], [360, 740]]) {
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: true });
  await load();
  check(`${W}: príbeh miesta s „Prezrieť“, otvorí sa tajný atrament v dialógu`, await openGame() && await evaluate(`!!${G}.closest('[role=dialog]')`));
  check(`${W}: úvod mini hry`, (await evaluate(`document.querySelector('[role=dialog]').innerText`)).includes(MG.intro));
  check(`${W}: mapa líce hore, tlačidlo „Obrátiť mapu“`, (await evaluate(`${G}.dataset.flipped`)) === "false" && await has(MG.flipLabel));
  check(`${W}: číslica nikde v okne`, !(await evaluate(digitVisible)));
  check(`${W}: bez posúvania do strany`, await evaluate(`document.documentElement.scrollWidth <= ${W}`));
  check(`${W}: bez „Preskočiť“ na začiatku`, !(await has("Preskočiť (−10 bodov)")));
  if (W === 360) await shot("1-predna");
}

// ===== obrátenie, ťahanie myšou po čiare, vzor a stred
await tap(MG.flipLabel, reduced ? 300 : 700);
check("obrátenie: zadná strana, sviečka, pokyn", (await evaluate(`${G}.dataset.flipped`)) === "true" && await evaluate(`!!document.querySelector('[data-candle]')`) && (await evaluate(`document.querySelector('[role=dialog]').innerText`)).includes(MG.dragHint));
check("obrátenie: zaznie paper-flip, krátka vibrácia, čítačka počuje popis sviečky", (await plays("paper-flip")) === 1 && (await evaluate(`window.__vib.length`)) >= 1 && (await said()) === MG.candleLabel);
check("obrátenie sa uloží", (await saved()).minigameState?.[ITEM]?.values?.[0] === 1);
check("plocha: role application, ovládanie šípkami v popise, ťahanie neposúva stránku", await evaluate(`${P}.getAttribute('role') === 'application' && ${P}.tabIndex === 0 && /šípkami/.test(${P}.getAttribute('aria-label')) && ${P}.style.touchAction === 'none'`));
check("plameň bliká iba bez vypnutých animácií", (await evaluate(`document.querySelector('[data-candle]').classList.contains('secret-ink-flame')`)) === !reduced);
check("pred ťahaním nič zohriate, číslica nikde", (await cells()) === 0 && !(await evaluate(digitVisible)));
await shot("2-zadna");

await evaluate(`window.__plays.length = 0; window.__vib = []; true`);
await mouseDrag(trailPts, { release: false });
const loopWhileDrag = await evaluate(`window.__plays.filter(p => p.src.includes('/sounds/candle-flame.mp3')).length`);
const loopPlaying = await evaluate(`window.__plays.some(p => p.src.includes('/sounds/candle-flame.mp3') && !p.el.paused)`);
const lastPt = await toScreen(trailPts[trailPts.length - 1]);
await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: lastPt[0], y: lastPt[1], button: "left", clickCount: 1 }); await sleep(600);
check(reduced ? "vypnuté animácie: plameň nepraská (candle-flame sa nehrá)" : "ťahanie: praská candle-flame (slučka)", reduced ? loopWhileDrag === 0 : loopWhileDrag >= 1 && loopPlaying);
check("po pustení plameň stíchne", !(await evaluate(`window.__plays.some(p => p.src.includes('/sounds/candle-flame.mp3') && !p.el.paused)`)));
check("čiara objavená (1): minigame-correct-step, vibrácia, oznámenie", (await stage()) === 1 && (await plays("minigame-correct-step")) === 1 && (await evaluate(`window.__vib.length`)) >= 1 && (await said()) === MG.stageTexts[0], `fáza ${await stage()}`);
check("zohriate miesta v maske, plynulé objavenie iba bez vypnutých animácií", (await cells()) > 10 && (await evaluate(`[...document.querySelectorAll('[data-heat-cell]')].every(c => c.classList.contains('secret-ink-cell') === ${!reduced})`)));
check("po čiare: číslica nikde", !(await evaluate(digitVisible)));
const savedCells = (await saved()).minigameState?.[ITEM]?.values?.length - 1;
check("objavené miesta sa ukladajú", savedCells === (await cells()), `${savedCells} / ${await cells()}`);
await shot("3-ciara");

// F5 uprostred hry
await send("Page.reload"); await sleep(4500); // F5 (od 24. 12. 2026) rovno do hry, bez úvodu
await openGame();
check("po F5: mapa obrátená, čiara ostala, rovnaké miesta", (await evaluate(`${G}.dataset.flipped`)) === "true" && (await stage()) === 1 && (await cells()) === savedCells);
await evaluate(`window.__vib = []; navigator.vibrate = p => { window.__vib.push(p); return true; }; window.__plays.length = 0; true`);

// 3 nápovedy: tretia rozžiari stred ružice
for (let i = 0; i < 3; i++) await tap("Nápoveda", 400);
const dlgText = await evaluate(`document.querySelector('[role=dialog]').innerText`);
check("3 nápovedy, tretia ukáže, kde ťahať", MG.hints.every(h => dlgText.includes(h)) && (await plays("hint-open")) === 3);
check("po 3 nápovedách: žiara stredu ružice a „Preskočiť (−10 bodov)“", await evaluate(`!!${G}.querySelector('circle[stroke="#ffcf5a"]')`) && await has("Preskočiť (−10 bodov)"));
check("nápovedy sa ukladajú", (await saved()).minigameState?.[ITEM]?.hintsRead === 3);

await mouseDrag(ringPts(54));
const st2 = await stage(), said2 = await said(), dv2 = await evaluate(digitVisible);
check("vzor objavený (2): oznámenie, číslica stále nikde", st2 === 2 && said2 === MG.stageTexts[1] && !dv2, `fáza ${st2}, oznámenie „${said2}“, číslica viditeľná: ${dv2}`);
await shot("4-vzor");
check("plocha je pred zohriatím stredu ešte na obrazovke", await evaluate(`!!${P}`));
if (await evaluate(`!!${P}`)) await mouseDrag([[ROSE.x - 30, ROSE.y], [ROSE.x, ROSE.y], [ROSE.x + 4, ROSE.y + 2]]);
check("stred zohriaty: odhalenie bez zvuku compartment-open", await waitFor(`!!document.querySelector('[data-ink-map]')`, 3000) && (await plays("compartment-open")) === 0);
await shot("5-odhalenie");
check("číslica zapísaná do zápisníka, bez pokuty, zaznie digit-reveal", await waitFor(`JSON.parse(localStorage.getItem('mysterium-progress-v2')).foundCodeItemIds.includes(${JSON.stringify(ITEM)})`, 8000) && (await saved()).score === SCORE && !(await saved()).revealedCodeItemIds.includes(ITEM) && (await plays("digit-reveal")) === 1);
check("pokojný obrázok: celá kresba, číslica iba v strede ružice", await waitFor(`!!document.querySelector('[data-compartment-still] [data-ink-map="open"]')`, 4000) && await evaluate(`(() => { const ts = [...document.querySelectorAll('[role=dialog] svg text')].filter(t => t.textContent.includes(${JSON.stringify(DIGIT)})); return ts.length === 1 && ts[0].hasAttribute('data-secret-ink-digit') && Number(ts[0].getAttribute('x')) === ${ROSE.x}; })()`));
await shot("6-pokojny");
await send("Page.reload"); await sleep(4500); // F5 (od 24. 12. 2026) rovno do hry, bez úvodu
await tap("Prezrieť", 1500);
check("po F5: pokojný obrázok bez hry, bez animácie a zvuku", await evaluate(`!!document.querySelector('[data-compartment-still] [data-ink-map="open"]') && !${G} && !document.querySelector('.secret-ink-center--animated')`) && (await plays("digit-reveal")) === 0);

// ===== dotyk: plameň nad prstom
await load();
await openGame(); await tap(MG.flipLabel, reduced ? 300 : 700);
await evaluate(`${P}.scrollIntoView({ block: 'center' }); true`); await sleep(200);
const finger = await toScreen([120, 220]);
await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: finger[0], y: finger[1] }] }); await sleep(150);
await send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: finger[0] + 6, y: finger[1] }] }); await sleep(150);
const flameAt = await evaluate(`(() => { const c = document.querySelector('[data-candle]').getBoundingClientRect(); return [c.left + c.width / 2, c.top + c.width * 1.5 * 22 / 120]; })()`);
await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(300);
check("prst: plameň je asi 1,5 cm (56 px) nad prstom, nie pod ním", Math.abs(finger[1] - flameAt[1] - 56) <= 6 && Math.abs(finger[0] + 6 - flameAt[0]) <= 6, `prst ${finger.map(Math.round)}, plameň ${flameAt.map(Math.round)}`);
check("prst: papier sa zohreje", (await cells()) > 0);

// ===== klávesnica: šípky posúvajú sviečku a zohrievajú
await load();
await openGame(); await tap(MG.flipLabel, reduced ? 300 : 700);
await evaluate(`${P}.focus(); true`);
for (let i = 0; i < 8; i++) await key("ArrowLeft", 37);
for (let i = 0; i < 6; i++) await key("ArrowUp", 38);
check("šípky: sviečka sa posúva, papier sa zohrieva a ukladá", (await cells()) >= 10 && (await saved()).minigameState?.[ITEM]?.values?.length > 10);

// ===== „Preskočiť (−10 bodov)“ po 3 nápovedách
await load();
await openGame();
for (let i = 0; i < 3; i++) await tap("Nápoveda", 300);
await tap("Preskočiť (−10 bodov)", 400);
await tap("Áno, preskočiť", 300);
check("preskočenie: číslica zapísaná, −10 bodov", await waitFor(`JSON.parse(localStorage.getItem('mysterium-progress-v2')).foundCodeItemIds.includes(${JSON.stringify(ITEM)})`, 8000) && (await saved()).score === SCORE - 10);

// ===== skryté preskočenie pre čítačku: bez pokuty
await load();
await openGame();
check("čítačka: skryté „Preskočiť bez pokuty“", await evaluate(`!!document.querySelector('[data-free-skip]')`));
await evaluate(`document.querySelector('[data-free-skip]').click(); true`);
check("bezplatné preskočenie: číslica zapísaná, body bez zmeny", await waitFor(`JSON.parse(localStorage.getItem('mysterium-progress-v2')).foundCodeItemIds.includes(${JSON.stringify(ITEM)})`, 8000) && (await saved()).score === SCORE);

// ===== poškodený uložený stav: začne odznova
await load({ minigameState: { [ITEM]: { hintsRead: 0, values: [1, 99999, -3] } } });
check("poškodený stav: mapa líce hore, nič zohriate", await openGame() && (await evaluate(`${G}.dataset.flipped`)) === "false");

// ===== Ovládanie (9. 12. 2026): ťah po prednej strane obráti, dotyk hneď po ťuknutí, stopa tepla, nápovedy, F5
await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 1, mobile: true });
await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
const FR = `document.querySelector('[data-secret-ink-front]')`;
const rectOf = expr => evaluate(`(() => { const e = ${expr}; if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height }; })()`);
const artToScreen = (r, [x, y]) => [r.l + x * r.w / 400, r.t + y * r.h / 300];
async function touchDrag(pts, { stepMs = 16 } = {}) {
  await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pts[0][0], y: pts[0][1] }] });
  for (const [x, y] of pts.slice(1)) { await send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y }] }); await sleep(stepMs); }
  await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(250);
}
async function touchTap(x, y) { await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await sleep(50); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); }
const hintInfo = sel => evaluate(`(() => { const e = document.querySelector('${sel}'); if (!e) return null; const anim = [e, ...e.querySelectorAll('*')].map(x => getComputedStyle(x).animationName).filter(n => n && n !== 'none'); return { text: e.textContent.trim(), hidden: e.getAttribute('aria-hidden') === 'true', noPointer: getComputedStyle(e).pointerEvents === 'none', inLive: !!e.closest('[aria-live]'), anim }; })()`);

// predná strana: nápoveda „Ťukni a obráť mapu“ so šípkou
await load();
await openGame();
const fh = await hintInfo("[data-flip-hint]");
check("predná strana: nápoveda na mape so šípkou otočenia", fh?.text === MG.flipHint && await evaluate(`!!document.querySelector('[data-flip-hint] svg')`), JSON.stringify(fh));
check("nápoveda na prednej strane čítačke neprekáža: skrytá pre čítačku, v popise mapy, neblokuje dotyk", fh?.hidden && fh.noPointer && !fh.inLive && (await evaluate(`${FR}.getAttribute('aria-label')`)) === `${MG.frontLabel} ${MG.flipHint}.`);
check(reduced ? "vypnuté animácie: šípka nápovedy sa nehýbe" : "šípka nápovedy sa jemne hýbe", reduced ? fh?.anim.length === 0 : fh?.anim.includes("secret-ink-hint-turn"), JSON.stringify(fh?.anim));
check("predná strana: ťahanie neposúva stránku", await evaluate(`${FR}.style.touchAction === 'none'`));
await shot("7-predna-nova");

// ťah prstom po prednej strane mapu obráti (a ťah pokračuje na zadnej strane)
await evaluate(`window.__plays.length = 0; window.__vib = []; true`);
let fr = await rectOf(FR);
await touchDrag([[150, 130], [170, 128], [190, 126], [210, 124], [230, 122], [250, 120], [270, 140], [250, 160], [230, 180]].map(p => artToScreen(fr, p)));
check("ťah prstom po prednej strane: mapa sa obráti (paper-flip, vibrácia, uložené)", (await evaluate(`${G}.dataset.flipped`)) === "true" && (await plays("paper-flip")) === 1 && (await evaluate(`window.__vib.length`)) >= 1 && (await saved()).minigameState?.[ITEM]?.values?.[0] === 1);
check("ťah, ktorý mapu obrátil, pokračuje na zadnej strane (papier sa zohreje)", (await cells()) > 0, `${await cells()} miest`);

// ťah myšou po prednej strane mapu obráti
await send("Emulation.setTouchEmulationEnabled", { enabled: false });
await load();
await openGame();
fr = await rectOf(FR);
{ const pts = [[120, 150], [160, 150], [200, 150], [240, 150]].map(p => artToScreen(fr, p));
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: pts[0][0], y: pts[0][1], button: "left", clickCount: 1 });
  for (const [x, y] of pts.slice(1)) await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, button: "left", buttons: 1 });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pts.at(-1)[0], y: pts.at(-1)[1], button: "left", clickCount: 1 }); await sleep(400); }
check("ťah myšou po prednej strane: mapa sa obráti", (await evaluate(`${G}.dataset.flipped`)) === "true" && (await plays("paper-flip")) === 1);
check("myš: nápoveda „Plameň je nad prstom“ sa neukáže", !(await evaluate(`!!document.querySelector('[data-flame-hint]')`)));
await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });

// ťuknutie na mapu a ťahanie hneď potom (40 ms, počas dotáčania)
await load();
await openGame();
fr = await rectOf(FR);
await touchTap(fr.l + fr.w / 2, fr.t + fr.h / 2); await sleep(40);
check("hneď po ťuknutí je zadná strana na obrazovke", (await evaluate(`${G}.dataset.flipped`)) === "true" && await evaluate(`!!${P}`));
check(reduced ? "vypnuté animácie: zadná strana sa nedotáča" : "zadná strana sa dotáča (0,22 s)", (await evaluate(`${P}.classList.contains('secret-ink-flip-in')`)) === !reduced);
{ const r = await evaluate(`(() => { const p = ${P}; const b = p.getBoundingClientRect(); const w = p.offsetWidth; return { l: b.left + b.width / 2 - w / 2, t: b.top, w, h: p.offsetHeight }; })()`);
  await touchDrag([[60, 250], [100, 250], [140, 250], [180, 250], [220, 250]].map(p => artToScreen(r, p))); }
check("ťahanie hneď po ťuknutí zohreje papier", (await cells()) > 0, `${await cells()} miest`);

// nápoveda „Plameň je nad prstom“ pri prvom dotyku, 3 s, čítačke neprekáža
const fl = await hintInfo("[data-flame-hint]");
check("prvý dotyk prstom: nápoveda „Plameň je nad prstom“", fl?.text === MG.flameHint);
check("nápoveda pri plameni čítačke neprekáža (skrytá, mimo oznámení, neblokuje dotyk)", fl?.hidden && fl.noPointer && !fl.inLive && (await said()) === MG.candleLabel);
check(reduced ? "vypnuté animácie: nápoveda pri plameni sa nehýbe" : "nápoveda pri plameni sa plynulo ukáže a skryje", reduced ? fl?.anim.length === 0 : fl?.anim.includes("secret-ink-hint-fade"), JSON.stringify(fl?.anim));
await shot("8-napoveda-plamen");
await sleep(3300);
check("nápoveda pri plameni po 3 s zmizne", !(await evaluate(`!!document.querySelector('[data-flame-hint]')`)));
{ const r = await rectOf(P); await touchDrag([[60, 280], [120, 280]].map(p => artToScreen(r, p))); }
check("pri ďalšom dotyku sa nápoveda neopakuje", !(await evaluate(`!!document.querySelector('[data-flame-hint]')`)));

// ťahanie mimo čiary: viditeľná stopa tepla, čiaru neprezradí
await load();
await openGame();
fr = await rectOf(FR);
await touchTap(fr.l + fr.w / 2, fr.t + fr.h / 2); await sleep(500);
{ const r = await rectOf(P);
  // plameň vpravo hore (mimo čiary aj ružice): prst je 56 px pod plameňom
  await touchDrag([[330, 30], [350, 30], [370, 30], [370, 50], [350, 50], [330, 50]].map(p => { const [x, y] = artToScreen(r, p); return [x, y + 56]; })); }
const traceOk = await evaluate(`(() => { const t = document.querySelector('[data-heat-trace]'); if (!t) return false; const id = t.getAttribute('mask').slice(5, -1); const m = document.getElementById(id); return !!m && m.querySelectorAll('[data-heat-cell]').length > 0 && t.querySelector('rect').getAttribute('opacity') === '0.2'; })()`);
check("ťahanie mimo čiary: zohriate miesta, viditeľná stopa tepla", (await cells()) > 0 && traceOk, `${await cells()} miest`);
check("stopa tepla neprezradí čiaru (fáza 0, oznámenie bez zmeny)", (await stage()) === 0 && (await said()) === MG.candleLabel);
await shot("9-stopa-tepla");

// prst presne na čiare vs. plameň na čiare (plameň je 56 px nad prstom)
await load();
await openGame();
fr = await rectOf(FR);
await touchTap(fr.l + fr.w / 2, fr.t + fr.h / 2); await sleep(500);
const slow = []; { let p = TRAIL_START; for (const [a, b, c] of SEGS) { for (let k = 0; k <= 40; k++) { const t = k / 40, u = 1 - t; slow.push([u*u*u*p[0] + 3*u*u*t*a[0] + 3*u*t*t*b[0] + t*t*t*c[0], u*u*u*p[1] + 3*u*u*t*a[1] + 3*u*t*t*b[1] + t*t*t*c[1]]); } p = c; } }
{ const r = await rectOf(P); await touchDrag(slow.map(p => { const [x, y] = artToScreen(r, p); return [x, y + 56]; }), { stepMs: 20 }); }
check("pomalé ťahanie prstom, plameň po čiare: čiara sa objaví celá (1)", (await stage()) === 1 && (await said()) === MG.stageTexts[0], `fáza ${await stage()}`);
await shot("10-plamen-po-ciare");
await load();
await openGame();
fr = await rectOf(FR);
await touchTap(fr.l + fr.w / 2, fr.t + fr.h / 2); await sleep(500);
{ const r = await rectOf(P); await touchDrag(slow.slice(0, 82).map(p => artToScreen(r, p)), { stepMs: 20 }); }
const onLine = await evaluate(`(() => { const pts = ${JSON.stringify(slow)}; return [...document.querySelectorAll('[data-heat-cell]')].filter(c => pts.some(([a, b]) => Math.hypot(a - +c.getAttribute('cx'), b - +c.getAttribute('cy')) < 16)).length; })()`);
console.log(`INFO prst presne na čiare (prvé 2 úseky): zohriate ${await cells()} miest, z toho na čiare ${onLine}`);
await shot("11-prst-na-ciare");

// po F5: predná strana s nápovedou a ťah obráti; po obrátení nápoveda pri plameni znova
await load();
await send("Page.reload"); await sleep(4500); // F5 (od 24. 12. 2026) rovno do hry, bez úvodu
await openGame();
check("po F5: predná strana s nápovedou", (await evaluate(`${G}.dataset.flipped`)) === "false" && (await hintInfo("[data-flip-hint]"))?.text === MG.flipHint);
fr = await rectOf(FR);
await touchDrag([[150, 150], [190, 150], [230, 150], [270, 150]].map(p => artToScreen(fr, p)));
check("po F5: ťah po prednej strane mapu obráti", (await evaluate(`${G}.dataset.flipped`)) === "true");
await send("Page.reload"); await sleep(4500); // F5 (od 24. 12. 2026) rovno do hry, bez úvodu
await openGame();
const beforeF5 = await cells();
{ const r = await rectOf(P); await touchDrag([[60, 270], [120, 270], [180, 270]].map(p => artToScreen(r, p))); }
const fl2 = await hintInfo("[data-flame-hint]");
check("po F5 (obrátená mapa): dotyk zohreje papier, nápoveda pri plameni, čítačke neprekáža", (await cells()) > beforeF5 && fl2?.text === MG.flameHint && fl2.hidden && !fl2.inLive);
await send("Emulation.setTouchEmulationEnabled", { enabled: false });

check("bez chýb v prehliadači", errors.length === 0, errors.slice(0, 2).join(" | "));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close(); process.exit(0);
