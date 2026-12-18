// Test kroku H1: hlasy – súbory, cesty v dátach, text #22 (dáta z kópie, súbory a dokumenty z projektu).
import { readFileSync, existsSync, statSync, readdirSync } from "node:fs";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "";
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const V = await import("./test-values.mjs");
const ch = game.chapters[0];

// očakávané priradenie podľa súpisu (číslo miesta → kto hovorí a kde je text)
const expected = new Map();
ch.scenes.forEach((s, i) => {
  expected.set(9 + i * 6, { who: "rozpravac", src: s.cinematicAudioSrc, where: `scéna ${i + 1} – úvodný odsek` });
  expected.set(10 + i * 6, { who: "patrac", src: s.voiceLineAudioSrc, where: `scéna ${i + 1} – Hlas pátrača` });
});
expected.set(8, { who: "patrac", src: ch.scenes[0].detectiveNote?.audioSrc, where: "zápis č. 1" });
expected.set(69, { who: "strazca", src: ch.acts[0].ending?.audioSrc, where: "koniec aktu I" });
expected.set(77, { who: "rozpravac", src: ch.finale.ending.audioSrc, where: "záver kapitoly" });
expected.set(78, { who: "patrac", src: ch.finale.ending.journalQuoteAudioSrc, where: "citát posledná strana denníka" });

// #21, #22 a #28 majú od 8. 12. 2026 nový text a v ten istý deň boli nahraté znova
// (spracované verzie od Miloša). V hre je opäť všetkých 24 hlasov.
const PENDING = new Set();
const RECORDED = expected.size - PENDING.size;
const files = existsSync(ROOT + "public/audio") ? readdirSync(ROOT + "public/audio") : [];
const mp3 = files.filter(f => /^hlas-\d{3}-(rozpravac|patrac|strazca)\.mp3$/.test(f));
const others = files.filter(f => !mp3.includes(f));
check(`public/audio: ${RECORDED} zapojených hlasov, nič iné`, RECORDED === 24 && mp3.length === RECORDED && others.length === 0, others.join(", ").slice(0, 120));
// spracované nahrávky #21, #22, #28 a #63 (veľkosť od Miloša; #63 so štítkom C2PA); staré nahrávky so starým textom nie sú v hre
const NEW = { "hlas-021-rozpravac.mp3": 191261, "hlas-022-patrac.mp3": 186559, "hlas-028-patrac.mp3": 197844, "hlas-063-rozpravac.mp3": 363515 };
check("#21, #22, #28, #63: spracované nahrávky (veľkosť sedí), nie staré ani nespracované", Object.entries(NEW).every(([f, size]) => existsSync(ROOT + "public/audio/" + f) && statSync(ROOT + "public/audio/" + f).size === size));
check("zip nie je v public (verejne stiahnuteľný)", !files.some(f => f.endsWith(".zip")) && !existsSync(ROOT + "public/audio/hlasy-vsetky.zip"));
check("trvanie.json presunuté do docs/hlasy/", existsSync(ROOT + "docs/hlasy/trvanie.json") && !existsSync(ROOT + "public/audio/trvanie.json"));
for (const [num, e] of expected) {
  const file = `hlas-${String(num).padStart(3, "0")}-${e.who}.mp3`;
  if (PENDING.has(num)) {
    const isOld = existsSync(ROOT + "public/audio/" + file) && [177468, 176841, 170258].includes(statSync(ROOT + "public/audio/" + file).size);
    check(`#${num} (${e.where}): čaká na nové nahratie – bez cesty v dátach, stará nahrávka nie je v hre`, !e.src && !isOld, String(e.src));
    continue;
  }
  check(`#${num} (${e.where}): /audio/${file}`, e.src === `/audio/${file}` && existsSync(ROOT + "public/audio/" + file) && statSync(ROOT + "public/audio/" + file).size > 10000, String(e.src));
}
const used = [...expected.values()].map(e => e.src).filter(Boolean);
check("každý súbor použitý práve raz", new Set(used).size === RECORDED && used.length === RECORDED);
check("#72 (video 3) a rub fotografie bez hlasu", !ch.finale.guardian.audioSrc && !("audioSrc" in ch.finale.photo));
const durations = existsSync(ROOT + "docs/hlasy/trvanie.json") ? JSON.parse(read("docs/hlasy/trvanie.json")) : {};
check(`dĺžky: ${RECORDED} záznamov, každý so súborom, spolu asi 6 min 27 s`, Object.keys(durations).length === RECORDED && Object.keys(durations).every(f => mp3.includes(f)) && Math.round(Object.values(durations).reduce((a, d) => a + d.sec, 0)) === 387);
check("dĺžky #21, #22, #28, #63: 15,91 s, 15,52 s, 16,46 s, 29,78 s", durations["hlas-021-rozpravac.mp3"]?.sec === 15.91 && durations["hlas-022-patrac.mp3"]?.sec === 15.52 && durations["hlas-028-patrac.mp3"]?.sec === 16.46 && durations["hlas-063-rozpravac.mp3"]?.sec === 29.78);
// dĺžka zo súboru (rámce MPEG, ako pri ostatných hlasoch) sedí s trvanie.json
const mp3Seconds = f => { const b = readFileSync(ROOT + "public/audio/" + f); let p = b.subarray(0, 3).toString("latin1") === "ID3" ? 10 + ((b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9]) : 0, n = 0; const BR = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]; while (p + 4 <= b.length) { if (b[p] !== 0xff || (b[p + 1] & 0xe0) !== 0xe0 || ((b[p + 1] >> 3) & 3) !== 3 || ((b[p + 1] >> 1) & 3) !== 1) { p++; continue; } const bi = b[p + 2] >> 4; if (!bi || bi === 15 || ((b[p + 2] >> 2) & 3) !== 0) { p++; continue; } n++; p += Math.floor(144 * BR[bi] * 1000 / 44100) + ((b[p + 2] >> 1) & 1); } const start = b.subarray(0, 3).toString("latin1") === "ID3" ? 10 + ((b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9]) : 0; const info = /Info|Xing/.test(b.subarray(start, start + 200).toString("latin1")) ? 1 : 0; return (n - info) * 1152 / 44100; }; // prvý rámec „Info“ nie je zvuk
check("dĺžky #21, #22, #28, #63 sedia so súbormi (±0,02 s)", Object.keys(NEW).every(f => Math.abs(mp3Seconds(f) - durations[f].sec) <= 0.02), Object.keys(NEW).map(f => mp3Seconds(f).toFixed(2)).join(", "));

