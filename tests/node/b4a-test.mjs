// Test kroku B4a: obrazovka Strážcu po konci aktu III a prevod starých uložení.
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const E = await import("./engine/index.ts");
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const V = await import("./test-values.mjs");
const chapter = game.chapters[0];
const quests = chapter.quests;
const KEY = "mysterium-progress-v2";
const FINALE_BACKUP = `${KEY}-backup-before-finale`;
const REPAIR_BACKUP = `${KEY}-backup-before-repair`;
const FRAG3 = "torn-photo-fragment-act-3";
const MAP = "chapter-two-map-fragment";
const countOf = (s, id) => s.inventory.filter(i => i.id === id).length;
const frags = s => ["torn-photo-fragment-act-1", "torn-photo-fragment-act-2", FRAG3].map(id => countOf(s, id)).join("/");
const at = s => `${s.screen}|${s.currentSceneIndex + 1}`;
const reload = s => { store.clear(); E.saveGameState(s); return E.loadRepairedGameState(game); };
const leave = s => typeof E.leaveFinaleGuardian === "function" ? E.leaveFinaleGuardian(chapter, s) : s;

function step(s) {
  if (s.screen === "puzzle") return E.solvePuzzle(s, chapter.scenes[s.currentSceneIndex], quests);
  if (s.screen === "history") return E.continueAfterHistory(s, chapter);
  if (s.screen === "actTransition") return E.completeActEnding(chapter, s);
  if (s.screen === "finaleGuardian") return leave(s);
  // od B4b: truhlica
  if (s.screen === "finaleChest") {
    const next = E.getFinaleLocks(chapter, s).find(l => l.isNext);
    if (next) return E.unlockFinaleLock(chapter, s, next.actId, next.code).gameState;
    if (!s.flags["finale-chest-opened"]) return E.openFinaleChest(chapter, E.insertFinaleKey(chapter, s).gameState).gameState;
    return E.leaveFinaleChest(chapter, s);
  }
  // od B5: fotografia
  if (s.screen === "finalePhoto") return s.flags["finale-photo-assembled"] ? E.leaveFinalePhoto(chapter, s) : E.markFinalePhotoAssembled(chapter, s);
  // od B6: zadanie miesta
  if (s.screen === "finalePlace") return s.flags["finale-place-solved"] ? E.leaveFinalePlace(chapter, s) : E.submitFinalePlace(chapter, s, V.place.acceptedAnswers[1]).gameState;
  return s;
}
function playToEnd(s, { f5 = false } = {}) {
  const seq = []; const snaps = {}; let guard = 0;
  while (s.screen !== "finish" && guard++ < 80) {
    if (seq[seq.length - 1] !== at(s)) seq.push(at(s)); snaps[at(s)] ??= s;
    const next = step(s);
    if (next === s) break;
    s = f5 ? reload(next) : next;
  }
  seq.push(at(s)); snaps[at(s)] = s;
  return { s, seq, snaps };
}

check("engine má leaveFinaleGuardian a migrateFinishedSaveToFinale", typeof E.leaveFinaleGuardian === "function" && typeof E.migrateFinishedSaveToFinale === "function");

let start = { ...E.createNewGameState(), screen: "puzzle" };
start = E.applyDialogueChoiceActions(start, chapter.scenes[0].dialogues[0].nodes.find(n => n.id === "handover-note").choices[0], quests);
start = { ...start, flags: { ...start.flags, [chapter.scenes[0].detectiveNote.readFlagId]: true } };
const run = playToEnd(start);
const end = run.s;
console.log("koniec poradia: " + run.seq.slice(-5).join(" → "));
check("celá kapitola: skóre 1010", end.score === 1010, String(end.score));
check("po konci aktu III príde Strážca, potom truhlica (B4b), fotografia (B5) a záverečná obrazovka", run.seq.slice(-5).join(" → ") === "finaleGuardian|10 → finaleChest|10 → finalePhoto|10 → finalePlace|10 → finish|10", run.seq.slice(-5).join(" → "));
check("útržky 1/1/1, bez útržku mapy", frags(end) === "1/1/1" && countOf(end, MAP) === 0, frags(end));
check("príznak finale-started je v uložení", end.flags["finale-started"] === true);

const runF5 = playToEnd(start, { f5: true });
check("F5 po každom kroku: rovnaké poradie a výsledok", runF5.seq.join() === run.seq.join() && runF5.s.score === 1010 && frags(runF5.s) === "1/1/1", runF5.seq.slice(-3).join(" → "));

