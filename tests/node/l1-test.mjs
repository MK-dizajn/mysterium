// Test kroku L1: scéna 9 – nová odpoveď namiesto sály (odpovede sa berú z dát); porovnanie odpovedí bez medzier a interpunkcie vo všetkých úlohách.
import { readFileSync, existsSync } from "node:fs";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "";
const E = await import("./engine/index.ts");
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const V = await import("./test-values.mjs");
const scenes = game.chapters[0].scenes;
const s9 = scenes[8];
const A9 = V.answersOf(8); const W = A9.find(a => !a.includes(" ")); const Wu = V.upperFirst(W);
const isCorrect = E.isPuzzleAnswerCorrect;
check("spoločná funkcia porovnania v engine (isPuzzleAnswerCorrect)", typeof isCorrect === "function");
const ok = (input, scene = s9) => isCorrect ? isCorrect(input, scene.puzzle.acceptedAnswers) : false;

// 1) nové odpovede scény 9
check("scéna 9: 8 prijímaných odpovedí", A9.length === 8, String(A9.length));
for (const [k, a] of [...A9, V.plain(A9[2])].entries())
  check(`scéna 9 prijme odpoveď č. ${k + 1}`, ok(a));
const [first, second] = A9[0].split(" ");
for (const [k, a] of [A9[0].toUpperCase(), `${first}  ${second}`, first + second, A9[0] + ".", ` ${A9[2].replace(" ", "-")}! `, `„${A9[0]}“`].entries())
  check(`scéna 9 prijme aj iný zápis č. ${k + 1}`, ok(a));
for (const a of ["Zrkadlová sieň", "zrkadlova sala", "Hall of Mirrors", W + " v", "bratislava", ""])
  check(`scéna 9 neprijme: „${a.startsWith(W) ? "(slovo) v" : a}“`, !ok(a));

// Slavkov: špeciálna hláška (posledná verzia z 19. 11. 2026, obnovené 21. 12.; slová odpovede z dát)
const SLAVKOV = `Slavkov bol bitka pred ${W}om. Hľadaj, v ktorom meste sa ${W} uzavrel.`;
const miss = (s9.puzzle.nearMisses ?? []).find(m => m.message === SLAVKOV);
check("špeciálna hláška pre Slavkov v dátach (3 zápisy ju spustia, správna odpoveď nie)", !!miss && [`Slavkovský ${W}`, `slavkovsky ${V.plain(W)}`, `SLAVKOVSKÝ ${W.toUpperCase()}.`].every(a => isCorrect(a, miss.answers)) && !isCorrect(A9[0], miss.answers));
check("Slavkov nie je správna odpoveď", !ok(`Slavkovský ${W}`) && !ok(`Slavkovsky ${V.plain(W)}`));
check("odpoveď bez diakritiky malými písmenami je v zozname prijatých odpovedí", A9.includes(V.plain(A9[0]).toLowerCase()));

// 2) texty scény 9
check("nadpis scény 9", s9.title === `9. ${Wu}, ktorý zmenil Európu`);
// Od 21. 11. 2026 bez dňa a mesiaca (riešenie mini hry), nápovedy 3 (kontroluje aj O11).
check("Tvoja úloha", s9.investigation.objective === `Aký ${W} bol podpísaný v Primaciálnom paláci po bitke pri Slavkove?`);
check("pole na odpoveď", s9.puzzle.answerLabel === `Zapíš, aký ${W} sa v tomto paláci podpísal.`);
// Vrátené kontroly (pri obnove testov chýbali): záložná otázka, nápoveda 1 a 2 podľa dnešných dát.
check("záložná otázka = zadanie", s9.puzzle.question === `Aký ${W} bol podpísaný v Primaciálnom paláci po bitke pri Slavkove?`);
check("nápoveda 1 (bez roku)", s9.puzzle.hints[0] === "Nájdi na vonkajšej stene paláca pamätnú tabuľu. Spomína Talleyranda a Lichtensteina, ktorí listinu podpísali." && !/\d{4}/.test(s9.puzzle.hints[0]));
check("nápoveda 2 bez zmeny (odtlačok), spolu 3 nápovedy", (await V.fingerprint(s9.puzzle.hints[1])) === "df539662efbb8ca8" && s9.puzzle.hints.length === 3);
check("prijímané odpovede úloh bez zmeny (odtlačok)", await V.answersUnchanged());
// záložná otázka a nápovedy sa zmenili 21. 11. 2026 (bez dátumu, 3 nápovedy) – kontroluje O11
check("pátračova pomôcka bez zrkadiel", s9.investigation.detectiveHint === `${Wu} nesie meno mesta. Prečítaj si, čo je napísané na stene paláca.`);
const item = s9.events.flatMap(e => e.actions).find(a => a.type === "addInventoryItem")?.item;
check("predmet: tretí zub patrí k mieru", item?.description === "Tretí zub Zlatého kľúča. Patrí k mieru, ktorý sa v tomto paláci podpísal a zmenil Európu.");
check("odpoveď ani nápovedy nespomínajú Zrkadlovú sieň", !/zrkadl/i.test([s9.title, s9.investigation.objective, s9.investigation.detectiveHint, s9.puzzle.answerLabel, s9.puzzle.question, ...s9.puzzle.hints, ...s9.puzzle.acceptedAnswers, item?.description].join(" ")));

