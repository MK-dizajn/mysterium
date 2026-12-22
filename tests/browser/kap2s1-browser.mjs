// Prehliadač: kroky 2a, 2b a 2c – základný test priechodu kapitoly II, scény 1 „Svetlá na javisku“.
// Karta „Som pri divadle“ → pátračova poznámka → úloha (poznámka pri lešení, zlá odpoveď, 3 nápovedy;
// kresba priečelia ani medailóny ešte nie sú v stránke) → po správnej odpovedi mini hra (štítky k pásmam:
// nápovedy zadarmo, zlé pásmo, ťuknutie štítok + pásmo, potiahnutie, F5, všetko svieti; na 320 px
// „Preskočiť“ bez pokuty, pre čítačku hneď) → história → rozsvietené priečelie a symbol masky
// → Zápisník symbolov v Inventári → dočasná karta „pripravujeme“ → menu „Rozohraná“. F5 na každom kroku.
// Odpoveď sa berie z fixtures a kontroluje sa, že pred vyriešením nie je na obrazovke.
const FX = await import("../tools/fixtures.mjs");
const [, , appUrl, outDir, label, , variant = "3d"] = process.argv;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const { writeFileSync } = await import("node:fs");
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
const reduced = variant === "reduced";

const SCENE = "divadlo-svetla-na-javisku";
const ANSWERS = FX.chapterTwoAnswers(SCENE);
const DIGIT = ANSWERS.find(a => /^\d+$/.test(a));
const WORD = ANSWERS.find(a => /^\p{L}+$/u.test(a));
check("fixtures: odpoveď scény 1 (číslo aj slovo)", Boolean(DIGIT && WORD));
const WRONG = DIGIT === "1" ? "2" : "1";

