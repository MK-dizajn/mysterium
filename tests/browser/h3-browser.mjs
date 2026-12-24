// Prehliadač: H3 – hlas pri zápise č. 1 (#8), na konci aktu I (#69) a v závere (#77, #78) so samospustením po ťuknutí.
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
const W = 360, H = 740;
const NOTE = "/audio/hlas-008-patrac.mp3", ACT = "/audio/hlas-069-strazca.mp3", END = "/audio/hlas-077-rozpravac.mp3", QUOTE = "/audio/hlas-078-patrac.mp3";
const vb = src => `document.querySelector('[data-voice-src="${src}"]')`;
const has = src => evaluate(`!!${vb(src)}`);
const size = src => evaluate(`(() => { const b = ${vb(src)}; if (!b) return null; const r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), b.getAttribute('aria-label')]; })()`);
const playing = () => evaluate(`document.documentElement.dataset.voicePlaying || ""`);
const waitPlaying = async (src, ms = 6000) => { for (let i = 0; i < ms / 250; i++) { if ((await playing()) === src) return true; await sleep(250); } return false; };
const btn = t => `[...document.querySelectorAll('button')].find(b => b.textContent.trim().includes(${JSON.stringify(t)}) || b.getAttribute('aria-label') === ${JSON.stringify(t)})`;
async function tapEl(expr, wait = 1200) {
  const c = await evaluate(`(() => { const b = ${expr}; if (!b) return null; b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
  if (!c) return false;
  for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: c[0], y: c[1], button: "left", clickCount: 1 });
  await sleep(wait); return true;
}
const tap = (t, wait) => tapEl(btn(t), wait);

const base = JSON.parse(readFileSync(savePath, "utf8"));
const TALKED = "talked_to_michalska_guardian", READ = "read_detective_note_nulty_bod";
const noteFlags = { ...base.flags, seen_intro_city_video: true, seen_guardian_handover_video: true, [TALKED]: true }; delete noteFlags[READ];
async function load(patch, { muted = false } = {}) {
  await send("Page.navigate", { url: appUrl }); await sleep(2500);
  // nová návšteva (aj pamäť karty sa zmaže, od 24. 12. 2026) → úvod „Pokračovať v kapitole I“
  await evaluate(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("mysterium-progress-v2", ${JSON.stringify(JSON.stringify({ ...base, ...patch }))}); ${muted ? `localStorage.setItem("mysterium-sound-muted", "true");` : ""} true`);
  await send("Page.reload"); await sleep(3000);
  await tap("Pokračovať v kapitole I", 3500); // skutočné ťuknutie = povolenie zvuku
}

await send("Page.enable"); await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: true });
if (variant === "reduced") await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });

// ===== #8 zápis č. 1 po Strážcovi (otvorí sa po ťuknutí)
await load({ screen: "puzzle", currentSceneIndex: 0, currentActId: "act-1", flags: noteFlags });
check("#8: papier zápisu s tlačidlom 44 px", (await evaluate(`document.body.innerText.includes('Ak toto čítaš')`)) && (await size(NOTE))?.[0] >= 44 && (await size(NOTE))?.[1] >= 44, JSON.stringify(await size(NOTE)));
check("#8: hlas pátrača sa spustí sám (na zápis viedlo ťuknutie)", await waitPlaying(NOTE));
const pos = await evaluate(`(() => { const b = ${vb(NOTE)}.getBoundingClientRect(); const p = document.querySelector('[data-detective-paper]').getBoundingClientRect(); return [Math.round(b.bottom), Math.round(p.top)]; })()`);
check("#8: tlačidlo nad papierom (nie na ňom)", pos[0] <= pos[1] + 1, JSON.stringify(pos));
check("bez posúvania do strany", await evaluate(`document.documentElement.scrollWidth <= ${W}`));
await shot("1-zapis");
check("#8: „Preskúmať nultý bod“ hlas zastaví", await tap("Preskúmať nultý bod", 2000) && (await playing()) === "");
// Inventár: „Prečítať zápis“
await tap("Inventár", 1500);
check("#8 v Inventári: „Prečítať zápis“ spustí hlas", await tap("Prečítať zápis", 1500) && await waitPlaying(NOTE));
check("#8 v Inventári: „Zavrieť“ hlas zastaví", await tap("Zavrieť", 1000) && (await playing()) === "");
// vypnutý zvuk: nič samo
await load({ screen: "puzzle", currentSceneIndex: 0, currentActId: "act-1", flags: noteFlags }, { muted: true });
await sleep(1500);
check("#8 pri vypnutom zvuku: nič sa nespustí samo, tlačidlo ostane", (await playing()) === "" && await has(NOTE));

// ===== #69 koniec aktu I
await load({ screen: "actTransition", currentActId: "act-1", currentSceneIndex: 3 });
check("#69: obrazovka „Hlas Strážcu“ s tlačidlom", (await evaluate(`document.body.innerText.toLowerCase().includes('hlas strážcu')`)) && (await size(ACT))?.[1] >= 44);
check("#69: hlas Strážcu sa spustí sám", await waitPlaying(ACT));
await shot("2-koniec-aktu");
check("#69: „Prijať útržok“ hlas zastaví", await tap("Prijať útržok", 1500) && (await playing()) === "");
// koniec aktu II (pečať) bez hlasu
await load({ screen: "actTransition", currentActId: "act-2", currentSceneIndex: 6 });
check("koniec aktu II: bez tlačidla hlasu (nenahrané)", !(await evaluate(`!!document.querySelector('[data-voice-src]')`)));

// ===== #77 a #78 záver
// dohraté finále (inak by načítanie presunulo hru späť do finále)
await load({ screen: "finish", flags: { ...base.flags, "finale-started": true, "finale-key-inserted": true, "finale-chest-opened": true, "finale-photo-assembled": true, "finale-photo-seen": true, "finale-place-solved": true } });
check("#77: záver s tlačidlom, hlas sa spustí sám", (await size(END))?.[1] >= 44 && await waitPlaying(END));
check("#78: citát má vlastné tlačidlo (nespúšťa sa samo)", (await size(QUOTE))?.[1] >= 44 && (await playing()) === END);
await shot("3-zaver");
check("#78: ťuknutie na citát zastaví záver a prehrá citát", await tapEl(vb(QUOTE), 1200) && (await playing()) === QUOTE);
await tap("Inventár", 1500);
check("odchod do Inventára hlas zastaví", (await playing()) === "");
await tap("Späť k pátraniu", 2000);
await sleep(1500);
check("#77 po návrate sa už nespustí znova (iba prvýkrát)", (await playing()) === "" && await has(END));
check("bez posúvania do strany", await evaluate(`document.documentElement.scrollWidth <= ${W}`));

check("bez chýb v prehliadači", errors.length === 0, errors.join(" | ").slice(0, 300));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
ws.close();
