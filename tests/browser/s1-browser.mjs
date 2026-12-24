// Prehliadač: krok 1b – uloženie po kapitolách. Kapitola I (rozohraná aj dohraná): „Pokračovať
// v kapitole I“ na úvode, „Pokračovať“ v menu, menu s bodmi, „Začať odznova“. Od 24. 12. 2026:
// F5 počas hry rovno späť do hry, F5 na úvode a v menu kapitol ostane tam, nová návšteva = úvod;
// „Menu“ v hornej lište (klávesnica, 44 px, 320 px bez prekrývania, uloženie bez zmeny); záloha pôvodného
// uloženia; chýbajúci, poškodený alebo neplatný ukazovateľ poslednej kapitoly = kapitola I;
// to isté s adresou ?ladenie=1 a ?dev-odomknut=1 (v hotovej verzii sa parameter ignoruje,
// pri vývojovom serveri odomkne kapitolu – správanie uloženia je rovnaké).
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

const KEY = "mysterium-progress-v2", ACTIVE = "mysterium-active-chapter-v1", BACKUP = `${KEY}-backup-before-chapters`, UNLOCKS = "mysterium-unlocks-v1";
const CH1 = "bratislava-chapter-1";
const UNLOCKED = JSON.stringify({ version: 1, chapters: { [CH1]: { unlockedAt: "2026-12-21T10:00:00Z", via: "code" } } });
const btn = t => `[...document.querySelectorAll('button')].find(b => b.textContent.trim() === ${JSON.stringify(t)})`;
const click = async (t, wait = 1200) => { const ok = await evaluate(`(() => { const b = ${btn(t)}; if (!b) return false; b.scrollIntoView({ block: 'center' }); b.click(); return true; })()`); await sleep(wait); return ok; };
const labels = () => evaluate(`[...document.querySelectorAll('main button')].map(b => b.textContent.trim())`);
const get = k => evaluate(`localStorage.getItem(${JSON.stringify(k)})`);
const progress = async () => JSON.parse((await get(KEY)) ?? "null");
const tileInfo = n => evaluate(`(() => { const t = document.querySelector('[data-chapter-tile="${n}"]'); if (!t) return null; return { text: t.innerText.replace(/\\s+/g, ' '), buttons: [...t.querySelectorAll('button')].map(b => b.textContent.trim()), state: t.dataset.chapterState }; })()`);
const onGameScreen = () => evaluate(`!document.querySelector('[data-chapter-tile]') && ![...document.querySelectorAll('main button')].some(b => b.textContent.trim() === 'Kapitoly')`);
const where = s => s && [s.screen, s.currentSceneIndex, s.currentActId, s.score].join("|");
// Nová návšteva (od 24. 12. 2026): pamäť karty (sessionStorage) sa zmaže, preto úvod.
// Page.navigate v tej istej karte pamäť karty nezmaže.
async function fresh(query, storage) {
  await send("Page.navigate", { url: appUrl + query }); await sleep(2500);
  await evaluate(`localStorage.clear(); sessionStorage.clear(); ${Object.entries(storage).map(([k, v]) => `localStorage.setItem(${JSON.stringify(k)}, ${JSON.stringify(v)});`).join(" ")} true`);
  await send("Page.reload"); await sleep(3000);
}
// F5: skutočné obnovenie stránky (pamäť karty ostane)
const f5 = async () => { await send("Page.reload"); await sleep(3000); };
const CONTINUE1 = "Pokračovať v kapitole I";
const landingChapter = () => evaluate(`document.querySelector('[data-landing-chapter]')?.textContent.trim() ?? null`);
const onLanding = async () => JSON.stringify((await labels()).slice(-2)) === JSON.stringify(["Kapitoly", "Mám kód"]);
const menuBtn = () => evaluate(`(() => { const b = document.querySelector('header [data-game-menu]'); if (!b) return null; const r = b.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), label: b.getAttribute('aria-label'), tag: b.tagName, tab: b.tabIndex }; })()`);
async function menuByKeyboard() {
  const focused = await evaluate(`(() => { const b = document.querySelector('header [data-game-menu]'); b?.focus(); return document.activeElement === b; })()`);
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
  await sleep(1500);
  return focused;
}
// Tlačidlá hlavičky sa neprekrývajú a nevyjdú z obrazovky.
const headerFits = W => evaluate(`(() => { const rs = [...document.querySelectorAll('header button, header p')].map(e => e.getBoundingClientRect()); const apart = rs.every((a, i) => rs.every((b, j) => i >= j || a.right <= b.left + 0.5 || b.right <= a.left + 0.5)); return rs.length >= 6 && apart && rs.every(r => r.left >= 0 && r.right <= ${W}) && document.documentElement.scrollWidth <= ${W}; })()`);

