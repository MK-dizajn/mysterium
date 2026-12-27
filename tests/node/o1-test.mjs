// Test úpravy 1: v každej úlohe posledná nápoveda povie odpoveď; finále má nápovedu s miestom.
import { readFileSync } from "node:fs";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
const read = p => readFileSync(ROOT + p, "utf8");
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const E = await import("./engine/index.ts");
const C = await import("./engine/constants.ts");
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const V = await import("./test-values.mjs");
const ch = game.chapters[0];

// Strážny test (D): posledná nápoveda obsahuje odpoveď, ktorú hra pri úlohe naozaj prijme.
// Tvar „Správna odpoveď je X.“ alebo „Odpoveď: X.“; scéna 8 prezradí obe písmená zvlášť.
for (const s of ch.scenes) {
  const hints = s.puzzle?.hints ?? [];
  const last = hints[hints.length - 1] ?? "";
  const m = last.match(/(?:Správna odpoveď je|Odpoveď:)\s*(.+?)\.?$/);
  const letters = last.match(/Prvé písmeno je (\p{Lu}) a druhé (\p{Lu})/u);
  const revealed = m?.[1] ?? (letters ? letters[1] + letters[2] : null);
  check(`${s.title}: posledná nápoveda povie prijatú odpoveď`, revealed !== null && E.isPuzzleAnswerCorrect(revealed, s.puzzle.acceptedAnswers));
}

