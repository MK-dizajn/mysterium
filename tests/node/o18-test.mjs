// Test O18: scéna 3 – nová úloha s anjelikmi (8. 12. 2026) a mini hra „Lekárnické váhy“.
// Dáta z kópie projektu, dokumenty zo skutočného projektu. Číslica predmetu sa nikde nevypisuje.
import { readFileSync, existsSync } from "node:fs";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "";
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const V = await import("./test-values.mjs");
const ch = game.chapters[0];
const s3 = ch.scenes.find(s => s.id === "lekaren-u-salvatora");
const item = s3.events.flatMap(e => e.actions).find(a => a.item?.id === "evidence-apothecary-seal")?.item;

// ---------- 1) Úloha a texty (schválené 8. 12. 2026) ----------
check("zadanie", s3.investigation.objective === "Postav sa pred Lekáreň U Salvátora a pozri sa na priečelie nad výkladmi. Pátrač tentoraz nehľadá slová, ale tých, ktorí ich nesú.");
check("Rada pátrača (hlavičky pri vchode sa nepočítajú)", s3.investigation.detectiveHint === "Počítaj iba anjelikov, ktorí stoja pri tabuliach s názvom. Malé hlavičky pri vchode do výpočtu nepatria.");
check("pokyn pri poli", s3.puzzle.answerLabel === "Zadaj výsledok ako číslo.");
check("otázka", s3.puzzle.question === "Spočítaj všetkých anjelikov, ktorí držia tabule s názvom lekárne, a vynásob ich počet počtom týchto tabúľ. Aký je výsledok?");
const answers = s3.puzzle.acceptedAnswers;
// výsledok sa berie z dát (prvá prijímaná odpoveď je číslo); v teste nie je zapísaný
const RESULT = answers[0], RESULT_WORD = answers[1];
check("prijímané odpovede: číslo, slovom (aj bez diakritiky) a tvary s „výsledok je“", /^\d+$/.test(RESULT) && [RESULT, RESULT_WORD, V.plain(RESULT_WORD), `výsledok je ${RESULT}`, `vysledok je ${RESULT}`, `je to ${RESULT}`].every(a => answers.includes(a)) && answers.every(a => a.includes(RESULT) || a.includes(V.plain(RESULT_WORD)) || a.includes(RESULT_WORD)));
check("3 nápovedy, tretia = odpoveď", s3.puzzle.hints.length === 3 && s3.puzzle.hints[2] === `Správna odpoveď je ${RESULT}.`);
check("prijímané odpovede úloh bez zmeny (odtlačok)", await V.answersUnchanged());
check("nápoveda 1 (Milošova)", s3.puzzle.hints[0] === "Pozri sa nad výklady, pod okná prvého poschodia. Anjelikovia stoja po stranách tabúľ.");
check("nápoveda 2", s3.puzzle.hints[1] === "Najprv zisti, koľko je tabúľ a koľko anjelikov stojí pri nich. Potom tieto dve čísla vynásob.");
check("príbeh: nadpis a texty bez latinského nápisu", s3.history.title === "Lekáreň, ktorú strážia anjelikovia" && s3.history.fullText.startsWith("Dnešná budova Lekárne U Salvátora vznikla v roku 1904 pre lekárnika Rudolfa Adlera.") && s3.history.fullText.endsWith("Pátrač si tu zapísal jedinú radu: Čokoľvek robíš, mysli na koniec."));
check("artefakt", s3.artifact.shortFact === "Historická lekáreň z roku 1904 ukrýva barokový mobiliár starší než 300 rokov." && s3.artifact.fullText.includes("Vzácny barokový mobiliár má viac než 300 rokov. Pátrač si tu zapísal zásadu"));
check("ďalšia stopa", s3.nextReflection === "Výsledok z priečelia bol druhou časťou skladačky. Pátrač tým pripomenul, že každé rozhodnutie má svoj dôsledok.");
check("opis predmetu (váhy a rada)", item?.description === "Zažltnutá strana z pátračovho denníka. Pátrač si na ňu nakreslil staré lekárnické váhy a zapísal radu: Čokoľvek robíš, mysli na koniec.");
check("vodidlo na Academiu a cesta bez zmeny", item?.clue === "Vráť sa na ulicu, kde sa v meste prvýkrát učilo ako na univerzite. Hľadaj dom poznania." && s3.route.startsWith("Pokračuj po Panskej ulici späť na Ventúrsku."));

