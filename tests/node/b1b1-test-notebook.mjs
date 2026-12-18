// Test zapisnika kodov (krok B1b-1), aktualizovany v kroku C4 podla dnesneho pravidla:
// cislica sa do zapisnika zapise az po objaveni v okne „Prezriet" (kazdy predmet s cislicou ho ma).
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const E = await import("./engine/index.ts");
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const chapter = game.chapters[0]; const quests = chapter.quests; const KEY = "mysterium-progress-v2";
let failed = 0; const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const nb = s => E.getCodeNotebook(chapter, s).map(l => `${l.lockLabel}:${l.slots.map(x => x.digit ?? "_").join("")}`).join(" ");
const itemOf = i => (chapter.scenes[i].events ?? []).flatMap(e => e.actions).find(a => a.type === "addInventoryItem" && a.item.secretCode)?.item;

function play(untilSceneIndex) {
  let s = { ...E.createNewGameState(), screen: "puzzle" };
  s = E.applyDialogueChoiceActions(s, chapter.scenes[0].dialogues[0].nodes.find(n => n.id === "handover-note").choices[0], quests);
  let g = 0;
  while (s.screen !== "finish" && s.currentSceneIndex < untilSceneIndex && g++ < 80) {
    if (s.screen === "puzzle") s = E.solvePuzzle(s, chapter.scenes[s.currentSceneIndex], quests);
    else if (s.screen === "history") s = E.continueAfterHistory(s, chapter);
    else if (s.screen === "actTransition") s = E.completeActEnding(chapter, s);
  }
  return s;
}
const fresh = E.createNewGameState();
check("nova hra: prazdne zoznamy", JSON.stringify(fresh.foundCodeItemIds) === "[]" && JSON.stringify(fresh.revealedCodeItemIds) === "[]");
check("nova hra: zapisnik 3 zamky x 3 miesta, vsetko prazdne", nb(fresh) === "I:___ II:___ III:___", nb(fresh));

// dnesne pravidlo: kazdy predmet s cislicou ma okno „Prezriet"
const coded = chapter.scenes.map((_, i) => itemOf(i)).filter(Boolean);
check("kazdy predmet s cislicou ma okno Prezriet (9 predmetov)", coded.length === 9 && coded.every(it => Boolean(it.inspect)), coded.filter(it => !it.inspect).map(it => it.title).join(", ") || String(coded.length));

const after2 = play(2);
check("po scenach 1 a 2 bez prezerania: zapisnik prazdny", nb(after2) === "I:___ II:___ III:___", nb(after2));
const all = play(99);
check("cela kapitola bez prezerania: zapisnik prazdny, nic zapisane", nb(all) === "I:___ II:___ III:___" && all.foundCodeItemIds.length === 0, nb(all));

const token = itemOf(0).id; const map = itemOf(1).id;
const afterToken = E.markCodeDigitFound(after2, token);
check("po objaveni cislice na zetone: prve miesto zamku I vyplnene", /^I:\d__ /.test(nb(afterToken)), nb(afterToken));
const afterBoth = E.markCodeDigitFound(afterToken, map);
check("po objaveni aj na mape: dve miesta zamku I vyplnene, ostatne prazdne", /^I:\d\d_ II:___ III:___$/.test(nb(afterBoth)), nb(afterBoth));
const everything = coded.reduce((s, it) => E.markCodeDigitFound(s, it.id), all);
check("po objaveni vsetkych 9 cislic: zapisnik cely vyplneny", /^I:\d{3} II:\d{3} III:\d{3}$/.test(nb(everything)), nb(everything).replace(/\d/g, "#"));

let m = E.markCodeDigitFound(all, token); m = E.markCodeDigitFound(m, token);
check("cislica sa zapise iba raz", m.foundCodeItemIds.filter(i => i === token).length === 1, JSON.stringify(m.foundCodeItemIds));
check("predmet, ktory hrac nema: nic sa nezapise", E.markCodeDigitFound(fresh, token) === fresh);
check("predmet bez cislice (utrzok fotky): nic sa nezapise", E.markCodeDigitFound(all, "torn-photo-fragment-act-1") === all);
let r = E.markCodeDigitFound(all, token, { revealed: true }); const r2 = E.markCodeDigitFound(r, token, { revealed: true });
check("Ukaz cislicu: zapise sa do najdenych aj odhalenych, iba raz", r.foundCodeItemIds.includes(token) && r.revealedCodeItemIds.length === 1 && r2 === r);

store.clear(); E.saveGameState(r); const loaded = E.loadRepairedGameState(game);
check("prezije ulozenie a nacitanie (F5)", JSON.stringify(loaded.foundCodeItemIds) === JSON.stringify([token]) && JSON.stringify(loaded.revealedCodeItemIds) === JSON.stringify([token]) && nb(loaded) === nb(r));

const old = { ...all }; delete old.foundCodeItemIds; delete old.revealedCodeItemIds;
store.clear(); store.set(KEY, JSON.stringify(old)); const oldLoaded = E.loadRepairedGameState(game);
check("stare ulozenie bez zoznamu: prazdne zoznamy", Array.isArray(oldLoaded.foundCodeItemIds) && oldLoaded.foundCodeItemIds.length === 0 && oldLoaded.revealedCodeItemIds.length === 0);
check("stare ulozenie bez zoznamu: zapisnik prazdny (cislice treba objavit)", nb(oldLoaded) === "I:___ II:___ III:___", nb(oldLoaded));
store.clear(); store.set(KEY, JSON.stringify({ ...all, foundCodeItemIds: "zle", revealedCodeItemIds: [1, 2] }));
const bad = E.loadRepairedGameState(game);
check("poskodene zoznamy sa nahradia prazdnymi", bad.foundCodeItemIds.length === 0 && bad.revealedCodeItemIds.length === 0);

// stary kod v ulozenom inventari: zapisnik berie cislicu z dat (rovnaka ako pri spravnom inventari)
const oldCodes = { ...afterToken, inventory: afterToken.inventory.map(i => i.id === token ? { ...i, secretCode: "00" } : i) };
check("stare kody v ulozenom inventari: zapisnik berie cislicu z dat", nb(oldCodes) === nb(afterToken) && !nb(oldCodes).includes("00"), nb(oldCodes).replace(/\d/g, "#"));
console.log(failed ? `TEST: ${failed} chyb` : "TEST: vsetko OK"); process.exitCode = failed ? 1 : 0;
