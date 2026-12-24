// Prehliadač: zvuky (19 hotových, 1. 12. 2026) – správna odpoveď znie, vypínač v lište všetko stíši, zvuk mesta hrá
const FX = await import("../tools/fixtures.mjs");
// ako slučka a pri nahratom hlase aj počas videa stíchne, krátky zvuk nezaznie počas hlasu, zvuk pred videom Strážcu
// zaznie a video začne až po ňom; súbory sa dajú dekódovať a nemajú ticho na začiatku.
const [, , appUrl, outDir, label, savePath, variant = "3d"] = process.argv;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const { readFileSync } = await import("node:fs");
for (let i = 0; i < 40; i++) { try { await (await fetch(`http://127.0.0.1:9333/json/version`)).json(); break; } catch { await sleep(250); } }
const target = await (await fetch(`http://127.0.0.1:9333/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener("open", r));
let id = 0; const pending = new Map(); const errors = []; const soundRequests = [];
ws.addEventListener("message", e => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text);
  if (m.method === "Network.requestWillBeSent" && /\/sounds\//.test(m.params.request.url)) soundRequests.push(m.params.request.url);
});
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async expr => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const text = () => evaluate(`document.body.innerText.replace(/\\s+/g, ' ')`);
const base = JSON.parse(readFileSync(savePath, "utf8"));
const plays = name => evaluate(`window.__plays.filter(p => p.src.includes('/sounds/${name}.mp3'))`);
const shortPlays = () => evaluate(`window.__plays.filter(p => p.src.includes('/sounds/') && !p.src.includes('city-ambient'))`);
// zvuk mesta hrá = niektorý jeho prvok beží a nie je stíšený na nulu
const ambientAudible = () => evaluate(`window.__els.some(e => e.src.includes('city-ambient') && !e.paused && e.volume > 0.02)`);

await send("Page.enable"); await send("Runtime.enable"); await send("Network.enable");
await send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__plays = []; window.__els = []; const p = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.__plays.push({ src: this.currentSrc || this.src || this.getAttribute('src') || '', t: performance.now(), tag: this.tagName }); if (!window.__els.includes(this)) window.__els.push(this); return p.call(this); };` });
await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 800, deviceScaleFactor: 1, mobile: true });
if (variant === "reduced") await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
async function load(patch, muted = false) {
  await send("Page.navigate", { url: appUrl }); await sleep(2500);
  // nová návšteva (aj pamäť karty sa zmaže, od 24. 12. 2026) → úvod „Pokračovať v kapitole I“
  await evaluate(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(JSON.stringify({ ...base, ...patch }))}); ${muted ? `localStorage.setItem("mysterium-sound-muted", "true");` : ""} true`);
  await send("Page.reload"); await sleep(3000);
  await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Pokračovať v kapitole I')?.click(); true`); await sleep(2500);
}
async function tapEl(expr) {
  const c = await evaluate(`(() => { const b = ${expr}; if (!b) return null; b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
  if (!c) return false;
  for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: c[0], y: c[1], button: "left", clickCount: 1 });
  return true;
}
async function answer(v) {
  await evaluate(`(() => { const i = document.querySelector('main input'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, ${JSON.stringify(v)}); i.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`); await sleep(200);
  await tapEl(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Overiť')`); await sleep(400);
}

const ID9 = FX.sceneId(8), F9 = ID9.replace(/-/g, "_") + "_solved"; // id scény 9 a príznak vyriešenia (z dát)
const S9 = [F9, `puzzle-solved-${ID9}`];
const flags9 = Object.fromEntries(Object.entries(base.flags).filter(([k]) => !k.startsWith("finale-") && !S9.includes(k) && !k.includes("zlaty") && k !== "chapter_one_completed"));
// bez artefaktu scény 9, aby sa po správnej odpovedi otvorilo okno „Tajomstvo odhalené“
const scene9 = { screen: "puzzle", currentSceneIndex: 8, currentActId: "act-3", flags: flags9, hintsUsed: {}, artifacts: (base.artifacts ?? []).filter(a => a.id !== `artifact-${ID9}`) };

// 1) úloha: zvuk mesta je vypnutý (7. 12. 2026); nápoveda, zlá a správna odpoveď a artefakt majú zvuk
await load(scene9);
check("zvuk mesta nehrá (vypnutý rozhodnutím Miloša)", (await plays("city-ambient")).length === 0 && !(await ambientAudible()));
await tapEl(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('Prečítať ďalšiu poznámku'))`); await sleep(400);
check("nápoveda v úlohe: zaznie hint-open", (await plays("hint-open")).length === 1);
await answer("Zlá odpoveď");
check("zlá odpoveď v úlohe: zaznie minigame-wrong", (await plays("minigame-wrong")).length === 1);
await answer(FX.answersAt(8)[0]);
check("správna odpoveď: „Odpoveď potvrdená…“ a zaznie puzzle-success", (await text()).includes("Odpoveď potvrdená") && (await plays("puzzle-success")).length === 1);
await sleep(1800);
const ps = (await plays("puzzle-success"))[0], dr = (await plays("digit-reveal"))[0];
check("artefakt: zaznie digit-reveal po zvuku správnej odpovede (nie súčasne)", !!ps && !!dr && dr.t - ps.t >= (variant === "reduced" ? 500 : 1000), ps && dr ? `${Math.round(dr.t - ps.t)} ms` : "chýba");

// 2) počas nahratého hlasu: zvuk mesta stíchne, krátky zvuk nezaznie; po hlase sa zvuk mesta vráti
await load(scene9);
await tapEl(`document.querySelector('[data-voice-src]')`); await sleep(1200);
check("hlas rozprávača hrá", (await evaluate(`document.documentElement.dataset.voicePlaying ?? ''`)).includes("/audio/"));
await answer(FX.answersAt(8)[0]);
check("počas hlasu: odpoveď prijatá, puzzle-success nezaznie", (await text()).includes("Odpoveď potvrdená") && (await plays("puzzle-success")).length === 0);
check("ani pri hlase zvuk mesta nehrá", (await plays("city-ambient")).length === 0);

// 3) vypnutý zvuk v lište: nič nezaznie a nič sa nesťahuje
const requestsBefore = soundRequests.length;
await load(scene9, true);
await answer(FX.answersAt(8)[0]);
check("vypnutý zvuk: odpoveď prijatá, žiadny zvuk ani zvuk mesta", (await text()).includes("Odpoveď potvrdená") && (await shortPlays()).length === 0 && !(await ambientAudible()));
check("vypnutý zvuk: žiadny zvukový súbor sa nesťahuje", soundRequests.length === requestsBefore, soundRequests.slice(requestsBefore).join(", "));

// 4) video Strážcu: najprv npc-message, video až o 0,5 s; počas videa zvuk mesta stíchne
const gateFlags = { ...base.flags, seen_intro_city_video: true };
for (const k of ["talked_to_michalska_guardian", "read_detective_note_nulty_bod", "seen_guardian_handover_video"]) delete gateFlags[k];
await load({ screen: "intro", currentSceneIndex: 0, currentActId: "act-1", flags: gateFlags, quests: (base.quests ?? []).filter(q => q.questId !== "quest-golden-key"), inventory: base.inventory.filter(i => i.id !== "detective-note-nulty-bod") });
await tapEl(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Som pri bráne')`);
await sleep(2500);
const all = await evaluate(`window.__plays`);
const cue = all.find(p => p.src.includes("/sounds/npc-message.mp3"));
const vid = all.find(p => p.tag === "VIDEO");
check("video Strážcu: najprv zaznie npc-message", !!cue);
check("video začne až po zvuku (aspoň 0,45 s), nie súčasne s hlasom", !!cue && !!vid && vid.t - cue.t >= 450 && vid.t - cue.t <= 1500, cue && vid ? `${Math.round(vid.t - cue.t)} ms` : JSON.stringify(all.map(p => p.src.split('/').pop())));
check("video Strážcu hrá a zvuk mesta počas neho stíchne", await evaluate(`(() => { const v = document.querySelector('[data-story-video] video'); return !!v && !v.paused; })()`) && !(await ambientAudible()));

// zvuk mesta sa počas celej hry nestiahol (meranie súborov nižšie ho už sťahuje zámerne)
check("zvuk mesta sa nikde v hre nestiahol (vypnutý)", !soundRequests.some(u => u.includes("city-ambient")), soundRequests.filter(u => u.includes("city-ambient")).join(", "));

// 5) súbory: 19 hotových sa dá dekódovať, rozumná dĺžka, bez ticha na začiatku
const DONE = ["puzzle-success", "npc-message", "digit-found", "dial-click", "minigame-wrong", "hint-open", "compartment-open", "digit-reveal", "tile-slide", "minigame-correct-step", "chest-dial-click", "chest-lock-open", "chest-lock-wrong", "chest-shine", "chest-hasp-release", "chest-key-insert", "chest-key-turn", "chest-lid-creak", "city-ambient", "photo-piece-snap"];
// hlasitosť: najhlasnejšie miesto aspoň −20 dB (0,1); začiatok zvuku (10 % špičky) do 300 ms
const info = await evaluate(`(async () => { const ctx = new OfflineAudioContext(1, 44100, 44100); const out = {}; for (const n of ${JSON.stringify(DONE)}) { try { const buf = await ctx.decodeAudioData(await (await fetch('/sounds/' + n + '.mp3')).arrayBuffer()); let peak = 0; for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i])); } const d = buf.getChannelData(0); let first = -1; for (let i = 0; i < d.length; i++) { if (Math.abs(d[i]) > peak * 0.1) { first = i; break; } } out[n] = { dur: +buf.duration.toFixed(2), peakDb: peak > 0 ? +(20 * Math.log10(peak)).toFixed(1) : -999, startMs: first < 0 ? -1 : Math.round(first / buf.sampleRate * 1000) }; } catch (e) { out[n] = { error: String(e) }; } } return out; })()`);
console.log("ZVUKY " + JSON.stringify(info));
const quiet = Object.entries(info ?? {}).filter(([, v]) => !v.error && v.peakDb < -20).map(([n, v]) => `${n} ${v.peakDb} dB`);
const bad = Object.entries(info ?? {}).filter(([n, v]) => v.error || v.startMs < 0 || v.startMs > 300 || (n === "city-ambient" ? v.dur < 10 : v.dur > 3));
check("20 súborov sa dá dekódovať, krátke zvuky do 3 s, zvuk začne do 0,3 s", Object.keys(info ?? {}).length === 20 && bad.length === 0, JSON.stringify(bad));
check("zvuky sú počuteľné (najhlasnejšie miesto aspoň −20 dB)", quiet.length === 0, `takmer tiché: ${quiet.join(", ")}`);

check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 300));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close(); process.exit(0);
