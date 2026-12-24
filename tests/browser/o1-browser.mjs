// Prehliadač: úprava 1 – scéna 10 (odpoveď z dát): „Ukázať odpoveď“ a 3. nápoveda; finále: nápoveda s miestom po 2 zlých pokusoch.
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
const btn = t => `[...document.querySelectorAll('button')].filter(b => b.textContent.trim() === ${JSON.stringify(t)}).pop()`;
const click = async (t, wait = 800) => { const ok = await evaluate(`(() => { const b = ${btn(t)}; if (!b) return false; b.scrollIntoView({ block: 'center' }); b.click(); return true; })()`); await sleep(wait); return ok; };
const has = t => evaluate(`!!${btn(t)}`);
const bodyText = () => evaluate(`document.body.innerText.replace(/\\s+/g, ' ')`);
const saved = () => evaluate(`JSON.parse(localStorage.getItem('mysterium-progress-v2') || 'null')`);
const setInput = (sel, v) => evaluate(`(() => { const i = document.querySelector(${JSON.stringify(sel)}); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, ${JSON.stringify(v)}); i.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);

const base = JSON.parse(readFileSync(savePath, "utf8"));
async function load(patch) {
  await send("Page.navigate", { url: appUrl }); await sleep(2500);
  // nová návšteva (aj pamäť karty sa zmaže, od 24. 12. 2026) → úvod „Pokračovať v kapitole I“
  await evaluate(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(JSON.stringify({ ...base, ...patch }))}); true`);
  await send("Page.reload"); await sleep(3000);
  await click("Pokračovať v kapitole I", 2500);
}

await send("Page.enable"); await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 1, mobile: true });
if (variant === "reduced") await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });

// ===== scéna 10
const SAID10 = `Správna odpoveď je ${FX.upperFirst(FX.answersAt(9)[1])}.`;
const S10 = ["zlaty_presporsky_kluc_solved", "chapter_one_completed", "puzzle-solved-zlaty-presporsky-kluc"];
const flags10 = Object.fromEntries(Object.entries(base.flags).filter(([k]) => !k.startsWith("finale-") && !S10.includes(k)));
await load({ screen: "puzzle", currentSceneIndex: 9, currentActId: "act-3", flags: flags10, hintsUsed: {} });
check("scéna 10: úloha", (await bodyText()).includes("Zlatý prešporský kľúč"));
const voiceBefore = await evaluate(`document.querySelectorAll('main audio, main [data-voice-button], main button[aria-label*="hlas" i], main button[aria-label*="Prehrať" i]').length`);
// Od 21. 11. 2026 tlačidlá s cenou (5, 5, 10 bodov).
const NEXT = "Prečítať ďalšiu poznámku (−5 bodov)", ANSWER = "Ukázať odpoveď (−10 bodov)";
check("pred nápovedou: „Prečítať ďalšiu poznámku (−5 bodov)“", await has(NEXT) && !(await has(ANSWER)));
check("pod tlačidlom: „Poznámka stojí 5 bodov, odpoveď 10 bodov.“", (await bodyText()).includes("Poznámka stojí 5 bodov, odpoveď 10 bodov."));
await click(NEXT);
check("po 1. poznámke ešte „Prečítať ďalšiu poznámku (−5 bodov)“", await has(NEXT));
await click(NEXT);
check("pred poslednou poznámkou tlačidlo „Ukázať odpoveď (−10 bodov)“", await has(ANSWER) && !(await has(NEXT)));
check("odpoveď ešte nie je vidieť", !(await bodyText()).includes(SAID10));
await shot("1-ukazat-odpoved");
await click(ANSWER);
const t3 = await bodyText();
check("3. poznámka: „Správna odpoveď je …“ (z dát)", t3.includes(`Poznámka 3: ${SAID10}`));
check("potom „Všetky poznámky prečítané“ (vypnuté)", await evaluate(`${btn("Všetky poznámky prečítané")}?.disabled === true`));
const voiceAfter = await evaluate(`document.querySelectorAll('main audio, main [data-voice-button], main button[aria-label*="hlas" i], main button[aria-label*="Prehrať" i]').length`);
check("pri novej poznámke nepribudlo tlačidlo hlasu", voiceAfter === voiceBefore, `${voiceBefore} → ${voiceAfter}`);
check("poznámka bez tlačidla hlasu vo vnútri", await evaluate(`(() => { const p = [...document.querySelectorAll('p')].find(p => p.textContent.includes(${JSON.stringify(SAID10)})); return !!p && !p.querySelector('button, audio'); })()`));
check("uložené: 3 prečítané poznámky", (await saved()).hintsUsed?.["puzzle-zlaty-presporsky-kluc"] === 3, JSON.stringify((await saved()).hintsUsed));
await evaluate(`window.scrollTo(0, document.body.scrollHeight); true`); await shot("2-odpoved");
await setInput('main input', FX.upperFirst(FX.answersAt(9)[1])); await sleep(200);
const scoreBefore = (await saved()).score;
await click("Overiť", 1500);
check("odpoveď z nápovedy hra prijme", (await saved()).flags?.["zlaty_presporsky_kluc_solved"] === true);
// úloha po 3 nápovedách: 100 − 5 − 5 − 10 = 80 bodov (k tomu môže pribudnúť odmena za úlohu kapitoly)
const gained = (await saved()).score - scoreBefore;
check("úloha po 3 nápovedách dá 80 bodov", gained === 80 || gained === 90, `${scoreBefore} → ${(await saved()).score}`);

