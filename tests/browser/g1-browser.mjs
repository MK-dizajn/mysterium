// Prehliadač: G1 – prehrávač „kino“ (video A aj video Strážcu) na celú obrazovku.
// Chrome bez povolenia automatického prehrávania: spustenie so zvukom musí prísť zo skutočného ťuknutia.
// Nahrádza testy E2 a E3 v prehliadači (ich platné kontroly sú tu).
const [, , appUrl, outDir, label, savePath, variant = "3d"] = process.argv;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const { writeFileSync, readFileSync } = await import("node:fs");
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
const W = 360, H = 740;
const reduced = variant === "reduced";
const FLAG = "seen_intro_city_video", TALKED = "talked_to_michalska_guardian", READ = "read_detective_note_nulty_bod", SEEN_B = "seen_guardian_handover_video", NOTE = "detective-note-nulty-bod";
const P1 = "Ak toto čítaš, znamená to, že som zlyhal.";
const HANDOVER = "Strážca sa na chvíľu odmlčí.";

const btn = t => `[...document.querySelectorAll('button')].find(b => b.textContent.trim() === ${JSON.stringify(t)} || b.getAttribute('aria-label') === ${JSON.stringify(t)})`;
const has = t => evaluate(`!!${btn(t)}`);
// skutočné ťuknutie (dôveryhodná udalosť = povolenie prehrať so zvukom)
async function tap(t, wait = 1500) {
  const c = await evaluate(`(() => { const b = ${btn(t)}; if (!b) return null; b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
  if (!c) return false;
  for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: c[0], y: c[1], button: "left", clickCount: 1 });
  await sleep(wait); return true;
}
const click = async (t, wait = 1500) => { const ok = await evaluate(`(() => { const b = ${btn(t)}; if (!b) return false; b.click(); return true; })()`); await sleep(wait); return ok; };
const bodyText = () => evaluate(`document.body.innerText.replace(/\\s+/g, ' ')`);
const saved = () => evaluate(`JSON.parse(localStorage.getItem('mysterium-progress-v2') || '{}')`);
const waitFor = async (expr, ms = 8000) => { for (let i = 0; i < ms / 250; i++) { if (await evaluate(expr)) return true; await sleep(250); } return false; };
const V = `document.querySelector('[data-story-video] video')`;
const state = () => evaluate(`(() => { const v = ${V}; if (!v) return null; return { src: v.getAttribute('src'), t: v.currentTime, paused: v.paused, muted: v.muted, ended: v.ended }; })()`);
const isPlaying = () => waitFor(`(() => { const v = ${V}; return v && !v.paused && v.currentTime > 0.3; })()`, 10000);
const seal = () => evaluate(`(() => { const s = document.querySelector('[data-story-play-seal]'); if (!s) return null; const r = s.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; })()`);
const rectOf = t => evaluate(`(() => { const b = ${btn(t)}; if (!b) return null; const r = b.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top), bottom: Math.round(r.bottom), right: Math.round(r.right) }; })()`);

let blockVideo = null; // časť cesty k súboru, ktorý „chýba“
listeners.push(async m => {
  if (m.method !== "Fetch.requestPaused") return;
  const p = m.params;
  if (blockVideo && p.request.url.includes(blockVideo)) {
    await send("Fetch.fulfillRequest", { requestId: p.requestId, responseCode: 404, responseHeaders: [{ name: "Content-Type", value: "text/plain" }], body: "" });
    return;
  }
  await send("Fetch.continueRequest", { requestId: p.requestId });
});

const base = JSON.parse(readFileSync(savePath, "utf8"));
const gateFlags = { ...base.flags, [FLAG]: true }; delete gateFlags[TALKED]; delete gateFlags[READ]; delete gateFlags[SEEN_B];
const arrivalPatch = { screen: "intro", currentSceneIndex: 0, currentActId: "act-1", flags: gateFlags, quests: (base.quests ?? []).filter(q => q.questId !== "quest-golden-key"), inventory: base.inventory.filter(i => i.id !== NOTE) };
async function loadSave(patch) {
  await send("Page.navigate", { url: appUrl }); await sleep(2500);
  // nová návšteva (aj pamäť karty sa zmaže, od 24. 12. 2026) → úvod „Pokračovať v kapitole I“
  await evaluate(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(JSON.stringify({ ...base, ...patch }))}); true`);
  await send("Page.reload"); await sleep(3500);
  await tap("Pokračovať v kapitole I", 3000);
}
async function fresh() {
  await send("Page.navigate", { url: appUrl }); await sleep(2500);
  await evaluate(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("mysterium-unlocks-v1", ${JSON.stringify(UNLOCKED)}); true`); await send("Page.reload"); await sleep(3500);
}
// Od kroku K2: nová hra sa začína v menu „Kapitoly“ → „Začať kapitolu“ (kapitola I odomknutá).
const UNLOCKED = JSON.stringify({ version: 1, chapters: { "bratislava-chapter-1": { unlockedAt: "2026-10-28T10:00:00Z", via: "code" } } });
async function newGame(wait = 1500) { if (!(await tap("Kapitoly", 1200))) return false; return tap("Začať kapitolu", wait); }

await send("Page.enable"); await send("Runtime.enable");
await send("Fetch.enable", { patterns: [{ urlPattern: "*/videos/*.mp4*", requestStage: "Request" }] });
await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: true });
if (reduced) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });

// ===== VIDEO A
await fresh();
check("A: ťuknutie na „Kapitoly“ → „Začať kapitolu“", await newGame(1500));
check("A: video sa hneď prehráva so zvukom (bez druhého ťuknutia)", await isPlaying() && !(await state()).muted, JSON.stringify(await state()));
check("A: bez zlatého „Prehrať“ počas prehrávania", (await seal()) === null);
const box = await evaluate(`(() => { const d = document.querySelector('[data-story-video]'); const r = d.getBoundingClientRect(); return [r.left, r.top, Math.round(r.width), Math.round(r.height), getComputedStyle(d).position, d.getAttribute('role'), d.getAttribute('aria-modal')]; })()`);
check("A: celá obrazovka, dialóg (aria-modal)", box && box[0] === 0 && box[1] === 0 && box[2] === W && box[3] === H && box[4] === "fixed" && box[5] === "dialog" && box[6] === "true", JSON.stringify(box));
const vfit = await evaluate(`(() => { const v = ${V}; const r = v.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), getComputedStyle(v).objectFit]; })()`);
check("A: obraz vyplní obrazovku (object-fit: cover)", vfit[0] === W && vfit[1] === H && vfit[2] === "cover", JSON.stringify(vfit));
check("A: popis pre čítačku a nadpis", (await evaluate(`(() => { const d = document.querySelector('[data-story-video]'); return document.getElementById(d.getAttribute('aria-describedby'))?.textContent; })()`))?.startsWith("Video: prelet nad Bratislavou") && (await evaluate(`(() => { const d = document.querySelector('[data-story-video]'); return document.getElementById(d.getAttribute('aria-labelledby'))?.textContent; })()`)) === "Stratený denník starého pátrača");
const skip = await rectOf("Preskočiť"), mute = await rectOf("Vypnúť zvuk");
check("A: „Preskočiť“ hore vpravo, aspoň 44 px, na obrazovke", skip && skip.h >= 44 && skip.top < 120 && skip.right <= W, JSON.stringify(skip));
check("A: zvuk aspoň 44 × 44 px", mute && mute.w >= 44 && mute.h >= 44, JSON.stringify(mute));
check("A: titulky prirodzene skryté (hra ich kreslí sama)", (await evaluate(`${V}.textTracks[0]?.mode`)) === "hidden");
check("A: titulky sa ukážu", await waitFor(`document.querySelector('[data-story-captions]')?.textContent.trim().length > 0`, 6000));
const cap = await evaluate(`(() => { const p = document.querySelector('[data-story-captions]'); const r = p.getBoundingClientRect(); const s = getComputedStyle(p); return { text: p.textContent, top: Math.round(r.top), bottom: Math.round(r.bottom), font: s.fontFamily, size: s.fontSize, hidden: p.getAttribute('aria-hidden') }; })()`);
check("A: titulky dole (spodná tretina), písmo s pätkami, aspoň 18 px", cap.top > H * 0.6 && cap.bottom <= H && /serif/i.test(cap.font) && !/sans/i.test(cap.font.split(",")[0]) && parseFloat(cap.size) >= 18, JSON.stringify(cap));
const p1 = await evaluate(`parseFloat(document.querySelector('[data-story-progress]').style.width)`); await sleep(1500);
const p2 = await evaluate(`parseFloat(document.querySelector('[data-story-progress]').style.width)`);
check("A: zlatá čiara priebehu rastie", p2 > p1 && p2 > 0, `${p1} → ${p2}`);
check("A: pod videom sa stránka neposúva", (await evaluate(`document.body.style.overflow`)) === "hidden");
const anim = await evaluate(`getComputedStyle(document.querySelector('[data-story-video]')).animationName`);
check(reduced ? "A: vypnuté animácie – bez prelínania" : "A: vynorenie z tmy (animácia)", reduced ? anim === "none" : anim === "story-cinema-in", anim);
await shot("1-video-a");
// zvuk
await tap("Vypnúť zvuk", 500);
check("A: „Vypnúť zvuk“ stlmí video, nápis sa zmení", (await state()).muted && await has("Zapnúť zvuk") && (await evaluate(`${btn("Zapnúť zvuk")}.getAttribute('aria-pressed')`)) === "true");
await tap("Zapnúť zvuk", 500);
// pozastavenie ťuknutím na obraz
check("A: ťuknutie na obraz pozastaví (popis „Pozastaviť video“)", await tap("Pozastaviť video", 800) && (await state()).paused);
const s1 = await seal();
check("A: po pozastavení zlatá pečať „Prehrať“ aspoň 44 px", s1 && s1[0] >= 44 && s1[1] >= 44 && await has("Prehrať video"), JSON.stringify(s1));
await shot("2-pauza");
check("A: „Prehrať video“ pokračuje", await tap("Prehrať video", 800) && await isPlaying());
// klávesnica: medzerník na zameranom tlačidle
await evaluate(`${btn("Pozastaviť video")}.focus(); true`);
await send("Input.dispatchKeyEvent", { type: "keyDown", key: " ", code: "Space", windowsVirtualKeyCode: 32, text: " " });
await send("Input.dispatchKeyEvent", { type: "keyUp", key: " ", code: "Space", windowsVirtualKeyCode: 32 });
await sleep(800);
check("A: medzerník pozastaví video", (await state()).paused);
await tap("Prehrať video", 800);
// F5 počas videa: rovno späť na video (od 24. 12. 2026 bez úvodu), video od začiatku;
// bez ťuknutia prehliadač prehrávanie so zvukom zablokuje → zlaté „Prehrať“
await send("Page.reload"); await sleep(3500);
await waitFor(`!!document.querySelector('[data-story-video]')`);
await sleep(1500);
const blocked = await state();
check("A po F5: rovno video (bez úvodu), zablokované prehrávanie ukáže zlatú pečať „Prehrať“", !(await has("Mám kód")) && blocked?.paused && (await seal()) !== null, JSON.stringify(blocked));
check("A po F5: video od začiatku, „Preskočiť“ ostáva", (blocked?.t ?? 99) < 1 && await has("Preskočiť"), JSON.stringify(blocked));
await shot("3-zablokovane");
check("A po F5: ťuknutie na „Prehrať“ spustí video", await tap("Prehrať video", 800) && await isPlaying());
// koniec videa → „Spustiť kapitolu“
await evaluate(`(() => { const v = ${V}; v.currentTime = Math.max(0, v.duration - 0.4); return true; })()`);
check("A: na konci ostane „Spustiť kapitolu“", await waitFor(`!!${btn("Spustiť kapitolu")}`, 10000));
check("A: na konci bez „Preskočiť“, titulkov a zvuku", !(await has("Preskočiť")) && !(await evaluate(`!!document.querySelector('[data-story-captions]')`)) && !(await has("Vypnúť zvuk")));
check("A: na konci stlmený plagát namiesto čiernej", await evaluate(`!!document.querySelector('[data-story-end-poster]')`));
const ttl = await evaluate(`(() => { const d = document.querySelector('[data-story-video]'); const h = document.getElementById(d.getAttribute('aria-labelledby')); return [h.scrollWidth <= h.clientWidth, getComputedStyle(h).textOverflow]; })()`);
check("nadpis videa sa neskracuje", ttl[0] && ttl[1] !== "ellipsis", JSON.stringify(ttl));
check("A: „Spustiť kapitolu“ je zamerané, aspoň 44 px", (await evaluate(`document.activeElement?.textContent.trim()`)) === "Spustiť kapitolu" && (await rectOf("Spustiť kapitolu")).h >= 44);
check("A: príznak sa uloží až po „Spustiť kapitolu“", !(await saved()).flags?.[FLAG]);
await shot("4-koniec");
check("A: „Spustiť kapitolu“ → „Vydaj sa k Michalskej bráne“", await tap("Spustiť kapitolu", 1800) && (await bodyText()).includes("Vydaj sa k Michalskej bráne"));
check("A: príznak uložený, prehrávač preč, stránka sa zase posúva", (await saved()).flags?.[FLAG] === true && !(await evaluate(`!!document.querySelector('[data-story-video]')`)) && (await evaluate(`document.body.style.overflow`)) !== "hidden");
check("„Vydaj sa…“: bez náhradného textu (video bolo)", !(await bodyText()).toLowerCase().includes("pátračov denník"));
const maps = await evaluate(`(() => { const a = [...document.querySelectorAll('a')].find(a => a.textContent.trim() === 'Otvoriť v mapách'); return a ? [a.href.includes('google.com/maps'), a.target, Math.round(a.getBoundingClientRect().height)] : null; })()`);
check("„Vydaj sa…“: „Otvoriť v mapách“", maps && maps[0] && maps[1] === "_blank" && maps[2] >= 44, JSON.stringify(maps));
await send("Page.reload"); await sleep(4500);
check("F5 na „Vydaj sa…“: rovno ostáva, bez videa", (await bodyText()).includes("Vydaj sa k Michalskej bráne") && !(await evaluate(`!!document.querySelector('[data-story-video]')`)));
// „Preskočiť“ → tiež „Spustiť kapitolu“
await fresh(); await newGame(2000);
check("A: „Preskočiť“ → „Spustiť kapitolu“", await tap("Preskočiť", 1200) && await has("Spustiť kapitolu") && (await state()).paused);
// „Začať odznova“ v menu pri uloženej hre (potvrdenie) → video znova
await tap("Spustiť kapitolu", 1500);
// nová návšteva → úvod (F5 by od 24. 12. 2026 vrátilo rovno do hry)
await evaluate(`sessionStorage.clear(); true`); await send("Page.reload"); await sleep(3500);
await tap("Kapitoly", 1200); await tap("Začať odznova", 1000); await tap("Áno, začať odznova", 1500);
check("„Začať odznova“: video A znova a hneď hrá", await isPlaying());
// chýbajúci súbor A
blockVideo = "uvod-bratislava.mp4";
await fresh(); await newGame(2500);
check("A chýba: rovno „Vydaj sa…“ s náhradným textom", await waitFor(`document.body.innerText.includes('Vydaj sa k Michalskej bráne')`) && (await bodyText()).toLowerCase().includes("pátračov denník"));
check("A chýba: príznak sa neuloží", !(await saved()).flags?.[FLAG]);
blockVideo = null;

// ===== VIDEO STRÁŽCU (B)
await loadSave(arrivalPatch);
check("B: obrazovka „Vydaj sa…“", (await bodyText()).includes("Vydaj sa k Michalskej bráne"));
check("B: ťuknutie na „Som pri bráne“ → video Strážcu hneď hrá so zvukom", await tap("Som pri bráne", 1500) && await isPlaying() && (await state()).src === "/videos/strazca-michalska-brana.mp4" && !(await state()).muted);
check("B: bez lišty hry (Inventár, Úlohy) – celá obrazovka", !(await evaluate(`[...document.querySelectorAll('button')].some(b => /Inventár|Úlohy/.test(b.textContent))`)));
check("B: titulky – Strážcov monológ", await waitFor(`document.querySelector('[data-story-captions]')?.textContent.includes('Videl som ťa')`, 6000));
await shot("5-video-b");
check("B: počas videa ešte bez zápisu", !(await saved()).flags?.[TALKED]);
await evaluate(`(() => { const v = ${V}; v.currentTime = Math.max(0, v.duration - 0.4); return true; })()`);
check("B: po konci hneď zápis č. 1 (bez medzikroku)", await waitFor(`document.body.innerText.includes(${JSON.stringify(P1)})`, 10000) && !(await has("Spustiť kapitolu")) && !(await bodyText()).includes(HANDOVER));
const sB = await saved();
check("B: rozhovor zapísaný, video videné, zápis v Inventári, úloha spustená", sB.flags?.[TALKED] && sB.flags?.[SEEN_B] && sB.inventory?.some(i => i.id === NOTE) && sB.quests?.some(q => q.questId === "quest-golden-key"));
check("B: stránka sa zase posúva", (await evaluate(`document.body.style.overflow`)) !== "hidden");
await send("Page.reload"); await sleep(4500);
check("B po F5: rovno znova papier", (await bodyText()).includes(P1));
check("B: „Preskúmať nultý bod“ → prvá úloha", await tap("Preskúmať nultý bod", 2500) && (await bodyText()).toLowerCase().includes("tvoja úloha") && (await saved()).flags?.[READ] === true);
// „Preskočiť“ pri B → hneď papier
await loadSave(arrivalPatch); await tap("Som pri bráne", 2000);
check("B: „Preskočiť“ → hneď zápis č. 1", await tap("Preskočiť", 1500) && await waitFor(`document.body.innerText.includes(${JSON.stringify(P1)})`) && (await saved()).inventory?.some(i => i.id === NOTE));
// chýbajúci súbor B → písaný rozhovor
blockVideo = "strazca-michalska-brana.mp4";
await loadSave(arrivalPatch); await tap("Som pri bráne", 2500);
check("B chýba: „Brána mlčí…“ a „Osloviť Strážcu“", await waitFor(`document.body.innerText.includes('Brána mlčí')`) && await has("Osloviť Strážcu"));
await tap("Osloviť Strážcu", 1500);
for (let i = 0; i < 30 && !(await has("Čo ti tu pátrač zanechal?")); i++) await sleep(500);
check("B chýba: rozhovor → odovzdanie textom", await tap("Čo ti tu pátrač zanechal?", 2500) && (await bodyText()).includes(HANDOVER) && await has("Prezrieť zápis"));
check("B chýba: „Prezrieť zápis“ → papier so „Zavrieť“", await tap("Prezrieť zápis", 2000) && (await bodyText()).includes(P1) && await has("Zavrieť"));
blockVideo = null;
// staré uloženie po rozhovore
await loadSave({ ...arrivalPatch, screen: "puzzle", flags: { ...gateFlags, [TALKED]: true }, inventory: base.inventory });
check("staré uloženie po rozhovore: odovzdanie textom, bez videa", (await bodyText()).includes(HANDOVER) && !(await evaluate(`!!document.querySelector('[data-story-video]')`)));

check("bez posúvania do strany", await evaluate(`document.documentElement.scrollWidth <= ${W}`));
check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 300));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
