// Prehliadač: O16 – scéna 4, kryptex (tlačidlá ▲ ▼, ťah prstom, klávesnica), zlý a správny rok, F5,
// nápovedy, „Preskočiť“ (−10), bezplatné preskočenie pre čítačku, otvorenie s pergamenom, pokojný kryptex
// po hre (rok nečitateľný), zvuky, 320/360 px, 4× spomalený procesor.
// Číslica a rok sa čítajú z uloženej hry, v teste nie sú napísané.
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
const ITEM = "evidence-academia-seal";
const base = JSON.parse(readFileSync(savePath, "utf8"));
const baseItem = base.inventory.find(i => i.id === ITEM);
const DIGIT = baseItem.secretCode;
const YEAR = baseItem.minigame.answer.split("").map(Number);
const SCORE = base.score;
const yearPattern = new RegExp(YEAR.join("\\D{0,3}"));
const btn = t => `[...document.querySelectorAll('button')].find(b => b.textContent.trim() === ${JSON.stringify(t)} || b.getAttribute('aria-label') === ${JSON.stringify(t)})`;
async function center(expr) {
  return evaluate(`(() => { const b = ${expr}; if (!b) return null; b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
}
async function tapEl(expr, wait = 300) {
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
const up = i => `document.querySelector('[data-cryptex] [data-ring-up="${i}"]')`;
const down = i => `document.querySelector('[data-cryptex] [data-ring-down="${i}"]')`;
const ring = i => `document.querySelector('[data-cryptex] [data-ring="${i}"]')`;
const rings = () => evaluate(`[...document.querySelectorAll('[data-cryptex] [role=spinbutton]')].map(e => Number(e.getAttribute('aria-valuenow')))`);
const artRings = () => evaluate(`[...document.querySelectorAll('[data-cryptex] svg.cryptex [data-cryptex-ring]')].map(g => Number(g.dataset.cryptexValue))`);
const resetLog = () => evaluate(`window.__plays.length = 0; window.__vib = []; true`);
const key = async (k, code) => { for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: k, code: k, windowsVirtualKeyCode: code }); await sleep(200); };
async function drag(expr, dy) {
  const c = await center(expr);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: c[0], y: c[1], button: "left", clickCount: 1 });
  for (let k = 1; k <= 6; k++) await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: c[0], y: c[1] + dy * k / 6, button: "left" });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: c[0], y: c[1] + dy, button: "left", clickCount: 1 });
  await sleep(300);
}
// Nastaví krúžky na zadané číslice tlačidlami (najkratšou cestou).
async function setRings(digits) {
  const now = await rings();
  for (let i = 0; i < digits.length; i++) {
    const diff = (digits[i] - now[i] + 10) % 10;
    if (diff <= 5) for (let k = 0; k < diff; k++) await tapEl(up(i), 60);
    else for (let k = 0; k < 10 - diff; k++) await tapEl(down(i), 60);
  }
  await sleep(200);
}

async function load(extra = {}) {
  await send("Page.navigate", { url: appUrl }); await sleep(2500);
  // nová návšteva (aj pamäť karty sa zmaže, od 24. 12. 2026) → úvod „Pokračovať v kapitole I“
  await evaluate(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(JSON.stringify({ ...base, ...extra }))}); true`);
  await send("Page.reload"); await sleep(3000);
  await tap("Pokračovať v kapitole I", 2500);
  await evaluate(`window.__vib = []; navigator.vibrate = p => { window.__vib.push(p); return true; }; window.__plays.length = 0; true`);
}
async function openCryptex() {
  await tap("Prezrieť", 1200);
  return waitFor(`!!document.querySelector('[data-cryptex]')`, 3000);
}

