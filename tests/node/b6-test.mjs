// Test kroku B6: zadanie názvu miesta a karta „Ďalšie miesto“.
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const E = await import("./engine/index.ts");
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const V = await import("./test-values.mjs");
const chapter = game.chapters[0];
const quests = chapter.quests;
const N = chapter.finale.nextPlace;
const KEY = "mysterium-progress-v2";
const FINALE_BACKUP = `${KEY}-backup-before-finale`;
const at = s => `${s.screen}|${s.currentSceneIndex + 1}`;
const reload = s => { store.clear(); E.saveGameState(s); return E.loadRepairedGameState(game); };
const has = n => typeof E[n] === "function";
const leavePlace = E.leaveFinalePlace ?? ((_c, s) => s);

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
  if (s.screen === "finalePhoto") return s.flags["finale-photo-assembled"] ? E.leaveFinalePhoto(chapter, s) : E.markFinalePhotoAssembled(chapter, s);
  if (s.screen === "finalePlace") return s.flags["finale-place-solved"] ? leavePlace(chapter, s) : E.submitFinalePlace(chapter, s, V.place.name).gameState;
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

check("engine má leaveFinalePlace", has("leaveFinalePlace"));
let start = { ...E.createNewGameState(), screen: "puzzle" };
start = E.applyDialogueChoiceActions(start, chapter.scenes[0].dialogues[0].nodes.find(n => n.id === "handover-note").choices[0], quests);
start = { ...start, flags: { ...start.flags, [chapter.scenes[0].detectiveNote.readFlagId]: true } };
const run = playToEnd(start);
const end = run.s;
const tail = run.seq.slice(-4).join(" → ");
console.log("koniec poradia: " + tail);
check("celá kapitola: skóre 1010", end.score === 1010, String(end.score));
check("poradie: … truhlica → fotografia → zadanie miesta → záverečná obrazovka", tail === "finaleChest|10 → finalePhoto|10 → finalePlace|10 → finish|10", tail);
check("miesto zadané (príznak finale-place-solved)", end.flags["finale-place-solved"] === true);
const runF5 = playToEnd(start, { f5: true });
check("F5 po každom kroku: rovnaké poradie a výsledok", runF5.seq.join() === run.seq.join() && runF5.s.score === 1010);

// odpovede
const place0 = run.snaps.find(s => s.screen === "finalePlace");
if (place0) {
  const [full, abbr, short] = V.place.acceptedAnswers;
  const accepted = [full, V.plain(full).toLowerCase(), full.toUpperCase(), V.typo.swapped(V.plain(full), 4), abbr, abbr.toLowerCase(), short];
  for (const a of accepted) {
    const r = E.submitFinalePlace(chapter, place0, a);
    check(`odpoveď č. ${accepted.indexOf(a) + 1} prijatá, karta`, r.isCorrect && r.gameState.flags["finale-place-solved"] === true && r.gameState.screen === "finalePlace");
  }
  for (const a of ["", "   ", V.typo.lastChanged(abbr).toUpperCase(), "Bratislavský hrad"]) {
    const r = E.submitFinalePlace(chapter, place0, a);
    check(`zlá odpoveď „${a.length > 3 ? a : "(krátka)"}“ odmietnutá, nič sa nezmení (aj skóre)`, !r.isCorrect && r.gameState === place0 && r.gameState.score === 1010);
  }
  check("z karty sa nedá odísť pred správnou odpoveďou", leavePlace(chapter, place0) === place0);
  const solved = E.submitFinalePlace(chapter, place0, abbr.toLowerCase()).gameState;
  const f = reload(solved);
  check("F5 na karte: obrazovka miesta s vyriešeným miestom", f.screen === "finalePlace" && f.flags["finale-place-solved"] === true);
  const f2 = reload(place0);
  check("F5 pri zadaní: obrazovka miesta, nevyriešené", f2.screen === "finalePlace" && !f2.flags["finale-place-solved"]);
  let l = solved; for (let i = 0; i < 4; i++) l = leavePlace(chapter, l);
  check("4× „Dokončiť kapitolu“: záverečná obrazovka, skóre 1010", l.screen === "finish" && l.score === 1010);
} else check("obrazovka zadania miesta existuje", false);

// dáta
check("dáta: nové texty", N.submitLabel === "Overiť odpoveď" && N.showPhotoLabel === "Pozrieť fotografiu" && N.closePhotoLabel === "Zavrieť" && N.cardTitle === "Ďalšie miesto" && N.addressLabel === "Adresa" && N.directionsLabel === "Ako sa tam dostaneš" && N.finishLabel === "Dokončiť kapitolu" && N.mapsButtonLabel === "Otvoriť v mapách");
check("dáta: adresa a dočasnosť", N.address === "Hviezdoslavovo námestie 1, Bratislava" && N.isPlaceholder === true);
// Od opravy 2 vedie odkaz na odmeraný bod (kontroluje O9); bez bodu ostáva hľadanie podľa názvu a adresy.
check("odkaz do Google Máp s názvom a adresou (bez odmeraného bodu)", typeof E.getFinaleMapsUrl === "function" && E.getFinaleMapsUrl({ ...N, mapPoint: null }) === `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${V.place.name}, Hviezdoslavovo námestie 1, Bratislava`)}`, has("getFinaleMapsUrl") ? E.getFinaleMapsUrl(N) : "-");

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
  check("staré uloženie – uprostred: dohrá sa cez zadanie miesta, 1010", !store.get(FINALE_BACKUP) && done.seq.includes("finalePlace|10") && done.s.score === 1010);
}
for (const [name, screen] of [["na Strážcovi", "finaleGuardian"], ["v truhlici", "finaleChest"], ["na fotografii", "finalePhoto"]]) {
  const save = run.snaps.find(s => s.screen === screen);
  const { loaded } = loadRaw(save);
  const done = playToEnd(loaded);
  check(`staré uloženie – ${name}: ostane, bez zálohy, dohrá sa cez zadanie miesta`, loaded.screen === screen && !store.get(FINALE_BACKUP) && done.seq.includes("finalePlace|10"));
}
{
  // dočasná záverečná obrazovka z B5: fotografia videná, miesto nezadané
  const place = run.snaps.find(s => s.screen === "finalePlace" && !s.flags["finale-place-solved"]);
  const { loaded, raw } = loadRaw({ ...place, screen: "finish" });
  check("dočasná záverečná obrazovka z B5 → zadanie miesta, záloha = pôvodné uloženie", loaded.screen === "finalePlace" && store.get(FINALE_BACKUP) === raw, loaded.screen);
}
{
  const chestOpen = run.snaps.find(s => s.screen === "finaleChest" && s.flags["finale-chest-opened"]);
  const { loaded } = loadRaw({ ...chestOpen, screen: "finish" });
  check("dočasná záverečná obrazovka z B4b → fotografia (ďalej platí)", loaded.screen === "finalePhoto");
  const guardian = run.snaps.find(s => s.screen === "finaleGuardian");
  check("dočasná záverečná obrazovka z B4a → truhlica (ďalej platí)", loadRaw({ ...guardian, screen: "finish" }).loaded.screen === "finaleChest");
}
{
  const { loaded } = loadRaw(end);
  check("záverečná obrazovka po zadanom mieste: ostane, bez zálohy", loaded.screen === "finish" && !store.get(FINALE_BACKUP));
}
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
