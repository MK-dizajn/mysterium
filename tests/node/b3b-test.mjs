// Test kroku B3b: koniec aktu III (zloženie kľúča, tretí útržok) po scéne 10.
import { readFileSync } from "node:fs";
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
const FRAGS = ["torn-photo-fragment-act-1", "torn-photo-fragment-act-2", "torn-photo-fragment-act-3"];
const countOf = (s, id) => s.inventory.filter(i => i.id === id).length;
const fragSummary = s => FRAGS.map(id => countOf(s, id)).join("/");
const at = s => `${s.screen}|${s.currentSceneIndex + 1}`;
const reload = s => { store.clear(); E.saveGameState(s); return E.loadRepairedGameState(game); };

function step(s) {
  if (s.screen === "puzzle") return E.solvePuzzle(s, chapter.scenes[s.currentSceneIndex], quests);
  if (s.screen === "history") return E.continueAfterHistory(s, chapter);
  if (s.screen === "actTransition") return E.completeActEnding(chapter, s);
  // finále (od B4a/B4b): Strážca a truhlica
  if (s.screen === "finaleGuardian") return E.leaveFinaleGuardian(chapter, s);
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
    seq.push(at(s)); snaps[at(s)] = s;
    s = step(s);
    if (f5) s = reload(s);
  }
  seq.push(at(s)); snaps[at(s)] = s;
  return { s, seq, snaps };
}

// --- celá kapitola ---
let start = { ...E.createNewGameState(), screen: "puzzle" };
const accept = chapter.scenes[0].dialogues[0].nodes.find(n => n.id === "handover-note").choices[0];
start = E.applyDialogueChoiceActions(start, accept, quests);
start = { ...start, flags: { ...start.flags, [chapter.scenes[0].detectiveNote.readFlagId]: true } };
const run = playToEnd(start);
const end = run.s;
console.log("poradie: " + run.seq.join(" → "));
check("celá kapitola: skóre 1010", end.score === 1010, String(end.score));
const dedup = run.seq.filter((x, i) => x !== run.seq[i - 1]);
const tail = dedup.slice(-5).join(" → ");
check("po scéne 10: koniec aktu III → Strážca → truhlica → fotografia → záverečná obrazovka", tail === "finaleGuardian|10 → finaleChest|10 → finalePhoto|10 → finalePlace|10 → finish|10", tail);
check("konce aktov: po scéne 3, 6 a 10", run.seq.filter(x => x.startsWith("actTransition")).join(",") === "actTransition|4,actTransition|7,actTransition|10", run.seq.filter(x => x.startsWith("actTransition")).join(","));
check("útržky 1, 2, 3 každý práve raz", fragSummary(end) === "1/1/1", fragSummary(end));
check("útržok mapy zo scény 10 už nepribudne", countOf(end, "chapter-two-map-fragment") === 0);
check("Zlatý prešporský kľúč je v inventári", countOf(end, "golden-pressburg-key-complete") === 1);
check("štvrtý útržok z truhlice práve raz (od B4b)", countOf(end, "torn-photo-fragment-chest") === 1);

// --- F5 po každom kroku ---
const runF5 = playToEnd(start, { f5: true });
check("F5 po každom kroku: rovnaké poradie obrazoviek", runF5.seq.join() === run.seq.join());
check("F5 po každom kroku: rovnaký inventár a skóre", runF5.s.score === 1010 && runF5.s.inventory.map(i => i.id).join() === end.inventory.map(i => i.id).join(), `${runF5.s.score} | ${fragSummary(runF5.s)}`);

// --- koniec aktu III: opakované kliknutie a F5 ---
const t3 = run.snaps["actTransition|10"];
if (t3) {
  let r = t3; for (let i = 0; i < 4; i++) r = E.completeActEnding(chapter, r);
  check("opakované kliknutie (4×) na konci aktu III: 1 tretí útržok, obrazovka Strážcu", countOf(r, FRAGS[2]) === 1 && r.screen === "finaleGuardian", `${countOf(r, FRAGS[2])} | ${r.screen}`);
  let f = reload(t3);
  check("F5 na konci aktu III: obrazovka ostane, útržok ešte nie je", f.screen === "actTransition" && countOf(f, FRAGS[2]) === 0, `${at(f)} | ${fragSummary(f)}`);
  f = reload(E.completeActEnding(chapter, f));
  f = E.completeActEnding(chapter, f);
  check("F5 po prijatí útržku + ďalšie kliknutie: 1 tretí útržok, obrazovka Strážcu", countOf(f, FRAGS[2]) === 1 && f.screen === "finaleGuardian", `${countOf(f, FRAGS[2])} | ${f.screen}`);
  const tr = E.getActTransition(chapter, t3);
  check("koniec aktu III: dokončený akt III, žiadny ďalší akt", tr?.completedAct.id === "act-3" && !tr?.nextAct);
} else check("koniec aktu III existuje", false);