// ---------- 2) Počty anjelikov a tabúľ nie sú v žiadnom texte hry ----------
const norm = t => String(t ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const sceneTexts = {
  úvod: s3.cinematicText, hlas: s3.voiceLine, zadanie: s3.investigation.objective, rada: s3.investigation.detectiveHint,
  otázka: s3.puzzle.question, pokyn: s3.puzzle.answerLabel, nápoveda1: s3.puzzle.hints[0], nápoveda2: s3.puzzle.hints[1],
  príbeh: s3.history.title + " " + s3.history.shortText + " " + s3.history.fullText, artefakt: s3.artifact.shortFact + " " + s3.artifact.fullText,
  ďalej: s3.nextReflection + " " + s3.route, predmet: item.description + " " + item.clue, hlas28: ch.scenes[3].voiceLine,
};
const FORBIDDEN = [/(^|[^\d])[36]([^\d]|$)/, /(^|[^a-z])(sest|tri|troj\w*|tretin\w*|dvaja|dvoch|par|pary)([^a-z]|$)/, /madarsk|slovensky|nemeck/];
const hits = Object.entries(sceneTexts).filter(([, t]) => FORBIDDEN.some(r => r.test(norm(t)))).map(([k]) => k);
check("v textoch scény nie je počet anjelikov ani tabúľ (6, 3, šesť, tri, jazyky tabúľ)", hits.length === 0, hits.join(", "));
const has18 = Object.entries(sceneTexts).filter(([, t]) => norm(t).includes(RESULT) || norm(t).includes(V.plain(RESULT_WORD))).map(([k]) => k);
check("výsledok úlohy iba v odpovediach a v 3. nápovede", has18.length === 0, has18.join(", "));
check("latinská veta a rok 1658 už nie sú v dátach scény ani v kresbe listu", !/quidquid|respice|prudenter|1658/.test(norm(JSON.stringify(s3))) && !/Quidquid|respice|1658/.test(read("components/items/art/journalPageArt.ts")));
check("kresba listu: perokresba váh a „mysli na koniec“", /getScalesSketch/.test(read("components/items/art/journalPageArt.ts")) && read("components/items/art/journalPageArt.ts").includes("mysli na koniec."));

// nápovedy neopakujú 4 a viac slov za sebou z otázky ani zo zadania
const words = t => norm(t).replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
const grams = t => { const w = words(t); return new Set(w.slice(0, -3).map((_, i) => w.slice(i, i + 4).join(" "))); };
const taskGrams = new Set([...grams(s3.puzzle.question), ...grams(s3.investigation.objective)]);
const overlap = [s3.puzzle.hints[0], s3.puzzle.hints[1], s3.investigation.detectiveHint].filter(t => [...grams(t)].some(g => taskGrams.has(g)));
check("nápovedy 1, 2 a Rada pátrača neopakujú 4 slová za sebou zo zadania ani z otázky", overlap.length === 0, overlap.join(" | "));

// ---------- 3) Hlasy a dokumenty ----------
check("scéna 3 a 4: hlasy #21, #22, #28 nahraté znova a zapojené", s3.cinematicAudioSrc === "/audio/hlas-021-rozpravac.mp3" && s3.voiceLineAudioSrc === "/audio/hlas-022-patrac.mp3" && ch.scenes[3].voiceLineAudioSrc === "/audio/hlas-028-patrac.mp3" && ch.scenes[3].cinematicAudioSrc === "/audio/hlas-027-rozpravac.mp3");
check("nový text #21, #22 a #28", s3.cinematicText.endsWith("Pátrač tu nehľadal slová, ale tých, ktorí ich nesú.") && s3.voiceLine.endsWith("Výsledok je koniec rady.") && ch.scenes[3].voiceLine.includes("Druhý si vypočítal na priečelí lekárne."));
const kontrola = read("docs/KONTROLA-PRED-VYDANIM.md");
check("KONTROLA: anjelikovia naživo, nové nahratie #21, #22, #28, latinský nápis uzavretý", /Anjelikovia pri tabuliach s názvom/.test(kontrola) && /Hlasy #21, #22 a #28: vypočuť na mobile[^\n]*Nahraté znova a zapnuté 8\. 12\. 2026/.test(kontrola) && /\| ☑ \| Latinský nápis/.test(kontrola));
check("NAVRH-MINIHIER: scéna 3 = lekárnické váhy", /lekárnické váhy/.test(read("docs/NAVRH-MINIHIER.md")));

// ---------- 4) Mini hra „Lekárnické váhy“ (krok M4, 8. 12. 2026) ----------
const E = await import("./engine/index.ts");
const mg = item?.minigame;
const DIGIT = Number(item?.secretCode);
check("predmet scény 3 má mini hru „scales“ (závažia, 3 kolá, drachmy)", mg?.type === "scales" && mg.weights.join() === "2,5,7,10" && mg.rounds.map(r => `${r.substance}:${r.mass}`).join() === "Šalvia:9,Harmanček:12,Myrha:14" && mg.unit.one === "drachma" && mg.unit.few === "drachmy" && mg.unit.many === "drachiem");
check("schránka: váhy s číslicou (po hre ostane pokojný obrázok), bezplatné preskočenie pre čítačku", mg?.compartment?.look?.shape === "scales" && mg.compartment.look.contents === "digit" && mg.accessibleFreeSkip === true && mg.compartment.openText === "Ramienko sa ustálilo a pravá miska sa nadvihla. Na jej dne je vyrytá číslica.");
check("úvod a nápovedy (schválené znenie)", mg?.intro === "Pátrač si na list nakreslil staré lekárnické váhy a poznamenal si, že posledné vyváženie prezradí, čo ukryl. Na ľavej miske je liečivá látka so známou hmotnosťou. Polož na pravú misku závažia tak, aby sa ramienko vyrovnalo." && mg.hints[0] === "Závažia patria na prázdnu misku. Ak ramienko klesne na ich stranu, jedno závažie zober späť." && mg.hints[1] === "Najťažšie závažie nie je vždy správne. Niekedy látku vyváži až spojenie menších." && mg.hints[2] === "Šalvia: 2 a 7. Harmanček: 5 a 7. Myrha: 2, 5 a 7.");
// každé kolo sa dá vyvážiť a riešenie z 3. nápovedy sedí
const sums = E.getScalesPossibleSums(mg);
check("každé kolo sa dá vyvážiť závažiami z podnosu (každé najviac raz)", mg.rounds.every(r => sums.includes(r.mass)));
check("riešenia v dátach vyvážia látku", mg.rounds.every(r => r.solution.reduce((a, b) => a + b, 0) === r.mass && new Set(r.solution).size === r.solution.length));
check("kolá od ľahkého po ťažšie", mg.rounds.every((r, i) => i === 0 || r.mass > mg.rounds[i - 1].mass));
// v hre sa nikdy neukáže číslo z úlohy (počty, súčin) ani číslica predmetu
const TASK = [3, 6, Number(RESULT)];
const shown = new Set([...sums, ...mg.weights, ...mg.rounds.map(r => r.mass)]);
check("na miskách sa nikdy neukáže 3, 6 ani výsledok úlohy (žiadna kombinácia závaží)", TASK.every(n => !shown.has(n)), [...shown].sort((a, b) => a - b).join(" "));
check("súčty, závažia ani hmotnosti nie sú číslica predmetu (čítaná z dát)", Number.isInteger(DIGIT) && !shown.has(DIGIT));
const mgTexts = [mg.intro, mg.balancedText, mg.solvedText, mg.compartment.openText, mg.hints[0], mg.hints[1], ...mg.rounds.map(r => r.substance), mg.unit.one, mg.unit.few, mg.unit.many].join(" ");
check("texty mini hry bez čísel z úlohy a bez slov šesť, tri, výsledok slovom, anjelik", !FORBIDDEN.some(r => r.test(norm(mgTexts))) && !norm(mgTexts).includes(V.plain(RESULT_WORD)) && !/anjel/.test(norm(mgTexts)) && !/\d/.test(mgTexts));
check("3. nápoveda: iba závažia riešení (2, 5, 7), žiadne číslo z úlohy", (mg.hints[2].match(/\d+/g) ?? []).every(n => ["2", "5", "7"].includes(n)));
// logika hry
let st = E.createScalesState(mg);
check("začiatok: prvé kolo, prázdna miska", st.join() === "0" && !E.isScalesRoundBalanced(mg, st) && E.getScalesBalance(mg, st).left === 9);
st = E.placeScalesWeight(mg, st, 10);
check("10 na miske: pravá je ťažšia", E.getScalesBalance(mg, st).difference === 1);
check("to isté závažie sa nepoloží dvakrát, cudzie vôbec", E.placeScalesWeight(mg, st, 10) === st && E.placeScalesWeight(mg, st, 4) === st);
st = E.takeBackScalesWeight(mg, st);
check("„Zobrať späť“ vráti posledné závažie", st.join() === "0");
st = E.placeScalesWeight(mg, E.placeScalesWeight(mg, st, 2), 7);
check("2 + 7 vyváži šalviu", E.isScalesRoundBalanced(mg, st) && !E.isScalesSolved(mg, st));
check("po vyrovnaní sa závažia nedajú pridať ani zobrať", E.placeScalesWeight(mg, st, 5) === st && E.removeScalesWeight(mg, st, 2) === st && E.takeBackScalesWeight(mg, st) === st);
st = E.advanceScalesRound(mg, st);
check("ďalšie kolo s prázdnou miskou", st.join() === "1");
st = E.placeScalesWeight(mg, E.placeScalesWeight(mg, st, 10), 2);
check("aj 10 + 2 vyváži harmanček (druhé riešenie)", E.isScalesRoundBalanced(mg, st));
st = E.advanceScalesRound(mg, st);
st = E.removeScalesWeight(mg, E.placeScalesWeight(mg, st, 10), 10);
check("ťuknutie na položené závažie ho vráti", st.join() === "2");
for (const w of [2, 5, 7]) st = E.placeScalesWeight(mg, st, w);
check("myrha 2 + 5 + 7: hra vyriešená", E.isScalesSolved(mg, st) && E.advanceScalesRound(mg, st) === st);
check("uložený stav: platný a poškodený", E.isValidScalesState([1, 5], mg) && E.isValidScalesState([2, 2, 5, 7], mg) && !E.isValidScalesState([3], mg) && !E.isValidScalesState([0, 5, 5], mg) && !E.isValidScalesState([0, 4], mg) && !E.isValidScalesState([0, "x"], mg) && !E.isValidScalesState(null, mg) && !E.isValidScalesState([], mg));
// kód: zvuky, ovládanie, schránka
const game_ = read("components/minigames/ScalesGame.tsx"), frame = read("components/minigames/MiniGame.tsx"), comp = read("components/minigames/SecretCompartment.tsx"), art = read("components/minigames/ScalesArt.tsx"), css = read("app/globals.css");
check("zvuky: weight-clink pri závaží, minigame-correct-step pri vyrovnaní, bez puzzle-success", /soundManager\.play\("weight-clink"\)/.test(game_) && /soundManager\.play\("minigame-correct-step"\)/.test(game_) && !/puzzle-success/.test(game_));
check("schránka váh bez compartment-open (váhy nemajú veko)", /look\.shape !== "scales"[\s\S]{0,80}compartment-open/.test(comp));
check("rámec: uložený stav sa overí (poškodený = začiatok)", /isValidScalesState\(saved, spec\) \? saved : createScalesState\(spec\)/.test(frame) && /<ScalesGame/.test(frame) && /showSolution=\{hintsRead >= 3\}/.test(frame));
check("ovládanie: ťuknutie, ťah, „Zobrať späť“, ohlásenia pre čítačku, kolá bez čísla posledného", /onPointerDown/.test(game_) && /setPointerCapture/.test(game_) && /Zobrať späť/.test(game_) && /aria-live="polite"/.test(game_) && /Posledné kolo/.test(game_) && !/Tretie kolo/.test(game_) && /Ľavá miska je ťažšia\./.test(game_) && /Pravá miska je ťažšia\./.test(game_));
check("ľavá miska vysvetlí, kam patria závažia", game_.includes("Na tejto miske je látka. Závažia patria na druhú misku."));
check("kresba: odhalenie s animáciou a pokojný obrázok; vypnuté animácie bez pohybu", /scales--animated/.test(art) && /scales-reveal-new/.test(css) && /\.scales \*,[\s\S]{0,60}animation: none/.test(css) && /\.scales \* \{\s*transition: none/.test(css));
check("list z denníka: na rube už nie je číslica, iba „Zvyšok prezradia váhy.“", read("components/items/art/journalPageArt.ts").includes("Zvyšok prezradia váhy.") && !/getHandwrittenDigit|Môj prvý krok/.test(read("components/items/art/journalPageArt.ts")));
check("NAVRH-MINIHIER: M4 hotové", /\| M4 \|[^\n]*hotové/.test(read("docs/NAVRH-MINIHIER.md")));
check("MECHANIKY-SUPIS: váhy scény 3", /lekárnické váhy/i.test(read("docs/MECHANIKY-SUPIS.md")) && /weight-clink/.test(read("docs/MECHANIKY-SUPIS.md")));

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