// rozohraná kapitola I (koniec aktu III) a dohraná (záverečná obrazovka)
const inProgressRaw = readFileSync(savePath.replace(/b4b\\after\\save-guardian\.json$/, "b3b\\after\\save-act3.json"), "utf8");
const inProgress = JSON.parse(inProgressRaw);
const guardian = JSON.parse(readFileSync(savePath, "utf8"));
const finishedRaw = JSON.stringify({ ...guardian, screen: "finish", flags: { ...guardian.flags, "finale-started": true, "finale-chest-opened": true, "finale-photo-seen": true, "finale-place-solved": true } });
const finished = JSON.parse(finishedRaw);

await send("Page.enable"); await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 1, mobile: true });
if (variant === "reduced") await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });

for (const query of ["", "?ladenie=1", "?dev-odomknut=1"]) {
  const Q = query || "bez parametra";
  // ===== rozohraná kapitola I
  await fresh(query, { [KEY]: inProgressRaw, [UNLOCKS]: UNLOCKED });
  check(`${Q}: nová návšteva – úvod „${CONTINUE1}“, „Kapitoly“, „Mám kód“, nadpis „Kapitola I“`, JSON.stringify(await labels()) === JSON.stringify([CONTINUE1, "Kapitoly", "Mám kód"]) && (await landingChapter()) === "Kapitola I", JSON.stringify(await labels()));
  check(`${Q}: záloha pôvodného uloženia vznikla a je zhodná`, (await get(BACKUP)) === inProgressRaw);
  check(`${Q}: uloženie kapitoly I bez zmeny (iba načítané)`, (await get(KEY)) === inProgressRaw);
  check(`${Q}: úvod – „${CONTINUE1}“ otvorí uloženú hru (obrazovka, scéna, akt, body)`, await click(CONTINUE1, 2500) && await onGameScreen() && where(await progress()) === where(inProgress), where(await progress()));
  check(`${Q}: po „Pokračovať“ ukazovateľ na kapitolu I`, JSON.parse((await get(ACTIVE)) ?? "null")?.chapterId === CH1);
  if (!query) await shot("1-pokracovat");
  await f5();
  check(`${Q}: F5 – rovno to isté miesto, bez úvodu`, await onGameScreen() && !(await onLanding()) && where(await progress()) === where(inProgress), where(await progress()));
  check(`${Q}: F5 – adresa s parametrom ostala`, (await evaluate(`location.search`)) === query);
  await f5();
  check(`${Q}: druhé F5 – stále to isté miesto`, await onGameScreen() && where(await progress()) === where(inProgress));
  // nová návšteva → úvod; F5 na úvode ostane úvod
  await evaluate(`sessionStorage.clear(); true`); await f5();
  await f5();
  check(`${Q}: F5 na úvode – ostáva úvod`, await onLanding() && (await labels())[0] === CONTINUE1);
  await click("Kapitoly");
  await f5();
  check(`${Q}: F5 v menu kapitol – ostáva menu kapitol`, !!(await tileInfo("I")) && !(await onLanding()));
  const t = await tileInfo("I");
  check(`${Q}: menu – kapitola I „Rozohraná“, akt a „${inProgress.score} bodov“`, t?.state === "inProgress" && t.text.includes("Rozohraná") && new RegExp(`Akt [IV]+ – [^·]+ · ${inProgress.score} bodov`).test(t.text) && JSON.stringify(t.buttons) === JSON.stringify(["Pokračovať", "Začať odznova", "Mám kód časti"]), JSON.stringify(t));
  // Od kroku 1c: kapitola II zamknutá kódom (na vývojovom serveri s ?dev-odomknut=1 odomknutá), III „Čoskoro“.
  const t2state = (await tileInfo("II"))?.state;
  check(`${Q}: menu – kapitola II zamknutá (dev: odomknutá), III „Čoskoro“`, (t2state === "locked" || (query.includes("dev-odomknut") && t2state === "unlocked")) && (await tileInfo("III"))?.state === "comingSoon", String(t2state));
  if (!query) await shot("2-menu-rozohrana");
  check(`${Q}: menu – „Pokračovať“ otvorí uloženú hru`, await click("Pokračovať", 2500) && await onGameScreen() && where(await progress()) === where(inProgress), where(await progress()));
  await f5();
  check(`${Q}: F5 po „Pokračovať“ v menu – rovno hra`, await onGameScreen() && where(await progress()) === where(inProgress));
  // nová návšteva (nová karta): úvod s „Pokračovať v kapitole I“
  await evaluate(`sessionStorage.clear(); true`); await f5();
  check(`${Q}: nová návšteva – úvod s „${CONTINUE1}“`, await onLanding() && (await labels())[0] === CONTINUE1);
  await click("Kapitoly");
  check(`${Q}: „Začať odznova“ sa opýta`, await click("Začať odznova", 800) && (await evaluate(`document.body.innerText`)).includes("Začať odznova?"));
  await click("Áno, začať odznova", 2500);
  const restarted = await progress();
  check(`${Q}: po potvrdení nová hra kapitoly I (video A, 0 bodov, scéna 1)`, await evaluate(`!!document.querySelector('[data-story-video]')`) && restarted?.score === 0 && restarted.currentSceneIndex === 0 && restarted.currentChapterIndex === 0, where(restarted));
  check(`${Q}: odomknutie ostáva, záloha sa neprepísala`, JSON.parse((await get(UNLOCKS)) ?? "null")?.chapters?.[CH1] && (await get(BACKUP)) === inProgressRaw);
  await f5();
  await sleep(1500);
  check(`${Q}: F5 po „Začať odznova“ – nová hra ostáva (video A, nie úvod)`, await evaluate(`!!document.querySelector('[data-story-video]')`) && !(await onLanding()) && (await progress())?.score === 0);
  check(`${Q}: žiadne uloženie inej kapitoly`, await evaluate(`Object.keys(localStorage).filter(k => k.startsWith('${KEY}:')).length === 0`));

  // ===== dohraná kapitola I
  await fresh(query, { [KEY]: finishedRaw, [UNLOCKS]: UNLOCKED });
  await click("Kapitoly");
  const d = await tileInfo("I");
  check(`${Q}: dohraná – „Dokončená · ${finished.score} bodov“, „Pokračovať“, „Hrať znova“`, d?.state === "finished" && d.text.includes(`Dokončená · ${finished.score} bodov`) && JSON.stringify(d.buttons) === JSON.stringify(["Pokračovať", "Hrať znova", "Mám kód časti"]), JSON.stringify(d));
  check(`${Q}: dohraná – „Pokračovať“ otvorí záverečnú obrazovku`, await click("Pokračovať", 2500) && (await progress())?.screen === "finish" && await onGameScreen());
  await f5();
  check(`${Q}: dohraná – F5 rovno znova záver (bez úvodu)`, (await progress())?.screen === "finish" && await onGameScreen() && !(await onLanding()));
}

