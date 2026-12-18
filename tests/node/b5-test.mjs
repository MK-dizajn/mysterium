// Test kroku B5: historická fotografia po truhlici.
import { existsSync, statSync } from "node:fs";
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const E = await import("./engine/index.ts");
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const V = await import("./test-values.mjs");
const chapter = game.chapters[0];
const quests = chapter.quests;
const P = chapter.finale.photo;
const KEY = "mysterium-progress-v2";
const FINALE_BACKUP = `${KEY}-backup-before-finale`;
const countOf = (s, id) => s.inventory.filter(i => i.id === id).length;
const at = s => `${s.screen}|${s.currentSceneIndex + 1}`;
const reload = s => { store.clear(); E.saveGameState(s); return E.loadRepairedGameState(game); };
const has = n => typeof E[n] === "function";
// pred zmenou funkcie ešte nie sú – náhrada, aby test dobehol
const markAssembled = E.markFinalePhotoAssembled ?? ((_c, s) => s);
const leavePhoto = E.leaveFinalePhoto ?? ((_c, s) => s);

function step(s) {
  if (s.screen === "puzzle") return E.solvePuzzle(s, chapter.scenes[s.currentSceneIndex], quests);
  if (s.screen === "history") return E.continueAfterHistory(s, chapter);
  if (s.screen === "actTransition") return E.completeActEnding(chapter, s);
  if (s.screen === "finaleGuardian") return E.leaveFinaleGuardian(chapter, s);
  if (s.screen === "finaleChest") {
    const next = E.getFinaleLocks(chapter, s).find(l => l.isNext);
    if (next) return E.unlockFinaleLock(chapter, s, next.actId, next.code).gameState;
    if (!s.flags["finale-chest-opened"]) return E.openFinaleChest(chapter, E.insertFinaleKey(chapter, s).gameState).gameState;
    return E.leaveFinaleChest(chapter, s);
  }
  if (s.screen === "finalePlace") return s.flags["finale-place-solved"] ? E.leaveFinalePlace(chapter, s) : E.submitFinalePlace(chapter, s, V.place.acceptedAnswers[1]).gameState;
  if (s.screen === "finalePhoto") {
    if (!s.flags["finale-photo-assembled"]) return E.markFinalePhotoAssembled(chapter, s);
    return E.leaveFinalePhoto(chapter, s);
  }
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

check("engine má markFinalePhotoAssembled a leaveFinalePhoto", has("markFinalePhotoAssembled") && has("leaveFinalePhoto"));


let start = { ...E.createNewGameState(), screen: "puzzle" };
start = E.applyDialogueChoiceActions(start, chapter.scenes[0].dialogues[0].nodes.find(n => n.id === "handover-note").choices[0], quests);
start = { ...start, flags: { ...start.flags, [chapter.scenes[0].detectiveNote.readFlagId]: true } };
const run = playToEnd(start);
const end = run.s;
const tail = run.seq.slice(-4).join(" → ");
console.log("koniec poradia: " + tail);
check("celá kapitola: skóre 1010", end.score === 1010, String(end.score));
check("poradie: … truhlica → fotografia → zadanie miesta (B6) → záverečná obrazovka", tail === "finaleChest|10 → finalePhoto|10 → finalePlace|10 → finish|10", tail);
check("všetky štyri útržky práve raz", P.fragmentIds.every(id => countOf(end, id) === 1), P.fragmentIds.map(id => countOf(end, id)).join("/"));
check("príznaky fotografie: zložená a videná", end.flags["finale-photo-assembled"] === true && end.flags["finale-photo-seen"] === true);
const runF5 = playToEnd(start, { f5: true });
check("F5 po každom kroku: rovnaké poradie a výsledok", runF5.seq.join() === run.seq.join() && runF5.s.score === 1010);

const photo0 = run.snaps.find(s => s.screen === "finalePhoto");
if (photo0) {
  check("prvý príchod na fotografiu: ešte nezložená (skladanie sa prehrá)", !photo0.flags["finale-photo-assembled"]);
  const assembled = E.markFinalePhotoAssembled(chapter, photo0);
  const f = reload(assembled);
  check("F5 na fotografii: ostane fotografia, už zložená (bez opakovaného skladania)", f.screen === "finalePhoto" && f.flags["finale-photo-assembled"] === true);
  check("zloženie mimo obrazovky fotografie nič nezmení", E.markFinalePhotoAssembled(chapter, end) === end);
  check("odchod z fotografie mimo jej obrazovky nič nezmení", E.leaveFinalePhoto(chapter, end) === end);
  let l = assembled; for (let i = 0; i < 4; i++) l = E.leaveFinalePhoto(chapter, l);
  check("4× pokračovanie: zadanie miesta (od B6), útržky stále raz", l.screen === "finalePlace" && P.fragmentIds.every(id => countOf(l, id) === 1));
} else check("obrazovka fotografie existuje", false);

// dáta
check("dáta: nové texty (Otočiť, Priblížiť/Oddialiť, strany, Pokračovať v pátraní)", P.turnLabel === "Otočiť" && P.zoomInLabel === "Priblížiť" && P.zoomOutLabel === "Oddialiť" && P.frontSideLabel === "Predná strana fotografie" && P.backSideLabel === "Zadná strana fotografie" && P.continueLabel === "Pokračovať v pátraní");
check("dáta: popis obrázka pre čítačku a zadná strana", P.imageAlt.length > 0 && P.backLines.includes(`Miesto: ${V.place.name}`));
const file = new URL(`../../..${P.imageSrc}`, new URL("file:///C:/Users/milos/Documents/Projekty/mysterium/public/x/y/")).pathname.slice(1);
const imagePath = `C:/Users/milos/Documents/Projekty/mysterium/public${P.imageSrc}`;
check("obrázok fotografie existuje v public/ (jeden súbor, do 300 kB)", existsSync(imagePath) && statSync(imagePath).size < 300 * 1024, existsSync(imagePath) ? `${Math.round(statSync(imagePath).size / 1024)} kB` : "chýba");

// staré uloženia
const loadRaw = save => { store.clear(); const raw = JSON.stringify(save); store.set(KEY, raw); return { loaded: E.loadRepairedGameState(game), raw }; };
{
  const { loaded } = loadRaw({ ...E.createNewGameState(), screen: "intro" });
  check("staré uloženie – začiatok: bez zmeny", loaded.screen === "intro" && !store.get(FINALE_BACKUP));
}
{
  const mid = run.snaps.find(s => s.screen === "puzzle" && s.currentSceneIndex === 4);
  const { loaded } = loadRaw(mid);
  const done = playToEnd(loaded);
  check("staré uloženie – uprostred: dohrá sa cez fotografiu, 1010", !store.get(FINALE_BACKUP) && done.seq.includes("finalePhoto|10") && done.s.score === 1010);
}
for (const [name, screen] of [["na Strážcovi", "finaleGuardian"], ["v truhlici", "finaleChest"]]) {
  const save = run.snaps.find(s => s.screen === screen);
  const { loaded } = loadRaw(save);
  const done = playToEnd(loaded);
  check(`staré uloženie – ${name}: ostane, bez zálohy, dohrá sa cez fotografiu`, loaded.screen === screen && !store.get(FINALE_BACKUP) && done.seq.includes("finalePhoto|10"));
}
{
  // dočasná záverečná obrazovka z B4b: truhlica otvorená, fotografia nevidená
  const chestOpen = run.snaps.find(s => s.screen === "finaleChest" && s.flags["finale-chest-opened"]);
  const { loaded, raw } = loadRaw({ ...chestOpen, screen: "finish" });
  check("dočasná záverečná obrazovka z B4b → fotografia, záloha = pôvodné uloženie", loaded.screen === "finalePhoto" && store.get(FINALE_BACKUP) === raw, loaded.screen);
}
{
  // dočasná záverečná obrazovka z B4a: truhlica neotvorená
  const guardian = run.snaps.find(s => s.screen === "finaleGuardian");
  const { loaded } = loadRaw({ ...guardian, screen: "finish" });
  check("dočasná záverečná obrazovka z B4a → truhlica", loaded.screen === "finaleChest");
}
{
  const { loaded } = loadRaw(end);
  check("záverečná obrazovka po fotografii: ostane, bez zálohy", loaded.screen === "finish" && !store.get(FINALE_BACKUP));
}
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