// Nový text #21, #22 a #28 v hre sa presne zhoduje so súpisom (text pri tlačidle hlasu).
const supis = read("docs/SUPIS-HLASOV.md").split(/\r?\n/);
const rowText = n => (supis.find(l => l.startsWith(`| ${n} |`)) ?? "").split(" | ")[3] ?? "";
const pendingTexts = { 21: ch.scenes[2].cinematicText, 22: ch.scenes[2].voiceLine, 28: ch.scenes[3].voiceLine, 63: ch.scenes[9].cinematicText };
for (const [n, text] of Object.entries(pendingTexts)) {
  const shown = text.replace(/\s+/g, " ").trim();
  const row = supis.find(l => l.startsWith(`| ${n} |`)) ?? "";
  check(`#${n}: text v hre = text v súpise (aj bez zlučovania medzier), v súpise „nahraté“, počet znakov a v dĺžkach`, rowText(n) === shown && text === shown && row.includes("**áno – nahraté**") && !row.includes("čaká") && row.includes(`| ${shown.length} |`) && Object.values(durations).some(d => d.id === Number(n) && d.chars === shown.length), shown.slice(0, 60));
}
const pendingTextsSrc = { 21: ch.scenes[2].cinematicAudioSrc, 22: ch.scenes[2].voiceLineAudioSrc, 28: ch.scenes[3].voiceLineAudioSrc };
check("tlačidlo hlasu je pri správnom texte: #21 úvod scény 3, #22 Hlas pátrača scény 3, #28 Hlas pátrača scény 4", pendingTextsSrc[21] === "/audio/hlas-021-rozpravac.mp3" && pendingTextsSrc[22] === "/audio/hlas-022-patrac.mp3" && pendingTextsSrc[28] === "/audio/hlas-028-patrac.mp3");
check("súpis: žiadny riadok „čaká na nové nahratie“, 24 hlasov v hre", !supis.some(l => l.includes("čaká na nové nahratie")) && supis.some(l => l.includes("V hre je **24 nahratých hlasov** (6 min 27 s)")));
// #63 (8. 12. 2026): iba „latinský odkaz“ → „pátračova rada“, zvyšok znak po znaku rovnaký
check("#63: presné nové znenie, tlačidlo hlasu pri úvode scény 10", ch.scenes[9].cinematicText === `Zostávaš pri Primaciálnom paláci, no pozornosť sa už neupiera na ďalšiu budovu. Všetky indície, ktoré si počas cesty získal, sa pred tebou spájajú do jedného obrazu. Číslo domu, pátračova rada, meno kráľa, ${V.answersOf(4)[2]}, rana v múre, strážca nad vodou, láskavosť, spravodlivosť aj ${V.answersOf(8)[3]}. Jednotlivo sú úlomkami minulosti. Spolu vytvárajú význam Zlatého prešporského kľúča.` && ch.scenes[9].cinematicAudioSrc === "/audio/hlas-063-rozpravac.mp3" && !/latinsk/i.test(JSON.stringify(ch.scenes[9])));
check("#22: starý text („Nájdi miesto, odkiaľ tieto slová pochádzajú“) už v hre nie je", !ch.scenes[2].voiceLine.includes("odkiaľ tieto slová"));
check("#28: „Druhý si vypočítal na priečelí lekárne“", ch.scenes[3].voiceLine.includes("Druhý si vypočítal na priečelí lekárne."));
check("staré nahrávky odložené v mysterium-zdroje\\hlasy-stare", ["hlas-021-rozpravac.mp3", "hlas-022-patrac.mp3", "hlas-028-patrac.mp3"].every(f => existsSync("C:/Users/milos/Documents/Projekty/mysterium-zdroje/hlasy-stare/" + f)));

// cesty iba v dátach, nie v obrazovkách
const screens = ["PuzzleScreen", "FinishScreen", "ActTransitionScreen"].map(n => read(`components/screens/${n}.tsx`)).join("") + read("components/ui/JournalReveal.tsx");
check("obrazovky neobsahujú cesty k hlasom", !screens.includes("/audio/"));

// licencie
const media = read("docs/MEDIA-LICENCIE.md");
check("licencie: hlasy rozprávača, pátrača a Strážcu", media.includes("Peter - Alien Friendly and Soft") && media.includes("„Tibor“") && media.includes("public/audio/") && media.includes("NEOVERENÉ"));

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
