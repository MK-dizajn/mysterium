// Prehliadač: krok 1c – základný test priechodu kapitoly II (zatiaľ iba úvod).
// Menu (zamknutá ako kapitola I), odomknutie skúšobným kódom TEST-KAP2 (zástupný odtlačok kódu
// kapitoly II sa v skriptoch hry vymení), úvod, Strážca, hláška, Tieňová doska I v Inventári
// (Prezrieť: zväčšenie a posúvanie, bez otáčania), karta miesta, „Späť do menu“ = „Rozohraná“,
// F5 na každom kroku, „Začať odznova“, kapitola I sa nezmení. Názov a adresa miesta sú z dát.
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

// údaje kapitoly II z dát (názov a adresu miesta test nepíše)
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
const data2 = readFileSync(ROOT + "data/chapter-two.ts", "utf8");
const place = data2.match(/place: \{[\s\S]*?name: "([^"]+)",\s*address: "([^"]+)",\s*mapsQuery: "([^"]+)"/);
const [, PLACE_NAME, PLACE_ADDRESS, MAPS_QUERY] = place ?? [];
const codes = readFileSync(ROOT + "data/unlock-codes.ts", "utf8");
const REAL_K2 = codes.match(/id: "kapitola-2",[\s\S]*?codeHash:\s*"([0-9a-f]{64})"/)?.[1];
const TEST_K2 = createHash("sha256").update("mysterium-unlock:TESTKAP2").digest("hex");
check("dáta: miesto a zástupný odtlačok kapitoly II sa našli", Boolean(PLACE_NAME && PLACE_ADDRESS && MAPS_QUERY && REAL_K2));

listeners.push(async m => {
  if (m.method !== "Fetch.requestPaused") return;
  const p = m.params;
  try {
    const r = await send("Fetch.getResponseBody", { requestId: p.requestId });
    const body = r.result?.base64Encoded ? Buffer.from(r.result.body, "base64").toString("utf8") : r.result?.body ?? "";
    if (REAL_K2 && body.includes(REAL_K2)) {
      await send("Fetch.fulfillRequest", { requestId: p.requestId, responseCode: p.responseStatusCode ?? 200, responseHeaders: (p.responseHeaders ?? []).filter(h => !/content-length|content-encoding/i.test(h.name)), body: Buffer.from(body.split(REAL_K2).join(TEST_K2), "utf8").toString("base64") });
      return;
    }
  } catch {}
  await send("Fetch.continueRequest", { requestId: p.requestId });
});

