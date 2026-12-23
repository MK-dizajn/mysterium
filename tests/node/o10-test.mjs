// Pravidlá testovania (21. 11. 2026, nové pravidlo 22. 12. 2026): docs/PRAVIDLA-TESTOVANIA.md obsahuje schválený postup.
import { readFileSync, existsSync } from "node:fs";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "";
const r = read("docs/PRAVIDLA-TESTOVANIA.md");

check("súbor docs/PRAVIDLA-TESTOVANIA.md existuje", r.length > 0);
check("každý krok: test pred zmenou a po nej", /pred zmenou a po nej/i.test(r));
check("každý krok: kontrola typov, lint, všetky Node testy, build", ["kontrola typov", "lint", "všetky node testy", "build"].every(t => r.toLowerCase().includes(t)));
// od 22. 12. 2026: cielené testy, S1 pri menu a štarte kapitol, celú sériu spúšťa Miloš (počítadlo krokov zrušené)
check("každý krok: v prehliadači iba cielené testy toho, čoho sa krok dotkol", /iba cielené testy/.test(r) && /čoho sa krok dotkol/.test(r));
check("každý krok: test S1, ak sa menilo menu alebo štart kapitol", /Test S1/.test(r) && /menu kapitol alebo štart kapitol/.test(r));
check("vždy povinné: O19, testy nápovedí, skóre 1010, texty, súradnice, všetky Node testy", /Vždy povinné/.test(r) && ["O19", "testy nápovedí", "1010", "texty", "súradnice", "všetky Node testy"].every(t => r.includes(t)));
check("nová scéna alebo mini hra = nový základný test priechodu", /Nová scéna alebo nová mini hra = vždy nový základný test priechodu/.test(r));
// od 22. 12. 2026 (rozhodnutie Miloša): celá séria iba v týchto prípadoch, počítadlo krokov zrušené
check("celá séria iba: pred poslaním testerom, na konci kapitoly II a III, po zmene ukladania, štartu kapitoly, jadra alebo bodovania", /iba v týchto prípadoch/.test(r) && /pred poslaním hry testerom/.test(r) && /na konci kapitoly II a na konci kapitoly III/.test(r) && /po zmene ukladania hry, štartu kapitoly, herného jadra \(engine\) alebo bodovania/.test(r));
check("celú sériu Claude nespúšťa sám, spustí ju Miloš (tests\\run-series.ps1) a pošle súhrn", /Celú sériu Claude nespúšťa sám/.test(r) && /run-series\.ps1/.test(r) && /súhrn/.test(r) && /nič nekontroluje a nečaká/.test(r));
check("počítadlo krokov „N z 6“ je zrušené", /Počítadlo krokov „N z 6“ je zrušené/.test(r) && !/keď počítadlo dosiahne/.test(r) && !/z 3/.test(r));
check("doplnenie 22. 12.: cielené testy v jednom režime, oba iba pri zmene vzhľadu alebo animácií", /\*\*Jeden režim\*\* \(s animáciami\)/.test(r) && /\*\*Oba režimy\*\* iba vtedy, keď sa v kroku menil vzhľad, animácia alebo vypínanie animácií/.test(r));
check("doplnenie 22. 12.: výsledok dlhého behu sa pozrie raz na konci", /nič nekontroluje opakovane; výsledok si pozrie raz na konci/.test(r));
check("nová scéna kapitoly II – typecheck, lint, Node, cielený test scény, mini hry kapitoly I pri zmene spoločného rámu; S1 iba pri menu alebo ukladaní", /\*\*Nová scéna kapitoly II\*\*/.test(r) && /cielený test priechodu tej scény/.test(r) && /mini hry kapitoly I \(N1, O15, O16, O18, O20, O19\), ak sa menil spoločný rám mini hier/.test(r) && /S1 iba vtedy, ak sa menilo menu alebo ukladanie/.test(r));
check("náhodné zlyhania pri zaťažení: zopakovať samostatne (B4c2, N1)", /B4c2/.test(r) && /N1/.test(r) && /samostatne/.test(r));
const areas = { "Menu kapitol": ["S1", "K2"], "Truhlica": ["B4b", "B4c1", "B4c2", "B4c3", "O4", "O5", "O6", "O7"], "Fotografia": ["O3"], "Scéna 9": ["L1", "N1"], "Cesty": ["C1", "E5", "O9"], "Kódy": ["F3", "K2", "K3"], "Hlasy": ["H2", "H3", "G1", "I1"], "Vzhľad": ["D2", "D3a", "D4", "D5", "C6"], "Finále": ["I1", "B3b", "O1", "H3"] };
const rows = r.split("\n").filter(l => l.startsWith("|"));
for (const [area, tests] of Object.entries(areas)) {
  const row = rows.find(l => l.includes(area));
  check(`tabuľka: ${area} → ${tests.join(", ")}`, !!row && tests.every(t => new RegExp(`\\b${t}\\b`).test(row)), row ?? "chýba riadok");
}
check("denník: záznam o novom postupe testovania", /Nový postup testovania/.test(read("docs/PRACOVNY-DENNIK.md")) && /PRAVIDLA-TESTOVANIA\.md/.test(read("docs/PRACOVNY-DENNIK.md")));
check("denník: záznam o novom pravidle testovania z 22. 12. 2026", /Nové pravidlo testovania \(22\. 12\. 2026\)/.test(read("docs/PRACOVNY-DENNIK.md")));

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
