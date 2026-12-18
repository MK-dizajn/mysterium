// Oprava 2 (príprava) a súpis hlasov: polia pre súradnice zastávok, docs/SUPIS-MIEST.md, nové texty v SUPIS-HLASOV.md.
import { readFileSync, existsSync } from "node:fs";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "";
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const V = await import("./test-values.mjs");
const ch = game.chapters[0];

// polia pre súradnice – zatiaľ prázdne (null), žiadna kontrola polohy
check("typ: bod na mape (šírka, dĺžka) pri scéne a pri ďalšom mieste vo finále", /export type MapPoint = \{\s*lat: number;\s*lng: number;\s*\}/.test(read("types/game.ts")) && /mapPoint\?: MapPoint \| null/.test(read("types/game.ts")));
const stops = ch.scenes.slice(0, 9);
// Od opravy 2 sú súradnice vyplnené (presné hodnoty kontroluje O9).
check("scény 1 až 9 majú pole pre súradnice", stops.every(s => "mapPoint" in s), stops.map(s => `${s.id}:${JSON.stringify(s.mapPoint)}`).join(" "));
check("scéna 10 (Pátračov denník) nemá miesto ani súradnice", !("mapPoint" in ch.scenes[9]));
check("finále: ďalšie miesto má pole pre súradnice", "mapPoint" in ch.finale.nextPlace);
const code = ["engine", "components", "app", "lib", "hooks"].map(d => d).join(",");
check("hra stále nezisťuje polohu telefónu (žiadna kontrola GPS)", !/navigator\.geolocation|watchPosition|getCurrentPosition/.test(["engine/finale.ts", "components/screens/IntroScreen.tsx", "components/screens/HistoryScreen.tsx", "components/screens/PuzzleScreen.tsx", "app/page.tsx"].map(read).join("\n")), code);

// súpis miest
const miesta = read("docs/SUPIS-MIEST.md");
check("docs/SUPIS-MIEST.md: tabuľka so stĺpcom pre odmerané súradnice", /\| Odmerané súradnice \(šírka, dĺžka\) \|/.test(miesta));
check("súpis miest: všetky zastávky (brána, scény 1 až 9, ďalšie miesto)", ["Michalská brána", "Najužší dom", "Lekáreň U Salvátora", "Academia Istropolitana", "Mirbachov palác", "Stará radnica", "Maximiliánova fontána", "Primaciálny palác", V.place.name].every(m => miesta.includes(m)));
check("súpis miest: ďalšie miesto pri hlavnom vstupe historickej budovy z Hviezdoslavovho námestia", /hlavn[ýom]+ vstup[eu]? historickej budovy z Hviezdoslavovho námestia/i.test(miesta));
check("súpis miest: kontrola polohy sa nepridáva, ostáva ručné potvrdenie", /GPS/.test(miesta) && /Som pri bráne/.test(miesta));
check("súpis miest: tvar odkazu https://www.google.com/maps?q=šírka,dĺžka", miesta.includes("https://www.google.com/maps?q="));

// súpis hlasov – nové texty
const hlasy = read("docs/SUPIS-HLASOV.md");
check("súpis hlasov: nové texty od 27. 10. 2026 (scéna 9 a truhlica)", ["Pečať mierovej listiny sa otvorí iba dátumom", "Pečať drží. Niektorý údaj ešte nesedí s tabuľou.", "Pečať praskla. Vnútri leží tretí zub Zlatého kľúča.", "Slavkov bol bitka pred mierom.", "číslice zo scén {scenes}", "v zápisníku sú číslice {digits}"].every(t => hlasy.includes(t)));

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
