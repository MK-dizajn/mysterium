// Test kroku B4b: truhlica s tromi zámkami po obrazovke Strážcu.
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const E = await import("./engine/index.ts");
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const V = await import("./test-values.mjs");
const chapter = game.chapters[0];
const quests = chapter.quests;
const F = chapter.finale;
const KEY = "mysterium-progress-v2";
const FINALE_BACKUP = `${KEY}-backup-before-finale`;
const FRAG4 = "torn-photo-fragment-chest";
const countOf = (s, id) => s.inventory.filter(i => i.id === id).length;
const at = s => `${s.screen}|${s.currentSceneIndex + 1}`;
const reload = s => { store.clear(); E.saveGameState(s); return E.loadRepairedGameState(game); };
const has = n => typeof E[n] === "function";
const locks = s => E.getFinaleLocks(chapter, s);

function step(s) {
  if (s.screen === "puzzle") return E.solvePuzzle(s, chapter.scenes[s.currentSceneIndex], quests);
  if (s.screen === "history") return E.continueAfterHistory(s, chapter);
  if (s.screen === "actTransition") return E.completeActEnding(chapter, s);
  if (s.screen === "finaleGuardian") return E.leaveFinaleGuardian(chapter, s);
  if (s.screen === "finaleChest") {
    const next = locks(s).find(l => l.isNext);
    if (next) return E.unlockFinaleLock(chapter, s, next.actId, next.code).gameState;
    if (!s.flags["finale-key-inserted"]) return E.insertFinaleKey(chapter, s).gameState;
    if (!s.flags["finale-chest-opened"]) return E.openFinaleChest(chapter, s).gameState;
    return has("leaveFinaleChest") ? E.leaveFinaleChest(chapter, s) : s;
  }
  // od B5: fotografia
  if (s.screen === "finalePhoto") return s.flags["finale-photo-assembled"] ? E.leaveFinalePhoto(chapter, s) : E.markFinalePhotoAssembled(chapter, s);
  // od B6: zadanie miesta
  if (s.screen === "finalePlace") return s.flags["finale-place-solved"] ? E.leaveFinalePlace(chapter, s) : E.submitFinalePlace(chapter, s, V.place.acceptedAnswers[1]).gameState;
  return s;
}
function playToEnd(s, { f5 = false } = {}) {
  const seq = []; const snaps = []; let guard = 0;
  while (s.screen !== "finish" && guard++ < 100) {
    if (seq[seq.length - 1] !== at(s)) seq.push(at(s));
    snaps.push(s);
    const next = step(s);
    if (next === s) break;
    s = f5 ? reload(next) : next;
  }
  if (seq[seq.length - 1] !== at(s)) seq.push(at(s));
  snaps.push(s);
  return { s, seq, snaps };
}

check("engine má leaveFinaleChest", has("leaveFinaleChest"));
let start = { ...E.createNewGameState(), screen: "puzzle" };
start = E.applyDialogueChoiceActions(start, chapter.scenes[0].dialogues[0].nodes.find(n => n.id === "handover-note").choices[0], quests);
start = { ...start, flags: { ...start.flags, [chapter.scenes[0].detectiveNote.readFlagId]: true } };
const run = playToEnd(start);
const end = run.s;
const tail = run.seq.slice(-4).join(" → ");
console.log("koniec poradia: " + tail);
check("celá kapitola: skóre 1010 (finále skóre nemení)", end.score === 1010, String(end.score));
check("poradie: … Strážca → truhlica → fotografia (B5) → záverečná obrazovka", tail === "finaleChest|10 → finalePhoto|10 → finalePlace|10 → finish|10", tail);
check("štvrtý útržok práve raz, všetky 3 zámky, kľúč a truhlica v uložení", countOf(end, FRAG4) === 1 && ["finale-lock-open-act-1", "finale-lock-open-act-2", "finale-lock-open-act-3", "finale-key-inserted", "finale-chest-opened"].every(f => end.flags[f]));
const runF5 = playToEnd(start, { f5: true });
check("F5 po každom kroku (aj po každom zámku a po otvorení): rovnaký výsledok", runF5.seq.join() === run.seq.join() && runF5.s.score === 1010 && countOf(runF5.s, FRAG4) === 1, runF5.seq.slice(-3).join(" → "));