const KEY = "mysterium-progress-v2", KEY2 = `${KEY}:bratislava-chapter-2`, ACTIVE = "mysterium-active-chapter-v1", UNLOCKS = "mysterium-unlocks-v1";
const CH1 = "bratislava-chapter-1", CH2 = "bratislava-chapter-2";
const btn = t => `[...document.querySelectorAll('button, a')].find(b => b.textContent.trim() === ${JSON.stringify(t)})`;
const click = async (t, wait = 1200) => { const ok = await evaluate(`(() => { const b = ${btn(t)}; if (!b) return false; b.scrollIntoView({ block: 'center' }); b.click(); return true; })()`); await sleep(wait); return ok; };
const has = t => evaluate(`!!${btn(t)}`);
const clickSel = async (sel, wait = 1000) => { const ok = await evaluate(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return false; b.click(); return true; })()`); await sleep(wait); return ok; };
const labels = () => evaluate(`[...document.querySelectorAll('main button')].map(b => b.textContent.trim())`);
const bodyText = () => evaluate(`document.body.innerText.replace(/\\s+/g, ' ')`);
const get = k => evaluate(`localStorage.getItem(${JSON.stringify(k)})`);
const saved2 = async () => JSON.parse((await get(KEY2)) ?? "null");
const step = () => evaluate(`document.querySelector('[data-prologue-step]')?.dataset.prologueStep ?? null`);
const h1 = () => evaluate(`document.querySelector('h1')?.textContent.trim() ?? null`);
const tileInfo = n => evaluate(`(() => { const t = document.querySelector('[data-chapter-tile="${n}"]'); if (!t) return null; return { text: t.innerText.replace(/\\s+/g, ' '), buttons: [...t.querySelectorAll('button')].map(b => b.textContent.trim()), state: t.dataset.chapterState }; })()`);
const layoutOk = W => evaluate(`document.documentElement.scrollWidth <= ${W} && [...document.querySelectorAll('main button, main a')].filter(b => b.offsetParent).every(b => b.getBoundingClientRect().height >= 44)`);
async function fresh(storage = {}) {
  await send("Page.navigate", { url: appUrl }); await sleep(2500);
  // nová návšteva: aj pamäť karty (sessionStorage) sa zmaže → úvod
  await evaluate(`localStorage.clear(); sessionStorage.clear(); ${Object.entries(storage).map(([k, v]) => `localStorage.setItem(${JSON.stringify(k)}, ${JSON.stringify(v)});`).join(" ")} true`);
  await send("Page.reload"); await sleep(3000);
}
// Od 24. 12. 2026: F5 počas hry vráti rovno do hry (bez úvodu a bez „Pokračovať“).
const onLanding = async () => (await labels()).includes("Mám kód");
async function reloadF5() {
  await send("Page.reload"); await sleep(3000);
  return !(await onLanding()) && !(await evaluate(`!!document.querySelector('[data-chapter-tile]')`));
}
const CONTINUE2 = "Pokračovať v kapitole II";
async function typeCode(code) {
  await evaluate(`(() => { const i = document.querySelector('input[data-unlock-code]'); i.focus(); return true; })()`);
  await send("Input.insertText", { text: code }); await sleep(300);
}

await send("Page.enable"); await send("Runtime.enable");
await send("Fetch.enable", { patterns: [{ urlPattern: "*.js*", resourceType: "Script", requestStage: "Response" }] });
if (variant === "reduced") await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });

for (const [W, H] of [[360, 740], [320, 568]]) {
  const S = `${W}`;
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: true });

  // ===== menu: kapitola II zamknutá ako kapitola I
  await fresh();
  await click("Kapitoly");
  const t2 = await tileInfo("II");
  check(`${S}: menu – kapitola II uzamknutá, nadpis a „Tiene starého Prešporka“, „Zadať kód“`, t2?.state === "locked" && t2.text.includes("Stratený denník starého pátrača") && t2.text.includes("Tiene starého Prešporka") && JSON.stringify(t2.buttons) === JSON.stringify(["Zadať kód"]), JSON.stringify(t2));
  if (W === 360) await shot("1-menu");

  // ===== odomknutie skúšobným kódom
  await evaluate(`[...document.querySelector('[data-chapter-tile="II"]').querySelectorAll('button')].find(b => b.textContent.trim() === 'Zadať kód').click()`); await sleep(1000);
  check(`${S}: obrazovka kódu kapitoly II`, (await bodyText()).includes("Kapitola II") && await evaluate(`!!document.querySelector('input[data-unlock-code]')`));
  await typeCode("TEST-ZLY2"); await click("Odomknúť", 800);
  check(`${S}: zlý kód kapitolu neodomkne`, (await bodyText()).includes("Tento kód nepoznáme") && !(await get(KEY2)));
  await evaluate(`(() => { const i = document.querySelector('input[data-unlock-code]'); i.select(); return true; })()`);
  await typeCode("TEST-KAP2"); await click("Odomknúť", 2000);
  const u = JSON.parse((await get(UNLOCKS)) ?? "null");
  check(`${S}: skúšobný kód odomkne iba kapitolu II`, u?.chapters?.[CH2]?.via === "code" && !u.chapters[CH1], JSON.stringify(u));

  // ===== krok 1: úvod
  check(`${S}: úvod – „Kapitola II“, nadpis „Tiene starého Prešporka“, „Pokračovať“`, await step() === "intro" && await h1() === "Tiene starého Prešporka" && await evaluate(`document.querySelector('[data-prologue-step="intro"] p')?.textContent.trim()`) === "Kapitola II" && JSON.stringify(await labels()) === JSON.stringify(["Pokračovať"]), JSON.stringify(await labels()));
  const s0 = await saved2();
  check(`${S}: uložené pod kľúčom kapitoly II, ukazovateľ na II, kapitola I bez uloženia`, s0?.currentChapterIndex === 1 && s0.screen === "intro" && JSON.parse((await get(ACTIVE)) ?? "null")?.chapterId === CH2 && (await get(KEY)) === null);
  check(`${S}: úvod – rozloženie (bez posúvania do strany, tlačidlá 44 px)`, await layoutOk(W));
  if (W === 360) await shot("2-uvod");
  check(`${S}: F5 na úvode kapitoly – rovno znova úvod kapitoly`, await reloadF5() && await step() === "intro");

  // ===== krok 2: Strážca
  await click("Pokračovať", 1200);
  const text = await bodyText();
  check(`${S}: Strážca – „Strážca sa vracia“, schválený text, „Prevziať dosku“`, await step() === "guardian" && await h1() === "Strážca sa vracia" && text.includes("Pátrač nenechal len kľúč. Nechal aj tieňové dosky.") && text.includes("keď sa naučíš čítať jeho tiene.") && await has("Prevziať dosku"));
  check(`${S}: Strážca – lišta s Inventárom (prázdny), bez videa`, await evaluate(`!!document.querySelector('[aria-label^="Inventár"]') && !document.querySelector('video')`));
  check(`${S}: Strážca – rozloženie`, await layoutOk(W));
  if (W === 360) await shot("3-strazca");
  check(`${S}: F5 na Strážcovi – znova Strážca, Inventár prázdny`, await reloadF5() && await step() === "guardian" && (await saved2())?.inventory.length === 0);

  // ===== krok 3: hláška a doska v Inventári
  await click("Prevziať dosku", 1200);
  check(`${S}: hláška „Pribudlo do Inventára: Tieňová doska I“, obrázok dosky, „Ísť k divadlu“`, await step() === "received" && await evaluate(`document.querySelector('[role="status"]')?.textContent.trim()`) === "Pribudlo do Inventára: Tieňová doska I" && await evaluate(`!!document.querySelector('[data-prologue-step] [data-shadow-plate="I"]')`) && await has("Ísť k divadlu"));
  const s3 = await saved2();
  check(`${S}: doska v uložení, 0 bodov, 0 artefaktov`, s3?.inventory.length === 1 && s3.inventory[0].title === "Tieňová doska I" && s3.score === 0 && s3.artifacts.length === 0);
  check(`${S}: lišta – Inventár 1 predmet, Artefakty 0 z 0`, await evaluate(`(() => { const a = [...document.querySelectorAll('[aria-label]')].map(e => e.getAttribute('aria-label')); return a.some(l => /^Inventár – 1/.test(l)) && a.some(l => l === 'Artefakty – 0 z 0 objavených'); })()`));
  if (W === 360) await shot("4-hlaska");
  check(`${S}: F5 na hláške – znova hláška, doska iba raz`, await reloadF5() && await step() === "received" && (await saved2())?.inventory.length === 1);

  // Inventár: riadok, popis, Prezrieť (zväčšenie a posúvanie, bez otáčania)
  await clickSel('[aria-label^="Inventár"]', 1200);
  check(`${S}: Inventár – „Tieňová doska I“ s náhľadom a „Prezrieť“`, (await bodyText()).includes("Tieňová doska I") && await evaluate(`!!document.querySelector('[data-inventory-row="tienova-doska-1"] [data-shadow-plate="I"]')`) && await evaluate(`!!document.querySelector('[aria-label="Prezrieť: Tieňová doska I"]')`));
  await clickSel('[data-inventory-row="tienova-doska-1"] button[aria-expanded]', 600);
  check(`${S}: Inventár – popis „Mosadz, studená na dotyk. Výrez ešte nič nehovorí.“`, (await bodyText()).includes("Mosadz, studená na dotyk. Výrez ešte nič nehovorí."));
  check(`${S}: Inventár – rozloženie`, await evaluate(`document.documentElement.scrollWidth <= ${W}`));
  await clickSel('[aria-label="Prezrieť: Tieňová doska I"]', 1000);
  const dlg = await evaluate(`(() => { const d = document.querySelector('[role="dialog"]'); if (!d) return null; const img = d.querySelector('[role="img"]'); return { label: d.getAttribute('aria-label'), img: img?.getAttribute('aria-label'), plate: !!d.querySelector('[data-shadow-plate="I"]'), buttons: [...d.querySelectorAll('button')].map(b => b.getAttribute('aria-label') || b.textContent.trim()) }; })()`);
  check(`${S}: Prezrieť – okno s doskou, popis pre čítačku, Priblížiť/Oddialiť/Zavrieť, bez otáčania`, dlg?.label === "Tieňová doska I" && dlg.img?.length > 10 && dlg.plate && JSON.stringify(dlg.buttons) === JSON.stringify(["Oddialiť", "Priblížiť", "Zavrieť"]), JSON.stringify(dlg));
  const plateBox = await evaluate(`(() => { const r = document.querySelector('[role="dialog"] [role="img"]').getBoundingClientRect(); return { w: r.width, h: r.height, bottom: r.bottom }; })()`);
  check(`${S}: Prezrieť – celá doska na obrazovke`, plateBox.w > 100 && plateBox.h <= H * 0.62, JSON.stringify(plateBox));
  await clickSel('[role="dialog"] button[aria-label="Priblížiť"]', 400);
  await clickSel('[role="dialog"] button[aria-label="Priblížiť"]', 400);
  const zoomed = await evaluate(`document.querySelector('[data-zoom-layer]').style.transform`);
  check(`${S}: Prezrieť – „Priblížiť“ zväčší`, /scale\(2\)/.test(zoomed), zoomed);
  // posúvanie ťahom (pointer udalosti)
  // skutočný ťah (udalosti prehliadača, nie umelé PointerEvent)
  const c = await evaluate(`(() => { const r = document.querySelector('[role="dialog"] [role="img"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: c[0], y: c[1], button: "left", buttons: 1, clickCount: 1 });
  for (let k = 1; k <= 4; k++) await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: c[0] - 10 * k, y: c[1] - 7.5 * k, button: "left", buttons: 1 });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: c[0] - 40, y: c[1] - 30, button: "left", buttons: 0, clickCount: 1 });
  await sleep(300);
  const panned = await evaluate(`document.querySelector('[data-zoom-layer]').style.transform`);
  check(`${S}: Prezrieť – ťah posunie priblíženú dosku`, /translate\(-40px, -30px\) scale\(2\)/.test(panned), panned);
  await clickSel('[role="dialog"] button[aria-label="Oddialiť"]', 300);
  await clickSel('[role="dialog"] button[aria-label="Oddialiť"]', 300);
  check(`${S}: Prezrieť – „Oddialiť“ vráti celú dosku`, /translate\(0px, 0px\) scale\(1\)/.test(await evaluate(`document.querySelector('[data-zoom-layer]').style.transform`)));
  if (W === 360) await shot("5-prezriet");
  await click("Zavrieť", 600);
  check(`${S}: „Zavrieť“ – späť v Inventári`, await evaluate(`!document.querySelector('[role="dialog"]')`) && (await bodyText()).includes("Tieňová doska I"));
  await click("Späť k pátraniu", 1200);
  check(`${S}: „Späť k pátraniu“ – späť na hlášku`, await step() === "received");

  // ===== krok 4: karta divadla
  await click("Ísť k divadlu", 1200);
  const card = await evaluate(`(() => { const s = document.querySelector('[data-prologue-step="place"]'); if (!s) return null; const a = s.querySelector('a'); return { text: s.textContent.replace(/\\s+/g, ' '), h1: s.querySelector('h1')?.textContent.trim(), href: a?.href, link: a?.textContent.trim(), target: a?.target, buttons: [...s.querySelectorAll('button')].map(b => b.textContent.trim()) }; })()`);
  check(`${S}: karta – „Ďalšie miesto“, názov a adresa z dát, „Otvoriť v mapách“`, card?.h1 === "Ďalšie miesto" && card.text.includes(PLACE_NAME) && card.text.includes(PLACE_ADDRESS) && card.text.includes("Adresa") && card.link === "Otvoriť v mapách" && card.target === "_blank", JSON.stringify(card?.h1));
  check(`${S}: karta – odkaz do máp podľa názvu, adresy a mesta`, card?.href === `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(MAPS_QUERY)}`);
  check(`${S}: karta – bez popisu cesty a bez riadka s časom`, !card?.text.includes("Ako sa tam dostaneš") && !/\b\d+\s*min/.test(card?.text ?? "") && !/hodin/.test(card?.text ?? ""));
  // od kroku 2a aj „Som pri divadle“ (začne scénu 1, podrobne kap2s1)
  check(`${S}: karta – pod ňou „Som pri divadle“ a „Späť do menu“`, JSON.stringify(card?.buttons) === JSON.stringify(["Som pri divadle", "Späť do menu"]), JSON.stringify(card?.buttons));
  check(`${S}: karta – rozloženie`, await layoutOk(W));
  if (W === 360) await shot("6-karta");
  check(`${S}: F5 na karte – znova karta`, await reloadF5() && await step() === "place");

  // ===== späť do menu: kapitola II „Rozohraná“
  await click("Späť do menu", 1200);
  const t2b = await tileInfo("II");
  check(`${S}: menu – kapitola II „Rozohraná“, 0 bodov, „Pokračovať“ a „Začať odznova“ (bez kódu časti)`, t2b?.state === "inProgress" && t2b.text.includes("Rozohraná") && t2b.text.includes("0 bodov") && JSON.stringify(t2b.buttons) === JSON.stringify(["Pokračovať", "Začať odznova"]), JSON.stringify(t2b));
  check(`${S}: menu – kapitola I ostáva uzamknutá, bez uloženia`, (await tileInfo("I"))?.state === "locked" && (await get(KEY)) === null);
  check(`${S}: uloženie ostalo na karte`, (await saved2())?.screen === "intro" && (await saved2())?.flags?.prologue_place_opened === true);
  if (W === 360) await shot("7-menu-rozohrana");
  await send("Page.reload"); await sleep(3000);
  check(`${S}: F5 v menu kapitol – ostáva menu, kapitola II „Rozohraná“`, !(await onLanding()) && (await tileInfo("II"))?.state === "inProgress");
  check(`${S}: menu „Pokračovať“ – znova karta`, await click("Pokračovať", 1500) && await step() === "place");
  // nová návšteva (nová karta): úvod „Kapitola II“ a „Pokračovať v kapitole II“
  await evaluate(`sessionStorage.clear(); true`); await send("Page.reload"); await sleep(3000);
  check(`${S}: nová návšteva – úvod „Kapitola II“ a „${CONTINUE2}“`, (await labels())[0] === CONTINUE2 && (await evaluate(`document.querySelector('[data-landing-chapter]')?.textContent.trim()`)) === "Kapitola II", JSON.stringify(await labels()));
  if (W === 360) await shot("7b-uvod-kapitola-2");
  check(`${S}: úvod „${CONTINUE2}“ – znova karta`, await click(CONTINUE2, 1500) && await step() === "place");

  // ===== „Začať odznova“: znova úvod, Inventár prázdny, odomknutie ostáva
  await click("Späť do menu", 1200);
  await click("Začať odznova", 800);
  await click("Áno, začať odznova", 1500);
  const r = await saved2();
  check(`${S}: „Začať odznova“ – úvod, Inventár prázdny, odomknutie ostáva`, await step() === "intro" && r?.inventory.length === 0 && !r.flags.prologue_intro_seen && JSON.parse((await get(UNLOCKS)) ?? "null")?.chapters?.[CH2]);
}

