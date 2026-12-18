// Test: schválené texty finále v dátach (acts.ts, finale.ts).
import { createHash } from "node:crypto";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const V = await import("./test-values.mjs");
const chapter = game.chapters[0];
const F = chapter.finale;
const end3 = chapter.acts.find(a => a.id === "act-3").ending;
const eq = (name, actual, expected) => check(name, actual === expected, actual === expected ? "" : `je: ${JSON.stringify(actual)}`);

// koniec aktu III
eq("akt III: nadpis", end3.label, "Kľúč je kompletný");
eq("akt III: text", end3.text, "Tri zuby do seba zapadli bez jedinej škáry, akoby na seba čakali celé storočia. V rukách držíš Zlatý prešporský kľúč. Neotvára obyčajný zámok. Strážca vie, ktorý.");
eq("akt III: popis tretieho útržku", end3.reward.description, "Tretí útržok starej fotografie, ktorý sa objavil v okamihu, keď sa kľúč spojil.");
eq("akt III: názov útržku bez zmeny", end3.reward.title, "Tretí útržok fotografie");
eq("akt III: tlačidlo (skrátené v D5)", end3.continueLabel, "Prijať útržok");

// Strážca
eq("Strážca: nadpis", F.guardian.title, "Strážca prichádza");
eq("Strážca: text", F.guardian.text, "Z tmy pod bránou sa ozvú kroky. Strážca nesie ťažkú truhlicu a kladie ju pred teba. ‚Pátrač ju uzamkol tromi zámkami a jeden kľúč nestačil. Každý zámok sa otvára tým, čo si našiel. Poznáš kódy. Máš aj kľúč.‘");
eq("Strážca: tlačidlo pokračovania", F.guardian.continueLabel, "Otvoriť truhlicu");
eq("Strážca: Preskočiť", F.guardian.skipLabel, "Preskočiť");

// truhlica
eq("truhlica: nadpis", F.chest.title, "Truhlica starého pátrača");
eq("truhlica: úvod", F.chest.intro, "Tri zámky, tri trojice číslic. Otváraj ich v poradí, v akom si získaval stopy.");
eq("truhlica: zlý kód", F.chest.wrongCodeText, "Zámok sa ani nepohol. Niektorá číslica nesedí.");
// od B4c-2 schválený nový text
eq("truhlica: zámok odomknutý", F.chest.lockOpenedText, "Gratulujem, zámok sa otvoril. Pokračuj ďalším zámkom.");
eq("truhlica: vloženie kľúča", F.chest.insertKeyLabel, "Vložiť Zlatý kľúč");
eq("truhlica: otvorenie", F.chest.openedText, "Veko sa pomaly dvíha. Vnútri leží posledný útržok fotografie.");
eq("truhlica: štvrtý útržok – popis", F.chest.reward.description, "Posledný útržok, ktorý pátrač ukryl pod zámkami. Teraz sa dajú zložiť všetky štyri.");
eq("truhlica: štvrtý útržok – názov bez zmeny", F.chest.reward.title, "Štvrtý útržok fotografie");

// fotografia
eq("fotografia: nadpis", F.photo.title, "Historická fotografia");
eq("fotografia: popis", F.photo.frontDescription, "Štyri útržky sa samy spojili. Na starej snímke stojí budova, ktorú ešte nepoznáš, a na rube je poznámka.");
eq("fotografia: zadná strana", JSON.stringify(F.photo.backLines), JSON.stringify(["Prešporok ukrýval viac než jeden kľúč.", `Tam, kde sa za oponou skrýva ${V.answersOf(9)[1]}, nájdeš ďalšiu stopu.`, `Miesto: ${V.place.name}`, "— pátrač"]));
eq("fotografia: popis pre čítačku bez zmeny", F.photo.imageAlt, "Stará sépiová fotografia mesta");

// miesto
eq("miesto: otázka", F.nextPlace.question, "Kde pokračuje pátranie? Zadaj názov miesta z fotografie.");
eq("miesto: zlá odpoveď", F.nextPlace.wrongAnswerText, "Toto nie je to miesto. Pozri sa na fotografiu ešte raz.");
// názov a odpovede nie sú v teste zapísané: porovnáva sa odtlačok (sha256, prvých 16 znakov)
const fp = t => createHash("sha256").update(t).digest("hex").slice(0, 16);
eq("miesto: názov bez zmeny (odtlačok)", fp(F.nextPlace.name), "b07126e5a624deeb");
eq("miesto: adresa bez PSČ", F.nextPlace.address, "Hviezdoslavovo námestie 1, Bratislava");
eq("miesto: tlačidlo do máp", F.nextPlace.mapsButtonLabel, "Otvoriť v mapách");
eq("miesto: cesta", F.nextPlace.directions, "Od Primaciálneho námestia sa vráť na Hlavné námestie a prejdi ulicou Rybárska brána na Hviezdoslavovo námestie. Divadlo stojí na jeho konci.");
check("miesto: ostáva dočasné (isPlaceholder)", F.nextPlace.isPlaceholder === true);
eq("miesto: prijaté odpovede bez zmeny (odtlačok)", fp(JSON.stringify(F.nextPlace.acceptedAnswers)), "9df83d4e1480c0f8");

// záver
eq("záver: nadpis", F.ending.title, "Zlatý prešporský kľúč");
eq("záver: text", JSON.stringify(F.ending.paragraphs), JSON.stringify([`Kľúč, ktorý si držal, neotvoril dvere, ale ${V.answersOf(9)[1]}. Michalská brána, úzky dom, lekáreň, stará univerzita, palác, radnica, fontána aj sála, v ktorej sa podpísal ${V.answersOf(8)[3]}. Všetko si pamätá, kým sa nenájde niekto, kto si to dokáže prečítať. Pátrač to vedel. Preto nezanechal odpovede, iba stopy.`]));
eq("záver: citát (bez úvodzoviek)", F.ending.journalQuote, "Prešporok neukrýval jeden kľúč. Toto bol iba prvý.");
eq("záver: pokračovanie – nadpis", F.ending.continuationTitle, "Druhý prípad sa blíži");
eq("záver: pokračovanie – text", F.ending.continuationText, "Fotografia na teba čaká. Hľadaj miesto, na ktoré ukazuje, a pátranie pokračuje.");
eq("záver: „Kapitola dokončená“ ostáva", F.ending.label, "Kapitola dokončená");
// od B7: „Prípad uzavretý“ (summaryTitle, summaryText) je z dát odstránený
check("záver: „Prípad uzavretý“ odstránený (B7)", !("summaryTitle" in F.ending) && !("summaryText" in F.ending));

// úvodzovky
const all = JSON.stringify([F, end3]);
// slovenské úvodzovky sú „…“ a ‚…‘; anglické ” ’ ani rovné " v textoch nemajú byť
check("texty finále iba so slovenskými úvodzovkami „…“ a ‚…‘", !/[”’]/.test(all) && !/\\"/.test(all), (all.match(/[”’]|\\"/g) ?? []).join(" "));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
