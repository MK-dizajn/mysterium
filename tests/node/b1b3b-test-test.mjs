const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
let failed = 0; const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const E = await import("./engine/index.ts");
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const V = await import("./test-values.mjs");
const chapter = game.chapters[0]; const quests = chapter.quests;
const itemOf = i => (chapter.scenes[i].events ?? []).flatMap(e => e.actions).find(a => a.type === "addInventoryItem" && a.item.secretCode)?.item;
const nb = s => E.getCodeNotebook(chapter, s).map(l => `${l.lockLabel}:${l.slots.map(x => x.digit ?? "_").join("")}`).join(" ");
let R = null; try { R = await import("./components/items/art/itemArtRegistry.ts"); } catch (e) { check("register kresieb", false, e.message); }

const expected = [
  // číslica sa berie z dát (v teste nie je zapísaná)
  [1, "Kus mapy: staré mesto", "oldTownMap", "Veža"],
  [3, "Pečať vzdelanosti", "educationSeal", "Lúč"],
  [6, "Prvý zub Zlatého kľúča", "keyTooth", "Zárez"],
  [7, "Druhý zub Zlatého kľúča", "keyTooth", "Zárez"],
  [8, "Tretí zub Zlatého kľúča", "keyTooth", "Zárez"],
];
for (const [i, title, art, label] of expected) {
  const it = itemOf(i); const ins = it?.inspect; const digit = it?.secretCode;
  check(`scena ${i + 1}: ${title}, jedna cislica 1 az 9, pocitanie (${art})`, it?.title === title && /^[1-9]$/.test(digit ?? "") && ins?.kind === "count" && ins?.art === art && ins?.countLabel === label, it?.title);
  const pts = ins?.countPoints ?? [];
  check(`scena ${i + 1}: pocet prvkov v zozname = cislica`, pts.length === Number(digit));
  check(`scena ${i + 1}: prvky su vo vnutri kresby`, pts.every(p => p.x >= 0.05 && p.x <= 0.95 && p.y >= 0.05 && p.y <= 0.95));
  if (R && ins?.art && R.ITEM_ARTS[ins.art]) {
    const def = R.ITEM_ARTS[ins.art];
    // od kroku 7 sa kresba volá s balíkom nastavení (zuby kľúča aj s poradím časti)
    const svg = def.getSvg({ side: "front", digit, isDigitFound: false, idPrefix: "t", countPoints: pts, artPart: ins.artPart });
    const drawn = (svg.match(/data-count-element/g) ?? []).length;
    check(`scena ${i + 1}: kresba vykresli presne tolko prvkov, kolko je cislica`, drawn === Number(digit));
    // na mobile: predmet siroky najviac 280 px (plochy) – stredy tukacich ploch aspon 44 px od seba
    const w = 280, h = w * def.height / def.width;
    let min = Infinity; for (let a = 0; a < pts.length; a++) for (let b = a + 1; b < pts.length; b++) min = Math.min(min, Math.hypot((pts[a].x - pts[b].x) * w, (pts[a].y - pts[b].y) * h));
    check(`scena ${i + 1}: tukacie plochy su od seba aspon 44 px pri sirke 280 px`, pts.length < 2 || min >= 44, pts.length < 2 ? "1 prvok" : `${Math.round(min)} px`);
  } else check(`scena ${i + 1}: kresba ${ins?.art} je v registri`, false);
  check(`scena ${i + 1}: uvod je tajomny`, ins?.intro === "Preskúmaj predmet a objav niečo, čo si nečakal.");
  check(`scena ${i + 1}: napoveda neprezradi pocitanie`, Boolean(ins?.hint) && !/spočít|počet|koľko|čísl/i.test(ins.hint), ins?.hint);
  check(`scena ${i + 1}: popis nespomina povodny predmet`, !/štítok|spona|emblém|laková|vyrytá jedna číslica/i.test(it?.description ?? ""), it?.description);
}
check("id predmetov sa nezmenili", ["evidence-brass-house-token", "evidence-academia-seal", "evidence-guardian-buckle", `evidence-${V.answersOf(7)[0]}-emblem`, "evidence-peace-seal"].every((id, k) => itemOf(expected[k][0])?.id === id));

function play(until) {
  let s = { ...E.createNewGameState(), screen: "puzzle" };
  s = E.applyDialogueChoiceActions(s, chapter.scenes[0].dialogues[0].nodes.find(n => n.id === "handover-note").choices[0], quests);
  let g = 0;
  while (s.screen !== "finish" && s.currentSceneIndex < until && g++ < 80) {
    if (s.screen === "puzzle") s = E.solvePuzzle(s, chapter.scenes[s.currentSceneIndex], quests);
    else if (s.screen === "history") s = E.continueAfterHistory(s, chapter);
    else if (s.screen === "actTransition") s = E.completeActEnding(chapter, s);
  }
  return s;
}
const all = play(99);
check("cela kapitola bez prezerania: zapisnik je cely prazdny", nb(all) === "I:___ II:___ III:___", nb(all));
const place = id => { const info = E.getCodeItemInfo(chapter, all, id); return info ? `${info.lockLabel}-${info.slotNumber}` : "?"; };
check("miesta v zapisniku: mapa I-2, pecat II-1, zuby III-1, III-2, III-3", [itemOf(1), itemOf(3), itemOf(6), itemOf(7), itemOf(8)].map(i => place(i?.id)).join(",") === "I-2,II-1,III-1,III-2,III-3", [itemOf(1), itemOf(3), itemOf(6), itemOf(7), itemOf(8)].map(i => place(i?.id)).join(","));
let m = all; for (const i of [1, 3, 6, 7]) m = E.markCodeDigitFound(m, itemOf(i).id);
m = E.markCodeDigitFound(m, itemOf(8).id, { revealed: true }); const m2 = E.markCodeDigitFound(m, itemOf(8).id, { revealed: true });
const nbWant = `I:_${itemOf(1).secretCode}_ II:${itemOf(3).secretCode}__ III:${V.codeText("act-3")}`;
check("cislice predmetov bez zmeny (odtlacok)", await V.digitsUnchanged());
check("najdenie a Ukaz cislicu: zapisnik podla dat, iba raz, body bez zmeny", nb(m) === nbWant && m2 === m && m.score === all.score);
store.clear(); E.saveGameState(m); check("prezije F5", nb(E.loadRepairedGameState(game)) === nb(m));
console.log(failed ? `TEST: ${failed} chyb` : "TEST: vsetko OK"); process.exitCode = failed ? 1 : 0;