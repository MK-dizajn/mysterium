// Prehliadač: L1 – scéna 9 (odpovede z dát): nové znenie, odpovede v rôznych zápisoch, „Zrkadlová sieň“ neprejde.
const FX = await import("../tools/fixtures.mjs");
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
const btn = t => `[...document.querySelectorAll('button')].find(b => b.textContent.trim() === ${JSON.stringify(t)})`;
const click = async (t, wait = 1200) => { const ok = await evaluate(`(() => { const b = ${btn(t)}; if (!b) return false; b.click(); return true; })()`); await sleep(wait); return ok; };
const bodyText = () => evaluate(`document.body.innerText.replace(/\\s+/g, ' ')`);
const saved = () => evaluate(`JSON.parse(localStorage.getItem('mysterium-progress-v2') || 'null')`);
const base = JSON.parse(readFileSync(savePath, "utf8"));
const ID9 = FX.sceneId(8), F9 = ID9.replace(/-/g, "_") + "_solved"; // id scény 9 a príznak vyriešenia (z dát)
const A9 = FX.answersAt(8), W9 = A9.find(a => !a.includes(" "));
const flags = Object.fromEntries(Object.entries(base.flags).filter(([k]) => !k.startsWith("finale-") && ![F9, `puzzle-solved-${ID9}`, `artifact-${ID9}`].includes(k)));
const patch = { screen: "puzzle", currentSceneIndex: 8, currentActId: "act-3", flags, inventory: base.inventory.filter(i => i.id !== "evidence-peace-seal"), hintsUsed: {} };

async function load() {
  await send("Page.navigate", { url: appUrl }); await sleep(2500);
  await evaluate(`localStorage.clear(); localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(JSON.stringify({ ...base, ...patch }))}); true`);
  await send("Page.reload"); await sleep(3000);
  await click("Pokračovať", 2500);
}
async function answer(text) {
  await evaluate(`(() => { const i = document.querySelector('main input[type="text"], main input:not([type])'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, ${JSON.stringify(text)}); i.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
  await sleep(200);
  await click("Overiť", 300);
}

await send("Page.enable"); await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 1, mobile: true });
if (variant === "reduced") await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });

await load();
const t = await bodyText();
// Od 21. 11. 2026 zadanie bez dátumu (deň a mesiac sú riešením mini hry).
check("scéna 9: nadpis a úloha bez dátumu", t.includes(`9. ${FX.upperFirst(W9)}, ktorý zmenil Európu`) && t.includes(`Aký ${W9} bol podpísaný v Primaciálnom paláci po bitke pri Slavkove?`));
check("pole na odpoveď: „Zapíš, aký … sa v tomto paláci podpísal.“", t.includes(`Zapíš, aký ${W9} sa v tomto paláci podpísal.`));
check("na obrazovke nie je Zrkadlová sieň (okrem nahratého hlasu)", !/zrkadlov/i.test(t));
await shot("1-uloha");
// nápovedy
await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim().startsWith('Prečítať ďalšiu poznámku'))?.click(); true`); await sleep(600); // tlačidlo má v texte aj cenu (−… bodov)
const hintsVisible = await bodyText();
// od 21. 11. 2026 nové znenie nápovedy 1 (kontroluje aj Node O11)
check("nápoveda 1 (bez roku)", hintsVisible.includes("Nájdi na vonkajšej stene paláca pamätnú tabuľu. Spomína Talleyranda a Lichtensteina, ktorí listinu podpísali."), `Nájdi: ${hintsVisible.indexOf("Nájdi")}; ` + hintsVisible.slice(Math.max(0, hintsVisible.indexOf("Nájdi")), Math.max(0, hintsVisible.indexOf("Nájdi")) + 160));
// zlé odpovede
for (const wrong of ["Zrkadlová sieň", "Hall of mirrors"]) {
  await answer(wrong);
  check(`„${wrong}“: chyba, úloha nevyriešená`, (await bodyText()).includes("Táto odpoveď zatiaľ nesedí") && !(await saved()).flags?.[F9]);
}
// správne odpovede v rôznych zápisoch (každá v novej hre)
const goods = [A9[1], A9[2].replace(" ", "  ") + ".", A9[0].replace(" ", "").toUpperCase(), A9[5]];
for (const good of goods) {
  await load();
  await answer(good);
  check(`zápis č. ${goods.indexOf(good) + 1}: „Odpoveď potvrdená“`, (await bodyText()).includes("Odpoveď potvrdená"));
  await sleep(1500);
  check(`zápis č. ${goods.indexOf(good) + 1}: úloha vyriešená, ďalej príbeh miesta`, (await saved()).flags?.[F9] === true && (await saved()).screen === "history", `obrazovka ${(await saved()).screen}, vyriešené ${(await saved()).flags?.[F9]}, príznaky ${Object.keys((await saved()).flags ?? {}).filter(k => /mier|solved-/.test(k)).join(",")}, pečať ${(await saved()).inventory?.some(i => i.id === "evidence-peace-seal")}`);
}
check("bez posúvania do strany", await evaluate(`document.documentElement.scrollWidth <= 360`));
check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 300));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