const KEY2 = "mysterium-progress-v2:bratislava-chapter-2", UNLOCKS = "mysterium-unlocks-v1", CH2 = "bratislava-chapter-2";
const UNLOCK2 = JSON.stringify({ version: 1, chapters: { [CH2]: { unlockedAt: "2026-12-22T10:00:00Z", via: "code" } } });
const btn = t => `[...document.querySelectorAll('button, a')].filter(b => b.offsetParent).find(b => b.textContent.trim() === ${JSON.stringify(t)})`;
const btnStart = t => `[...document.querySelectorAll('button')].filter(b => b.offsetParent).find(b => b.textContent.trim().startsWith(${JSON.stringify(t)}))`;
const clickExpr = async (expr, wait = 1200) => { const ok = await evaluate(`(() => { const b = ${expr}; if (!b || b.disabled) return false; b.scrollIntoView({ block: 'center' }); b.click(); return true; })()`); await sleep(wait); return ok; };
const click = (t, wait) => clickExpr(btn(t), wait);
const clickSel = (sel, wait) => clickExpr(`document.querySelector(${JSON.stringify(sel)})`, wait);
const labels = () => evaluate(`[...document.querySelectorAll('main button')].filter(b => b.offsetParent).map(b => b.textContent.trim())`);
const bodyText = () => evaluate(`document.body.innerText.replace(/\\s+/g, ' ')`);
const saved = async () => JSON.parse((await evaluate(`localStorage.getItem(${JSON.stringify(KEY2)})`)) ?? "null");
const h1 = () => evaluate(`document.querySelector('h1')?.textContent.trim() ?? null`);
const tileInfo = n => evaluate(`(() => { const t = document.querySelector('[data-chapter-tile="${n}"]'); if (!t) return null; return { text: t.innerText.replace(/\\s+/g, ' '), buttons: [...t.querySelectorAll('button')].map(b => b.textContent.trim()), state: t.dataset.chapterState }; })()`);
const layoutOk = W => evaluate(`document.documentElement.scrollWidth <= ${W} && [...document.querySelectorAll('main button, main a')].filter(b => b.offsetParent && !b.classList.contains('sr-only')).every(b => b.getBoundingClientRect().height >= 44)`);
// odpoveď (číslo ako samostatné číslo, alebo slovo) nikde na obrazovke ani v textoch pre čítačku
const answerHidden = () => evaluate(`(() => { const t = document.body.innerText + ' ' + [...document.querySelectorAll('[aria-label]')].map(e => e.getAttribute('aria-label')).join(' '); const plain = t.normalize('NFD').replace(/\\p{M}/gu, '').toLowerCase(); return !new RegExp('(^|[^0-9])${DIGIT}([^0-9]|$)').test(t.replace(/\\d+ bod(ov|y)?|\\d+ z \\d+/gi, '')) && !new RegExp('(^|[^\\\\p{L}])' + ${JSON.stringify(WORD.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase())} + '([^\\\\p{L}]|$)', 'u').test(plain); })()`);
async function reloadAndContinue() {
  await send("Page.reload"); await sleep(3000);
  return (await labels())[0] === "Pokračovať" && await click("Pokračovať", 1500);
}
async function typeAnswer(text) {
  await evaluate(`(() => { const i = document.querySelector('main input[type="text"], main input:not([type])'); i.focus(); i.select(); return true; })()`);
  await send("Input.insertText", { text }); await sleep(300);
}
// mini hra
const ZONES = ["sudosie", "napis", "medailony", "balkon", "vchody"];
const ZONE_NAMES = ["Najvyššie pásmo", "Druhé pásmo zhora", "Prostredné pásmo", "Druhé pásmo zdola", "Najnižšie pásmo"];
const LABEL_TEXTS = ["Nápis", "Súsošie na streche", "Medailóny s bustami", "Balkón", "Vchody"];
const MG = "kap2-divadlo-svetla";
const game = () => evaluate(`(() => { const g = document.querySelector('[data-scene-minigame]'); if (!g) return null; const art = g.querySelector('[data-stage-art]'); return { labels: [...g.querySelectorAll('[data-stage-label]')].map(b => b.textContent.trim()), targets: [...g.querySelectorAll('[data-stage-target]')].map(b => b.getAttribute('aria-label')), lit: [...(art?.querySelectorAll('[data-stage-zone].lit') ?? [])].map(z => z.dataset.stageZone), solved: g.querySelector('[data-stage-solved]')?.textContent.trim() ?? null, transition: art ? getComputedStyle(art.querySelector('.zone')).transitionDuration : null }; })()`);
const tapLabel = zone => clickSel(`[data-stage-label="${zone}"]`, 300);
const tapZone = zone => clickSel(`[data-stage-target="${ZONES.indexOf(zone)}"]`, 700);
const mgSaved = async () => (await saved())?.minigameState?.[MG];
async function dragLabel(zone, targetZone) {
  const a = await evaluate(`(() => { const e = document.querySelector('[data-stage-label="${zone}"]'); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  const b = await evaluate(`(() => { const r = document.querySelector('[data-stage-target="${ZONES.indexOf(targetZone)}"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  // ťahanie prstom (dotyk), ako na mobile
  await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: a.x, y: a.y }] });
  for (let i = 1; i <= 6; i++) { await send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: a.x + (b.x - a.x) * i / 6, y: a.y + (b.y - a.y) * i / 6 }] }); await sleep(30); }
  const ghost = await evaluate(`[...document.body.children].some(e => e.getAttribute('aria-hidden') === 'true' && e.textContent.trim() === ${JSON.stringify(LABEL_TEXTS[["napis", "sudosie", "medailony", "balkon", "vchody"].indexOf(zone)])})`);
  await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await sleep(700);
  return ghost;
}
async function startAtCard() {
  await send("Page.navigate", { url: appUrl }); await sleep(2500);
  await evaluate(`localStorage.clear(); localStorage.setItem(${JSON.stringify(UNLOCKS)}, ${JSON.stringify(UNLOCK2)}); true`);
  await send("Page.reload"); await sleep(3000);
  await click("Kapitoly");
  await clickExpr(`[...document.querySelector('[data-chapter-tile="II"]').querySelectorAll('button')].find(b => b.textContent.trim() === 'Začať kapitolu')`, 1500);
  await click("Pokračovať", 1000); await click("Prevziať dosku", 1000); await click("Ísť k divadlu", 1000);
}

