// Prehliadač: oprava 2 – „Otvoriť v mapách“ pri „Ukáž cestu“, na karte „Ďalšia stopa“, v úvode a vo finále.
// Každý odkaz musí mať tvar https://www.google.com/maps?q=šírka,dĺžka a ukazovať na bod správnej zastávky.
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
  if (m.method === "Fetch.requestPaused") send("Fetch.fulfillRequest", { requestId: m.params.requestId, responseCode: 404, responseHeaders: [{ name: "Content-Type", value: "text/plain" }], body: "" });
});
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async expr => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
const shot = async n => { const r = await send("Page.captureScreenshot", { format: "png" }); writeFileSync(`${outDir}/${label}-${n}.png`, Buffer.from(r.result.data, "base64")); };
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const reduced = variant === "reduced";

const POINTS = ["48.145136,17.106789", "48.145179,17.106679", "48.141446,17.105571", "48.1423873,17.1063151", "48.1448137,17.1078713", "48.1438731,17.1086841", "48.143377,17.108169", "48.1439145,17.1096556", "48.1439145,17.1096556"];
const NEXT_PLACE_POINT = "48.142235,17.109815";
const url = p => `https://www.google.com/maps?q=${p}`;
const SHAPE = /^https:\/\/www\.google\.com\/maps\?q=-?\d{1,2}\.\d+,-?\d{1,3}\.\d+$/;

const base = JSON.parse(readFileSync(savePath, "utf8"));
await send("Page.enable"); await send("Runtime.enable");
await send("Fetch.enable", { patterns: [{ urlPattern: "*/videos/*.mp4*", requestStage: "Request" }] });
await send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__geo = 0; if (window.Geolocation) { Geolocation.prototype.getCurrentPosition = function () { window.__geo++; }; Geolocation.prototype.watchPosition = function () { window.__geo++; return 0; }; }` });
await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 800, deviceScaleFactor: 1, mobile: true });
if (reduced) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });

let loaded = false;
async function load(save) {
  if (!loaded) { await send("Page.navigate", { url: appUrl }); await sleep(2500); loaded = true; }
  // nová návšteva (aj pamäť karty sa zmaže, od 24. 12. 2026)
  await evaluate(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(JSON.stringify(save))}); true`);
  await send("Page.reload"); await sleep(3000);
  // titulná obrazovka hry → „Pokračovať v kapitole I“ v uloženej hre
  await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Pokračovať v kapitole I')?.click(); true`); await sleep(1500);
}
const mapLinks = () => evaluate(`[...document.querySelectorAll('a')].filter(a => a.offsetParent && a.textContent.includes('Otvoriť v mapách')).map(a => ({ href: a.href, target: a.target, rel: a.rel }))`);
const clickText = t => evaluate(`(() => { const b = [...document.querySelectorAll('button')].filter(b => b.offsetParent && b.textContent.trim() === ${JSON.stringify(t)}).pop(); if (!b) return false; b.scrollIntoView({ block: "center" }); b.click(); return true; })()`);
const okLink = (links, want) => Array.isArray(links) && links.length === 1 && links[0].href === want && SHAPE.test(links[0].href) && links[0].target === "_blank" && /noopener/.test(links[0].rel);

// 1) úloha scény 4: „Ukáž cestu“ ukazuje na bod scény 4 (cesta z predchádzajúcej scény)
await load({ ...base, screen: "puzzle", currentSceneIndex: 3, currentActId: "act-2" });
check("úloha scény 4: pred rozbalením cesty žiadny odkaz", (await mapLinks())?.length === 0, JSON.stringify(await mapLinks()));
check("úloha scény 4: tlačidlo „Ukáž cestu“", await clickText("Ukáž cestu")); await sleep(400);
let links = await mapLinks();
check("úloha scény 4: odkaz na Academia Istropolitana, nové okno", okLink(links, url(POINTS[3])), JSON.stringify(links));
await shot("1-uloha-cesta");

// 2) úlohy všetkých scén 2 až 9: odkaz pri „Ukáž cestu“ = bod tejto scény
const puzzleWrong = [];
for (let i = 1; i < 9; i++) {
  await load({ ...base, screen: "puzzle", currentSceneIndex: i, currentActId: i < 3 ? "act-1" : i < 6 ? "act-2" : "act-3" });
  await clickText("Ukáž cestu"); await sleep(300);
  const l = await mapLinks();
  if (!okLink(l, url(POINTS[i]))) puzzleWrong.push(`${i + 1}:${JSON.stringify(l)}`);
}
check("úlohy scén 2 až 9: „Ukáž cestu“ ukazuje na bod svojej zastávky", puzzleWrong.length === 0, puzzleWrong.join(" "));

// 3) „Ďalšia stopa“ po histórii: bod nasledujúcej zastávky; po scéne 9 (ďalej denník) žiadny odkaz
const historyWrong = [];
for (let i = 0; i < 9; i++) {
  await load({ ...base, screen: "history", currentSceneIndex: i, currentActId: i < 3 ? "act-1" : i < 6 ? "act-2" : "act-3" });
  const hasRoute = await clickText("Ukáž cestu"); await sleep(300);
  const l = await mapLinks();
  const ok = i < 8 ? hasRoute && okLink(l, url(POINTS[i + 1])) : Array.isArray(l) && l.length === 0;
  if (!ok) historyWrong.push(`${i + 1}:${hasRoute}:${JSON.stringify(l)}`);
  if (i === 0) await shot("2-dalsia-stopa");
}
check("„Ďalšia stopa“ scén 1 až 8: odkaz na bod nasledujúcej zastávky; scéna 9: žiadny", historyWrong.length === 0, historyWrong.join(" "));

// 4) úvod („Vydaj sa k …“) pri začiatku a po odomknutí aktov
const introCases = [[0, "act-1", 0], [3, "act-2", 3], [6, "act-3", 6]];
for (const [index, act, point] of introCases) {
  await load({ ...base, screen: "intro", currentSceneIndex: index, currentActId: act });
  links = await mapLinks();
  check(`úvod ${act}: „Otvoriť v mapách“ na bod scény ${index + 1}`, okLink(links, url(POINTS[point])), JSON.stringify(links));
  if (index === 0) await shot("3-uvod");
}

// 5) finále: karta „Ďalšie miesto“ – ďalšie miesto pri hlavnom vstupe
const finaleFlags = { "finale-started": true, "finale-key-inserted": true, "finale-photo-assembled": true, "finale-photo-seen": true, "finale-chest-opened": true, "finale-place-solved": true };
await load({ ...base, screen: "finish", flags: { ...base.flags, ...finaleFlags } });
check("záver: tlačidlo „Zobraziť ďalšie miesto“", await clickText("Zobraziť ďalšie miesto")); await sleep(600);
links = await mapLinks();
check("finále: „Otvoriť v mapách“ na ďalšie miesto (hlavný vstup)", okLink(links, url(NEXT_PLACE_POINT)), JSON.stringify(links));
await shot("4-finale");

check("žiadna chyba v prehliadači", errors.length === 0, errors.join(" | "));
check("hra nežiada polohu (žiadne volanie geolokácie)", await evaluate(`window.__geo === 0`));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close(); process.exit(0);
