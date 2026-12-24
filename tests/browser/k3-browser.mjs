// Prehliadač: K3 – spoločné „Mám kód“ (kód kapitoly aj aktu cez jednu overovaciu funkciu), „Mám kód časti“ pri odomknutej kapitole.
// Skúšobné kódy: TEST-KAP1 (kapitola I), TEST-AAAA (akt II) – v skriptoch hry sa vymenia odtlačky.
const [, , appUrl, outDir, label, savePath, variant = "3d"] = process.argv;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const { writeFileSync } = await import("node:fs");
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
const sha = t => createHash("sha256").update(t).digest("hex");
const SWAP = [
  ["00aa1cdcc0a6e7d7a7e37b65aec9f94c1b43a211131ec799718d82ef5950c632", sha("mysterium-unlock:TESTKAP1")],
  ["93b3ce4667248309c3176add459f5235ea7d30c287b849eb1fc4a5c65f281227", sha("mysterium-unlock:TESTAAAA")],
];
listeners.push(async m => {
  if (m.method !== "Fetch.requestPaused") return;
  const p = m.params;
  try {
    const r = await send("Fetch.getResponseBody", { requestId: p.requestId });
    let body = r.result?.base64Encoded ? Buffer.from(r.result.body, "base64").toString("utf8") : r.result?.body ?? "";
    if (SWAP.some(([a]) => body.includes(a))) {
      for (const [a, b] of SWAP) body = body.split(a).join(b);
      await send("Fetch.fulfillRequest", { requestId: p.requestId, responseCode: p.responseStatusCode ?? 200, responseHeaders: (p.responseHeaders ?? []).filter(h => !/content-length|content-encoding/i.test(h.name)), body: Buffer.from(body, "utf8").toString("base64") });
      return;
    }
  } catch {}
  await send("Fetch.continueRequest", { requestId: p.requestId });
});

const btn = t => `[...document.querySelectorAll('button')].find(b => b.textContent.trim() === ${JSON.stringify(t)})`;
const click = async (t, wait = 1200) => { const ok = await evaluate(`(() => { const b = ${btn(t)}; if (!b) return false; b.scrollIntoView({ block: 'center' }); b.click(); return true; })()`); await sleep(wait); return ok; };
const has = t => evaluate(`!!${btn(t)}`);
const bodyText = () => evaluate(`document.body.innerText.replace(/\\s+/g, ' ')`);
const unlocks = () => evaluate(`JSON.parse(localStorage.getItem('mysterium-unlocks-v1') || 'null')`);
const saved = () => evaluate(`JSON.parse(localStorage.getItem('mysterium-progress-v2') || 'null')`);
async function type(text) {
  await evaluate(`(() => { const i = document.querySelector('input[data-unlock-code]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, ''); i.dispatchEvent(new Event('input', { bubbles: true })); i.focus(); return true; })()`);
  await send("Input.insertText", { text }); await sleep(300);
}
const UNLOCKED = JSON.stringify({ version: 1, chapters: { "bratislava-chapter-1": { unlockedAt: "2026-10-28T10:00:00Z", via: "code" } } });
async function fresh(storage = {}) {
  await send("Page.navigate", { url: appUrl }); await sleep(2500);
  await evaluate(`localStorage.clear(); sessionStorage.clear(); ${Object.entries(storage).map(([k, v]) => `localStorage.setItem(${JSON.stringify(k)}, ${JSON.stringify(v)});`).join(" ")} true`);
  await send("Page.reload"); await sleep(3000);
}

await send("Page.enable"); await send("Runtime.enable");
await send("Fetch.enable", { patterns: [{ urlPattern: "*.js*", resourceType: "Script", requestStage: "Response" }] });
await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 1, mobile: true });
if (variant === "reduced") await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });

// ===== „Mám kód“ z úvodu: kód kapitoly
await fresh();
await click("Mám kód");
check("„Mám kód“: všeobecná obrazovka kódu", (await bodyText()).includes("Máš kód?"));
await type("TEST-ZLY0"); await click("Odomknúť", 800);
check("zlý kód: chyba, nič neodomknuté", (await bodyText()).includes("Tento kód nepoznáme") && !(await unlocks()));
await type("test kap1"); await click("Odomknúť", 300);
check("kód kapitoly cez „Mám kód“: „Odomknuté: Kapitola I – …“", (await bodyText()).includes("Odomknuté: Kapitola I"));
await sleep(2500);
check("kód kapitoly: kapitola odomknutá („code“) a spustená (video A)", (await unlocks())?.chapters?.["bratislava-chapter-1"]?.via === "code" && await evaluate(`!!document.querySelector('[data-story-video]')`));

// ===== „Mám kód“ z úvodu: kód aktu bez odomknutej kapitoly
await fresh();
await click("Mám kód"); await type("TEST-AAAA"); await click("Odomknúť", 300);
check("kód aktu: „Odomknuté: Akt II – Moc a poznanie“", (await bodyText()).includes("Odomknuté: Akt II – Moc a poznanie"));
await sleep(2500);
const s1 = await saved(), u1 = await unlocks();
check("kód aktu odomkne aj kapitolu I („actCode“) a hra začne od aktu II", u1?.chapters?.["bratislava-chapter-1"]?.via === "actCode" && s1?.currentActId === "act-2" && s1.screen === "intro" && (await bodyText()).includes("Vydaj sa k Academii Istropolitane"), JSON.stringify([u1, s1?.currentActId]));

// ===== „Mám kód časti“ pri odomknutej kapitole
await fresh({ "mysterium-unlocks-v1": UNLOCKED });
await click("Kapitoly");
const part = await evaluate(`(() => { const t = document.querySelector('[data-chapter-tile="I"]'); const b = [...t.querySelectorAll('button')].find(b => b.textContent.trim() === 'Mám kód časti'); return b ? Math.round(b.getBoundingClientRect().height) : 0; })()`);
check("odomknutá kapitola: „Mám kód časti“ aspoň 44 px", part >= 44, String(part));
await shot("1-menu-kod-casti");
check("„Mám kód časti“ otvorí obrazovku kódu", await click("Mám kód časti") && (await bodyText()).includes("Máš kód?"));
check("„Späť“ vráti do menu kapitol", await click("Späť", 800) && await evaluate(`!!document.querySelector('[data-chapter-tile]')`));
await click("Mám kód časti"); await type("TEST-AAAA"); await click("Odomknúť", 2800);
check("kód aktu z menu: hra od aktu II", (await saved())?.currentActId === "act-2" && (await bodyText()).includes("Vydaj sa k Academii Istropolitane"));
// uzamknutá kapitola: bez „Mám kód časti“
await fresh(); await click("Kapitoly");
check("uzamknutá kapitola: bez „Mám kód časti“ (iba „Zadať kód“)", !(await has("Mám kód časti")) && await has("Zadať kód"));

check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 300));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