// 3) nahraté hlasy a historické texty sa nemenia
check("hlas #57 (rozprávač) bez zmeny", s9.cinematicText.includes("viaže sa k miestnosti za týmito múrmi") && s9.cinematicAudioSrc === "/audio/hlas-057-rozpravac.mp3");
check("hlas #58 (pátrač) bez zmeny", s9.voiceLine.includes("v miestnosti, ktorá znásobuje každý obraz") && s9.voiceLineAudioSrc === "/audio/hlas-058-patrac.mp3");
check("príbeh miesta a artefakt bez zmeny (historický fakt o Zrkadlovej sieni)", s9.history.shortText.startsWith("V Zrkadlovej sieni") && s9.artifact.shortFact.includes("Zrkadlovej sieni"));

// 4) každá úloha kapitoly prijme všetky svoje doterajšie odpovede (zoznam spred zmeny)
const before = JSON.parse(readFileSync(new URL("../l1-answers-before.json", import.meta.url), "utf8"));
for (const scene of scenes) {
  if (scene === s9) continue;
  // Scéna 3 má od 8. 12. 2026 novú úlohu (anjelikovia), staré odpovede (rok) už neplatia.
  const list = scene.id === "lekaren-u-salvatora" ? scene.puzzle.acceptedAnswers : (before[scene.id] ?? []);
  const bad = list.filter(a => !ok(a, scene));
  check(`${scene.id}: prijme všetkých ${list.length} doterajších odpovedí`, list.length > 0 && bad.length === 0, bad.join(", "));
  const spaced = list.filter(a => !ok(` ${a.toUpperCase()}.`, scene));
  check(`${scene.id}: aj veľkými písmenami s bodkou na konci`, spaced.length === 0, spaced.join(", "));
}

// 5) obrazovka úlohy používa spoločnú funkciu
const screen = read("components/screens/PuzzleScreen.tsx");
check("obrazovka úlohy porovnáva cez isPuzzleAnswerCorrect", screen.includes("isPuzzleAnswerCorrect") && !/function normalizeAnswer/.test(screen));
check("obrazovka úlohy ukáže hlášku z nearMisses", screen.includes("nearMisses") && screen.includes("nearMiss?.message"));

// L1b: príbeh miesta – údaj z pamätnej tabule (posledná verzia z 19. 11. 2026, obnovené 21. 12.)
{
  const T = "Pamätná tabuľa na paláci uvádza, že mierovú listinu podpísali za francúzskeho cisára Talleyrand a za rakúskeho cisára Lichtenstein.";
  const f = s9.history.fullText;
  const i = f.indexOf(T), j = f.indexOf("Dokument podpísali zástupcovia");
  check("L1b: príbeh miesta – veta o Talleyrandovi a Lichtensteinovi hneď po vete o podpise", i > j && j >= 0 && f.indexOf(".", j) + 2 === i, f.slice(j, j + 260));
  const row = read("docs/SUPIS-HLASOV.md").split(/\r?\n/).find(l => l.startsWith("| 60 |")) ?? "";
  check("L1b: súpis hlasov (riadok 60) zodpovedá textu v hre", row.includes(T) && row.includes(`| ${f.length} |`) && row.includes(`| ${f.split(" ").filter(Boolean).length} |`));
}

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
