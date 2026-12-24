// Prehliadač: O18 – scéna 3, lekárnické váhy (ťuknutie, ťah, „Zobrať späť“, klávesnica, ľavá miska),
// ohlásenia pre čítačku, prevaženie, tri kolá, F5 uprostred kola, odhalenie číslice, pokojný obrázok po hre,
// „Preskočiť“ (−10), bezplatné preskočenie, poškodený stav, skryté hlasy scén 3 a 4, 320/360 px, 4× CPU.
// Číslica sa číta z uloženej hry, v teste nie je napísaná.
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
const ITEM = "evidence-apothecary-seal";
const base = JSON.parse(readFileSync(savePath, "utf8"));
const baseItem = base.inventory.find(i => i.id === ITEM);
const DIGIT = baseItem.secretCode;
const MG = baseItem.minigame;
const SCORE = base.score;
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
const resetLog = () => evaluate(`window.__plays.length = 0; window.__vib = []; true`);
const key = async (k, code) => { for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: k, code: k, windowsVirtualKeyCode: code, ...(type === "keyDown" && k === "Enter" ? { text: "\r" } : {}) }); await sleep(250); };
const G = `document.querySelector('[data-scales-game]')`;
const tray = w => `document.querySelector('[data-scales-game] [data-tray-weight="${w}"]')`;
const round = () => evaluate(`Number(${G}?.dataset.scalesRound ?? -1)`);
const onPan = () => evaluate(`[...document.querySelectorAll('[data-scales-game] svg.scales [data-weight]')].map(g => Number(g.dataset.weight))`);
const tilt = () => evaluate(`Number(document.querySelector('[data-scales-game] svg.scales')?.dataset.scalesTilt)`);
const said = () => evaluate(`document.querySelector('[data-scales-announcement]')?.textContent ?? ''`);
// Čísla z úlohy scény (3, 6, 18) sa v hre nesmú ukázať; „Nápoveda N:“ a „−10 bodov“ sú popisy, nie údaje.
const noTaskNumbers = `(() => { const d = document.querySelector('[role=dialog]'); const t = (d.innerText + ' ' + [...d.querySelectorAll('svg text')].map(x => x.textContent).join(' ')).replace(/Nápoveda \\d/g, '').replace(/−10 bodov/g, '').replace(/\\(zámok [IV]+, miesto \\d\\)/g, ''); return !/(^|[^\\d])(3|6|18)([^\\d]|$)/.test(t); })()`;
async function drag(fromExpr, toExpr) {
  const a = await center(fromExpr);
  const b = await evaluate(`(() => { const r = ${toExpr}.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: a[0], y: a[1], button: "left", clickCount: 1 });
  for (let k = 1; k <= 8; k++) await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: a[0] + (b[0] - a[0]) * k / 8, y: a[1] + (b[1] - a[1]) * k / 8, button: "left" });
  await sleep(100);
  const ghost = await evaluate(`!!document.querySelector('[data-scales-game] > div.fixed') && document.querySelector('[data-scales-right-zone]').className.includes('ring-2')`);
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: b[0], y: b[1], button: "left", clickCount: 1 });
  await sleep(400);
  return ghost;
}

async function load(extra = {}) {
  await send("Page.navigate", { url: appUrl }); await sleep(2500);
  // nová návšteva (aj pamäť karty sa zmaže, od 24. 12. 2026) → úvod „Pokračovať v kapitole I“
  await evaluate(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(JSON.stringify({ ...base, ...extra }))}); true`);
  await send("Page.reload"); await sleep(3000);
  await tap("Pokračovať v kapitole I", 2500);
  await evaluate(`window.__vib = []; navigator.vibrate = p => { window.__vib.push(p); return true; }; window.__plays.length = 0; true`);
}
async function openScales() {
  await tap("Prezrieť", 1200);
  return waitFor(`!!${G}`, 3000);
}
async function waitRound(n) { return waitFor(`Number(${G}?.dataset.scalesRound ?? -1) === ${n} && ${G}.dataset.balanced === 'false'`, 4000); }