// Strážny test (pravidlo pre celú hru, aj budúce scény a kapitoly): hráč sa nikdy nezasekne.
// Mini hra: 3 nápovedy, posledná prezradí riešenie; po 3 nápovedách vždy „Preskočiť (−10 bodov)“.
// Neznámy typ mini hry test zastaví, kým sa preň pravidlo nedoplní.
const FINAL_HINT_RULES = {
  dateDials: (mg) => mg.dials.every((d) => mg.hints[2].includes(d.answer)),
  // Posuvné puzzle: tretia nápoveda ukáže písmená a povie poradie (zľava doprava, voľné vpravo dole).
  slidingPuzzle: (mg) => /A až H/.test(mg.hints[2]) && /zľava doprava/.test(mg.hints[2]) && /vpravo dole/.test(mg.hints[2]),
  // Kryptex (8. 12. 2026): tretia nápoveda vymenuje všetky číslice riešenia v poradí krúžkov.
  cryptex: (mg) => (mg.hints[2].match(/\d/g) ?? []).join("") === mg.answer,
  // Lekárnické váhy (8. 12. 2026): tretia nápoveda vymenuje závažia každého kola a tie látku vyvážia.
  scales: (mg) => mg.rounds.every((r) => r.solution.reduce((a, b) => a + b, 0) === r.mass && r.solution.every((w) => mg.weights.includes(w))) &&
    mg.hints[2].split(". ").length === mg.rounds.length &&
    mg.rounds.every((r, i) => { const part = mg.hints[2].split(". ")[i]; return part.startsWith(r.substance + ":") && (part.match(/\d+/g) ?? []).map(Number).join() === r.solution.join(); }),
  // Tajný atrament (9. 12. 2026): tretia nápoveda ukáže, kde ťahať – ružica v pravej dolnej štvrtine a jej stred (bez číslice).
  secretInk: (mg) => /ružic/.test(mg.hints[2]) && /pravej dolnej štvrtin/.test(mg.hints[2]) && /stred/.test(mg.hints[2]) && !/\d/.test(mg.hints[2]),
  // Oživ fontánu (23. 12. 2026, kapitola II): tretia nápoveda opíše cestu od bazéna po poliach
  // (každé slovo smeru = jedno pole); cesta vedie iba po rúrach a prázdnych poliach, prejde všetky
  // prázdne polia, skončí pri výtoku a nápoveda povie, koľko kolien a rovných rúr patrí do prázdnych polí.
  fountainPipes: (mg) => {
    const steps = { hore: [-1, 0], dole: [1, 0], doprava: [0, 1], "doľava": [0, -1] };
    const moves = (mg.hints[2].split(".")[0].match(/hore|dole|doprava|doľava/g) ?? []).map((w) => steps[w]);
    let r = mg.source.row, c = mg.source.col; const seen = [`${r}-${c}`];
    for (const [dr, dc] of moves) { r += dr; c += dc; seen.push(`${r}-${c}`); }
    const at = (k) => mg.pipes.some((p) => `${p.row}-${p.col}` === k) || mg.slots.some((p) => `${p.row}-${p.col}` === k);
    const last = moves[moves.length - 1];
    return moves.length > 0 && seen.every(at) && r === mg.outlet.row && c === mg.outlet.col && last?.[0] === -1 &&
      mg.slots.every((p) => seen.includes(`${p.row}-${p.col}`)) && /kolen/.test(mg.hints[2]) && /rovn/.test(mg.hints[2]);
  },
};
const miniGame = read("components/minigames/MiniGame.tsx");
check("rámec mini hier: po 3 nápovedách vždy „Preskočiť (−10 bodov)“", /const canSkip = hintsRead >= 3/.test(miniGame) && miniGame.includes("Preskočiť (−${SKIP_PENALTY} bodov)"));
for (const chapter of game.chapters) {
  const items = chapter.scenes.flatMap((s) => (s.events ?? []).flatMap((e) => e.actions)).filter((a) => a.type === "addInventoryItem" && a.item.secretCode).map((a) => a.item);
  for (const item of items) {
    // Číslica za mini hru scény (kapitola II, minca z fontány): rovnaké pravidlo pre mini hru scény.
    const sceneGame = chapter.scenes.find((s) => s.minigame?.codeItemId === item.id)?.minigame;
    // Číslica ako odmena obradu po mini hre scény (kapitola II, otlačok pečate): príde aj po preskočení mini hry.
    const ritualScene = chapter.scenes.find((s) => s.keyRitual?.rewardItemId === item.id);
    if (ritualScene) {
      const spec = ritualScene.minigame?.spec;
      check(`${chapter.id} / ${item.title}: odmena obradu po mini hre scény (3 nápovedy, „Preskočiť“ s vetou), príde aj po preskočení`, spec?.hints?.length === 3 && Boolean(spec.skipText) && (ritualScene.events ?? []).some((e) => e.trigger === "keyUsed" && e.actions.some((a) => a.type === "addInventoryItem" && a.item.id === item.id)));
    } else if (sceneGame) {
      const rule = FINAL_HINT_RULES[sceneGame.spec.type];
      check(`${chapter.id} / ${item.title}: mini hra scény „${sceneGame.spec.type}“ má 3 nápovedy, posledná prezradí riešenie, „Preskočiť“ dá číslicu`, sceneGame.spec.hints?.length === 3 && Boolean(rule) && rule(sceneGame.spec), rule ? "" : "neznámy typ – doplň pravidlo do strážneho testu");
    } else if (item.minigame) {
      const rule = FINAL_HINT_RULES[item.minigame.type];
      check(`${chapter.id} / ${item.title}: mini hra „${item.minigame.type}“ má 3 nápovedy a posledná prezradí riešenie`, item.minigame.hints?.length === 3 && Boolean(rule) && rule(item.minigame), rule ? "" : "neznámy typ – doplň pravidlo do strážneho testu");
    } else {
      check(`${chapter.id} / ${item.title}: hľadanie číslice končí „Preskočiť (−10 bodov)“`, Boolean(item.inspect) && (item.inspect.timing?.revealMs ?? 1) > 0);
    }
  }
}
const inspector = read("components/items/ItemInspector.tsx");
check("okno „Prezrieť“: po nápovedách vždy „Preskočiť (−10 bodov)“", /const canReveal = idleStage >= revealStage/.test(inspector) && inspector.includes("Preskočiť (−${SKIP_PENALTY} bodov)"));