// --- staré uloženia ---
const loadRaw = save => { store.clear(); const raw = JSON.stringify(save); store.set(KEY, raw); const loaded = E.loadRepairedGameState(game); return { loaded, raw, backup: store.get(`${KEY}-backup-before-repair`) }; };
{
  const { loaded, backup } = loadRaw({ ...E.createNewGameState(), screen: "intro" });
  check("staré uloženie – začiatok: bez zmeny, bez zálohy", loaded.screen === "intro" && loaded.currentSceneIndex === 0 && !backup);
}
for (const [name, key] of [["uprostred aktu II (scéna 5)", "puzzle|5"], ["akt III pred scénou 10", "puzzle|10"]]) {
  const save = run.snaps[key];
  const { loaded, backup } = loadRaw(save);
  const done = playToEnd(loaded);
  check(`staré uloženie – ${name}: dohrá sa cez koniec aktu III, útržky 1/1/1, skóre 1010`, !backup && done.seq.includes("actTransition|10") && fragSummary(done.s) === "1/1/1" && done.s.score === 1010, `${fragSummary(done.s)} | ${done.s.score}`);
}
{
  // uloženie na záverečnej obrazovke z doby pred B3b: s útržkom mapy, bez tretieho útržku, bez finále
  const oldFlags = Object.fromEntries(Object.entries(end.flags).filter(([k]) => !k.startsWith("finale-")));
  const oldFinish = { ...end, flags: oldFlags, inventory: [...end.inventory.filter(i => i.id !== FRAGS[2] && i.id !== "torn-photo-fragment-chest"), { id: "chapter-two-map-fragment", title: "Útržok mapy ďalšieho prípadu", icon: "🗺️", description: "x" }] };
  const { loaded, raw, backup } = loadRaw(oldFinish);
  check("staré uloženie – záverečná obrazovka (od B4a): prevod na Strážcu so zálohou …-backup-before-finale", loaded.screen === "finaleGuardian" && store.get(`${KEY}-backup-before-finale`) === raw && !backup);
  check("staré uloženie – záverečná obrazovka (od B4a): útržok mapy preč, tretí útržok práve raz", countOf(loaded, "chapter-two-map-fragment") === 0 && countOf(loaded, FRAGS[2]) === 1);
}

// --- texty ---
// od C1: nextInstruction je rozdelený na poznámku (nextReflection) a cestu (route)
const next = chapter.scenes[9].nextReflection;
check("scéna 10, Ďalšia stopa: „Kľúč otvára viac, než si myslíš.“", next.includes("„Kľúč otvára viac, než si myslíš.“"), next);
check("scéna 10: bez útržku mapy a bez vety o jednom kľúči", !/útržok mapy/i.test(next) && !next.includes("Prešporok neukrýval"));
check("scéna 10: zvyšok textu rovnaký", next.startsWith(`Zlatý prešporský kľúč sa pred tebou konečne odhalil. Neotvára obyčajné dvere — odhaľuje ${V.answersOf(9)[1]}.`) && next.endsWith("Kľúč máš. Zostáva otvoriť to, čo pátrač zamkol.")); // od D5
const finish = readFileSync(new URL("./components/screens/FinishScreen.tsx", import.meta.url), "utf8").replace(/\s+/g, " ");
// od B7: dočasné vety z B3b nahradil záver z dát (finale.ending)
check("záverečná obrazovka (od B7): text a pokračovanie z dát", finish.includes("ending.paragraphs") && finish.includes("ending.continuationText"));
check("záverečná obrazovka: bez útržku mapy", !/útržok mapy/i.test(finish));
check("záverečná obrazovka: veta „Prešporok neukrýval jeden kľúč…“ ostáva v závere (z dát)", chapter.finale.ending.journalQuote === "Prešporok neukrýval jeden kľúč. Toto bol iba prvý." && finish.includes("ending.journalQuote"));
const transition = readFileSync(new URL("./components/screens/ActTransitionScreen.tsx", import.meta.url), "utf8");
check("obrazovka konca aktu ukáže zložený kľúč (getGoldenKeySvg) a rešpektuje vypnuté animácie", /getGoldenKeySvg/.test(transition) && /motion-safe|useReducedMotion/.test(transition));

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
