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
  // nová návšteva (aj pamäť karty sa zmaže, od 24. 12. 2026) → úvod „Pokračovať v kapitole I“
  await evaluate(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(JSON.stringify({ ...base, ...patch }))}); true`);
  await send("Page.reload"); await sleep(3000);
  await click("Pokračovať v kapitole I", 2500);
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
// posledná verzia z 21. 11. 2026 (obnovená 21. 12.): tlačidlá s cenou, tri nápovedy, bez dňa a mesiaca
await click("Prečítať ďalšiu poznámku (−5 bodov)", 600);
const hintsVisible = await bodyText();
check("nápoveda 1 (tabuľa, Talleyrand a Lichtenstein)", hintsVisible.includes("Nájdi na vonkajšej stene paláca pamätnú tabuľu. Spomína Talleyranda a Lichtensteina, ktorí listinu podpísali."), `Nájdi: ${hintsVisible.indexOf("Nájdi")}; ` + hintsVisible.slice(Math.max(0, hintsVisible.indexOf("Nájdi")), Math.max(0, hintsVisible.indexOf("Nájdi")) + 160));
await click("Prečítať ďalšiu poznámku (−5 bodov)", 600);
check("tretie tlačidlo: „Ukázať odpoveď (−10 bodov)“", await click("Ukázať odpoveď (−10 bodov)", 600));
const allHints = await bodyText();
const H9 = FX.hintsAt(8);
check("tri nápovedy, tretia = odpoveď z dát („Správna odpoveď je …“)", H9.length === 3 && H9[2] === `Správna odpoveď je ${FX.upperFirst(A9[0])}.` && allHints.includes(`Poznámka 3: ${H9[2]}`));
// deň a mesiac sú riešením mini hry (z dát, nie vypísané v teste)
const [DAY9, MONTH9] = Object.values(FX.fixtures.dateDials)[0] ?? [];
const MONTH_NAMES = ["januá", "februá", "marec", "apríl", "máj", "jún", "júl", "august", "septem", "októb", "novem", "decem"];
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
const monthName = MONTH_NAMES[ROMAN.indexOf(MONTH9)];
check("na obrazovke úlohy nie je deň ani mesiac (deň s bodkou, rímsky mesiac, názov mesiaca)", !!DAY9 && !!monthName && !new RegExp(`\\b${DAY9}\\.|\\b${MONTH9}\\b|${monthName}`, "i").test(allHints));
// Slavkov: špeciálna hláška z dát (posledná verzia z 19. 11. 2026)
const NEAR9 = FX.nearMissesAt(8);
check("scéna 9 má jednu špeciálnu hlášku pre takmer správnu odpoveď", NEAR9.length === 1 && NEAR9[0].message.startsWith("Slavkov bol bitka pred "));
const nearAns = NEAR9[0].answers[0];
for (const near of [nearAns, nearAns.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(" ", "  ") + "."]) {
  await answer(near);
  const tt = await bodyText();
  check(`takmer správna odpoveď č. ${near === nearAns ? 1 : 2}: špeciálna hláška, úloha nevyriešená`, tt.includes(NEAR9[0].message) && !tt.includes("Táto odpoveď zatiaľ nesedí") && !(await saved()).flags?.[F9]);
}
await shot("2-slavkov");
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
  check(`zápis č. ${goods.indexOf(good) + 1}: úloha vyriešená, ďalej príbeh miesta`, (await saved()).flags?.[F9] === true && (await saved()).screen === "history", `obrazovka ${(await saved()).screen}, vyriešené ${(await saved()).flags?.[F9]}, príznaky ${Object.keys((await saved()).flags ?? {}).filter(k => k.includes(W9) || k.includes("solved-")).join(",")}, pečať ${(await saved()).inventory?.some(i => i.id === "evidence-peace-seal")}`);
}
// L1b (posledná verzia z 19. 11. 2026): príbeh miesta s údajom z tabule (obrazovka po vyriešení)
check("príbeh miesta: Talleyrand a Lichtenstein", (await evaluate(`document.body.textContent.replace(/\\s+/g, " ")`)).includes("mierovú listinu podpísali za francúzskeho cisára Talleyrand a za rakúskeho cisára Lichtenstein"));
await shot("3-pribeh");
check("bez posúvania do strany", await evaluate(`document.documentElement.scrollWidth <= 360`));
check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 300));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
