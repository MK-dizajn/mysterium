// Prehliadač: K2 – menu kapitol, „Kapitoly“ namiesto „Nová hra“, odomknutie kapitoly I kódom, staršie hry,
// hotová verzia bez obchádzania zámku. Skúšobný kód TEST-KAP1 (odtlačok kódu kapitoly I sa v skriptoch hry vymení).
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

const REAL_K1 = "00aa1cdcc0a6e7d7a7e37b65aec9f94c1b43a211131ec799718d82ef5950c632";
const TEST_K1 = createHash("sha256").update("mysterium-unlock:TESTKAP1").digest("hex");
const scripts = new Set();
listeners.push(async m => {
  if (m.method !== "Fetch.requestPaused") return;
  const p = m.params;
  try {
    const r = await send("Fetch.getResponseBody", { requestId: p.requestId });
    const body = r.result?.base64Encoded ? Buffer.from(r.result.body, "base64").toString("utf8") : r.result?.body ?? "";
    scripts.add(body);
    if (body.includes(REAL_K1)) {
      await send("Fetch.fulfillRequest", { requestId: p.requestId, responseCode: p.responseStatusCode ?? 200, responseHeaders: (p.responseHeaders ?? []).filter(h => !/content-length|content-encoding/i.test(h.name)), body: Buffer.from(body.split(REAL_K1).join(TEST_K1), "utf8").toString("base64") });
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
const unlocks = () => evaluate(`JSON.parse(localStorage.getItem('mysterium-unlocks-v1') || 'null')`);
const tile = n => `document.querySelector('[data-chapter-tile="${n}"]')`;
const tileInfo = n => evaluate(`(() => { const t = ${tile(n)}; if (!t) return null; return { text: t.innerText.replace(/\\s+/g, ' '), disabled: t.getAttribute('aria-disabled'), buttons: [...t.querySelectorAll('button')].map(b => b.textContent.trim()), state: t.dataset.chapterState }; })()`);
async function fresh(storage = {}) {
  await send("Page.navigate", { url: appUrl }); await sleep(2500);
  await evaluate(`localStorage.clear(); sessionStorage.clear(); ${Object.entries(storage).map(([k, v]) => `localStorage.setItem(${JSON.stringify(k)}, ${JSON.stringify(v)});`).join(" ")} true`);
  await send("Page.reload"); await sleep(3000);
}
const save = readFileSync(savePath, "utf8");
const baseSave = JSON.parse(save);

await send("Page.enable"); await send("Runtime.enable");
await send("Fetch.enable", { patterns: [{ urlPattern: "*.js*", resourceType: "Script", requestStage: "Response" }] });
if (variant === "reduced") await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });

for (const [W, H] of [[320, 568], [360, 740]]) {
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: true });
  await fresh();
  check(`${W}: úvod bez uloženej hry: „Kapitoly“, „Mám kód“ (bez „Nová hra“)`, JSON.stringify(await labels()) === JSON.stringify(["Kapitoly", "Mám kód"]), JSON.stringify(await labels()));
  check(`${W}: „Kapitoly“ otvorí menu`, await click("Kapitoly") && (await bodyText()).includes("Kapitoly") && !!(await tileInfo("I")));
  const t1 = await tileInfo("I"), t2 = await tileInfo("II"), t3 = await tileInfo("III");
  check(`${W}: kapitola I uzamknutá, „Začni tu“, trasa, „Zadať kód“`, t1?.state === "locked" && t1.text.includes("Stratený denník starého pátrača") && t1.text.includes("Uzamknutá") && t1.text.includes("Začni tu") && t1.text.includes("10 zastávok") && t1.text.includes("Michalská brána") && t1.text.includes("asi 2 hodiny (orientačne)") && JSON.stringify(t1.buttons) === JSON.stringify(["Zadať kód"]), JSON.stringify(t1));
  // Od kroku 1c (22. 12. 2026): kapitola II zamknutá kódom ako kapitola I (bez „Začni tu“ a bez trasy).
  check(`${W}: kapitola II uzamknutá, „Tiene starého Prešporka“, „Zadať kód“`, t2?.state === "locked" && /Kapitola II/i.test(t2.text) && t2.text.includes("Stratený denník starého pátrača") && t2.text.includes("Tiene starého Prešporka") && t2.text.includes("Uzamknutá") && !t2.text.includes("Začni tu") && !t2.text.includes("zastávok") && t2.disabled !== "true" && JSON.stringify(t2.buttons) === JSON.stringify(["Zadať kód"]), JSON.stringify(t2));
  check(`${W}: kapitola III „Čoskoro“, nedá sa ťuknúť, bez tlačidiel`, t3?.state === "comingSoon" && t3.text.includes("Kapitola III") && t3.text.includes("Čoskoro") && t3.disabled === "true" && t3.buttons.length === 0, JSON.stringify(t3));
  const sizes = await evaluate(`[...document.querySelectorAll('main button')].map(b => Math.round(b.getBoundingClientRect().height))`);
  check(`${W}: tlačidlá v menu aspoň 44 px, bez posúvania do strany`, sizes.every(h => h >= 44) && await evaluate(`document.documentElement.scrollWidth <= ${W}`), JSON.stringify(sizes));
  if (W === 360) await shot("1-menu");
  check(`${W}: „Späť“ vráti na úvod`, await click("Späť", 800) && JSON.stringify(await labels()) === JSON.stringify(["Kapitoly", "Mám kód"]));
}

