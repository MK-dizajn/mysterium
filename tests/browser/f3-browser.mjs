// Prehliadač: F3 – „Mám kód“: tlačidlo, obrazovka kódu, zlý kód, potvrdenie pri uloženej hre, odomknutie.
// Skúšobný kód TEST-AAAA: v načítaných skriptoch hry sa odtlačok kódu aktu II nahradí odtlačkom TEST-AAAA.
const [, , appUrl, outDir, label, savePath, variant = "3d"] = process.argv;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const { writeFileSync, readFileSync } = await import("node:fs");
const { createHash } = await import("node:crypto");
for (let i = 0; i < 40; i++) { try { await (await fetch(`http://127.0.0.1:9333/json/version`)).json(); break; } catch { await sleep(250); } }
const target = await (await fetch(`http://127.0.0.1:9333/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener("open", r));
let id = 0; const pending = new Map(); const errors = []; const listeners = [];
ws.addEventListener("message", e => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text);
  if (m.method) listeners.forEach(l => l(m));
});
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async expr => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
const shot = async name => { const r = await send("Page.captureScreenshot", { format: "png" }); writeFileSync(`${outDir}/${label}-${name}.png`, Buffer.from(r.result.data, "base64")); };
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };

// odtlačok kódu aktu II v dátach → odtlačok skúšobného kódu
const REAL_ACT2 = "93b3ce4667248309c3176add459f5235ea7d30c287b849eb1fc4a5c65f281227";
const TEST_ACT2 = createHash("sha256").update("mysterium-unlock:TESTAAAA").digest("hex");
let patched = 0;
listeners.push(async m => {
  if (m.method !== "Fetch.requestPaused") return;
  const p = m.params;
  try {
    const r = await send("Fetch.getResponseBody", { requestId: p.requestId });
    const body = r.result?.base64Encoded ? Buffer.from(r.result.body, "base64").toString("utf8") : r.result?.body ?? "";
    if (body.includes(REAL_ACT2)) {
      patched++;
      await send("Fetch.fulfillRequest", { requestId: p.requestId, responseCode: p.responseStatusCode ?? 200, responseHeaders: (p.responseHeaders ?? []).filter(h => !/content-length|content-encoding/i.test(h.name)), body: Buffer.from(body.split(REAL_ACT2).join(TEST_ACT2), "utf8").toString("base64") });
      return;
    }
  } catch {}
  await send("Fetch.continueRequest", { requestId: p.requestId });
});

const btn = t => `[...document.querySelectorAll('button')].find(b => b.textContent.trim() === ${JSON.stringify(t)})`;
const click = async (t, wait = 1200) => { const ok = await evaluate(`(() => { const b = ${btn(t)}; if (!b) return false; b.scrollIntoView({ block: 'center' }); b.click(); return true; })()`); await sleep(wait); return ok; };
const has = t => evaluate(`!!${btn(t)}`);
const labels = () => evaluate(`[...document.querySelectorAll('main button')].map(b => b.textContent.trim())`);
const bodyText = () => evaluate(`document.body.innerText.replace(/\\s+/g, ' ')`);
const saved = () => evaluate(`JSON.parse(localStorage.getItem('mysterium-progress-v2') || 'null')`);
const input = `document.querySelector('input[data-unlock-code]')`;
async function type(text) {
  await evaluate(`(() => { const i = ${input}; i.focus(); i.select(); return true; })()`);
  await send("Input.insertText", { text: "" });
  await evaluate(`(() => { const i = ${input}; const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, ''); i.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
  await send("Input.insertText", { text }); await sleep(300);
}
async function fresh(save) {
  await send("Page.navigate", { url: appUrl }); await sleep(2500);
  // nová návšteva (aj pamäť karty sa zmaže, od 24. 12. 2026) → úvod
  await evaluate(`localStorage.clear(); sessionStorage.clear(); ${save ?`localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(save)});` : ""} true`);
  await send("Page.reload"); await sleep(3000);
}

await send("Page.enable"); await send("Runtime.enable");
await send("Fetch.enable", { patterns: [{ urlPattern: "*.js*", resourceType: "Script", requestStage: "Response" }] });
if (variant === "reduced") await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
const save = readFileSync(savePath, "utf8");

for (const [W, H] of [[320, 568], [360, 740]]) {
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: true });
  await fresh(null);
  check(`${W}: bez uloženej hry „Kapitoly“, „Mám kód“`, JSON.stringify(await labels()) === JSON.stringify(["Kapitoly", "Mám kód"]), JSON.stringify(await labels()));
  await fresh(save);
  check(`${W}: s uloženou hrou „Pokračovať v kapitole I“, „Kapitoly“, „Mám kód“`, JSON.stringify(await labels()) === JSON.stringify(["Pokračovať v kapitole I", "Kapitoly", "Mám kód"]), JSON.stringify(await labels()));
  const k = await evaluate(`(() => { const b = ${btn("Mám kód")}; const r = b.getBoundingClientRect(); return [Math.round(r.height), getComputedStyle(b).backgroundColor, Math.round(r.bottom)]; })()`);
  check(`${W}: „Mám kód“ tmavé, aspoň 44 px`, k[0] >= 44 && k[1] === "lab(7.78673 1.82346 -15.0537)", JSON.stringify(k));
  check(`${W}: úvodná obrazovka bez posúvania do strany`, await evaluate(`document.documentElement.scrollWidth <= ${W}`));
  if (W === 360) await shot("1-uvod");
}