// --- truhlica: zámky ---
const chest0 = run.snaps.find(s => s.screen === "finaleChest");
if (chest0) {
  check("na obrazovke truhlice je na rade zámok I", locks(chest0).map(l => `${l.lockLabel}${l.isNext ? "*" : ""}`).join(" ") === "I* II III");
  const wrong = E.unlockFinaleLock(chapter, chest0, "act-1", ["3", "8", "2"]);
  check("zlý kód: stav sa nezmení", wrong.result === "wrong" && wrong.gameState === chest0);
  check("zlý kód: výsledok neprezradí, ktorá číslica je zlá (iba „wrong“)", JSON.stringify(Object.keys(wrong).sort()) === JSON.stringify(["gameState", "result"]) && typeof wrong.result === "string");
  check("text zlého kódu nemá číslice ani poradie", !/\d|prv|druh|tret/i.test(F.chest.wrongCodeText), F.chest.wrongCodeText);
  check("zámok II mimo poradia sa neotvorí", E.unlockFinaleLock(chapter, chest0, "act-2", V.codeOf("act-2")).gameState === chest0);
  check("zámok III mimo poradia sa neotvorí", E.unlockFinaleLock(chapter, chest0, "act-3", V.codeOf("act-3")).gameState === chest0);
  check("kľúč sa nedá vložiť pred zámkami", E.insertFinaleKey(chapter, chest0).gameState === chest0);
  check("z truhlice sa nedá odísť pred otvorením", has("leaveFinaleChest") && E.leaveFinaleChest(chapter, chest0) === chest0);
  let s = E.unlockFinaleLock(chapter, chest0, "act-1", V.codeOf("act-1")).gameState;
  s = reload(s);
  check("F5 po zámku I: zámok I ostane otvorený, na rade II, obrazovka truhlice", s.screen === "finaleChest" && locks(s).map(l => `${l.isOpen ? "o" : "z"}${l.isNext ? "*" : ""}`).join(" ") === "o z* z");
  s = E.unlockFinaleLock(chapter, s, "act-2", V.codeOf("act-2")).gameState;
  s = E.unlockFinaleLock(chapter, s, "act-3", V.codeOf("act-3")).gameState;
  // vloženie kľúča a otvorenie jedným ťuknutím, 4×
  const tap = st => E.openFinaleChest(chapter, E.insertFinaleKey(chapter, st).gameState).gameState;
  let t = s; for (let i = 0; i < 4; i++) t = tap(t);
  check("4× „Vložiť Zlatý kľúč“: štvrtý útržok práve raz", countOf(t, FRAG4) === 1 && t.flags["finale-chest-opened"]);
  t = reload(t);
  check("F5 po otvorení: obrazovka truhlice, útržok raz", t.screen === "finaleChest" && countOf(t, FRAG4) === 1);
  let l = t; for (let i = 0; i < 4; i++) l = E.leaveFinaleChest(chapter, l);
  check("4× „Prijať útržok a pokračovať“: fotografia (od B5), útržok raz", l.screen === "finalePhoto" && countOf(l, FRAG4) === 1);
} else check("obrazovka truhlice existuje", false);

// --- dáta: nové texty ---
check("dáta: „Odomknúť zámok“, „Prijať útržok a pokračovať“, „odomknutý“/„zamknutý“", F.chest.unlockLabel === "Odomknúť zámok" && F.chest.continueLabel === "Prijať útržok" /* od D5 */ && F.chest.lockOpenLabel === "odomknutý" && F.chest.lockClosedLabel === "zamknutý");

// --- staré uloženia ---
const loadRaw = save => { store.clear(); const raw = JSON.stringify(save); store.set(KEY, raw); return { loaded: E.loadRepairedGameState(game), raw }; };
{
  const { loaded } = loadRaw({ ...E.createNewGameState(), screen: "intro" });
  check("staré uloženie – začiatok: bez zmeny, bez zálohy", loaded.screen === "intro" && !store.get(FINALE_BACKUP));
}
{
  const mid = run.snaps.find(s => s.screen === "puzzle" && s.currentSceneIndex === 4);
  const { loaded } = loadRaw(mid);
  const done = playToEnd(loaded);
  check("staré uloženie – uprostred (scéna 5): dohrá sa cez truhlicu, 1010, útržok 4 raz", !store.get(FINALE_BACKUP) && done.seq.includes("finaleChest|10") && done.s.score === 1010 && countOf(done.s, FRAG4) === 1);
}
{
  const guardian = run.snaps.find(s => s.screen === "finaleGuardian");
  const { loaded } = loadRaw(guardian);
  check("staré uloženie – na Strážcovi: ostane, bez zálohy", loaded.screen === "finaleGuardian" && !store.get(FINALE_BACKUP));
  check("zo Strážcu ide hráč na truhlicu", E.leaveFinaleGuardian(chapter, loaded).screen === "finaleChest");
}
{
  // dočasná záverečná obrazovka z B4a: príznak finále, truhlica neotvorená
  const guardian = run.snaps.find(s => s.screen === "finaleGuardian");
  const b4aFinish = { ...guardian, screen: "finish" };
  const { loaded, raw } = loadRaw(b4aFinish);
  check("dočasná záverečná obrazovka z B4a → truhlica, záloha = pôvodné uloženie", loaded.screen === "finaleChest" && store.get(FINALE_BACKUP) === raw, loaded.screen);
  // ak záloha už existuje, neprepíše sa
  store.clear(); store.set(FINALE_BACKUP, "STARA"); store.set(KEY, raw); E.loadRepairedGameState(game);
  check("existujúca záloha …-backup-before-finale sa neprepíše", store.get(FINALE_BACKUP) === "STARA");
}
{
  const { loaded } = loadRaw(end);
  check("záverečná obrazovka po otvorení truhlice: ostane, bez zálohy", loaded.screen === "finish" && !store.get(FINALE_BACKUP));
}
{
  // stará záverečná obrazovka spred finále (B4a prevod stále platí): na Strážcu
  const { "finale-started": _a, "finale-lock-open-act-1": _b, "finale-lock-open-act-2": _c, "finale-lock-open-act-3": _d, "finale-key-inserted": _e, "finale-chest-opened": _f, ...oldFlags } = end.flags;
  const oldFinish = { ...end, flags: oldFlags, inventory: end.inventory.filter(i => i.id !== FRAG4 && i.id !== "torn-photo-fragment-act-3") };
  const { loaded } = loadRaw(oldFinish);
  check("stará záverečná obrazovka spred finále: prevod na Strážcu (ako v B4a)", loaded.screen === "finaleGuardian" && countOf(loaded, "torn-photo-fragment-act-3") === 1);
}
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