// ===== „Menu“ v hornej lište (úloha scény): klávesnica, 44 px, čítačka, uloženie sa nezmení
const puzzleRaw = JSON.stringify({ ...inProgress, screen: "puzzle" });
await fresh("", { [KEY]: puzzleRaw, [UNLOCKS]: UNLOCKED });
await click(CONTINUE1, 2500);
const atPuzzle = await progress();
const m = await menuBtn();
check("„Menu“ v hornej lište – tlačidlo 44 × 44 px s popisom pre čítačku, v poradí klávesnice", m?.tag === "BUTTON" && m.w >= 44 && m.h >= 44 && m.label === "Menu – úvodná obrazovka" && m.tab === 0, JSON.stringify(m));
check("„Menu“ – na úlohe scény", atPuzzle?.screen === "puzzle" && await onGameScreen(), where(atPuzzle));
const beforeMenu = await get(KEY);
check(`„Menu“ klávesnicou (Enter) – úvod s „${CONTINUE1}“`, await menuByKeyboard() && await onLanding() && (await labels())[0] === CONTINUE1);
check("„Menu“ – uloženie bez zmeny (nič sa nezmazalo ani neuložilo znova)", (await get(KEY)) === beforeMenu);
await shot("1b-menu-uvod");
await f5();
check("F5 na úvode po „Menu“ – ostáva úvod, uloženie bez zmeny", await onLanding() && (await labels())[0] === CONTINUE1 && (await get(KEY)) === beforeMenu);
check(`„${CONTINUE1}“ po „Menu“ – späť na úlohu`, await click(CONTINUE1, 2500) && where(await progress()) === where(atPuzzle) && await onGameScreen());
check("„Menu“ ťuknutím – úvod", await evaluate(`(() => { const b = document.querySelector('header [data-game-menu]'); b?.click(); return !!b; })()`) && (await sleep(1500), await onLanding()));
await click(CONTINUE1, 2500);
for (const [w, h] of [[320, 568], [360, 740], [390, 844]]) {
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: true }); await sleep(600);
  check(`${w}: horná lišta s „Menu“ – nič sa neprekrýva (ani so zvukom), bez posúvania do strany`, await headerFits(w));
  if (w === 320) await shot("3-lista-320");
}
await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 1, mobile: true });