await send("Page.enable"); await send("Runtime.enable");
if (reduced) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });

// ===== 360: celý priechod so zlou odpoveďou a tromi nápovedami
await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 1, mobile: true });
await startAtCard();
check("karta: „Som pri divadle“ a „Späť do menu“", JSON.stringify(await labels()) === JSON.stringify(["Som pri divadle", "Späť do menu"]), JSON.stringify(await labels()));

// pátračova poznámka
await click("Som pri divadle", 1500);
const s1 = await saved();
check("„Som pri divadle“: uložená scéna 1 (úloha), úvod kapitoly skončil, doska ostáva", s1?.screen === "puzzle" && s1.currentSceneIndex === 0 && s1.flags.prologue_arrived === true && s1.inventory.length === 1);
check("pátračova poznámka: „Pátračova poznámka“, „Svetlá na javisku“, text, „Pokračovať“", await evaluate(`!!document.querySelector('[data-scene-opening]')`) && await h1() === "Svetlá na javisku" && (await evaluate(`document.querySelector('[data-scene-opening] p')?.textContent.trim()`)) === "Pátračova poznámka" && (await bodyText()).includes("Divadlo sa nezačína oponou, ale pohľadom. Predtým než rozsvietiš scénu, nauč sa pomenovať, čo na priečelí vidíš.") && JSON.stringify(await labels()) === JSON.stringify(["Pokračovať"]), JSON.stringify(await labels()));
check("pátračova poznámka: odpoveď nikde, rozloženie", await answerHidden() && await layoutOk(360));
await shot("1-poznamka");
check("F5 na poznámke: znova poznámka", await reloadAndContinue() && await evaluate(`!!document.querySelector('[data-scene-opening]')`));

// pred vyriešením: kresba priečelia (s medailónmi) nie je v obsahu stránky – ani skrytá, ani v popisoch pre čítačku
const artAbsent = () => evaluate(`(() => { const html = document.documentElement.outerHTML; const labelsText = [...document.querySelectorAll('[aria-label], [alt], title, desc')].map(e => (e.getAttribute('aria-label') ?? '') + ' ' + (e.getAttribute('alt') ?? '') + ' ' + e.textContent).join(' '); return !document.querySelector('[data-stage-art], [data-stage-zone], [data-scene-minigame], [data-solved-image]') && !html.includes('data-stage') && !/silueta priečelia|priečelie divadla|Rozsvietené priečelie/i.test(html) && !/silueta|priečelie/i.test(labelsText); })()`);

// úloha
await click("Pokračovať", 1500);
let text = await bodyText();
check("úloha: otázka a poznámka pri lešení, bez zopakovanej poznámky a bez prázdneho citátu", text.includes("Koľko medailónov s bustami zdobí priečelie?") && await evaluate(`document.querySelector('[data-field-note]')?.textContent.trim()`) === "Ak ti niečo zakrýva pohľad, postav sa bližšie k fontáne." && !text.includes("Divadlo sa nezačína oponou") && !/Hlas pátrača/i.test(text));
check("úloha: odpoveď nikde, mini hra a história ešte nie, rozloženie", await answerHidden() && !text.includes("Nové mestské divadlo") && !text.includes("Priraď každý štítok") && await layoutOk(360));
check("pred vyriešením: kresba priečelia ani medailóny nie sú v stránke (ani skryté, ani pre čítačku)", await artAbsent());
await shot("2-uloha");
check("F5 na úlohe: znova úloha (nie poznámka), kresba stále nie", await reloadAndContinue() && (await bodyText()).includes("Koľko medailónov s bustami zdobí priečelie?") && !(await evaluate(`!!document.querySelector('[data-scene-opening]')`)) && await artAbsent());

