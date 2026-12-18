// Test kroku D4: lišta „Späť“, kompaktný Inventár, pojmy predmet/artefakt, navigácia (čítanie zdrojov projektu).
import { readFileSync, existsSync } from "node:fs";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "";
const C = "components/screens/";
const inv = read(C + "InventoryScreen.tsx"), arts = read(C + "ArtifactsScreen.tsx"), quests = read(C + "QuestScreen.tsx"), art = read(C + "ArtifactScreen.tsx");
const npc = read(C + "NpcScreen.tsx"), npcFlow = read("components/game/NpcFlow.tsx"), hist = read(C + "HistoryScreen.tsx"), act = read(C + "ActTransitionScreen.tsx");
const landing = read(C + "LandingScreen.tsx"), puzzle = read(C + "PuzzleScreen.tsx"), bar = read("components/ui/BackBar.tsx");
const count = (s, t) => s.split(t).length - 1;

// 1) lišta
check("lišta: spoločný komponent BackBar prilepený dole (sticky, dvh)", /sticky/.test(bar) && /bottom-0/.test(bar) && /dvh/.test(bar));
for (const [name, src, label] of [["Inventár", inv, "Späť k pátraniu"], ["Artefakty", arts, "Späť k pátraniu"], ["Úlohy", quests, "Späť k pátraniu"], ["Detail artefaktu", art, "Späť na artefakty"]]) {
  check(`${name}: lišta „${label}“, tlačidlo iba raz`, src.includes("BackBar") && src.includes(label) && count(src, "Späť") === 1, String(count(src, "Späť")));
}
check("Úlohy: bez horného „← Späť“", !quests.includes("←"));
check("Detail artefaktu: „Späť“ sa neukazuje oneskorene", !/<Reveal[^>]*>\s*<ActionButton onClick=\{onBack\}/.test(art));

// 2) kompaktný Inventár
const INTRO = "Počas pátrania budeš nachádzať predmety. Prezri si ich pozorne, niektoré skrývajú viac, než sa zdá.";
check("Inventár: nadpis „Nájdené predmety“", inv.includes('label="Nájdené predmety"'));
check("Inventár: úvodná veta (prázdny aj nad zoznamom) presne podľa zadania", inv.includes(INTRO));
check("Inventár: bez „Tajný údaj“, „Tento údaj si zapamätaj“, „Dôkaz N“, „Preskúmaj predmet zblízka“", !/Tajný údaj|Tento údaj si zapamätaj|Dôkaz \{|Preskúmaj predmet zblízka/.test(inv));
check("Inventár: „Číslica nájdená“ a nikde „Číslica skrytá“", inv.includes("Číslica nájdená") && !/skrytá/i.test(inv));
check("Inventár: bez vety „Ťukni na predmet…“", !inv.includes("Ťukni na predmet"));
check("Inventár: rozbaľovací riadok (aria-expanded)", inv.includes("aria-expanded"));
check("Inventár: druh predmetu – „Predmet“ namiesto „Dôkaz“", !/return "Dôkaz"/.test(inv) && inv.includes('"Predmet"'));
check("Inventár: „Prezrieť“ a „Prečítať zápis“ ostávajú", inv.includes("Prezrieť") && inv.includes("Prečítať zápis"));

// 3) pojmy
check("História: „Nový predmet“ namiesto „Nová odmena“", hist.includes('"Nový predmet"') && !hist.includes("Nová odmena"));
check("História: rozlíšiteľné ikony 📖 (artefakt) a 🔎 (predmet)", hist.includes("📖") && hist.includes("🔎"));
check("Koniec etapy: „Predmety zhromaždené“", act.includes("Predmety zhromaždené") && !act.includes("Dôkazy zhromaždené"));
check("Koniec etapy: „Predmety, ktoré si našiel, začínajú…“", act.includes("Predmety, ktoré si našiel, začínajú"));
check("Koniec etapy: „…našiel … Každý z nich ukrýva jednu číslicu kódu.“ so správnym tvarom", act.includes("Každý z nich ukrýva jednu číslicu kódu.") && !/dôkaz/i.test(act) && /formatItemCount|pluralizeItems|itemCount/.test(act));
// text upozornenia je od menu kapitol v ChapterMenuScreen
const menuScreen = read(C + "ChapterMenuScreen.tsx");
check("Úvod: „…body, predmety, artefakty aj vyriešené úlohy…“", menuScreen.includes("body, predmety, artefakty aj vyriešené úlohy") && !landing.includes("body, dôkazy"));
check("Artefakty: „Prečítať príbeh miesta“", arts.includes("Prečítať príbeh miesta") && !arts.includes("Otvoriť historický záznam"));
check("Úloha: „Táto odpoveď zatiaľ nesedí…“ a „Odpoveď potvrdená.“", puzzle.includes("Táto odpoveď zatiaľ nesedí.") && puzzle.includes("Odpoveď potvrdená. Pátračov záznam sa otvára.") && !puzzle.includes("Stopa potvrdená") && !puzzle.includes("Táto stopa"));

// 4) navigácia
check("Rozhovor: lišta dole v nevýraznom štýle", npc.includes("BackBar") && /variant="secondary"/.test(npc.slice(npc.indexOf("<BackBar"))));
check("Chyba rozhovoru: „Späť“ aspoň 44 px", /min-h-11[^"]*"\s*>\s*Späť|className="[^"]*min-h-11[^"]*"\s*>\s*\n?\s*Späť/.test(npcFlow) || /min-h-11/.test(npcFlow));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
