// Prehliadač: O19 (9. 12. 2026) – „Prezrieť“ pri všetkých predmetoch bez číslice v zátvorke pred nájdením,
// Nahrávka Strážcu: všetky slová rovnaké, zlé slovo nerobí nič (bez pokuty, nápovedy idú ďalej),
// nápovedy 20/40/60 s bez žiary, správne slovo zozelenie bez zátvorky, oznámenie bez číslice,
// stav po F5, „Preskočiť (−10 bodov)“, 320 px. Číslica a hľadané slovo sa čítajú z dát, nevypisujú sa.
const [, , appUrl, outDir, label, savePath, copyDir, variant = "3d"] = process.argv;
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

const { mysteriumGame: game } = await import(new URL("./data/mysterium-game.ts", `file:///${copyDir.replace(/\\/g, "/")}/`).href);
const s6 = game.chapters[0].scenes.find(s => s.id === "stara-radnica");
const ITEM_DATA = s6.events.flatMap(e => e.actions).find(a => a.item?.id === "evidence-cannonball-fragment").item;
const ITEM = ITEM_DATA.id, DIGIT = ITEM_DATA.secretCode, WORD = ITEM_DATA.inspect.transcript.answerWord, TR = ITEM_DATA.inspect.transcript;
const base = JSON.parse(readFileSync(savePath, "utf8"));
const clean = { screen: "inventory", foundCodeItemIds: [], revealedCodeItemIds: [], skippedCodeItemIds: [], minigameState: {} };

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
const dialogText = () => evaluate(`(() => { const d = document.querySelector('[role=dialog]'); return d ? (d.innerText + ' ' + [...d.querySelectorAll('svg text')].map(x => x.textContent).join(' ')).replace(/\\s+/g, ' ') : ''; })()`);
const plays = name => evaluate(`window.__plays.filter(p => p.src.includes('/sounds/${name}.mp3')).length`);
const key = async (k, code) => { for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: k, code: k, windowsVirtualKeyCode: code }); await sleep(300); };
const W = `document.querySelector('[data-transcript-words]')`;
const wordBtn = w => `[...document.querySelectorAll('[data-transcript-word]')].find(b => b.textContent === ${JSON.stringify(w)})`;
// „(zámok II, miesto 3)“ je popis miesta v zápisníku (rozhodnutie Miloša), nie číslica v zátvorke za slovom.
const bracketDigit = t => /\(\s*\d\s*\)/.test(t.replace(/\(zámok [IV]+, miesto \d\)/g, ""));

async function load(extra = {}) {
  await send("Page.navigate", { url: appUrl }); await sleep(2500);
  // nová návšteva (aj pamäť karty sa zmaže, od 24. 12. 2026) → úvod „Pokračovať v kapitole I“
  await evaluate(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(JSON.stringify({ ...base, ...clean, ...extra }))}); true`);
  await send("Page.reload"); await sleep(3000);
  await tap("Pokračovať v kapitole I", 2500);
  await evaluate(`window.__plays.length = 0; true`);
}
async function openItem(title) {
  const ok = await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find(b => b.getAttribute('aria-label') === ${JSON.stringify("Prezrieť: " + title)}); if (!b) return false; b.scrollIntoView({ block: 'center' }); b.click(); return true; })()`);
  await sleep(1500); return ok && evaluate(`!!document.querySelector('[role=dialog]')`);
}