// ===== obrazovka kódu (360 px, bez uloženej hry)
await fresh(null);
check("„Mám kód“ otvorí obrazovku kódu", await click("Mám kód") && (await bodyText()).includes("Máš kód?"));
const inp = await evaluate(`(() => { const i = ${input}; if (!i) return null; const l = document.querySelector('label[for="' + i.id + '"]'); return { label: l?.textContent.trim(), focused: document.activeElement === i, cap: i.getAttribute('autocapitalize'), ac: i.getAttribute('autocomplete'), sc: i.getAttribute('spellcheck'), h: Math.round(i.getBoundingClientRect().height) }; })()`);
check("pole „Kód“: popis, zameranie, veľké písmená, bez opráv, aspoň 44 px", inp && inp.label === "Kód" && inp.focused && inp.cap === "characters" && inp.ac === "off" && inp.sc === "false" && inp.h >= 44, JSON.stringify(inp));
check("prázdne pole: „Odomknúť“ vypnuté", await evaluate(`${btn("Odomknúť")}.disabled`));
await type("TEST-XXXX");
check("„Odomknúť“ zapnuté po napísaní", !(await evaluate(`${btn("Odomknúť")}.disabled`)));
await click("Odomknúť", 800);
const err = await evaluate(`(() => { const e = document.querySelector('[data-unlock-error]'); const i = ${input}; return e ? { text: e.textContent.trim(), role: e.getAttribute('role'), invalid: i.getAttribute('aria-invalid'), described: (i.getAttribute('aria-describedby') || '').includes(e.id), value: i.value } : null; })()`);
check("zlý kód: chybová správa pre čítačku, pole označené, kód ostal", err && err.text === "Tento kód nepoznáme. Skontroluj ho a skús znova." && err.role === "alert" && err.invalid === "true" && err.described && err.value === "TEST-XXXX", JSON.stringify(err));
check("zlý kód: hra sa nezmenila (bez uloženia)", (await saved()) === null);
await shot("2-zly-kod");
check("bez posúvania do strany", await evaluate(`document.documentElement.scrollWidth <= 360`));
check("„Späť“ vráti na úvod", await click("Späť", 800) && JSON.stringify(await labels()) === JSON.stringify(["Kapitoly", "Mám kód"]));
// správny kód (iný zápis), Enter
await click("Mám kód");
await type("test aaaa");
await evaluate(`${input}.focus(); true`);
await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
await sleep(300);
check("skript hry s odtlačkom bol nahradený skúšobným (test)", patched > 0, String(patched));
check("správny kód (Enter): „Odomknuté: Akt II – Moc a poznanie“", (await bodyText()).includes("Odomknuté: Akt II – Moc a poznanie"));
await shot("3-odomknute");
await sleep(2500);
const t1 = await bodyText(); const s1 = await saved();
check("potom „Vydaj sa k Academii Istropolitane“ so štítkom „Odomknuté kódom“", t1.includes("Vydaj sa k Academii Istropolitane") && t1.toLowerCase().includes("odomknuté kódom") && !t1.toLowerCase().includes("úvodný prípad"));
check("uložená hra: akt II, 300 bodov, príznak kódu", s1?.screen === "intro" && s1.currentActId === "act-2" && s1.score === 300 && s1.flags?.["unlocked_by_code_kapitola-1-akt-2"] === true, JSON.stringify(s1 && [s1.screen, s1.currentActId, s1.score]));
await shot("4-vydaj-sa");
await send("Page.reload"); await sleep(3000);
check("F5 → rovno „Vydaj sa k Academii…“ (bez úvodu)", !(await labels()).includes("Mám kód") && (await bodyText()).includes("Vydaj sa k Academii Istropolitane"));

// ===== s uloženou hrou: potvrdenie
await fresh(save);
const before = await saved();
await click("Mám kód"); await type("TEST-AAAA"); await click("Odomknúť", 800);
const dlg = await bodyText();
check("pri uloženej hre: potvrdenie „Odomknúť Akt II – Moc a poznanie?“", dlg.includes("Odomknúť Akt II – Moc a poznanie?") && dlg.includes("Tvoj doterajší postup sa nahradí.") && await has("Áno, odomknúť") && await has("Zrušiť"));
await shot("5-potvrdenie");
check("„Zrušiť“ nechá uloženú hru a obrazovku kódu", await click("Zrušiť", 800) && JSON.stringify(await saved()) === JSON.stringify(before) && (await bodyText()).includes("Máš kód?"));
await click("Odomknúť", 800); await click("Áno, odomknúť", 3500);
const s2 = await saved();
check("„Áno, odomknúť“: nová hra od aktu II", s2?.currentActId === "act-2" && s2.screen === "intro" && (await bodyText()).includes("Vydaj sa k Academii Istropolitane"));

check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 300));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