// ===== finále: zadanie miesta
const fin = { ...base.flags, "finale-chest-opened": true, "finale-key-inserted": true, "finale-photo-assembled": true, "finale-photo-seen": true };
const chestFragment = { id: "torn-photo-fragment-chest", title: "Štvrtý útržok fotografie", icon: "🖼️", description: "Posledný útržok.", actId: "act-3" };
await load({ screen: "finalePlace", flags: fin, inventory: [...base.inventory.filter(i => i.id !== chestFragment.id), chestFragment] });
check("finále: zadanie miesta", (await bodyText()).includes("Kde pokračuje pátranie?"));
// overenie v hre: zadná strana fotografie
await click("Pozrieť fotografiu", 700);
await evaluate(`[...document.querySelectorAll('[role=dialog] button')].find(b => b.textContent.trim() === 'Otočiť')?.click(); true`); await sleep(variant === "reduced" ? 200 : 1000);
const back = await bodyText();
check("v hre na zadnej strane fotografie stojí „Miesto: (názov z dát)“", back.includes(`Miesto: ${FX.finaleAnswer(0)}`));
await shot("3-zadna-strana");
await click("Zavrieť", 500);
const HINT = `Na zadnej strane fotografie je napísané miesto: ${FX.finaleAnswer(0)}.`;
await setInput("#finale-place-answer", "Bratislavský hrad"); await sleep(100);
await click("Overiť odpoveď", 400);
check("1. zlý pokus: iba bežná hláška", (await bodyText()).includes("Toto nie je to miesto.") && !(await bodyText()).includes(HINT));
await setInput("#finale-place-answer", "Dóm"); await sleep(100);
await click("Overiť odpoveď", 400);
check("2. zlý pokus: hláška + miesto zo zadnej strany", (await bodyText()).includes("Toto nie je to miesto.") && (await bodyText()).includes(HINT));
check("nápoveda je v oblasti pre čítačku", await evaluate(`[...document.querySelectorAll('[aria-live]')].some(r => r.textContent.includes(${JSON.stringify(HINT)}))`));
check("zlé pokusy nestoja body (1010)", (await saved()).score === 1010, String((await saved()).score));
check("bez posúvania do strany", await evaluate(`document.documentElement.scrollWidth <= 360`));
await evaluate(`window.scrollTo(0, 0); true`); await shot("4-napoveda-miesto");
await setInput("#finale-place-answer", FX.finaleAnswer(0)); await sleep(100);
await click("Overiť odpoveď", 800);
check("miesto z nápovedy hra prijme: karta „Ďalšie miesto“", (await bodyText()).includes("Hviezdoslavovo námestie 1, Bratislava") && (await saved()).score === 1010);

check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 300));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
