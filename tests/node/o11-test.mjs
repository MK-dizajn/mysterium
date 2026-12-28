// Prepracované nápovedy (21. 11. 2026): 3 nápovedy, ceny 5/5/10, bez opakovania zadania, dátum mini hry nie je v texte hry.
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "";
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const V = await import("./test-values.mjs");
const E = await import("./engine/index.ts");
const C = await import("./engine/constants.ts");
const scenes = game.chapters[0].scenes;

const norm = t => (t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const grams = (t, n = 4) => { const w = norm(t).split(" ").filter(Boolean); const g = new Set(); for (let i = 0; i + n <= w.length; i++) g.add(w.slice(i, i + n).join(" ")); return g; };
const hasPhrase = (t, a) => ` ${norm(t)} `.includes(` ${norm(a)} `);

// 1) každá úloha: presne 3 nápovedy, 1 a 2 bez odpovede, 3 = „Správna odpoveď je …“, bez opakovania zadania
for (const [i, s] of scenes.entries()) {
  const h = s.puzzle.hints;
  const n = `scéna ${i + 1}`;
  check(`${n}: presne 3 nápovedy`, h.length === 3, String(h.length));
  const inHints = h.slice(0, 2).flatMap((t, k) => s.puzzle.acceptedAnswers.filter(a => hasPhrase(t, a)).map(a => `N${k + 1}:${a}`));
  check(`${n}: nápovedy 1 a 2 neobsahujú odpoveď`, inHints.length === 0, inHints.join(" "));
  check(`${n}: nápoveda 3 je „Správna odpoveď je …“ s prijatou odpoveďou`, /^Správna odpoveď je .+\.$/.test(h[2] ?? "") && s.puzzle.acceptedAnswers.some(a => hasPhrase(h[2], a)), h[2]);
  const src = new Set([s.investigation?.objective, s.puzzle.question, s.puzzle.answerLabel, s.investigation?.detectiveHint].flatMap(t => [...grams(t)]));
  const rep = h.flatMap((t, k) => [...grams(t)].filter(g => src.has(g)).map(g => `N${k + 1}:„${g}“`));
  check(`${n}: žiadna nápoveda neopakuje 4 slová za sebou zo zadania ani Rady pátrača`, rep.length === 0, rep.join(" "));
}

// 2) ceny 5, 5, 10 a skóre
check("ceny nápovied: 5, 5 a 10 bodov", JSON.stringify(C.HINT_COSTS) === "[5,5,10]", JSON.stringify(C.HINT_COSTS));
check("cena podľa poradia: getHintCost(0..2) = 5, 5, 10", typeof E.getHintCost === "function" && [0, 1, 2].map(E.getHintCost).join(",") === "5,5,10");
check("skóre úlohy: 0 → 100, 1 → 95, 2 → 90, 3 → 80", [0, 1, 2, 3].map(E.calculatePuzzleScore).join(",") === "100,95,90,80", [0, 1, 2, 3].map(E.calculatePuzzleScore).join(","));
check("maximum kapitoly ostáva 1010 (10 × 100 + 10)", scenes.length * C.DEFAULT_PUZZLE_SCORE + 10 === 1010);
check("„Preskočiť“ v mini hre ostáva −10", C.SKIP_PENALTY === 10);
const ps = read("components/screens/PuzzleScreen.tsx");
check("tlačidlá s cenou: „Prečítať ďalšiu poznámku (−5 bodov)“ a „Ukázať odpoveď (−10 bodov)“", /Prečítať ďalšiu poznámku/.test(ps) && /Ukázať odpoveď/.test(ps) && /getHintCost/.test(ps) && /\(−(\$)?\{getHintCost\(hintsUsed\)\} bodov\)/.test(ps) && /whitespace-nowrap/.test(ps));
check("pod tlačidlom: „Poznámka stojí 5 bodov, odpoveď 10 bodov.“", /Poznámka stojí \{getHintCost\(0\)\} bodov, odpoveď \{getHintCost\(2\)\} bodov\./.test(ps));

// 3) schválené znenie vybraných nápovied
const H = i => scenes[i].puzzle.hints;
// Scéna 3 má od 8. 12. 2026 novú úlohu (anjelikovia namiesto latinského nápisu).
check("scéna 3, nápoveda 2 (nová úloha, bez počtu)", H(2)[1] === "Najprv zisti, koľko je tabúľ a koľko anjelikov stojí pri nich. Potom tieto dve čísla vynásob.");
check("scéna 4, nápoveda 1 bez roku 1465", H(3)[0] === "Škola vznikla ako prvá univerzita na území dnešného Slovenska. Na tmavej tabuli hľadaj meno uhorského kráľa." && !H(3).some(t => t.includes("1465")));
check("scéna 5, nápoveda 1 (ornament s dvoma medailónmi)", H(4)[0].startsWith("Je to veľký kamenný ornament s dvoma farebnými medailónmi."));
check("scéna 9, nápoveda 1 (tabuľa, Talleyrand a Lichtenstein)", H(8)[0] === "Nájdi na vonkajšej stene paláca pamätnú tabuľu. Spomína Talleyranda a Lichtensteina, ktorí listinu podpísali.");

// 4) scéna 9: deň a mesiac z mini hry nie sú v texte hry (iba na tabuli a v 3. nápovede mini hry)
const s9 = scenes[8];
const item = s9.events.flatMap(e => e.actions).find(a => a.item?.minigame)?.item;
const texts9 = { zadanie: s9.investigation.objective, otázka: s9.puzzle.question, riadok: s9.puzzle.answerLabel, nápovedy: s9.puzzle.hints.join(" "), rada: s9.investigation.detectiveHint, príbeh: s9.history.shortText + " " + s9.history.fullText, artefakt: s9.artifact.shortFact + " " + s9.artifact.fullText, predmet: item.description + " " + (item.clue ?? ""), úvodMiniHry: item.minigame.intro, nápovedyMiniHry12: item.minigame.hints.slice(0, 2).join(" "), schránka: item.minigame.compartment?.openText ?? "", hlas: s9.cinematicText + " " + s9.voiceLine, ďalej: s9.nextReflection + " " + s9.route };
const dateHits = Object.entries(texts9).filter(([, t]) => /\b26\b|XII|decemb/i.test(t)).map(([k]) => k);
check("scéna 9: deň a mesiac (26., december, XII) nie sú v žiadnom texte hry", dateHits.length === 0, dateHits.join(", "));
const W9 = V.answersOf(8)[3];
check("scéna 9: zadanie (otázka po bitke pri Slavkove)", s9.investigation.objective === `Aký ${W9} bol podpísaný v Primaciálnom paláci po bitke pri Slavkove?` && s9.puzzle.question === s9.investigation.objective);
check("scéna 9: odpoveď na Slavkov ostáva", s9.puzzle.nearMisses?.[0]?.message === `Slavkov bol bitka pred mierom. Hľadaj, v ktorom meste sa ${W9} uzavrel.`);
check("scéna 9: 3. nápoveda mini hry ostáva (hráč sa nezasekne)", item.minigame.hints[2] === "Nastav 26 · XII · 1805.");
check("súpis hlasov: text č. 60 bez dňa a mesiaca", (() => { const row = read("docs/SUPIS-HLASOV.md").split("\n").find(l => l.startsWith("| 60 |")) ?? ""; return row.includes(`${V.answersOf(8)[0]} bol podpísaný`) && !/26\. decembra/.test(row); })());

// 5) texty s hlasom sa nezmenili
// Scéna 3 (#21, #22) a scéna 4 (#28) majú od 8. 12. 2026 nový text, ktorý sa nahrá znova
// (pôvodne 67344e41e5a7fc48 a c01892b4bcccaf6b).
const VOICED = ["8a42ce59faa04284", "edff36bf9a815ba6", "5dc20db9f91329a4", "69391c0efb30eeef", "dec590fc887815f3", "b5a18132b4ff1bf3", "bf7db622c3b6036d", "301d0dcbb2e71044", "83c96bb36ec95eea", "03e15b43c0f4a98d"]; // scéna 10: #63 nahratý znova 8. 12. 2026 („pátračova rada“)
const changed = scenes.map((s, i) => createHash("sha256").update(s.cinematicText + "|" + s.voiceLine).digest("hex").slice(0, 16) === VOICED[i] ? null : i + 1).filter(Boolean);
check("texty s nahratým hlasom (úvod a Hlas pátrača) bez zmeny", changed.length === 0, changed.join(", "));

// 6) pravidlá v docs/NAVRH-MINIHIER.md
const nm = read("docs/NAVRH-MINIHIER.md");
check("NAVRH-MINIHIER: pravidlo pre nápovedy úloh (3 nápovedy, ceny 5, 5, 10, bez opakovania zadania)", /### Pravidlo: nápovedy k úlohám/.test(nm) && /presne 3 nápovedy/.test(nm) && /5 bodov/.test(nm) && /10 bodov/.test(nm) && /štyri slová za sebou/.test(nm));
check("NAVRH-MINIHIER: pravidlo, že údaj z mini hry nie je v texte hry", /### Pravidlo: údaj z mini hry iba na mieste/.test(nm));
check("NAVRH-MINIHIER: riziká pri scénach 3, 4 a 5", /šifra/i.test(nm) && /1465/.test(nm) && /medailón/.test(nm) && /Riziká pre plánované mini hry/.test(nm));
check("NAVRH-MINIHIER: skóre úloh 5, 5, 10 (nie −20)", !/Úlohy ostávajú 100 \/ −20/.test(nm));
// rozhodnutia autora k rizikám (23. 11. 2026) ako podmienky pred stavbou mini hier
const cond = nm.split("### Podmienky pred stavbou mini hier")[1]?.split("\n## ")[0] ?? "";
check("NAVRH-MINIHIER: sekcia „Podmienky pred stavbou mini hier“", cond.length > 0);
check("podmienka scéna 3: lekárnické váhy namiesto šifry (nápis na fasáde nie je), bez údajov z úlohy", /lekárnické váhy/.test(cond) && /CipherArt sa nerobí/.test(cond) && /údaje z úlohy/.test(cond) && /M4/.test(cond));
check("podmienka scéna 4: „v 15. storočí“ namiesto 1465 v príbehu a artefakte", /v 15\. storočí/.test(cond) && /1465/.test(cond) && /artefakt/.test(cond) && /M3/.test(cond));
check("podmienka scéna 5: rozdiely v oknách, balkóne, pilastroch, mrežiach a portáloch, nie na erbe", ["okn", "balkón", "pilastr", "mrež", "portál"].every(w => cond.includes(w)) && /nie na erbe/.test(cond) && /M8/.test(cond));
check("podmienka scéna 9: rok 1805 ostáva, deň a mesiac iba na tabuli", /1805/.test(cond) && /deň a mesiac/.test(cond) && /tabuli/.test(cond));

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
