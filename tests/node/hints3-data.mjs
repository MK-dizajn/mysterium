// Test dát: nápovedy v troch stupňoch pri počítacích predmetoch.
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const chapter = game.chapters[0];
const items = chapter.scenes.flatMap(s => s.events ?? []).flatMap(e => e.actions).filter(a => a.type === "addInventoryItem" && a.item.inspect).map(a => a.item);
const count = items.filter(i => i.inspect.kind === "count");
const other = items.filter(i => i.inspect.kind !== "count");
const FORBIDDEN = /počítaj|spočítaj/i;

check("počítacích predmetov je 5", count.length === 5, String(count.length));
for (const item of count) {
  const ins = item.inspect;
  const texts = [ins.intro, ins.hint, ins.secondHint, ins.firstTapText, ins.foundText, ins.countLabel, ...(ins.countPoints ?? []).map(p => p.label)].filter(Boolean);
  check(`${item.title}: texty neobsahujú „počítaj“ ani „spočítaj“`, !texts.some(t => FORBIDDEN.test(t)), texts.filter(t => FORBIDDEN.test(t)).join(" | "));
  check(`${item.title}: 2. nápoveda je v dátach`, ins.secondHint === "Označ každý detail, ktorý vidíš. Keď označíš všetky, objavíš číslo.", ins.secondHint);
  check(`${item.title}: text po prvom ťuknutí je v dátach`, ins.firstTapText === "Pokračuj. Zdá sa, že tu ešte niečo je.", ins.firstTapText);
  check(`${item.title}: časy 20 / 40 / 60 s sú v dátach`, ins.timing?.hintMs === 20000 && ins.timing?.secondHintMs === 40000 && ins.timing?.revealMs === 60000, JSON.stringify(ins.timing));
  check(`${item.title}: text po prvom ťuknutí neprezrádza počet`, !/\d/.test(ins.firstTapText ?? "") && !/\d/.test(ins.secondHint ?? ""));
}
for (const item of count.filter(i => i.inspect.art === "keyTooth")) {
  const pts = item.inspect.countPoints;
  check(`${item.title}: nápoveda „Skús ťuknúť na to, čo vidíš na zube.“`, item.inspect.hint === "Skús ťuknúť na to, čo vidíš na zube.", item.inspect.hint);
  check(`${item.title}: zárezy sa volajú „Zárez“, okienka „Okienko“`, pts.every(p => p.label === (p.y > 0.65 ? "Zárez" : "Okienko")), pts.map(p => p.label).join(","));
}
const tooth1 = count.find(i => i.title.startsWith("Prvý zub"));
check("prvý zub: 5 zárezov a 4 okienka (spolu 9)", tooth1.inspect.countPoints.filter(p => p.label === "Zárez").length === 5 && tooth1.inspect.countPoints.filter(p => p.label === "Okienko").length === 4);
for (const item of other) check(`${item.title}: ostatné predmety bez zmeny (bez 2. nápovedy a vlastných časov)`, !item.inspect.secondHint && !item.inspect.timing && !item.inspect.firstTapText);
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