const t3 = run.snaps["actTransition|10"];
let r = t3; for (let i = 0; i < 4; i++) r = E.completeActEnding(chapter, r);
check("4× „Prijať útržok“: tretí útržok raz, obrazovka Strážcu", countOf(r, FRAG3) === 1 && r.screen === "finaleGuardian", `${countOf(r, FRAG3)} | ${r.screen}`);
let g = r; for (let i = 0; i < 4; i++) g = leave(g);
check("4× „Otvoriť truhlicu“: tretí útržok stále raz, obrazovka truhlice (od B4b)", countOf(g, FRAG3) === 1 && g.screen === "finaleChest", `${countOf(g, FRAG3)} | ${g.screen}`);
const guardian = run.snaps["finaleGuardian|10"];
if (guardian) {
  const f = reload(guardian);
  check("F5 na obrazovke Strážcu: ostane Strážca, bez zálohy", f.screen === "finaleGuardian" && !store.get(FINALE_BACKUP) && !store.get(REPAIR_BACKUP), f.screen);
  check("odchod zo Strážcu mimo jeho obrazovky nič nezmení", E.leaveFinaleGuardian(chapter, end) === end);
} else check("obrazovka Strážcu existuje", false);

// staré uloženia
const loadRaw = save => { store.clear(); const raw = JSON.stringify(save); store.set(KEY, raw); const loaded = E.loadRepairedGameState(game); return { loaded, raw }; };
{
  const { loaded } = loadRaw({ ...E.createNewGameState(), screen: "intro" });
  check("staré uloženie – začiatok: bez zmeny, bez záloh", loaded.screen === "intro" && !store.get(FINALE_BACKUP) && !store.get(REPAIR_BACKUP));
}
{
  const { loaded } = loadRaw(run.snaps["puzzle|5"]);
  const done = playToEnd(loaded);
  check("staré uloženie – uprostred (scéna 5): bez zálohy, dohrá sa cez Strážcu, 1/1/1, 1010", !store.get(FINALE_BACKUP) && done.seq.includes("finaleGuardian|10") && frags(done.s) === "1/1/1" && done.s.score === 1010);
}
{
  // záverečná obrazovka spred zmeny: útržok mapy, bez tretieho útržku, bez príznaku
  const { "finale-started": _drop, ...oldFlags } = end.flags;
  const mapItem = { id: MAP, title: "Útržok mapy ďalšieho prípadu", icon: "🗺️", description: "Poškodený kúsok mapy." };
  const oldFinish = { ...end, screen: "finish", flags: oldFlags, inventory: [...end.inventory.filter(i => i.id !== FRAG3), mapItem] };
  const { loaded, raw } = loadRaw(oldFinish);
  check("stará záverečná obrazovka: prevod na Strážcu", loaded.screen === "finaleGuardian" && loaded.flags["finale-started"] === true, loaded.screen);
  check("stará záverečná obrazovka: záloha v …-backup-before-finale = pôvodné uloženie", store.get(FINALE_BACKUP) === raw && !store.get(REPAIR_BACKUP));
  check("stará záverečná obrazovka: tretí útržok práve raz, útržok mapy preč", countOf(loaded, FRAG3) === 1 && countOf(loaded, MAP) === 0, `${countOf(loaded, FRAG3)} | ${countOf(loaded, MAP)}`);
  check("stará záverečná obrazovka: skóre, artefakty a číslice ostali", loaded.score === oldFinish.score && loaded.artifacts.length === oldFinish.artifacts.length && loaded.foundCodeItemIds.join() === oldFinish.foundCodeItemIds.join());
  // druhé načítanie: nič sa nezdvojí, záloha sa neprepíše
  store.set(KEY, JSON.stringify({ ...loaded, screen: "finish", flags: oldFlags, inventory: [...loaded.inventory, mapItem] }));
  const backupBefore = store.get(FINALE_BACKUP);
  const again = E.loadRepairedGameState(game);
  check("druhý prevod: záloha sa neprepíše, tretí útržok stále raz", store.get(FINALE_BACKUP) === backupBefore && countOf(again, FRAG3) === 1 && countOf(again, MAP) === 0);
  // po odchode zo Strážcu a F5 ostane záverečná obrazovka (bez zacyklenia)
  const left = E.leaveFinaleGuardian(chapter, loaded);
  store.clear(); E.saveGameState(left); const f = E.loadRepairedGameState(game);
  check("po prevode: Strážca → truhlica (od B4b) → F5 ostane na truhlici", f.screen === "finaleChest" && !store.get(FINALE_BACKUP), f.screen);
}
{
  const { loaded } = loadRaw(end);
  check("záverečná obrazovka po zmene (s príznakom): ostane, bez zálohy", loaded.screen === "finish" && !store.get(FINALE_BACKUP) && !store.get(REPAIR_BACKUP));
}
check("dáta: video Strážcu s titulkami (videoSrc, captionsSrc)", /\.mp4$/.test(chapter.finale.guardian.videoSrc ?? "") && /\.vtt$/.test(chapter.finale.guardian.captionsSrc ?? ""));

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
