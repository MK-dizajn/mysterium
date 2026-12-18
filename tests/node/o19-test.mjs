// Test O19 (9. 12. 2026): strážny test – žiadny predmet pred nájdením nezvýrazní hľadané slovo
// a nikde sa neukáže číslica v zátvorke („slovo (číslica)“). Nahrávka Strážcu (scéna 6):
// všetky slová rovnaké, nápovedy bez slova a bez 4 slov z úlohy, oznámenie bez číslice.
// Dáta z kópie projektu, zdrojáky a dokumenty zo skutočného projektu. Číslica ani hľadané slovo sa nevypisujú.
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "";
const norm = t => String(t ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const wordsOf = t => norm(t).replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");

// ---------- 1) Všetky predmety všetkých kapitol ----------
const itemsOf = s => (s.events ?? []).flatMap(e => e.actions).filter(a => a.type === "addInventoryItem").map(a => a.item);
const all = game.chapters.flatMap(ch => ch.scenes.flatMap(s => itemsOf(s).map(item => ({ ch, s, item }))));
const coded = all.filter(x => x.item.inspect);
check("predmety s hľadaním číslice nájdené", coded.length >= 9, String(coded.length));
const bad = [];
for (const { item } of coded) {
  const i = item.inspect;
  const texts = [i.intro, i.hint, i.secondHint, i.firstTapText, i.foundText, i.hotspotLabel, i.countLabel, i.transcript?.instruction, i.transcript?.foundAnnouncement, ...(i.countPoints ?? []).map(p => p.label)].filter(Boolean);
  if (texts.some(t => /\d/.test(t))) bad.push(`${item.title}: číslica v texte okna`);
  if (texts.some(t => /\(\s*\d\s*\)/.test(t))) bad.push(`${item.title}: číslica v zátvorke`);
  if (i.transcript && "highlight" in i.transcript) bad.push(`${item.title}: prepis má zvýraznené slovo`);
  if (/zvýrazn|dôrazn/i.test(texts.join(" "))) bad.push(`${item.title}: text hovorí o zvýraznení`);
}
check("žiadny predmet nemá v texte okna číslicu, číslicu v zátvorke ani zvýraznené slovo", bad.length === 0, bad.join("; "));

// ---------- 2) Nahrávka Strážcu ----------
const s6 = game.chapters[0].scenes.find(s => s.id === "stara-radnica");
const item = itemsOf(s6).find(i => i.id === "evidence-cannonball-fragment");
const ins = item?.inspect, tr = ins?.transcript;
check("predmet „Nahrávka Strážcu“ je prepis", item?.title === "Nahrávka Strážcu" && ins?.kind === "transcript" && Boolean(tr));
check("hľadané slovo je jedno slovo a v prepise je práve raz", Boolean(tr?.answerWord) && !/\s/.test(tr.answerWord) && ![...wordsOf(tr.before), ...wordsOf(tr.after)].includes(norm(tr.answerWord)));
check("hľadané slovo zodpovedá číslici predmetu (číslovka, nie číslica)", !/\d/.test(tr?.answerWord ?? "1") && /^\d$/.test(item?.secretCode ?? ""));
check("text prepisu bez zmeny", tr?.before.startsWith("„Hovorí sa, že mesto si pamätá všetko.") && tr.before.endsWith("Pátrač tam vtedy stál so mnou a povedal: ‚Zapamätaj si") && tr.after.startsWith("veci, ktoré toto mesto nikdy nezabudne.‘") && tr.after.endsWith("kto bude pokračovať v jeho ceste.“"));
check("nápoveda 1", ins?.hint === "Strážca opakuje pátračove slová. Jedno z nich nesie viac, než sa zdá.");
check("nápoveda 2", ins?.secondHint === "Hľadaj vo vete, ktorú povedal pátrač. Ťukni na slovo, ktoré niečo počíta.");
check("časy 20 s, 40 s, 60 s (tretí stupeň „Preskočiť“ ukáže číslicu)", ins?.timing?.hintMs === 20000 && ins.timing.secondHintMs === 40000 && ins.timing.revealMs === 60000);
check("pokyn pod prepisom", tr?.instruction === "Ťukni na slovo, ktoré pátrač chcel, aby si si zapamätal.");
check("oznámenie pre čítačku bez číslice", tr?.foundAnnouncement === "Našiel si číslovku. Zapísané do zápisníka kódov.");
const stem = norm(tr?.answerWord ?? "").slice(0, 4);
const hintTexts = [ins?.hint, ins?.secondHint, ins?.intro, tr?.instruction, ins?.hotspotLabel];
check("nápovedy, úvod a pokyn neprezradia slovo", hintTexts.every(t => !wordsOf(t).some(w => stem && w.startsWith(stem))));
const task = [s6.puzzle.question, s6.puzzle.answerLabel, s6.investigation.objective, s6.investigation.detectiveHint];
const grams = new Set(task.flatMap(t => { const w = wordsOf(t); return w.slice(0, -3).map((_, k) => w.slice(k, k + 4).join(" ")); }));
const rep = [ins?.hint, ins?.secondHint, tr?.instruction].filter(t => { const w = wordsOf(t); return w.slice(0, -3).some((_, k) => grams.has(w.slice(k, k + 4).join(" "))); });
check("nápovedy neopakujú 4 po sebe idúce slová z úlohy", rep.length === 0, rep.join(" | "));

// ---------- 3) Zdrojáky: žiadne „slovo (číslica)“, prepis bez zvýraznenia ----------
const files = [];
const walk = d => { for (const n of readdirSync(ROOT + d)) { const p = d + "/" + n; if (statSync(ROOT + p).isDirectory()) walk(p); else if (/\.(tsx?|css)$/.test(n)) files.push(p); } };
["components", "engine", "lib", "app"].forEach(walk);
const bracket = files.filter(p => /\(\$\{\s*(digit|secretCode|item\.secretCode|code)\s*\}\)/.test(read(p)));
check("v kóde nikde číslica v zátvorke za textom", bracket.length === 0, bracket.join(", "));
const insp = read("components/items/ItemInspector.tsx");
const tv = insp.slice(insp.indexOf("function TranscriptView"), insp.indexOf("export function ItemInspector"));
// Nadpis „Prepis nahrávky“ je hrubým písmom zámerne; kontroluje sa časť so slovami.
const tvWords = tv.slice(tv.indexOf("data-transcript-words"));
check("prepis: bez žiary, hrubého písma, podčiarknutia a podkladu pred nájdením", tv.length > 100 && !/GLOW_CLASSES|isGlowing/.test(tv) && !/font-bold|font-black|underline|bg-amber/.test(tvWords));
const wordButtons = tv.match(/<button[\s\S]*?>/g) ?? [];
check("prepis: jedno tlačidlo pre všetky slová, vzhľad nezávisí od hľadaného slova", wordButtons.length === 1 && /className="[^"$]*"/.test(wordButtons[0]) && !/isAnswer\s*\?[^:]*className/.test(wordButtons[0]));
check("prepis: zlé slovo nerobí nič", /onClick=\{isAnswer \? onFound : undefined\}/.test(tv));
check("prepis: číslica sa v prepise nevypisuje", !/digit/.test(tv));
check("prepis: zelené okienko ostáva, pre čítačku skryté (oznámi ho veta bez číslice)", /aria-hidden=\{isTranscript \? true : undefined\}/.test(insp) && /\{digit\}\s*<\/p>/.test(insp));

// ---------- 4) MECHANIKY-SUPIS ----------
const doc = read("docs/MECHANIKY-SUPIS.md");
const sec = (from, to) => doc.slice(doc.indexOf(from), doc.indexOf(to, doc.indexOf(from) + 1));
const d6 = sec("### Scéna 6", "### Scéna 7"), d2 = sec("### Scéna 2", "### Scéna 3");
check("MECHANIKY-SUPIS scéna 6: slová rovnaké, nič zvýraznené, bez zátvorky", /nič nie je zvýraznené/.test(d6) && /bez zátvorky/.test(d6) && !/zvýraznené slovo \(číslovka\)/.test(d6));
check("MECHANIKY-SUPIS scéna 2: posuvné puzzle a výklenok", /posuvné puzzle/i.test(d2) && /výklen/.test(d2));
check("MECHANIKY-SUPIS: hľadané slovo ani číslica scény 6 sa nevypisuje", !wordsOf(d6).includes(norm(tr?.answerWord ?? "x")));

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
