// Test kroku B7: záverečná obrazovka z dát.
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
const END = chapter.finale.ending;
const KEY = "mysterium-progress-v2";
const at = s => `${s.screen}|${s.currentSceneIndex + 1}`;
const reload = s => { store.clear(); E.saveGameState(s); return E.loadRepairedGameState(game); };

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
  if (s.screen === "finalePlace") return s.flags["finale-place-solved"] ? E.leaveFinalePlace(chapter, s) : E.submitFinalePlace(chapter, s, V.place.acceptedAnswers[1]).gameState;
  return s;
}
let start = { ...E.createNewGameState(), screen: "puzzle" };
start = E.applyDialogueChoiceActions(start, chapter.scenes[0].dialogues[0].nodes.find(n => n.id === "handover-note").choices[0], quests);
start = { ...start, flags: { ...start.flags, [chapter.scenes[0].detectiveNote.readFlagId]: true } };
const snaps = []; let s = start; let guard = 0;
while (s.screen !== "finish" && guard++ < 100) { snaps.push(s); s = step(s); }
const end = s;
check("celá kapitola: skóre 1010, záverečná obrazovka", end.score === 1010 && end.screen === "finish");
check("F5 na záverečnej obrazovke: ostane na nej", reload(end).screen === "finish");

// dáta
check("dáta záveru: summaryTitle a summaryText odstránené", !("summaryTitle" in END) && !("summaryText" in END));
check("dáta záveru: nadpis, text, citát, pokračovanie", END.label === "Kapitola dokončená" && END.title === "Zlatý prešporský kľúč" && END.paragraphs[0].startsWith("Kľúč, ktorý si držal, neotvoril dvere") && END.journalQuote === "Prešporok neukrýval jeden kľúč. Toto bol iba prvý." && END.continuationTitle === "Druhý prípad sa blíži");
check("dáta záveru: nové texty „Konečné skóre“ a „Zobraziť ďalšie miesto“", END.scoreLabel === "Konečné skóre" && END.showPlaceLabel === "Zobraziť ďalšie miesto");
check("dáta záveru: presunuté texty bez zmeny", END.quoteTitle === "Posledná strana denníka" && END.restartLabel === "Hrať kapitolu od začiatku" && END.restartConfirmTitle === "Začať odznova?" && END.restartConfirmMessage === "Dokončenú kapitolu aj získané body vymažeš a začneš od prvej zastávky. Túto akciu nemožno vrátiť." && END.restartConfirmLabel === "Áno, začať odznova");

// obrazovka bez natvrdo zapísaných textov záveru
const src = readFileSync(new URL("./components/screens/FinishScreen.tsx", import.meta.url), "utf8");
const hardcoded = ["Prípad uzavretý", "Záver vyšetrovania", "Pátranie pokračuje", "mapu", "útržok mapy", "Hrať kapitolu od začiatku", "Začať odznova", "Posledná strana denníka", "Posledná stopa zapadla", "Zlatý prešporský kľúč"];
const found = hardcoded.filter(t => src.includes(t));
check("FinishScreen nemá natvrdo texty záveru (všetko z dát)", found.length === 0, found.join(" | "));
check("FinishScreen používa dáta záveru a skóre", /ending\.paragraphs/.test(src) && /ending\.journalQuote/.test(src) && /score/.test(src));

// začatie odznova: zmaže iba uloženú hru, zálohy ostanú
store.clear();
E.saveGameState(end);
store.set(`${KEY}-backup-before-finale`, "ZALOHA-FINALE");
store.set(`${KEY}-backup-before-repair`, "ZALOHA-OPRAVA");
store.set(`${KEY}-corrupted`, "POSKODENE");
E.clearGameState();
const fresh = { ...E.createNewGameState(), screen: "intro" };
check("začať odznova: uložená hra zmazaná", store.get(KEY) === undefined);
check("začať odznova: zálohy ostali (finale, oprava, poškodené)", store.get(`${KEY}-backup-before-finale`) === "ZALOHA-FINALE" && store.get(`${KEY}-backup-before-repair`) === "ZALOHA-OPRAVA" && store.get(`${KEY}-corrupted`) === "POSKODENE");
check("začať odznova: nová hra bez bodov, inventára a príznakov, úvod", fresh.score === 0 && fresh.inventory.length === 0 && Object.keys(fresh.flags).length === 0 && fresh.screen === "intro" && fresh.foundCodeItemIds.length === 0);

// staré uloženia na každom bode cesty
const points = [
  ["začiatok", { ...E.createNewGameState(), screen: "intro" }],
  ["uprostred (scéna 5)", snaps.find(x => x.screen === "puzzle" && x.currentSceneIndex === 4)],
  ["koniec aktu III", snaps.find(x => x.screen === "actTransition" && x.currentActId === "act-3")],
  ["Strážca", snaps.find(x => x.screen === "finaleGuardian")],
  ["truhlica", snaps.find(x => x.screen === "finaleChest")],
  ["fotografia", snaps.find(x => x.screen === "finalePhoto")],
  ["zadanie miesta", snaps.find(x => x.screen === "finalePlace" && !x.flags["finale-place-solved"])],
  ["karta", snaps.find(x => x.screen === "finalePlace" && x.flags["finale-place-solved"])],
  ["záverečná obrazovka", end],
];
for (const [name, save] of points) {
  store.clear(); store.set(KEY, JSON.stringify(save));
  const loaded = E.loadRepairedGameState(game);
  let t = loaded; let g = 0;
  if (t.screen !== "intro") { while (t.screen !== "finish" && g++ < 100) { const n = step(t); if (n === t) break; t = n; } }
  check(`staré uloženie – ${name}: načíta sa na rovnakom mieste${save.screen !== "intro" ? " a dohrá sa so skóre 1010" : ""}`, loaded.screen === save.screen && !store.get(`${KEY}-backup-before-finale`) && (save.screen === "intro" || (t.screen === "finish" && t.score === 1010)), `${loaded.screen} → ${t.screen} ${t.score}`);
}
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