// ===== ukazovateľ poslednej kapitoly: chýba, poškodený, neplatný = kapitola I
const pointers = [
  ["poškodený (nie JSON)", "{{"],
  ["iná verzia", JSON.stringify({ version: 7, chapterId: CH1 })],
  ["neexistujúca kapitola", JSON.stringify({ version: 1, chapterId: "bratislava-chapter-9" })],
  ["kapitola z katalógu bez obsahu (III)", JSON.stringify({ version: 1, chapterId: "bratislava-chapter-3" })],
  // Od kroku 1c má kapitola II obsah; uloženie, ktoré jej nepatrí (hra kapitoly I), sa nepoužije.
  ["kapitola II s uložením, ktoré jej nepatrí (II)", JSON.stringify({ version: 1, chapterId: "bratislava-chapter-2" })],
];
for (const [name, value] of pointers) {
  const extra = name.includes("(II)") ?{ [`${KEY}:bratislava-chapter-2`]: JSON.stringify({ ...inProgress, score: 7 }) } : {};
  await fresh("", { [KEY]: inProgressRaw, [UNLOCKS]: UNLOCKED, [ACTIVE]: value, ...extra });
  check(`ukazovateľ ${name}: úvod „${CONTINUE1}“ otvorí kapitolu I`, (await labels())[0] === CONTINUE1 && (await landingChapter()) === "Kapitola I" && await click(CONTINUE1, 2500) && where(await progress()) === where(inProgress), where(await progress()));
  check(`ukazovateľ ${name}: potom ukazuje na kapitolu I, kapitola I nezmenená`, JSON.parse((await get(ACTIVE)) ?? "null")?.chapterId === CH1 && (await progress())?.score === inProgress.score);
  await evaluate(`sessionStorage.clear(); true`); await f5();
  await click("Kapitoly");
  const p = await tileInfo("I");
  check(`ukazovateľ ${name}: menu kapitoly I s jej bodmi`, p?.state === "inProgress" && p.text.includes(`${inProgress.score} bodov`), JSON.stringify(p?.text));
}

// ===== bez uloženej hry: nič sa nezálohuje, ukazovateľ nevznikne
await fresh("", { [UNLOCKS]: UNLOCKED });
check("bez uloženej hry: úvod „Kapitoly“, „Mám kód“, nadpis „Kapitola I“, žiadna záloha ani ukazovateľ", JSON.stringify(await labels()) === JSON.stringify(["Kapitoly", "Mám kód"]) && (await landingChapter()) === "Kapitola I" && (await get(BACKUP)) === null && (await get(ACTIVE)) === null);
// pamäť karty „v hre“, ale uloženie chýba: úvod (nie prázdna hra)
await evaluate(`sessionStorage.setItem('mysterium-session-view', 'game'); true`); await f5();
check("bez uloženej hry, pamäť karty „v hre“: úvod", JSON.stringify(await labels()) === JSON.stringify(["Kapitoly", "Mám kód"]));
await click("Kapitoly");
check("bez uloženej hry: „Začať kapitolu“ spustí kapitolu I pod doterajším kľúčom", await click("Začať kapitolu", 2500) && await evaluate(`!!document.querySelector('[data-story-video]')`) && (await progress())?.currentChapterIndex === 0 && JSON.parse((await get(ACTIVE)) ?? "null")?.chapterId === CH1);

check("bez posúvania do strany", await evaluate(`document.documentElement.scrollWidth <= 360`));
check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 300));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
