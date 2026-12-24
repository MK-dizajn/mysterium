// Prehliadač (dev server, 360 px): vodidlá a „Ukáž cestu“.
const [, , appUrl, outDir, label, saveDir, reduced] = process.argv;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const { writeFileSync, readFileSync } = await import("node:fs");
for (let i = 0; i < 40; i++) { try { await (await fetch(`http://127.0.0.1:9333/json/version`)).json(); break; } catch { await sleep(250); } }
const target = await (await fetch(`http://127.0.0.1:9333/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener("open", r));
let id = 0; const pending = new Map();
ws.addEventListener("message", e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } if (m.method === "Runtime.exceptionThrown") console.log("CHYBA V PREHLIADACI:", m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text); });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async expr => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
const shot = async name => { const r = await send("Page.captureScreenshot", { format: "png" }); writeFileSync(`${outDir}/${label}-${name}.png`, Buffer.from(r.result.data, "base64")); };
const clickText = text => evaluate(`(() => { const b = [...document.querySelectorAll('button')].filter(b => b.textContent.trim() === ${JSON.stringify(text)}).pop(); if (!b) return false; b.scrollIntoView({ block: "center" }); b.click(); return true; })()`);
const text = () => evaluate(`document.body.innerText`);
const saved = () => evaluate(`(() => { const s = JSON.parse(localStorage.getItem("mysterium-progress-v2")); return { score: s.score, hints: JSON.stringify(s.hintsUsed), screen: s.screen }; })()`);
// nová návšteva (aj pamäť karty sa zmaže, od 24. 12. 2026) → úvod „Pokračovať v kapitole I“
const load = async file => { await evaluate(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(readFileSync(`${saveDir}/${file}`, "utf8"))}); true`); await send("Page.reload"); await sleep(3000); await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Pokračovať v kapitole I')?.click()`); await sleep(1500); };
const ROUTE3 = "Pokračuj po Panskej ulici späť na Ventúrsku. Zastav sa pri budove Academie Istropolitany s pamätnou tabuľou.";
const CLUE3 = "Vráť sa na ulicu, kde sa v meste prvýkrát učilo ako na univerzite. Hľadaj dom poznania.";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };

await send("Page.enable"); await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 900, deviceScaleFactor: 1, mobile: true });
if (reduced === "reduced") await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
await send("Page.navigate", { url: appUrl }); await sleep(3000);

// história scény 3
await load("save-history3.json");
let t = await text();
check("história scény 3: poznámka pátrača a vodidlo", t.includes("Výsledok z priečelia bol druhou časťou skladačky.") && t.includes(CLUE3));
check("história: cesta je skrytá, kým hráč neťukne", !t.includes(ROUTE3) && await evaluate(`[...document.querySelectorAll('button')].some(b => b.textContent.trim() === 'Ukáž cestu' && b.getAttribute('aria-expanded') === 'false')`));
check("história: bez „Ventúrskej 3“", !t.includes("Ventúrskej 3"));
const before = await saved();
await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Ukáž cestu').scrollIntoView({ block: "center" }); true`);
await shot("1-historia-vodidlo");
await clickText("Ukáž cestu"); await sleep(300);
t = await text();
check("„Ukáž cestu“ ukáže cestu a zmení sa na „Skryť cestu“", t.includes(ROUTE3) && await evaluate(`[...document.querySelectorAll('button')].some(b => b.textContent.trim() === 'Skryť cestu' && b.getAttribute('aria-expanded') === 'true')`));
check("cesta je v oblasti, ktorú prečíta čítačka", await evaluate(`[...document.querySelectorAll('[aria-live]')].some(r => r.textContent.includes(${JSON.stringify(ROUTE3)}))`));
const after = await saved();
check("„Ukáž cestu“ nestojí body ani nápovedu (uloženie bez zmeny)", before.score === after.score && before.hints === after.hints, `${before.score}/${after.score} ${before.hints}/${after.hints}`);
await shot("2-historia-cesta");
await clickText("Skryť cestu"); await sleep(200);
check("„Skryť cestu“ cestu skryje", !(await text()).includes(ROUTE3));
const small = await evaluate(`[...document.querySelectorAll('button')].filter(b => b.offsetParent && !b.closest('header')).map(b => { const r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), b.textContent.trim().slice(0, 20)]; }).filter(([w, h]) => w < 44 || h < 44)`);
check("tlačidlá aspoň 44 px, bez vodorovného posúvania", small.length === 0 && await evaluate(`document.documentElement.scrollWidth <= 360`), JSON.stringify(small));

// Inventár: vodidlo z dát aj pri starej kópii predmetu
await clickText("🔎 Inventár") || await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('Inventár'))?.click()`); await sleep(1000);
// od D4 sú podrobnosti predmetu až po ťuknutí na riadok
await evaluate(`document.querySelectorAll('[aria-expanded="false"]').forEach(b => b.click()); true`); await sleep(500);
t = await text();
check("Inventár: riadok „Stopa“ pri predmetoch (aj pri starej uloženej kópii)", t.includes("Stopa: Brána je iba začiatok.") && t.includes(`Stopa: ${CLUE3}`));
await evaluate(`[...document.querySelectorAll('p')].find(p => p.textContent.startsWith('Stopa:'))?.scrollIntoView({ block: "center" }); true`);
await shot("3-inventar-stopa");
await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('Späť'))?.click()`); await sleep(800);

// úloha scény 4: „Ukáž cestu“ s cestou, ktorá hráča mala doviesť sem
await clickText("Pokračovať"); await sleep(1500);
// scéna 3 je posledná v akte I – najprv koniec aktu
if (await clickText("Prijať útržok")) await sleep(1500); // od D5
t = await text();
check("úloha scény 4: „Ukáž cestu“ hore, cesta skrytá", t.toLowerCase().includes("academia istropolitana") && !t.includes(ROUTE3) && await evaluate(`[...document.querySelectorAll('button')].some(b => b.textContent.trim() === 'Ukáž cestu')`));
await clickText("Ukáž cestu"); await sleep(300);
check("úloha scény 4: ukáže cestu zo scény 3", (await text()).includes(ROUTE3));
if (reduced === "reduced") check("vypnuté animácie: nič sa nehýbe", await evaluate(`document.getAnimations().filter(a => a.playState === 'running').length === 0`));
await evaluate(`window.scrollTo(0, 0); true`); await shot("4-uloha-cesta");

// úloha scény 1: bez „Ukáž cestu“
await load("save-scene1.json");
check("úloha scény 1 (štart): bez „Ukáž cestu“", !(await evaluate(`[...document.querySelectorAll('button')].some(b => b.textContent.trim() === 'Ukáž cestu')`)));

// história scény 10: vodidlo na finále, bez cesty
await load("save-history10.json");
t = await text();
check("história scény 10: vodidlo „Kľúč otvára viac…“, bez „Ukáž cestu“", t.includes("Kľúč otvára viac, než si myslíš. Strážca vie, ktorý zámok.") && !(await evaluate(`[...document.querySelectorAll('button')].some(b => b.textContent.trim() === 'Ukáž cestu')`)));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
