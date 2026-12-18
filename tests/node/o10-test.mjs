// Pravidlá testovania (21. 11. 2026): docs/PRAVIDLA-TESTOVANIA.md obsahuje schválený postup.
import { readFileSync, existsSync } from "node:fs";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "";
const r = read("docs/PRAVIDLA-TESTOVANIA.md");

check("súbor docs/PRAVIDLA-TESTOVANIA.md existuje", r.length > 0);
check("každý krok: test pred zmenou a po nej", /pred zmenou a po nej/i.test(r));
check("každý krok: kontrola typov, lint, všetky Node testy, build", ["kontrola typov", "lint", "všetky node testy", "build"].every(t => r.toLowerCase().includes(t)));
check("každý krok: v prehliadači iba testy dotknutej časti", /iba testy dotknutej časti/.test(r));
check("strážne Node testy bežia vždy (skóre 1010, nápovedy, texty, súradnice)", /Strážne Node testy/.test(r) && ["1010", "nápovedy", "texty", "súradnice"].every(t => r.includes(t)) && /bežia vždy/.test(r));
check("celá séria: po väčšom celku, každý tretí krok, pred testermi a pred vydaním", /väčšom celku/.test(r) && /každý tretí krok/.test(r) && /testerom/.test(r) && /pred vydaním/.test(r));
check("celá séria: na pozadí, oznámenie o konci, uložený celý výpis", /na pozadí/.test(r) && /celý výpis/.test(r));
check("počítadlo krokov v denníku", /Krokov od poslednej celej série/.test(r));
check("náhodné zlyhania pri zaťažení: zopakovať samostatne (B4c2, N1)", /B4c2/.test(r) && /N1/.test(r) && /samostatne/.test(r));
const areas = { "Truhlica": ["B4b", "B4c1", "B4c2", "B4c3", "O4", "O5", "O6", "O7"], "Fotografia": ["O3"], "Scéna 9": ["L1", "N1"], "Cesty": ["C1", "E5", "O9"], "Kódy": ["F3", "K2", "K3"], "Hlasy": ["H2", "H3", "G1", "I1"], "Vzhľad": ["D2", "D3a", "D4", "D5", "C6"], "Finále": ["I1", "B3b", "O1", "H3"] };
const rows = r.split("\n").filter(l => l.startsWith("|"));
for (const [area, tests] of Object.entries(areas)) {
  const row = rows.find(l => l.includes(area));
  check(`tabuľka: ${area} → ${tests.join(", ")}`, !!row && tests.every(t => new RegExp(`\\b${t}\\b`).test(row)), row ?? "chýba riadok");
}
check("denník: záznam o novom postupe testovania", /Nový postup testovania/.test(read("docs/PRACOVNY-DENNIK.md")) && /PRAVIDLA-TESTOVANIA\.md/.test(read("docs/PRACOVNY-DENNIK.md")));

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