// ===== odomknutie kapitoly I kódom (360 px)
await fresh();
await click("Kapitoly"); await click("Zadať kód");
check("„Zadať kód“: obrazovka kódu kapitoly I", (await bodyText()).includes("Kapitola I") && await evaluate(`!!document.querySelector('input[data-unlock-code]')`));
await evaluate(`(() => { const i = document.querySelector('input[data-unlock-code]'); i.focus(); return true; })()`);
await send("Input.insertText", { text: "TEST-ZLY1" }); await sleep(300);
await click("Odomknúť", 800);
check("zlý kód: chyba, kapitola ostane uzamknutá", (await bodyText()).includes("Tento kód nepoznáme") && !(await unlocks()));
await evaluate(`(() => { const i = document.querySelector('input[data-unlock-code]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, ''); i.dispatchEvent(new Event('input', { bubbles: true })); i.focus(); return true; })()`);
await send("Input.insertText", { text: "test kap1" }); await sleep(300);
await click("Odomknúť", 300);
check("správny kód: „Odomknuté: Kapitola I – …“", (await bodyText()).includes("Odomknuté: Kapitola I"));
await sleep(2500);
check("potom sa spustí kapitola I (video A)", await evaluate(`document.querySelector('[data-story-video] video')?.getAttribute('src') === '/videos/uvod-bratislava.mp4'`));
const u1 = await unlocks();
check("odomknutie uložené („kód“)", u1?.chapters?.["bratislava-chapter-1"]?.via === "code", JSON.stringify(u1));
// F5 počas videa A → rovno video (od 24. 12. 2026); nová návšteva → úvod → menu: rozohraná, pokračovať / začať odznova
await send("Page.reload"); await sleep(3000);
check("po F5 rovno znova video A (bez úvodu)", await evaluate(`!!document.querySelector('[data-story-video]')`) && !(await labels()).includes("Mám kód"));
await evaluate(`sessionStorage.clear(); true`); await send("Page.reload"); await sleep(3000);
check("nová návšteva: úvod „Pokračovať v kapitole I“, „Kapitoly“, „Mám kód“", JSON.stringify(await labels()) === JSON.stringify(["Pokračovať v kapitole I", "Kapitoly", "Mám kód"]), JSON.stringify(await labels()));
await click("Kapitoly");
const t1b = await tileInfo("I");
check("menu: kapitola I rozohraná, „Pokračovať“ a „Začať odznova“", t1b?.state === "inProgress" && t1b.text.includes("Rozohraná") && JSON.stringify(t1b.buttons) === JSON.stringify(["Pokračovať", "Začať odznova", "Mám kód časti"]), JSON.stringify(t1b));
await shot("2-rozohrana");
check("„Začať odznova“ sa opýta", await click("Začať odznova", 800) && (await bodyText()).includes("Začať odznova?"));
await click("Áno, začať odznova", 2500);
check("po potvrdení video A a odomknutie ostáva", await evaluate(`!!document.querySelector('[data-story-video]')`) && (await unlocks())?.chapters?.["bratislava-chapter-1"]?.via === "code");

// ===== odomknutá, nehratá
await fresh({ "mysterium-unlocks-v1": JSON.stringify({ version: 1, chapters: { "bratislava-chapter-1": { unlockedAt: "2026-10-28T10:00:00Z", via: "code" } } }) });
await click("Kapitoly");
const t1c = await tileInfo("I");
check("odomknutá, nehratá: „Odomknutá“, „Začať kapitolu“", t1c?.state === "unlocked" && t1c.text.includes("Odomknutá") && JSON.stringify(t1c.buttons) === JSON.stringify(["Začať kapitolu", "Mám kód časti"]), JSON.stringify(t1c));
check("„Začať kapitolu“ spustí video A (bez otázky)", await click("Začať kapitolu", 2500) && await evaluate(`!!document.querySelector('[data-story-video]')`));

// ===== staršia hra (bez odomknutia): kapitola I sa odomkne sama
await fresh({ "mysterium-progress-v2": JSON.stringify({ ...baseSave, screen: "puzzle", currentSceneIndex: 4, currentActId: "act-2" }) });
const u2 = await unlocks();
check("staršia hra: kapitola I odomknutá automaticky („legacy“)", u2?.chapters?.["bratislava-chapter-1"]?.via === "legacy", JSON.stringify(u2));
await click("Kapitoly");
check("staršia hra: v menu rozohraná", (await tileInfo("I"))?.state === "inProgress");
check("„Pokračovať“ v menu otvorí uloženú hru", await click("Pokračovať", 2500) && (await evaluate(`JSON.parse(localStorage.getItem('mysterium-progress-v2')).currentSceneIndex`)) === 4 && !(await evaluate(`!!document.querySelector('[data-chapter-tile]')`)));
// dokončená
await fresh({ "mysterium-progress-v2": JSON.stringify({ ...baseSave, screen: "finish", flags: { ...baseSave.flags, "finale-started": true, "finale-chest-opened": true, "finale-photo-seen": true, "finale-place-solved": true } }) });
await click("Kapitoly");
const t1d = await tileInfo("I");
check("dokončená: „Dokončená · … bodov“, „Pokračovať“, „Hrať znova“", t1d?.state === "finished" && t1d.text.includes("Dokončená") && /\d+ bodov/.test(t1d.text) && JSON.stringify(t1d.buttons) === JSON.stringify(["Pokračovať", "Hrať znova", "Mám kód časti"]), JSON.stringify(t1d));

// ===== hotová verzia: bez obchádzania zámku
await send("Page.navigate", { url: appUrl + "?dev-odomknut=1" }); await sleep(2500);
await evaluate(`localStorage.clear(); true`); await send("Page.reload"); await sleep(3000);
check("hotová verzia: „?dev-odomknut=1“ nič neodomkne", !(await unlocks()));
const allJs = [...scripts].join("\n");
check("hotová verzia: text „dev-odomknut“ nie je v žiadnom skripte hry", scripts.size > 3 && !allJs.includes("dev-odomknut"), `${scripts.size} skriptov`);

check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 300));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
