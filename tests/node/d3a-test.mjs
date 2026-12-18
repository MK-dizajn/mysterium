// Test kroku D3a: zápis od pátrača ako papier v kóde, text v HTML, rukopisné písmo, Inventár.
import { readFileSync, existsSync } from "node:fs";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => existsSync(new URL(p, import.meta.url)) ? readFileSync(new URL(p, import.meta.url), "utf8") : "";
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const scene1 = game.chapters[0].scenes[0];
const note = scene1.detectiveNote;
const P = [
  "Ak toto čítaš, znamená to, že som zlyhal. Zlyhal som chrániť tajomstvo, ktoré by nikdy nemalo byť nájdené nesprávnymi rukami. No možno práve ty si ten, kto pochopí jeho význam.",
  "Brána je iba začiatok. Nultý bod ti ukáže smer, nie odpoveď. Hľadaj to, čo je najbližšie, nie to, čo je najväčšie.",
  "Mesto si pamätá. Počúvaj ticho medzi kameňmi. Ďalšiu stopu hľadaj v dome, ktorý mal medzi susedmi sotva miesto.",
  "Hľadal som kľúč, ktorý mesto ukrylo po kúskoch. Nestihol som ho zložiť. Všetko, čo nájdeš, nesie v sebe číslo. Nehľadaj ho na papieri, skrýva sa v predmetoch. Zapíš si ich: raz ti otvoria to, čo som pre teba zamkol.",
];
check("dáta: Zápis č. 1 – „Brána je iba začiatok“", note?.number === 1 && note?.title === "Brána je iba začiatok", `${note?.number} ${note?.title}`);
check("dáta: štyri odseky presne podľa zadania", JSON.stringify(note?.paragraphs) === JSON.stringify(P), JSON.stringify(note?.paragraphs)?.slice(0, 80));
check("dáta: podpis „Starý pátrač“", note?.signature === "Starý pátrač", String(note?.signature));
check("dáta: bez starého obrázka zápisu (imageSrc, imageAlt)", note && !("imageSrc" in note) && !("imageAlt" in note));
check("dáta: úvod a tlačidlo „Preskúmať nultý bod“ ostávajú", note?.continueLabel === "Preskúmať nultý bod" && note?.introText?.startsWith("Strážca ti podáva zažltnutý list"));
const items = game.chapters[0].scenes.flatMap(s => (s.dialogues ?? []).flatMap(d => d.nodes.flatMap(n => (n.choices ?? []).flatMap(c => c.actions ?? [])))).filter(a => a.type === "addInventoryItem").map(a => a.item);
const card = items.find(i => i.id === "detective-note-nulty-bod");
check("Inventár: názov „Pátračov zápis č. 1 – Brána je iba začiatok“", card?.title === "Pátračov zápis č. 1 – Brána je iba začiatok", card?.title);
check("Inventár: nový popis", card?.description === "Zažltnutá strana zo strateného denníka. Neobsahuje hotovú odpoveď, ale pravidlo: hľadať to, čo je najbližšie, nie to, čo je najväčšie.", card?.description);
check("starý obrázok zápisu je zmazaný", !existsSync(new URL("./public/images/journal/detective-note-entry-1.png", import.meta.url)));
const media = read("./docs/MEDIA-LICENCIE.md");
check("licencie: písmo (Patrick Hand alebo Caveat, SIL Open Font License)", /Patrick Hand|Caveat/.test(media) && /Open Font License|OFL/.test(media));
check("licencie: starý obrázok označený ako odstránený", /detective-note-entry-1\.png[^\n]*odstránen/i.test(media));
const layout = read("./app/layout.tsx");
check("písmo cez next/font (Patrick Hand alebo Caveat)", /next\/font/.test(layout) && /Patrick_Hand|Caveat/.test(layout));
const paper = read("./components/ui/DetectiveNote.tsx");
check("papier: nepovinný obrázok papiera (imageSrc?)", /imageSrc\?:\s*string/.test(paper));
check("papier: náklon najviac 8°", /MAX_TILT_DEG\s*=\s*8\b/.test(paper));
const types = read("./types/game.ts");
check("typ: odseky, podpis, nepovinný obrázok papiera", /paragraphs:\s*string\[\]/.test(types) && /signature:\s*string/.test(types) && /paperImageSrc\?:\s*string/.test(types));
const css = read("./app/globals.css");
const journalCss = css.slice(css.indexOf(".journal-reveal {"), css.indexOf("@keyframes journal-desk-camera"));
check("scéna zápisu: žiadna nekonečná animácia (stôl, prach)", journalCss.length > 0 && !/infinite/.test(journalCss));
check("Inventár: tlačidlo „Prečítať zápis“", read("./components/screens/InventoryScreen.tsx").includes("Prečítať zápis"));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
