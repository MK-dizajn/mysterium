// Prehliadač: E5 – „Vydaj sa…“ pre akty II a III po odomknutí kódom (uloženie vyrobené funkciou hry so skúšobným kódom).
const [, , appUrl, outDir, label, saveDir, variant = "3d"] = process.argv;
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
const W = 360, H = 740;
const btn = t => `[...document.querySelectorAll('button')].find(b => b.textContent.trim() === ${JSON.stringify(t)})`;
const click = async (t, wait = 1500) => { const ok = await evaluate(`(() => { const b = ${btn(t)}; if (!b) return false; b.scrollIntoView({ block: 'center' }); b.click(); return true; })()`); await sleep(wait); return ok; };
const bodyText = () => evaluate(`document.body.innerText.replace(/\\s+/g, ' ')`);
const saved = () => evaluate(`JSON.parse(localStorage.getItem('mysterium-progress-v2') || '{}')`);

await send("Page.enable"); await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: true });
if (variant === "reduced") await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });

for (const [act, title, text, maps, sceneIndex, place] of [
  // Od opravy 2 vedie odkaz na odmeraný bod prvej zastávky aktu (scéna 4 a 7), nie na hľadanie podľa názvu.
  ["act-2", "Vydaj sa k Academii Istropolitane", "Druhá časť pátrania sa začína na Ventúrskej ulici.", "https://www.google.com/maps?q=48.1423873,17.1063151", 3, "Academia Istropolitana"],
  ["act-3", "Vydaj sa k Maximiliánovej fontáne", "Posledná časť pátrania sa začína na Hlavnom námestí", "https://www.google.com/maps?q=48.143377,17.108169", 6, "Maximiliánova fontána"],
]) {
  const save = readFileSync(`${saveDir}/save-${act}.json`, "utf8");
  await send("Page.navigate", { url: appUrl }); await sleep(2500);
  // nová návšteva (aj pamäť karty sa zmaže, od 24. 12. 2026) → úvod „Pokračovať v kapitole I“
  await evaluate(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(save)}); true`);
  await send("Page.reload"); await sleep(3500);
  check(`${act}: úvodná obrazovka ponúkne „Pokračovať v kapitole I“`, await click("Pokračovať v kapitole I", 3000));
  const t = await bodyText();
  check(`${act}: „${title}“ a pokyn`, t.includes(title) && t.includes(text));
  check(`${act}: bez videa A a bez náhradného textu`, !(await evaluate(`!!document.querySelector('[data-story-video]')`)) && !t.toLowerCase().includes("pátračov denník"));
  const a = await evaluate(`(() => { const a = [...document.querySelectorAll('a')].find(a => a.textContent.trim() === 'Otvoriť v mapách'); return a ? [decodeURIComponent(a.href), a.target, Math.round(a.getBoundingClientRect().height)] : null; })()`);
  check(`${act}: „Otvoriť v mapách“ na ${maps}`, a && a[0].includes(maps) && a[1] === "_blank" && a[2] >= 44, JSON.stringify(a));
  const b = await evaluate(`(() => { const b = ${btn("Som na mieste")}; return b ? Math.round(b.getBoundingClientRect().height) : 0; })()`);
  check(`${act}: „Som na mieste“ aspoň 44 px`, b >= 44, String(b));
  check(`${act}: bez posúvania do strany`, await evaluate(`document.documentElement.scrollWidth <= ${W}`));
  await shot(`${act}-vydaj-sa`);
  await send("Page.reload"); await sleep(4500);
  check(`${act}: F5 – rovno ostáva „${title}“ (bez úvodu)`, (await bodyText()).includes(title) && !(await bodyText()).includes("Mám kód"));
  const clicked = await click("Som na mieste", 2500);
  const after = await saved(); const afterText = (await bodyText()).toLowerCase();
  // názov miesta je na obrazovke veľkými písmenami (CSS), preto porovnanie bez veľkosti písmen
  check(`${act}: „Som na mieste“ → úloha na mieste ${place}`, clicked && after.screen === "puzzle" && after.currentSceneIndex === sceneIndex && afterText.includes(place.toLowerCase()) && afterText.includes("tvoja úloha"), `${clicked} ${after.screen} ${after.currentSceneIndex} | ${afterText.slice(0, 140)}`);
  check(`${act}: bez videa Strážcu a bez „Brána mlčí“`, !(await evaluate(`!!document.querySelector('[data-story-video]')`)) && !(await bodyText()).includes("Brána mlčí"));
}
check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 300));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