// zlá odpoveď
await typeAnswer(WRONG); await click("Overiť", 800);
text = await bodyText();
check("zlá odpoveď: „Pozri sa na priečelie ešte raz.“, história ani mini hra nie", text.includes("Pozri sa na priečelie ešte raz.") && !text.includes("Nové mestské divadlo") && (await saved())?.screen === "puzzle" && await artAbsent());

// nápovedy
await clickExpr(btnStart("Prečítať ďalšiu poznámku"), 800);
check("nápoveda 1 (−5)", (await bodyText()).includes("Pozri sa nad balkón, nie dole k vchodom.") && (await saved())?.hintsUsed?.["kap2-divadlo-medailony"] === 1);
await clickExpr(btnStart("Prečítať ďalšiu poznámku"), 800);
check("nápoveda 2 (−5), odpoveď stále nikde, kresba nie", (await bodyText()).includes("Zrátaj aj tie na zaoblených bokoch priečelia.") && await answerHidden() && await artAbsent());
check("tlačidlo 3. nápovedy: „Ukázať odpoveď (−10 bodov)“", await evaluate(`!!${btnStart("Ukázať odpoveď")} && ${btnStart("Ukázať odpoveď")}.textContent.includes('−10 bodov')`));
await clickExpr(btnStart("Ukázať odpoveď"), 800);
text = await bodyText();
check("nápoveda 3 ukáže odpoveď; mini hra a história až po napísaní odpovede", new RegExp(`Poznámka 3:[^]*(^|[^0-9])${DIGIT}([^0-9]|$)`).test(text) && !text.includes("Nové mestské divadlo") && (await saved())?.screen === "puzzle" && await artAbsent());
check("F5 po nápovedách: tri nápovedy ostali", await reloadAndContinue() && (await bodyText()).includes("Poznámka 3:") && (await saved())?.hintsUsed?.["kap2-divadlo-medailony"] === 3);

// správna odpoveď slovom (veľkými písmenami) → mini hra
await typeAnswer(WORD.toUpperCase()); await click("Overiť", 1800);
const s2 = await saved();
let g = await game();
text = await bodyText();
check("správna odpoveď slovom: 80 bodov, najprv mini hra (História ešte nie)", s2?.screen === "history" && s2.score === 80 && s2.artifacts.length === 0 && !!g && !text.includes("Nové mestské divadlo") && !s2.flags.kap2_divadlo_svetla_hotove);
check("mini hra: nadpis, úvod, 5 štítkov v poradí, 5 pásiem s menami bez čísel, všetko tmavé", g && await h1() === "Svetlá na javisku" && text.includes("Priraď každý štítok k časti priečelia. Potiahni ho, alebo ťukni na štítok a potom na pásmo.") && JSON.stringify(g.labels) === JSON.stringify(LABEL_TEXTS) && JSON.stringify(g.targets) === JSON.stringify(ZONE_NAMES) && g.lit.length === 0, JSON.stringify(g));
check("mini hra: medailóny s bustami v kresbe (toľko, koľko je odpoveď)", await evaluate(`document.querySelectorAll('[data-scene-minigame] [data-stage-zone="medailony"] > g').length`) === Number(DIGIT));
check("mini hra: „Nápoveda“ áno, „Preskočiť“ ešte nie, pre čítačku „Preskočiť bez pokuty“", await evaluate(`!!${btn("Nápoveda")} && !${btn("Preskočiť")}`) && await evaluate(`document.querySelector('[data-free-skip]')?.textContent.trim() === 'Preskočiť bez pokuty (pre čítačku obrazovky)'`));
check("mini hra: kresba pre čítačku, rozloženie", await evaluate(`document.querySelector('[data-scene-minigame] [data-stage-art]').getAttribute('aria-label')`) === "Tmavá silueta priečelia divadla, pásma zhora nadol." && await layoutOk(360));
await shot("3-minihra");
check("F5 na mini hre: znova mini hra (nie História)", await reloadAndContinue() && !!(await game()) && !(await bodyText()).includes("Nové mestské divadlo"));