await send("Page.enable"); await send("Runtime.enable");
await send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__plays = []; const p = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.__plays.push({ src: this.currentSrc || this.src || this.getAttribute('src') || '' }); return p.call(this); };` });
if (reduced) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 1, mobile: true });

// ===== 1) Všetky predmety: pred nájdením nikde číslica v zátvorke ani zvýraznené slovo
await load();
const titles = await evaluate(`[...new Set([...document.querySelectorAll('button')].map(b => b.getAttribute('aria-label') ?? '').filter(l => l.startsWith('Prezrieť: ')).map(l => l.slice(10)))]`);
check("inventár: predmety s „Prezrieť“", titles.length >= 9, String(titles.length));
const sweepBad = [];
for (const t of titles) {
  const name = t;
  if (!(await openItem(name))) { sweepBad.push(`${name}: neotvoril sa`); continue; }
  const txt = await dialogText();
  if (bracketDigit(txt)) sweepBad.push(`${name}: číslica v zátvorke`);
  if (await evaluate(`!![...document.querySelectorAll('[role=dialog] [data-transcript-words] *')].find(e => /font-bold|underline|bg-amber|animate/.test(e.className))`)) sweepBad.push(`${name}: zvýraznené slovo`);
  await key("Escape", 27);
  if (await evaluate(`!!document.querySelector('[role=dialog]')`)) { sweepBad.push(`${name}: okno sa nezavrelo`); await load(); }
}
check(`všetkých ${titles.length} predmetov: pred nájdením bez číslice v zátvorke a bez zvýrazneného slova`, sweepBad.length === 0, sweepBad.join("; "));

// ===== 2) Nahrávka Strážcu: vzhľad pred ťuknutím
await load();
const openedAt = Date.now();
check("Nahrávka Strážcu sa otvorí", await openItem("Nahrávka Strážcu"));
const look = await evaluate(`(() => { const bs = [...document.querySelectorAll('[data-transcript-word]')]; const st = b => { const c = getComputedStyle(b); return [b.className, c.fontWeight, c.textDecorationLine, c.backgroundColor, c.color, c.fontStyle, c.fontSize].join('|'); }; const a = bs.find(b => b.textContent === ${JSON.stringify(WORD)}); return { n: bs.length, same: bs.every(b => st(b) === st(bs[0])), hasAnswer: !!a, text: ${W}?.textContent }; })()`);
const expectedWords = [...TR.before.split(/\s+/), WORD, ...TR.after.split(/\s+/)].filter(Boolean);
check("každé slovo prepisu je tlačidlo", look.n === expectedWords.length && look.hasAnswer, `${look.n} z ${expectedWords.length}`);
check("všetky slová vyzerajú rovnako (trieda, hrúbka, podčiarknutie, podklad, farba)", look.same);
check("prepis bez číslice a bez zátvorky", !/\d/.test(look.text ?? "1") && !bracketDigit(await dialogText()));
check("pokyn pod prepisom", (await dialogText()).includes(TR.instruction));
check("čítačka: skupina slov s popisom", await evaluate(`${W}.getAttribute('role') === 'group' && ${W}.getAttribute('aria-label') === ${JSON.stringify(ITEM_DATA.inspect.hotspotLabel)}`));
await shot("1-prepis");

// zlé slovo: nič sa nestane, bez pokuty
const before = await saved();
await tapEl(wordBtn("mesto"), 600);
const afterWrong = await saved();
check("ťuknutie na zlé slovo: nič sa nezapíše, skóre rovnaké, bez zvuku", !afterWrong.foundCodeItemIds.includes(ITEM) && afterWrong.score === before.score && (await plays("digit-found")) === 0 && !(await evaluate(`!!document.querySelector('[data-transcript-found]')`)));

// nápovedy podľa času (ťuknutie na slovo ich neodďaľuje), bez žiary
// Čas od otvorenia okna (ťuknutie na zlé slovo bolo asi po 3 s a nápovedy nesmie posunúť).
const waitUntil = async (expr, ms) => { for (let i = 0; i < ms / 250; i++) { if (await evaluate(expr)) return true; await sleep(250); } return false; };
const sec = () => Math.round((Date.now() - openedAt) / 100) / 10;
const hasText = t => `document.querySelector('[role=dialog]')?.innerText.includes(${JSON.stringify(t)})`;
check("pred 20 s ešte bez nápovedy", !(await evaluate(hasText(ITEM_DATA.inspect.hint))), `${sec()} s`);
const h1 = await waitUntil(hasText(ITEM_DATA.inspect.hint), 25000); const t1 = sec();
check("asi 20 s od otvorenia: nápoveda 1, slová bez žiary", h1 && t1 <= 22.5 && await evaluate(`[...document.querySelectorAll('[data-transcript-word]')].every(b => b.className === document.querySelector('[data-transcript-word]').className && !/animate|shadow|ring-4/.test(b.className))`), `${t1} s`);
const h2 = await waitUntil(hasText(ITEM_DATA.inspect.secondHint), 25000); const t2 = sec();
check("asi 40 s: nápoveda 2", h2 && t2 >= 38 && t2 <= 42.5, `${t2} s`);
check("40 s: ešte bez „Preskočiť“", !(await has("Preskočiť (−10 bodov)")));
const h3 = await waitUntil(`!!${btn("Preskočiť (−10 bodov)")}`, 25000); const t3 = sec();
check("asi 60 s: „Preskočiť (−10 bodov)“", h3 && t3 >= 58 && t3 <= 62.5, `${t3} s`);
check("60 s: slová stále rovnaké", await evaluate(`(() => { const bs = [...document.querySelectorAll('[data-transcript-word]')]; return bs.every(b => b.className === bs[0].className); })()`));
await shot("2-po-60s");

// správne slovo
await tapEl(wordBtn(WORD), 1200);
const found = await saved();
check("správne slovo: číslica zapísaná do zápisníka, bez pokuty", found.foundCodeItemIds.includes(ITEM) && !found.revealedCodeItemIds.includes(ITEM) && found.score === before.score);
check("správne slovo zozelenie, ostatné sú obyčajný text", await evaluate(`(() => { const f = document.querySelector('[data-transcript-found]'); return !!f && f.textContent === ${JSON.stringify(WORD)} && /emerald/.test(f.className) && !document.querySelector('[data-transcript-word]'); })()`));
check("po nájdení zmizne pokyn „Ťukni na slovo…“", !(await dialogText()).includes(TR.instruction));
check("v prepise bez zátvorky a bez číslice", !/\d|\(/.test(await evaluate(`${W}.textContent`)));
check("zaznie digit-found", (await plays("digit-found")) === 1);
check("čítačka: „Našiel si číslovku. Zapísané do zápisníka kódov.“ bez číslice", await evaluate(`[...document.querySelectorAll('[role=dialog] [aria-live]')].some(e => e.textContent.trim() === ${JSON.stringify(TR.foundAnnouncement)})`) && !/\d/.test(TR.foundAnnouncement));
check("zelené okienko s číslicou ostáva (pre čítačku skryté)", await evaluate(`(() => { const p = [...document.querySelectorAll('[role=dialog] p.font-mono')].find(p => p.textContent.trim() === ${JSON.stringify(DIGIT)}); return !!p && p.closest('[aria-hidden="true"]') !== null; })()`));
check("v okne nikde číslica v zátvorke", !bracketDigit(await dialogText()));
await shot("3-najdene");

// po F5
await send("Page.reload"); await sleep(4500); // F5 (od 24. 12. 2026) rovno do hry, bez úvodu
await openItem("Nahrávka Strážcu");
check("po F5: slovo zelené, bez tlačidiel a bez zátvorky", await evaluate(`!!document.querySelector('[data-transcript-found]') && !document.querySelector('[data-transcript-word]')`) && !bracketDigit(await dialogText()));
await key("Escape", 27);

// ===== 3) „Preskočiť (−10 bodov)“ po 60 s
await load();
await openItem("Nahrávka Strážcu");
const s0 = (await saved()).score;
await sleep(61000);
await tap("Preskočiť (−10 bodov)", 1200);
const sk = await saved();
check("„Preskočiť“: číslica zapísaná, −10 bodov", sk.foundCodeItemIds.includes(ITEM) && sk.revealedCodeItemIds.includes(ITEM) && sk.score === s0 - 10, `${s0} → ${sk.score}`);
check("„Preskočiť“: v prepise bez zátvorky", !bracketDigit(await dialogText()) && !/\d|\(/.test(await evaluate(`${W}.textContent`)));
await key("Escape", 27);

// ===== 4) 320 px
await send("Emulation.setDeviceMetricsOverride", { width: 320, height: 568, deviceScaleFactor: 1, mobile: true });
await load();
await openItem("Nahrávka Strážcu");
check("320: bez posúvania do strany", await evaluate(`document.documentElement.scrollWidth <= 320`));
const lh = await evaluate(`(() => { const c = getComputedStyle(${W}); return Math.round(parseFloat(c.lineHeight) / parseFloat(c.fontSize) * 100) / 100; })()`);
check("320: riadkovanie prepisu 1,5", lh >= 1.45 && lh <= 1.55, String(lh));
await shot("4-320");

check("bez chýb v prehliadači", errors.length === 0, errors.slice(0, 2).join(" | "));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close(); process.exit(0);
