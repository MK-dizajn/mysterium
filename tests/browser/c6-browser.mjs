// Prehliadač: C6 – upratovanie lintu bez zmeny správania (zvuk v hlavičke, rozhovor, história scény).
const [, , appUrl, outDir, label, savePath] = process.argv;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const { readFileSync } = await import("node:fs");
for (let i = 0; i < 40; i++) { try { await (await fetch(`http://127.0.0.1:9333/json/version`)).json(); break; } catch { await sleep(250); } }
const target = await (await fetch(`http://127.0.0.1:9333/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener("open", r));
let id = 0; const pending = new Map(); const errors = [];
ws.addEventListener("message", e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text); });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async expr => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const base = JSON.parse(readFileSync(savePath, "utf8"));
const soundBtn = `document.querySelector('button[aria-label="Vypnúť zvuk"], button[aria-label="Zapnúť zvuk"]')`;
const sound = () => evaluate(`(() => { const b = ${soundBtn}; return b ? { label: b.getAttribute('aria-label'), icon: b.textContent.trim(), stored: localStorage.getItem('mysterium-sound-muted') } : null; })()`);
const bodyText = () => evaluate(`document.body.innerText.replace(/\\s+/g, ' ')`);
async function load(patch, clearSound = true) {
  await send("Page.navigate", { url: appUrl }); await sleep(2500);
  // nová návšteva (aj pamäť karty sa zmaže, od 24. 12. 2026) → úvod „Pokračovať v kapitole I“
  await evaluate(`sessionStorage.clear(); localStorage.removeItem("mysterium-progress-v2"); ${clearSound ? 'localStorage.removeItem("mysterium-sound-muted");' : ""} localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(JSON.stringify({ ...base, currentSceneIndex: 0, currentActId: "act-1", ...patch }))}); true`);
  await send("Page.reload"); await sleep(3000);
  await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Pokračovať v kapitole I')?.click()`); await sleep(2500);
}

await send("Page.enable"); await send("Runtime.enable");
// Video Strážcu (B) nahrádza písaný rozhovor; tu „chýba“ (404), aby sa ukázal písaný rozhovor.
ws.addEventListener("message", async e => { const m = JSON.parse(e.data); if (m.method !== "Fetch.requestPaused") return; await send("Fetch.fulfillRequest", { requestId: m.params.requestId, responseCode: 404, responseHeaders: [{ name: "Content-Type", value: "text/plain" }], body: "" }); });
await send("Fetch.enable", { patterns: [{ urlPattern: "*/videos/strazca-michalska-brana.mp4*", requestStage: "Request" }] });
await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 1, mobile: true });

// zvuk v hlavičke
await load({ screen: "puzzle" });
let s = await sound();
check("zvuk: na začiatku zapnutý („Vypnúť zvuk“, 🔊)", s?.label === "Vypnúť zvuk" && s.icon === "🔊", JSON.stringify(s));
await evaluate(`${soundBtn}.click(); true`); await sleep(300);
s = await sound();
check("zvuk: ťuknutie vypne („Zapnúť zvuk“, 🔇, uložené)", s?.label === "Zapnúť zvuk" && s.icon === "🔇" && s.stored === "true", JSON.stringify(s));
await load({ screen: "puzzle" }, false);
s = await sound();
check("zvuk: po F5 ostáva vypnutý", s?.label === "Zapnúť zvuk" && s.icon === "🔇", JSON.stringify(s));
await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('Inventár'))?.click(); true`); await sleep(1200);
await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Späť k pátraniu')?.click(); true`); await sleep(1500);
s = await sound();
check("zvuk: po návrate z Inventára (nová hlavička) stále vypnutý", s?.label === "Zapnúť zvuk", JSON.stringify(s));
await evaluate(`${soundBtn}.click(); true`); await sleep(300);
s = await sound();
check("zvuk: ďalšie ťuknutie zapne („Vypnúť zvuk“, uložené false)", s?.label === "Vypnúť zvuk" && s.stored === "false", JSON.stringify(s));

// rozhovor: voľba vedie na ďalší krok
const flags = { ...base.flags }; delete flags.talked_to_michalska_guardian; delete flags.read_detective_note_nulty_bod;
await load({ screen: "puzzle", flags });
await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Osloviť Strážcu')?.click(); true`); await sleep(1000);
await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('Každý deň'))?.click(); true`); await sleep(600);
await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Čo mám hľadať pod bránou?')?.click(); true`); await sleep(1000);
await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('Je tam bod'))?.click(); true`); await sleep(600);
check("rozhovor: voľba „Čo mám hľadať pod bránou?“ vedie na ďalší krok", (await bodyText()).includes("Je tam bod, ktorý spája Bratislavu so svetom") && await evaluate(`[...document.querySelectorAll('button')].some(b => b.textContent.trim() === 'Ukáž mi jeho pravidlo.')`), (await bodyText()).slice(0, 300));

// história scény
await load({ screen: "history" });
const t = await bodyText();
check("história scény: karty a pokračovanie", /získaný artefakt/i.test(t) && /nový predmet/i.test(t) && /ďalšia stopa/i.test(t) && /pokračovať/i.test(t));
check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 200));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