// nápovedy mini hry (zadarmo)
for (let i = 0; i < 3; i++) await click("Nápoveda", 500);
text = await bodyText();
check("mini hra: 3 nápovedy podľa zadania, zadarmo", text.includes("Nápoveda 1: Začni tým, čo poznáš z pohľadu zdola: vchody sú úplne dole.") && text.includes("Nápoveda 2: Súsošie stojí na samom vrchu budovy, balkón je tesne nad vchodmi.") && text.includes("Nápoveda 3: Zhora nadol: súsošie, nápis, medailóny, balkón, vchody.") && (await saved())?.score === 80 && (await mgSaved())?.hintsRead === 3);
check("mini hra: po troch nápovedách „Preskočiť“ bez pokuty, „Nápoveda“ zmizne", await evaluate(`!!${btn("Preskočiť")} && !${btn("Nápoveda")}`) && !text.includes("−10 bodov"));

// zlé pásmo
await tapLabel("balkon"); await tapZone("sudosie");
g = await game();
check("zlé pásmo: „Sem to nepatrí. Skús iné pásmo.“, nič nesvieti, štítok ostal", (await bodyText()).includes("Sem to nepatrí. Skús iné pásmo.") && g.lit.length === 0 && g.labels.includes("Balkón"));
// ťuknutie na pásmo bez štítka
await tapZone("vchody");
check("pásmo bez vybraného štítka: „Najprv ťukni na štítok.“, nič nesvieti", (await bodyText()).includes("Najprv ťukni na štítok.") && (await game()).lit.length === 0);

// ťuknutie: štítok, potom pásmo
await tapLabel("vchody");
check("vybraný štítok: aria-pressed", await evaluate(`document.querySelector('[data-stage-label="vchody"]').getAttribute('aria-pressed') === 'true'`));
await tapZone("vchody");
g = await game();
check("ťuknutie štítok + pásmo: najnižšie pásmo svieti, štítok zmizol, oznámenie pre čítačku", JSON.stringify(g.lit) === JSON.stringify(["vchody"]) && !g.labels.includes("Vchody") && (await bodyText()).includes("Najnižšie pásmo svieti: Vchody.") && g.targets[4] === "Najnižšie pásmo, svieti: Vchody");
check(reduced ? "vypnuté animácie: pásmo sa rozsvieti bez prechodu" : "pásmo sa rozsvieti s prechodom 0,6 s", reduced ? parseFloat(g.transition ?? "1") <= 0.01 : g.transition === "0.6s", g.transition);

// potiahnutie
const ghost = await dragLabel("sudosie", "sudosie");
g = await game();
check("potiahnutie štítka na pásmo: počas ťahania štítok ide s prstom, najvyššie pásmo svieti", ghost && JSON.stringify(g.lit) === JSON.stringify(["sudosie", "vchody"]) && !g.labels.includes("Súsošie na streche"), JSON.stringify({ ghost, lit: g.lit }));
check("uložené: pásma a nápovedy", JSON.stringify((await mgSaved())?.values) === JSON.stringify([0, 4]) && (await mgSaved())?.hintsRead === 3);
check("F5 uprostred hry: rozsvietené pásma a nápovedy ostali", await reloadAndContinue() && JSON.stringify((await game())?.lit) === JSON.stringify(["sudosie", "vchody"]) && (await bodyText()).includes("Nápoveda 3:"));
await shot("4-minihra-rozohrana");