// ===== kapitola I a II vedľa seba: kapitola II nezmení uloženie kapitoly I
const saveI = readFileSync(savePath.replace(/b4b\\after\\save-guardian\.json$/, "b3b\\after\\save-act3.json"), "utf8");
const BOTH = JSON.stringify({ version: 1, chapters: { [CH1]: { unlockedAt: "2026-12-22T10:00:00Z", via: "code" }, [CH2]: { unlockedAt: "2026-12-22T10:00:00Z", via: "code" } } });
await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 1, mobile: true });
await fresh({ [KEY]: saveI, [UNLOCKS]: BOTH });
await click("Kapitoly");
await evaluate(`[...document.querySelector('[data-chapter-tile="II"]').querySelectorAll('button')].find(b => b.textContent.trim() === 'Začať kapitolu').click()`); await sleep(1500);
await click("Pokračovať", 1000); await click("Prevziať dosku", 1000); await click("Ísť k divadlu", 1000);
check("obe kapitoly: kapitola II prejdená až po kartu, kapitola I bez zmeny", await step() === "place" && (await get(KEY)) === saveI);
await click("Späť do menu", 1200);
const i1 = await tileInfo("I"), i2 = await tileInfo("II");
check("obe kapitoly: menu – I „Rozohraná“ s jej bodmi, II „Rozohraná“ 0 bodov", i1?.state === "inProgress" && i1.text.includes(`${JSON.parse(saveI).score} bodov`) && i2?.state === "inProgress" && i2.text.includes("0 bodov"), JSON.stringify([i1?.text, i2?.text]));
await evaluate(`sessionStorage.clear(); true`); await send("Page.reload"); await sleep(3000);
check(`obe kapitoly: nová návšteva – úvod „${CONTINUE2}“ otvorí poslednú hranú (II, karta)`, await click(CONTINUE2, 1500) && await step() === "place");
await click("Späť do menu", 1200);
await evaluate(`[...document.querySelector('[data-chapter-tile="I"]').querySelectorAll('button')].find(b => b.textContent.trim() === 'Pokračovať').click()`); await sleep(2500);
check("obe kapitoly: menu „Pokračovať“ pri I otvorí kapitolu I, ukazovateľ na I, uloženie I bez zmeny", !(await step()) && JSON.parse((await get(ACTIVE)) ?? "null")?.chapterId === CH1 && (await get(KEY)) === saveI);
// nová návšteva → úvod ukáže kapitolu I (posledná hraná)
await evaluate(`sessionStorage.clear(); true`); await send("Page.reload"); await sleep(3000);
check("obe kapitoly: nová návšteva – úvod „Pokračovať v kapitole I“", (await labels())[0] === "Pokračovať v kapitole I");

// ===== poškodené uloženie kapitoly II („dohraná“): F5 nespadne, vráti úvod
await fresh({ [UNLOCKS]: BOTH, [ACTIVE]: JSON.stringify({ version: 1, chapterId: CH2 }), [KEY2]: JSON.stringify({ screen: "finish", currentChapterIndex: 1, currentSceneIndex: 3, currentActId: "act-1", score: 0, artifacts: [], inventory: [], quests: [], flags: { prologue_intro_seen: true }, hintsUsed: {} }) });
check(`uloženie kapitoly II na „finish“: úvod „${CONTINUE2}“ otvorí Strážcu (nie koniec)`, await click(CONTINUE2, 1500) && await step() === "guardian");
check("uloženie kapitoly II na „finish“: F5 – znova Strážca", await reloadF5() && await step() === "guardian");


check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 300));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