await send("Page.enable"); await send("Runtime.enable");
await send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__plays = []; const p = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.__plays.push({ src: this.currentSrc || this.src || this.getAttribute('src') || '', t: performance.now() }); return p.call(this); };` });
if (reduced) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });

// ===== hlasy #21, #22 (scéna 3) a #28 (scéna 4): nahraté znova 8. 12. 2026, tlačidlá sú späť
await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 1, mobile: true });
const unsolved = Object.fromEntries(Object.entries(base.flags).filter(([k]) => !/lekaren/.test(k)));
await load({ screen: "puzzle", flags: unsolved, inventory: base.inventory.filter(i => i.id !== ITEM) });
const voices3 = await evaluate(`[...document.querySelectorAll('[data-voice-src]')].map(b => b.dataset.voiceSrc)`);
check("scéna 3, úloha: tlačidlá „Prečítať nahlas“ s novými hlasmi #21 a #22", (await text()).includes("Pátrač tentoraz nehľadá slová") && voices3.join() === "/audio/hlas-021-rozpravac.mp3,/audio/hlas-022-patrac.mp3", JSON.stringify(voices3));
await load({ screen: "puzzle", currentSceneIndex: 3, currentActId: "act-2" });
const voices4 = await evaluate(`[...document.querySelectorAll('[data-voice-src]')].map(b => b.dataset.voiceSrc)`);
check("scéna 4, úloha: hlas rozprávača #27 a nový hlas pátrača #28", voices4.join() === "/audio/hlas-027-rozpravac.mp3,/audio/hlas-028-patrac.mp3", JSON.stringify(voices4));

// ===== 320 a 360 px
for (const [W, H] of [[320, 568], [360, 740]]) {
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: true });
  await load();
  check(`${W}: príbeh miesta s „Prezrieť“`, await has("Prezrieť"));
  check(`${W}: otvoria sa váhy v dialógu`, await openScales() && await evaluate(`!!document.querySelector('[data-minigame]').closest('[role=dialog]')`));
  check(`${W}: úvod mini hry`, (await text()).includes("Pátrač si na list nakreslil staré lekárnické váhy a poznamenal si, že posledné vyváženie prezradí, čo ukryl."));
  check(`${W}: prvé kolo – šalvia, prázdna pravá miska, ľavá dole`, (await round()) === 0 && (await text()).includes(`Na ľavej miske: ${MG.rounds[0].substance.toLowerCase()}, ${MG.rounds[0].mass} drachiem.`) && (await onPan()).length === 0 && (await tilt()) < 0);
  check(`${W}: kolá ako bodky, čítačka počuje „Prvé kolo“`, await evaluate(`(() => { const r = document.querySelector('[data-scales-rounds]'); return r.querySelector('[aria-hidden]').textContent === '●○○' && r.querySelector('.sr-only').textContent === 'Prvé kolo'; })()`));
  const buttons = await evaluate(`[...document.querySelectorAll('[data-scales-tray] button')].map(b => { const r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), b.getAttribute('aria-label')]; })`);
  check(`${W}: 4 závažia na podnose, každé aspoň 44 × 44 px, s popisom`, buttons.length === 4 && buttons.every(b => b[0] >= 44 && b[1] >= 44 && /^Závažie \d+ (drachma|drachmy|drachiem), na podnose\. Ťukni a položíš ho na pravú misku\.$/.test(b[2])), JSON.stringify(buttons.map(b => b.slice(0, 2))));
  check(`${W}: v hre nie je 3, 6 ani 18 (text aj kresba)`, await evaluate(noTaskNumbers));
  check(`${W}: číslica predmetu nie je v kresbe pred vyriešením`, await evaluate(`![...document.querySelectorAll('[data-scales-game] svg [data-engraved-digit]')].length`));
  check(`${W}: bez posúvania do strany`, await evaluate(`document.documentElement.scrollWidth <= ${W}`));
  check(`${W}: bez „Preskočiť“ na začiatku (najprv nápovedy)`, !(await has("Preskočiť (−10 bodov)")));
  check(`${W}: „Zobrať späť“ je pri prázdnej miske neaktívne`, await evaluate(`${btn("Zobrať späť")}?.disabled === true`));
  await shot(`1-vahy-${W}`);
}

// ===== ťuknutie, prevaženie, ohlásenie, zvuk a vibrácia
await resetLog();
await tapEl(tray(10), 900);
check("ťuknutie položí 10 na pravú misku (aj v kresbe)", (await onPan()).join() === "10" && await evaluate(`${tray(10)}.dataset.onPan === 'true' && ${tray(10)}.getAttribute('aria-pressed') === 'true'`));
check("prevaženie: ramienko klesne doprava", (await tilt()) > 0);
check("ohlásenie: hmotnosť oboch misiek a ktorá je ťažšia", (await said()) === `Ľavá miska 9 drachiem, pravá 10 drachiem. Pravá miska je ťažšia.`, await said());
check("závažie: cinknutie (weight-clink) a krátka vibrácia", (await plays("weight-clink")) === 1 && JSON.stringify(await evaluate(`window.__vib`)) === "[12]");
const pos = await evaluate(`getComputedStyle(document.querySelector('[data-scales-game] .scales-pan-right')).transform`);
check("pravá miska je posunutá nadol so svojím koncom ramienka", /matrix\(1, 0, 0, 1, [-\d.e]+, [1-9][\d.]*\)/.test(pos), pos);
const trans = await evaluate(`getComputedStyle(document.querySelector('[data-scales-game] .scales-arm')).transitionDuration`);
check(reduced ? "vypnuté animácie: ramienko bez kývania" : "ramienko sa prekývne plynulo (0,7 s)", reduced ? /^0s/.test(trans) : trans === "0.7s", trans);
await shot("2-prevazenie");
// „Zobrať späť“
await resetLog();
await tap("Zobrať späť", 400);
check("„Zobrať späť“ vráti závažie na podnos, cinkne", (await onPan()).length === 0 && (await plays("weight-clink")) === 1 && (await said()).endsWith("Ľavá miska je ťažšia."));
// ľavá miska
await tapEl(`document.querySelector('[data-scales-left-zone]')`, 300);
check("ťuknutie na ľavú misku vysvetlí, kam patria závažia", (await text()).includes("Na tejto miske je látka. Závažia patria na druhú misku."));
// ťah prstom
await resetLog();
const ghost = await drag(tray(7), `document.querySelector('[data-scales-right-zone]')`);
check("ťah: závažie ide s prstom a pravá miska sa zvýrazní", ghost);
check("ťah na pravú misku položí 7", (await onPan()).join() === "7" && (await plays("weight-clink")) === 1);
check("vysvetlenie o ľavej miske po položení zmizne", !(await text()).includes("Závažia patria na druhú misku."));
await drag(tray(5), `document.querySelector('[data-scales-left-zone]')`);
check("ťah na ľavú misku závažie nepoloží, iba vysvetlí", (await onPan()).join() === "7" && (await text()).includes("Závažia patria na druhú misku."));
check("ťah nespôsobil posun stránky do strany", await evaluate(`document.documentElement.scrollWidth <= innerWidth`));
// ťuknutie na položené závažie ho vráti
await tapEl(tray(7), 400);
check("ťuknutie na položené závažie ho vráti na podnos", (await onPan()).length === 0);
// klávesnica
await evaluate(`${tray(2)}.focus(); true`);
await key("Enter", 13);
check("klávesnica: Enter na závaží ho položí", (await onPan()).join() === "2");
check("závažie so zameraním má viditeľný rámik", await evaluate(`getComputedStyle(${tray(2)}).boxShadow !== 'none'`));

// ===== F5 uprostred kola
check("„Nápoveda“ 1 (zadarmo)", await tap("Nápoveda", 500) && (await text()).includes(MG.hints[0]));
await send("Page.reload"); await sleep(4500); // F5 (od 24. 12. 2026) rovno do hry, bez úvodu
await openScales();
check("F5: kolo, závažie na miske a prečítaná nápoveda ostali", (await round()) === 0 && (await onPan()).join() === "2" && (await text()).includes(MG.hints[0]));
check("F5: body bez zmeny (nápovedy mini hry sú zadarmo)", (await saved()).score === SCORE);
await evaluate(`window.__vib = []; navigator.vibrate = p => { window.__vib.push(p); return true; }; window.__plays.length = 0; true`);

// ===== tri kolá
await resetLog();
await tapEl(tray(7), 200);
check("šalvia 2 + 7: váhy v rovnováhe (text, „ťing“, ramienko vodorovne)", (await text()).includes(MG.balancedText) && (await plays("minigame-correct-step")) === 1 && (await tilt()) === 0 && (await said()).endsWith(MG.balancedText));
check("vyrovnanie: vibrácia závažia a zapadnutia", JSON.stringify(await evaluate(`window.__vib`)) === "[12,45]");
check("po vyrovnaní sú závažia zablokované", await evaluate(`${tray(5)}.disabled === true`));
const tBal = Date.now();
check("prichádza druhé kolo s prázdnou miskou", await waitRound(1) && (await onPan()).length === 0);
const advAt = Date.now() - tBal;
check(reduced ? "vypnuté animácie: ďalšie kolo skôr" : "vyrovnané váhy ostanú asi 1,2 s", reduced ? advAt <= 1200 : advAt >= 700, `${advAt} ms`);
check("druhé kolo: harmanček, bodky ●●○, čítačka „Druhé kolo“", (await text()).includes(`Na ľavej miske: ${MG.rounds[1].substance.toLowerCase()}, ${MG.rounds[1].mass} drachiem.`) && await evaluate(`document.querySelector('[data-scales-rounds] [aria-hidden]').textContent === '●●○'`) && (await said()).startsWith("Druhé kolo."));
check("druhé kolo: bez čísel z úlohy", await evaluate(noTaskNumbers));
await tapEl(tray(10), 150); await tapEl(tray(2), 150);
check("harmanček aj 10 + 2 (druhé riešenie)", (await text()).includes(MG.balancedText));
check("prichádza posledné kolo", await waitRound(2));
check("posledné kolo: myrha, ●●●, čítačka „Posledné kolo“ (bez čísla)", (await text()).includes(`Na ľavej miske: ${MG.rounds[2].substance.toLowerCase()}, ${MG.rounds[2].mass} drachiem.`) && await evaluate(`document.querySelector('[data-scales-rounds] [aria-hidden]').textContent === '●●●'`) && (await said()).startsWith("Posledné kolo."));
check("posledné kolo: bez čísel z úlohy", await evaluate(noTaskNumbers));
await shot("3-posledne-kolo");
await tapEl(tray(10), 150);
await tapEl(tray(5), 150);
check("10 + 5 je viac ako myrha: pravá je ťažšia", (await said()).endsWith("Pravá miska je ťažšia."));
await tap("Zobrať späť", 150); await tap("Zobrať späť", 150);
await resetLog();
await tapEl(tray(2), 100); await tapEl(tray(5), 100); await tapEl(tray(7), 50);
check("myrha 2 + 5 + 7: posledné vyrovnanie (text, bez puzzle-success)", (await text()).includes(MG.solvedText) && (await plays("puzzle-success")) === 0);
await shot("4-vyrovnane");
const SC = `document.querySelector('[data-secret-compartment] svg.scales')`;
check("po chvíli sa otvára schránka váh", await waitFor(`!!${SC}`, 3000));
check("odhalenie: pravá miska s číslicou zo hry", await evaluate(`(() => { const s = document.querySelectorAll('[data-secret-compartment] svg.scales'); const last = s[s.length - 1]; return last.querySelector('[data-compartment-contents="digit"] [data-engraved-digit]')?.textContent.trim() === ${JSON.stringify(DIGIT)}; })()`));
check("odhalenie: text o miske", (await text()).includes(MG.compartment.openText));
const anim = await evaluate(`(() => { const s = document.querySelectorAll('[data-secret-compartment] svg.scales'); const n = s[s.length - 1].querySelector('.scales-reveal-new'); return n ? getComputedStyle(n).animationName : 'none'; })()`);
check(reduced ? "vypnuté animácie: miska bez animácie (prelínanie)" : "miska sa animovane nadvihne", reduced ? anim === "none" : /scales-pan-lift/.test(anim), anim);
check("váhy sa zmestia na šírku", await evaluate(`(() => { const r = ${SC}.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.width >= 240; })()`));
if (!reduced) { await sleep(900); await shot("5a-miska"); await sleep(900); await shot("5b-ciselnik"); }
check("číslica do zápisníka kódov", await waitFor(`document.body.innerText.includes('Zapísané do zápisníka kódov')`, 6000));
check("zvuky: digit-reveal, bez compartment-open a puzzle-success", (await plays("compartment-open")) === 0 && (await plays("digit-reveal")) === 1 && (await plays("puzzle-success")) === 0);
const sv = await saved();
check("uložené: číslica nájdená, bez pokuty, nie preskočená", sv.foundCodeItemIds.includes(ITEM) && sv.score === SCORE && !sv.revealedCodeItemIds.includes(ITEM) && !(sv.skippedCodeItemIds ?? []).includes(ITEM), JSON.stringify([sv.score]));

// ===== po hre: pokojné váhy s číslicou, bez listu z denníka
const STILL = `document.querySelector('[role=dialog] [data-compartment-still] svg.scales.scales--revealed')`;
const noPage = `(() => { const d = document.querySelector('[role=dialog]'); return !d.querySelector('canvas') && !d.querySelector('img') && !/Zvyšok prezradia/.test(d.innerHTML); })()`;
check("po hre: pokojné váhy s číslicou na dne misky", await waitFor(`!!${STILL}`, 3000) && await evaluate(noPage) && await evaluate(`${STILL}.querySelector('[data-engraved-digit]')?.textContent.trim() === ${JSON.stringify(DIGIT)}`));
check("po hre: pokojný obrázok bez animácie", await evaluate(`${STILL}.getAnimations({ subtree: true }).length === 0 && !${STILL}.classList.contains('scales--animated')`));
check("po hre: bez čísel z úlohy", await evaluate(noTaskNumbers), await evaluate(`(() => { const d = document.querySelector('[role=dialog]'); const t = (d.innerText + ' | ' + [...d.querySelectorAll('svg text')].map(x => x.textContent).join(' ')).replace(/\\s+/g, ' '); const m = t.match(/.{0,60}(^|[^\\d])(3|6|18)([^\\d]|$).{0,40}/); return m ? m[0] : ''; })()`));
await shot("6-po-hre");
check("„Hotovo“ zatvorí okno", await tap("Hotovo", 600) && !(await evaluate(`!!document.querySelector('[role=dialog]')`)));
await resetLog();
await tap("Prezrieť", 1500);
check("znova „Prezrieť“: bez mini hry, text o miske, pokojné váhy, bez zvuku a vibrácie", !(await evaluate(`!!${G}`)) && (await text()).includes(MG.compartment.openText) && await evaluate(`!!${STILL}`) && (await plays("digit-reveal")) === 0 && (await evaluate(`window.__vib.length`)) === 0);

// ===== tri nápovedy, zvýraznenie riešenia, „Preskočiť“ (−10)
await send("Emulation.setDeviceMetricsOverride", { width: 320, height: 568, deviceScaleFactor: 1, mobile: true });
await load();
await openScales();
await tap("Nápoveda", 400); await tap("Nápoveda", 400);
check("2. nápoveda: spojenie menších", (await text()).includes(MG.hints[1]));
check("pred 3. nápovedou nie je riešenie zvýraznené", await evaluate(`![...document.querySelectorAll('[data-tray-weight]')].some(b => b.dataset.hinted === 'true')`));
await tap("Nápoveda", 400);
check("3. nápoveda: závažia každého kola", (await text()).includes(`Nápoveda 3: ${MG.hints[2]}`));
const hinted = await evaluate(`[...document.querySelectorAll('[data-tray-weight]')].filter(b => b.dataset.hinted === 'true').map(b => Number(b.dataset.trayWeight))`);
check("po 3. nápovede sú závažia riešenia kola zvýraznené (aj pre čítačku)", hinted.join() === MG.rounds[0].solution.join() && await evaluate(`${tray(2)}.getAttribute('aria-label').endsWith('Patrí na misku.')`), hinted.join());
check("320: bez posúvania do strany aj s nápovedami", await evaluate(`document.documentElement.scrollWidth <= 320`));
await shot("7-napovedy-320");
check("po 3. nápovede „Preskočiť (−10 bodov)“", await has("Preskočiť (−10 bodov)"));
await tap("Preskočiť (−10 bodov)", 500);
await tap("Áno, preskočiť", 300);
check("po preskočení: váhy sa otvoria a číslica sa zapíše", await waitFor(`document.body.innerText.includes('Zapísané do zápisníka kódov')`, 6000));
check("po preskočení: tiež pokojné váhy s číslicou", await waitFor(`!!${STILL}`, 3000));
const sk = await saved();
check("uložené: −10 bodov, preskočená, odhalená", sk.score === SCORE - 10 && (sk.skippedCodeItemIds ?? []).includes(ITEM) && sk.revealedCodeItemIds.includes(ITEM), JSON.stringify([sk.score]));

// ===== bezplatné preskočenie pre čítačku
await load();
await openScales();
check("pre čítačku je tlačidlo „Preskočiť bez pokuty“ (skryté pre oči)", await evaluate(`(() => { const b = document.querySelector('[data-free-skip]'); return !!b && b.getBoundingClientRect().width <= 1; })()`));
await evaluate(`document.querySelector('[data-free-skip]').click(); true`);
check("bez pokuty: číslica zapísaná, body bez zmeny", await waitFor(`document.body.innerText.includes('Zapísané do zápisníka kódov')`, 6000) && (await saved()).score === SCORE);

// ===== poškodený uložený stav a uložené vyrovnané kolo
await load({ minigameState: { [ITEM]: { values: [0, 5, 5], hintsRead: 0 } } });
await openScales();
check("poškodený uložený stav: prvé kolo, prázdna miska", (await round()) === 0 && (await onPan()).length === 0);
await load({ minigameState: { [ITEM]: { values: [0, 2, 7], hintsRead: 0 } } });
await resetLog();
await openScales();
check("uložené vyrovnané kolo: po načítaní pokračuje ďalším kolom (bez zvuku vyrovnania)", await waitRound(1) && (await plays("minigame-correct-step")) === 0);

// ===== plynulosť odhalenia na 4× spomalenom procesore (posledné kolo, chýba jedno závažie)
await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 1, mobile: true });
await load({ minigameState: { [ITEM]: { values: [2, 2, 5], hintsRead: 0 } } });
await openScales();
check("uložené posledné kolo sa načíta", (await round()) === 2 && (await onPan()).join() === "2,5");
await send("Emulation.setCPUThrottlingRate", { rate: 4 });
await evaluate(`window.__frames = []; (function f(t) { window.__frames.push(t); if (window.__frames.length < 2000) requestAnimationFrame(f); })(performance.now()); true`);
await tapEl(tray(7), 100);
await waitFor(`!!document.querySelector('[data-secret-compartment] svg.scales')`, 5000);
await evaluate(`window.__frames = []; true`);
await sleep(2700);
const frames = await evaluate(`window.__frames.slice()`);
await send("Emulation.setCPUThrottlingRate", { rate: 1 });
const gaps = frames.slice(1).map((t, i) => t - frames[i]).sort((a, b) => a - b);
const median = gaps[Math.floor(gaps.length / 2)] ?? 999;
const p95 = gaps[Math.floor(gaps.length * 0.95)] ?? 999;
check("4× spomalený procesor: odhalenie plynulo (medián snímky do 34 ms, 95 % do 60 ms)", median <= 34 && p95 <= 60, `snímok ${frames.length}, medián ${median.toFixed(1)} ms, 95 % ${p95.toFixed(1)} ms`);
check("4× spomalený procesor: číslica sa zapíše", await waitFor(`document.body.innerText.includes('Zapísané do zápisníka kódov')`, 6000));

check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 300));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