// dokončenie
for (const z of ["napis", "medailony", "balkon"]) { await tapLabel(z); await tapZone(z); }
g = await game();
check("všetko svieti: „Priečelie svieti. Každá jeho časť má svoje miesto.“, „Pokračovať“, bez nápovedy a preskočenia", g.lit.length === 5 && g.solved === "Priečelie svieti. Každá jeho časť má svoje miesto." && g.labels.length === 0 && JSON.stringify(await labels()) === JSON.stringify(["Pokračovať"]), JSON.stringify({ g, labels: await labels() }));
check("všetko svieti: História ešte nie, rozloženie", !(await bodyText()).includes("Nové mestské divadlo") && await layoutOk(360));
await shot("5-minihra-svieti");
check("F5 po rozsvietení: znova rozsvietené priečelie s „Pokračovať“", await reloadAndContinue() && (await game())?.lit.length === 5);

// História miesta
await click("Pokračovať", 1500);
const sH = await saved();
text = await bodyText();
check("po mini hre: História miesta, príznak hotovo, body bez zmeny (80)", sH?.screen === "history" && sH.flags.kap2_divadlo_svetla_hotove === true && sH.score === 80 && !(await game()) && text.includes("Nové mestské divadlo v Prešporku otvorili 22. septembra 1886.") && text.includes(` ${WORD} búst`));
const lit = await evaluate(`(() => { const a = document.querySelector('[data-solved-image] [data-stage-art]'); if (!a) return null; const z = [...a.querySelectorAll('[data-stage-zone]')]; return { zones: z.map(g => g.dataset.stageZone), lit: z.every(g => g.classList.contains('lit')), label: a.getAttribute('aria-label'), text: a.querySelectorAll('text').length, transition: getComputedStyle(a.querySelector('.zone')).transitionDuration }; })()`);
check("pokojný obrázok: rozsvietené priečelie (5 pásiem), popis pre čítačku, bez textu a čísel", lit?.zones.length === 5 && lit.lit && lit.label === "Rozsvietené priečelie divadla" && lit.text === 0, JSON.stringify(lit));
check(reduced ? "vypnuté animácie: rozsvietenie bez prechodu" : "rozsvietenie s prechodom 0,6 s", reduced ? parseFloat(lit?.transition ?? "1") <= 0.01 : lit?.transition === "0.6s", lit?.transition);
check("symbol: „Do Zápisníka symbolov pribudol symbol: divadelná maska“ s kresbou masky", await evaluate(`(() => { const s = document.querySelector('[data-symbol-reward="divadelna-maska"]'); return !!s && s.textContent.trim() === 'Do Zápisníka symbolov pribudol symbol: divadelná maska' && !!s.querySelector('[data-symbol-art="theatreMask"]'); })()`));
check("história: bez karty artefaktu a bez „Ďalšej stopy“, rozloženie", !text.includes("Získaný artefakt") && !text.includes("Ďalšia stopa") && await layoutOk(360));
await shot("6-historia");
check("F5 na histórii: znova história (nie mini hra), body sa nepripočítali znova", await reloadAndContinue() && (await saved())?.screen === "history" && (await saved())?.score === 80 && !(await game()));

// Inventár: Zápisník symbolov (iba nájdené), bez Zápisníka kódov
await clickSel('[aria-label^="Inventár"]', 1200);
const notebook = await evaluate(`(() => { const n = document.querySelector('[data-symbol-notebook]'); return { symbols: [...(n?.querySelectorAll('[data-symbol]') ?? [])].map(e => e.dataset.symbol), title: n?.textContent.includes('Zápisník symbolov'), codes: document.body.innerText.includes('Zápisník kódov') }; })()`);
check("Inventár: Zápisník symbolov s maskou (iba nájdený), bez Zápisníka kódov", JSON.stringify(notebook.symbols) === JSON.stringify(["divadelna-maska"]) && notebook.title && !notebook.codes, JSON.stringify(notebook));
await shot("7-inventar");
await click("Späť k pátraniu", 1200);
check("späť z Inventára na históriu", (await saved())?.screen === "history" && (await bodyText()).includes("Nové mestské divadlo"));