await send("Page.enable"); await send("Runtime.enable");
await send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__plays = []; const p = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.__plays.push({ src: this.currentSrc || this.src || this.getAttribute('src') || '', t: performance.now() }); return p.call(this); };` });
if (reduced) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });

// ===== 320 a 360 px
for (const [W, H] of [[320, 568], [360, 740]]) {
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: true });
  await load();
  check(`${W}: príbeh miesta s „Prezrieť“`, await has("Prezrieť"));
  check(`${W}: otvorí sa kryptex v dialógu`, await openCryptex() && await evaluate(`!!document.querySelector('[data-minigame]').closest('[role=dialog]')`));
  check(`${W}: úvod mini hry`, (await text()).includes("Pátrač ukryl ďalšiu stopu do kryptexu"));
  const buttons = await evaluate(`[...document.querySelectorAll('[data-cryptex] [data-ring-up], [data-cryptex] [data-ring-down]')].map(b => { const r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), b.getAttribute('aria-label')]; })`);
  check(`${W}: 8 tlačidiel ▲ ▼, každé aspoň 44 × 44 px, s popisom`, buttons.length === 8 && buttons.every(b => b[0] >= 44 && b[1] >= 44 && /^Krúžok [1-4]: o jeden (vyššie|nižšie)$/.test(b[2])), JSON.stringify(buttons.map(b => b.slice(0, 2))));
  const spins = await evaluate(`[...document.querySelectorAll('[data-cryptex] [role=spinbutton]')].map(e => [e.getAttribute('aria-label'), e.getAttribute('aria-valuemin'), e.getAttribute('aria-valuemax'), e.tabIndex])`);
  check(`${W}: 4 krúžky ako „otočný ovládač“ (Krúžok N zo 4, 0–9, Tab)`, spins.length === 4 && spins.every((s, i) => s[0] === `Krúžok ${i + 1} zo 4` && s[1] === "0" && s[2] === "9" && s[3] === 0));
  check(`${W}: začiatok 0 · 0 · 0 · 0 (aj v kresbe)`, (await rings()).join() === "0,0,0,0" && (await artRings()).join() === "0,0,0,0");
  check(`${W}: kresba kryptexu (rytina) bez roku a mena`, await evaluate(`(() => { const s = document.querySelector('[data-cryptex] svg.cryptex'); return !!s && !${yearPattern}.test([...s.querySelectorAll('text')].map(t => t.textContent).join('')) ; })()`));
  check(`${W}: bez posúvania do strany`, await evaluate(`document.documentElement.scrollWidth <= ${W}`));
  check(`${W}: bez „Preskočiť“ na začiatku (najprv nápovedy)`, !(await has("Preskočiť (−10 bodov)")));
  if (W === 360) await shot("1-kryptex");
}

// ===== tlačidlá, dokola, ohlásenie, zvuk a vibrácia
await resetLog();
await tapEl(up(0));
check("▲ otočí krúžok 1 na 1 (aj v kresbe)", (await rings()).join() === "1,0,0,0" && (await artRings()).join() === "1,0,0,0");
check("otočenie: cvaknutie (dial-click) a krátka vibrácia", (await plays("dial-click")) === 1 && (await evaluate(`window.__vib.length`)) === 1);
check("otočenie: ohlásenie pre čítačku", (await text()).includes("Krúžok 1: 1"));
await tapEl(down(1));
check("▼ z 0 ide dokola na 9", (await rings()).join() === "1,9,0,0");
// klávesnica na krúžku
await evaluate(`${ring(2)}.focus(); true`);
await key("ArrowUp", 38); await key("ArrowUp", 38); await key("ArrowDown", 40);
check("šípky hore a dole na krúžku 3", (await rings()).join() === "1,9,1,0" && await evaluate(`document.activeElement === ${ring(2)}`));
check("krúžok so zameraním má viditeľný rámik", await evaluate(`getComputedStyle(${ring(2)}).boxShadow !== 'none'`));
// ťah prstom
await resetLog();
await drag(ring(3), -40);
check("ťah prstom hore o 40 px otočí krúžok 4 o dve číslice", (await rings())[3] === 2, String((await rings())[3]));
check("ťah: každá číslica cvakne raz (2×)", (await plays("dial-click")) === 2);
await drag(ring(3), 20);
check("ťah dole otočí späť", (await rings())[3] === 1);
check("ťah nespôsobil posun stránky do strany", await evaluate(`document.documentElement.scrollWidth <= innerWidth`));

// ===== zlý rok
await resetLog();
const scoreBefore = (await saved()).score;
await tap("Potiahnuť za konce", 300);
check("zlý rok: text bez prezradenia krúžku", (await text()).includes("Kryptex nepovolil. Niektorý krúžok ešte nesedí s tabuľou."));
check("zlý rok: kryptex sa zatrasie", await evaluate(`!!document.querySelector('[data-cryptex].minigame-shake')`) || reduced);
check("zlý rok: zvuk minigame-wrong a dvojitá vibrácia", (await plays("minigame-wrong")) === 1 && JSON.stringify(await evaluate(`window.__vib`)) === "[[40,60,40]]");
check("zlý rok: body bez zmeny, hra pokračuje", (await saved()).score === scoreBefore && await evaluate(`!!document.querySelector('[data-cryptex]')`));
await tapEl(up(0));
check("ďalšie otočenie skryje text o zlom roku", !(await text()).includes("Kryptex nepovolil"));

// ===== nápoveda a F5
check("„Nápoveda“ 1 (zadarmo): kovová tabuľa", await tap("Nápoveda", 500) && (await text()).includes("Rok je na tmavej kovovej tabuli pri vchode"));
const beforeF5 = await rings();
await send("Page.reload"); await sleep(4500); // F5 (od 24. 12. 2026) rovno do hry, bez úvodu
await openCryptex();
check("F5: krúžky a prečítaná nápoveda ostali", (await rings()).join() === beforeF5.join() && (await text()).includes("Rok je na tmavej kovovej tabuli"));
check("F5: body bez zmeny (nápovedy mini hry sú zadarmo)", (await saved()).score === SCORE);
await evaluate(`window.__vib = []; navigator.vibrate = p => { window.__vib.push(p); return true; }; true`);

// ===== správny rok a otvorenie
await setRings(YEAR);
check("krúžky nastavené na rok z tabule", (await rings()).join() === YEAR.join());
await resetLog();
const tSubmit = Date.now();
await tap("Potiahnuť za konce", 100);
check("správny rok: krúžky zapadnú (text, „ťing“, bez puzzle-success)", (await text()).includes("Ozvalo sa tiché cvaknutie. Kryptex povoľuje.") && (await plays("minigame-correct-step")) === 1 && (await plays("puzzle-success")) === 0);
check("správny rok: tlačidlá krúžkov sú zablokované", await evaluate(`${up(0)}?.disabled === true`));
await shot("2-zapadli");
const C = `document.querySelector('[data-secret-compartment] svg.cryptex')`;
check("po chvíli sa otvára kryptex", await waitFor(`!!${C}`, 2500));
const openAt = Date.now() - tSubmit;
check(reduced ? "vypnuté animácie: otvorenie skôr (do 1 s)" : "zapadnuté krúžky ostanú asi 0,9 s", reduced ? openAt <= 1000 : openAt >= 700 && openAt <= 1800, `${openAt} ms`);
check("otváranie: koncovky, svetlo, pergamen s číslicou zo hry", await evaluate(`(() => { const s = document.querySelectorAll('[data-secret-compartment] svg.cryptex'); const last = s[s.length - 1]; return last.querySelectorAll('[data-compartment-lid]').length === 2 && !!last.querySelector('[data-compartment-glow]') && last.querySelector('[data-compartment-contents="digit"] [data-engraved-digit]')?.textContent.trim() === ${JSON.stringify(DIGIT)}; })()`));
check("otváranie: text o pergamene", (await text()).includes("Krúžky zapadli a koncovky povolili. Z valca vykĺzol pergamen s jedinou napísanou číslicou."));
const anim = await evaluate(`(() => { const s = document.querySelectorAll('[data-secret-compartment] svg.cryptex'); return getComputedStyle(s[s.length - 1].querySelector('.cryptex-cap-right')).animationName; })()`);
check(reduced ? "vypnuté animácie: koncovky bez animácie" : "koncovky sa animovane rozostupujú", reduced ? anim === "none" : /cryptex-cap-right/.test(anim), anim);
check("kryptex sa zmestí na šírku", await evaluate(`(() => { const r = ${C}.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.width >= 240; })()`));
if (!reduced) { await sleep(700); await shot("3a-koncovky"); await sleep(700); await shot("3b-pergamen"); }
check("číslica do zápisníka kódov", await waitFor(`document.body.innerText.includes('Zapísané do zápisníka kódov')`, 6000));
check("zvuky: otvorenie a odhalenie číslice, bez puzzle-success", (await plays("compartment-open")) === 1 && (await plays("digit-reveal")) === 1 && (await plays("puzzle-success")) === 0);
check("vibrácia: zapadnutie a otvorenie", (await evaluate(`window.__vib.length`)) >= 2);
const sv = await saved();
check("uložené: číslica nájdená, bez pokuty, nie preskočená", sv.foundCodeItemIds.includes(ITEM) && sv.score === SCORE && !sv.revealedCodeItemIds.includes(ITEM) && !(sv.skippedCodeItemIds ?? []).includes(ITEM), JSON.stringify([sv.score]));

// ===== po hre: pokojný otvorený kryptex, rok nečitateľný, pečať s lúčmi sa neukáže
const STILL = `document.querySelector('[role=dialog] [data-compartment-still] svg.cryptex.cryptex--open')`;
const noSeal = `(() => { const d = document.querySelector('[role=dialog]'); return !d.querySelector('canvas') && !d.querySelector('[data-count-element]') && !d.querySelector('img'); })()`;
// Rok nie je čitateľný: v kresbách okna nie je ako nápis a krúžky sú pootočené a zakryté pergamenom.
const noYear = `(() => { const d = document.querySelector('[role=dialog]'); const t = [...d.querySelectorAll('svg text')].map(x => x.textContent).join(''); return !${yearPattern}.test(t) && !${yearPattern}.test(d.innerText); })()`;
const covered = `(() => { const s = ${STILL}; const p = s.querySelector('.cryptex-parchment').getBoundingClientRect(); return [...s.querySelectorAll('[data-cryptex-ring] > rect')].every(r => { const b = r.getBoundingClientRect(); return b.left >= p.left - 1 && b.right <= p.right + 1 && b.top >= p.top - 1 && b.bottom <= p.bottom + 1; }) && s.querySelectorAll('[data-cryptex-value]').length === 0; })()`;
check("po hre: pokojný otvorený kryptex s pergamenom a číslicou, bez pečate", await waitFor(`!!${STILL}`, 3000) && await evaluate(noSeal) && await evaluate(`${STILL}.querySelector('[data-engraved-digit]')?.textContent.trim() === ${JSON.stringify(DIGIT)}`));
check("po hre: pokojný obrázok bez animácie", await evaluate(`${STILL}.getAnimations({ subtree: true }).length === 0`));
check("po hre: rok nie je čitateľný (krúžky pootočené a celé pod pergamenom)", await evaluate(covered) && await evaluate(noYear));
await shot("3c-po-hre");
check("„Hotovo“ zatvorí okno", await tap("Hotovo", 600) && !(await evaluate(`!!document.querySelector('[role=dialog]')`)));
await resetLog();
await tap("Prezrieť", 1500);
check("znova „Prezrieť“: bez mini hry, text o pergamene", !(await evaluate(`!!document.querySelector('[data-cryptex]')`)) && (await text()).includes("Z valca vykĺzol pergamen"));
check("znova „Prezrieť“: opäť pokojný kryptex, bez pečate, bez zvuku a vibrácie", await evaluate(`!!${STILL}`) && await evaluate(noSeal) && (await plays("compartment-open")) === 0 && (await plays("digit-reveal")) === 0 && (await evaluate(`window.__vib.length`)) === 0);
check("znova „Prezrieť“: rok nečitateľný", await evaluate(covered) && await evaluate(noYear));

// ===== tri nápovedy, „Preskočiť“ (−10)
await send("Emulation.setDeviceMetricsOverride", { width: 320, height: 568, deviceScaleFactor: 1, mobile: true });
await load();
await openCryptex();
await tap("Nápoveda", 400); await tap("Nápoveda", 400);
check("2. nápoveda: dva časové údaje", (await text()).includes("Na tabuli sú dva časové údaje. Storočie ti nestačí"));
await tap("Nápoveda", 400);
check("3. nápoveda prezradí rok (čísla krúžkov)", await evaluate(`(() => { const p = [...document.querySelectorAll('[data-minigame] p')].find(x => x.textContent.startsWith('Nápoveda 3')); return !!p && ${yearPattern}.test(p.textContent) && p.textContent.includes('potiahni za konce'); })()`));
check("320: bez posúvania do strany aj s nápovedami", await evaluate(`document.documentElement.scrollWidth <= 320`));
await shot("4-napovedy-320");
check("po 3. nápovede „Preskočiť (−10 bodov)“", await has("Preskočiť (−10 bodov)"));
await tap("Preskočiť (−10 bodov)", 500);
await tap("Áno, preskočiť", 300);
check("po preskočení: kryptex sa otvorí a číslica sa zapíše", await waitFor(`document.body.innerText.includes('Zapísané do zápisníka kódov')`, 6000) && await evaluate(`!!document.querySelector('[data-secret-compartment] svg.cryptex') || !!document.querySelector('[data-compartment-still] svg.cryptex')`));
check("po preskočení: tiež pokojný kryptex, rok nečitateľný", await waitFor(`!!${STILL}`, 3000) && await evaluate(noSeal) && await evaluate(covered) && await evaluate(noYear));
const sk = await saved();
check("uložené: −10 bodov, preskočená, odhalená", sk.score === SCORE - 10 && (sk.skippedCodeItemIds ?? []).includes(ITEM) && sk.revealedCodeItemIds.includes(ITEM), JSON.stringify([sk.score]));

// ===== bezplatné preskočenie pre čítačku
await load();
await openCryptex();
check("pre čítačku je tlačidlo „Preskočiť bez pokuty“ (skryté pre oči)", await evaluate(`(() => { const b = document.querySelector('[data-free-skip]'); return !!b && b.getBoundingClientRect().width <= 1; })()`));
await evaluate(`document.querySelector('[data-free-skip]').click(); true`);
check("bez pokuty: číslica zapísaná, body bez zmeny", await waitFor(`document.body.innerText.includes('Zapísané do zápisníka kódov')`, 6000) && (await saved()).score === SCORE);

// ===== poškodený uložený stav
await load({ minigameState: { [ITEM]: { values: [1, 2, "x"], hintsRead: 0 } } });
await openCryptex();
check("poškodený uložený stav: začiatok 0 · 0 · 0 · 0", (await rings()).join() === "0,0,0,0");

// ===== plynulosť otvárania na 4× spomalenom procesore (krúžky už nastavené z uloženia)
await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 1, mobile: true });
await load({ minigameState: { [ITEM]: { values: YEAR, hintsRead: 0 } } });
await openCryptex();
check("uložené nastavenie krúžkov sa načíta", (await rings()).join() === YEAR.join());
await send("Emulation.setCPUThrottlingRate", { rate: 4 });
await evaluate(`window.__frames = []; (function f(t) { window.__frames.push(t); if (window.__frames.length < 2000) requestAnimationFrame(f); })(performance.now()); true`);
await tap("Potiahnuť za konce", 100);
await waitFor(`!!document.querySelector('[data-secret-compartment] svg.cryptex')`, 4000);
await evaluate(`window.__frames = []; true`);
await sleep(2700);
const frames = await evaluate(`window.__frames.slice()`);
await send("Emulation.setCPUThrottlingRate", { rate: 1 });
const gaps = frames.slice(1).map((t, i) => t - frames[i]).sort((a, b) => a - b);
const median = gaps[Math.floor(gaps.length / 2)] ?? 999;
const p95 = gaps[Math.floor(gaps.length * 0.95)] ?? 999;
check("4× spomalený procesor: otvorenie plynulo (medián snímky do 34 ms, 95 % do 60 ms)", median <= 34 && p95 <= 60, `snímok ${frames.length}, medián ${median.toFixed(1)} ms, 95 % ${p95.toFixed(1)} ms`);
check("4× spomalený procesor: kryptex sa otvorí a číslica sa zapíše", await waitFor(`document.body.innerText.includes('Zapísané do zápisníka kódov')`, 6000));

check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 300));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
