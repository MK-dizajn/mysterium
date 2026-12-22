// Prehliadač: krok 1b – uloženie po kapitolách. Kapitola I (rozohraná aj dohraná) sa správa ako
// doteraz: „Pokračovať“ na úvode aj v menu, F5, menu s bodmi, „Začať odznova“; záloha pôvodného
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
async function fresh(query, storage) {
  await send("Page.navigate", { url: appUrl + query }); await sleep(2500);
  await evaluate(`localStorage.clear(); ${Object.entries(storage).map(([k, v]) => `localStorage.setItem(${JSON.stringify(k)}, ${JSON.stringify(v)});`).join(" ")} true`);
  await send("Page.reload"); await sleep(3000);
}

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
  check(`${Q}: úvod „Pokračovať“, „Kapitoly“, „Mám kód“`, JSON.stringify(await labels()) === JSON.stringify(["Pokračovať", "Kapitoly", "Mám kód"]), JSON.stringify(await labels()));
  check(`${Q}: záloha pôvodného uloženia vznikla a je zhodná`, (await get(BACKUP)) === inProgressRaw);
  check(`${Q}: uloženie kapitoly I bez zmeny (iba načítané)`, (await get(KEY)) === inProgressRaw);
  check(`${Q}: úvod – „Pokračovať“ otvorí uloženú hru (obrazovka, scéna, akt, body)`, await click("Pokračovať", 2500) && await onGameScreen() && where(await progress()) === where(inProgress), where(await progress()));
  check(`${Q}: po „Pokračovať“ ukazovateľ na kapitolu I`, JSON.parse((await get(ACTIVE)) ?? "null")?.chapterId === CH1);
  if (!query) await shot("1-pokracovat");
  await send("Page.reload"); await sleep(3000);
  check(`${Q}: F5 – úvod znova s „Pokračovať“`, (await labels())[0] === "Pokračovať");
  check(`${Q}: F5 – „Pokračovať“ vráti na to isté miesto`, await click("Pokračovať", 2500) && where(await progress()) === where(inProgress), where(await progress()));
  await send("Page.reload"); await sleep(3000);
  await click("Kapitoly");
  const t = await tileInfo("I");
  check(`${Q}: menu – kapitola I „Rozohraná“, akt a „${inProgress.score} bodov“`, t?.state === "inProgress" && t.text.includes("Rozohraná") && new RegExp(`Akt [IV]+ – [^·]+ · ${inProgress.score} bodov`).test(t.text) && JSON.stringify(t.buttons) === JSON.stringify(["Pokračovať", "Začať odznova", "Mám kód časti"]), JSON.stringify(t));
  // Od kroku 1c: kapitola II zamknutá kódom (na vývojovom serveri s ?dev-odomknut=1 odomknutá), III „Čoskoro“.
  const t2state = (await tileInfo("II"))?.state;
  check(`${Q}: menu – kapitola II zamknutá (dev: odomknutá), III „Čoskoro“`, (t2state === "locked" || (query.includes("dev-odomknut") && t2state === "unlocked")) && (await tileInfo("III"))?.state === "comingSoon", String(t2state));
  if (!query) await shot("2-menu-rozohrana");
  check(`${Q}: menu – „Pokračovať“ otvorí uloženú hru`, await click("Pokračovať", 2500) && await onGameScreen() && where(await progress()) === where(inProgress), where(await progress()));
  await send("Page.reload"); await sleep(3000);
  await click("Kapitoly");
  check(`${Q}: „Začať odznova“ sa opýta`, await click("Začať odznova", 800) && (await evaluate(`document.body.innerText`)).includes("Začať odznova?"));
  await click("Áno, začať odznova", 2500);
  const restarted = await progress();
  check(`${Q}: po potvrdení nová hra kapitoly I (video A, 0 bodov, scéna 1)`, await evaluate(`!!document.querySelector('[data-story-video]')`) && restarted?.score === 0 && restarted.currentSceneIndex === 0 && restarted.currentChapterIndex === 0, where(restarted));
  check(`${Q}: odomknutie ostáva, záloha sa neprepísala`, JSON.parse((await get(UNLOCKS)) ?? "null")?.chapters?.[CH1] && (await get(BACKUP)) === inProgressRaw);
  check(`${Q}: žiadne uloženie inej kapitoly`, await evaluate(`Object.keys(localStorage).filter(k => k.startsWith('${KEY}:')).length === 0`));

  // ===== dohraná kapitola I
  await fresh(query, { [KEY]: finishedRaw, [UNLOCKS]: UNLOCKED });
  await click("Kapitoly");
  const d = await tileInfo("I");
  check(`${Q}: dohraná – „Dokončená · ${finished.score} bodov“, „Pokračovať“, „Hrať znova“`, d?.state === "finished" && d.text.includes(`Dokončená · ${finished.score} bodov`) && JSON.stringify(d.buttons) === JSON.stringify(["Pokračovať", "Hrať znova", "Mám kód časti"]), JSON.stringify(d));
  check(`${Q}: dohraná – „Pokračovať“ otvorí záverečnú obrazovku`, await click("Pokračovať", 2500) && (await progress())?.screen === "finish" && await onGameScreen());
  await send("Page.reload"); await sleep(3000);
  check(`${Q}: dohraná – F5 a „Pokračovať“ znova záver`, await click("Pokračovať", 2500) && (await progress())?.screen === "finish");
}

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
  check(`ukazovateľ ${name}: úvod „Pokračovať“ otvorí kapitolu I`, (await labels())[0] === "Pokračovať" && await click("Pokračovať", 2500) && where(await progress()) === where(inProgress), where(await progress()));
  check(`ukazovateľ ${name}: potom ukazuje na kapitolu I, kapitola I nezmenená`, JSON.parse((await get(ACTIVE)) ?? "null")?.chapterId === CH1 && (await progress())?.score === inProgress.score);
  await send("Page.reload"); await sleep(3000);
  await click("Kapitoly");
  const p = await tileInfo("I");
  check(`ukazovateľ ${name}: menu kapitoly I s jej bodmi`, p?.state === "inProgress" && p.text.includes(`${inProgress.score} bodov`), JSON.stringify(p?.text));
}

// ===== bez uloženej hry: nič sa nezálohuje, ukazovateľ nevznikne
await fresh("", { [UNLOCKS]: UNLOCKED });
check("bez uloženej hry: úvod „Kapitoly“, „Mám kód“, žiadna záloha ani ukazovateľ", JSON.stringify(await labels()) === JSON.stringify(["Kapitoly", "Mám kód"]) && (await get(BACKUP)) === null && (await get(ACTIVE)) === null);
await click("Kapitoly");
check("bez uloženej hry: „Začať kapitolu“ spustí kapitolu I pod doterajším kľúčom", await click("Začať kapitolu", 2500) && await evaluate(`!!document.querySelector('[data-story-video]')`) && (await progress())?.currentChapterIndex === 0 && JSON.parse((await get(ACTIVE)) ?? "null")?.chapterId === CH1);

check("bez posúvania do strany", await evaluate(`document.documentElement.scrollWidth <= 360`));
check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 300));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