// A: nové tretie nápovedy presne
// Tretia nápoveda má tvar „Správna odpoveď je X.“ a X je prijímaná odpoveď z dát (odpovede nie sú v teste zapísané).
for (const id of ["lekaren-u-salvatora", "venturska-brana-spomienok", "mirbachov-palac", "stara-radnica", "maximilianova-fontana", "zlaty-presporsky-kluc"]) {
  const s = ch.scenes.find(x => x.id === id);
  const said = s.puzzle.hints[2]?.match(/^Správna odpoveď je (.+)\.$/)?.[1];
  check(`${id}: 3 nápovedy, tretia „Správna odpoveď je …“ s prijímanou odpoveďou`, s.puzzle.hints.length === 3 && Boolean(said) && s.puzzle.acceptedAnswers.some(a => a.toLowerCase() === said.toLowerCase()));
}
// ostatné úlohy bez zmeny počtu
const counts = Object.fromEntries(ch.scenes.map(s => [s.id, s.puzzle.hints.length]));
// Od 21. 11. 2026 má každá úloha presne 3 nápovedy (kontroluje O11).
check("každá úloha má 3 nápovedy", Object.values(counts).every(n => n === 3), JSON.stringify(counts));
// mini hra scény 9: posledná nápoveda je dátum
const mg = ch.scenes[8].events.flatMap(e => e.actions).find(a => a.item?.minigame).item.minigame;
check("mini hra scény 9: posledná nápoveda prezradí dátum", mg.hints[mg.hints.length - 1] === `Nastav ${mg.dials.map(d => d.answer).join(" · ")}.`);

// nápovedy nemajú hlas (žiadne zvukové pole pri úlohe)
check("úlohy nemajú hlas pri nápovedách", ch.scenes.every(s => Object.keys(s.puzzle).every(k => !/audio/i.test(k))));
// #21, #22 (scéna 3) a #28 (scéna 4, Hlas pátrača) čakajú od 8. 12. 2026 na nové nahratie (test H1).
// #21, #22 a #28 boli nahraté znova 8. 12. 2026: všetky scény majú opäť oba hlasy.
const PENDING_VOICE = {};
check("nahraté hlasy scén (10 scén, rozprávač aj pátrač; #21, #22, #28 s novým textom nahraté znova)", ch.scenes.every(s => ["cinematicAudioSrc", "voiceLineAudioSrc"].every(k => (PENDING_VOICE[s.id] ?? []).includes(k) ? !s[k] : /^\/audio\/hlas-\d{3}-/.test(s[k] ?? ""))));

// C: finále
const N = ch.finale.nextPlace, P = ch.finale.photo;
check("tretie nápovedy všetkých úloh bez zmeny (odtlačok)", await V.thirdHintsUnchanged());
check("prijímané odpovede úloh bez zmeny (odtlačok)", await V.answersUnchanged());
check("finále: nápoveda s miestom po 2 zlých pokusoch", N.answerHint?.afterWrongAttempts === 2 && N.answerHint.text === `Na zadnej strane fotografie je napísané miesto: ${V.place.name}.`);
check("finále: zadná strana fotografie naozaj uvádza „Miesto: (názov miesta)“", P.backLines.includes(`Miesto: ${V.place.name}`));
check("finále: miesto z nápovedy hra prijme", E.isAnswerAccepted(V.place.name, N.acceptedAnswers));
check("finále: hláška pri zlej odpovedi bez zmeny", N.wrongAnswerText === "Toto nie je to miesto. Pozri sa na fotografiu ešte raz.");

// B: tlačidlo
const ps = readFileSync(ROOT + "components/screens/PuzzleScreen.tsx", "utf8");
check("tlačidlo pred poslednou poznámkou: „Ukázať odpoveď“", ps.includes('"Ukázať odpoveď"') && ps.includes('"Prečítať ďalšiu poznámku"'));
// Od 21. 11. 2026 ceny 5, 5 a 10 bodov (kontroluje O11).
check("ceny nápovied 5, 5 a 10 bodov", JSON.stringify(C.HINT_COSTS) === "[5,5,10]");

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