// dočasná karta
await click("Pokračovať", 1500);
check("„Pokračovať“: dočasná karta „Ďalšia zastávka: Ganymedova fontána – pripravujeme“ a „Späť do menu“", await evaluate(`!!document.querySelector('[data-chapter-upcoming]')`) && await h1() === "Ďalšia zastávka: Ganymedova fontána – pripravujeme" && JSON.stringify(await labels()) === JSON.stringify(["Späť do menu"]) && await layoutOk(360));
await shot("8-pripravujeme");
check("F5 na dočasnej karte: znova karta", await reloadAndContinue() && await evaluate(`!!document.querySelector('[data-chapter-upcoming]')`));
await click("Späť do menu", 1200);
const t2 = await tileInfo("II");
check("menu: kapitola II „Rozohraná“ (nie „Dokončená“), 80 bodov", t2?.state === "inProgress" && t2.text.includes("Rozohraná") && t2.text.includes("80 bodov") && !t2.text.includes("Dokončená"), JSON.stringify(t2));
check("menu „Pokračovať“: znova dočasná karta", await clickExpr(`[...document.querySelector('[data-chapter-tile="II"]').querySelectorAll('button')].find(b => b.textContent.trim() === 'Pokračovať')`, 1500) && await evaluate(`!!document.querySelector('[data-chapter-upcoming]')`));

// ===== 320: rýchly priechod, odpoveď číslom bez nápovedí, mini hra preskočená tlačidlom (bez pokuty, 100 bodov)
await send("Emulation.setDeviceMetricsOverride", { width: 320, height: 568, deviceScaleFactor: 1, mobile: true });
await startAtCard();
check("320: karta – rozloženie", await layoutOk(320));
await click("Som pri divadle", 1500);
check("320: poznámka – rozloženie", await layoutOk(320));
await click("Pokračovať", 1500);
check("320: úloha – rozloženie, kresba nie je v stránke", await layoutOk(320) && await artAbsent());
await typeAnswer(DIGIT); await click("Overiť", 1800);
check("320: správna odpoveď číslom bez nápovedí – 100 bodov, mini hra", (await saved())?.score === 100 && !!(await game()));
check("320: mini hra – rozloženie (štítky a pásma aspoň 44 px)", await layoutOk(320));
await shot("320-minihra");
for (let i = 0; i < 3; i++) await click("Nápoveda", 500);
await click("Preskočiť", 600);
check("320: potvrdenie preskočenia „Pokračuješ rovno k histórii miesta.“, bez pokuty", (await bodyText()).includes("Preskočiť túto hru?") && (await bodyText()).includes("Pokračuješ rovno k histórii miesta.") && !(await bodyText()).includes("strhne") && await layoutOk(320));
await click("Áno, preskočiť", 1500);
const sSkip = await saved();
check("320: po preskočení História miesta, 100 bodov (bez pokuty)", (await bodyText()).includes("Nové mestské divadlo") && sSkip?.flags?.kap2_divadlo_svetla_hotove === true && sSkip.score === 100 && await layoutOk(320));
await click("Pokračovať", 1500);
check("320: dočasná karta – rozloženie", await evaluate(`!!document.querySelector('[data-chapter-upcoming]')`) && await layoutOk(320));

// ===== 360: preskočenie pre čítačku (hneď, bez pokuty) – 100 bodov
await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 1, mobile: true });
await startAtCard();
await click("Som pri divadle", 1500);
await click("Pokračovať", 1500);
await typeAnswer(DIGIT); await click("Overiť", 1800);
await clickSel("[data-free-skip]", 1500);
const sFree = await saved();
check("čítačka: „Preskočiť bez pokuty“ hneď otvorí Históriu miesta, 100 bodov", (await bodyText()).includes("Nové mestské divadlo") && sFree?.flags?.kap2_divadlo_svetla_hotove === true && sFree.score === 100);

check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 300));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
