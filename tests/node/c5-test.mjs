// Test kroku C5: štítok ukážkovej verzie, KONCEPT-ZAZITKU (D, E), súpis dočasných údajov.
import { readFileSync, existsSync } from "node:fs";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => existsSync(new URL(p, import.meta.url)) ? readFileSync(new URL(p, import.meta.url), "utf8") : "";
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const V = await import("./test-values.mjs");
const NOTICE = "Ukážková verzia 0.1 – niektoré obrázky, zvuky a údaje sú zatiaľ dočasné.";
const SOUND = "Najlepší zážitok dosiahneš so zapnutým zvukom.";

check("dáta: štítok ukážkovej verzie (nepovinné pole previewNotice)", game.previewNotice === NOTICE, String(game.previewNotice));
check("typ: previewNotice je nepovinné", /previewNotice\?:\s*string/.test(read("./types/game.ts")));
const landing = read("./components/screens/LandingScreen.tsx");
check("úvodná obrazovka: štítok namiesto vety o zvuku, bez štítku pôvodná veta", landing.includes("previewNotice") && landing.includes(SOUND) && /previewNotice\s*\?\?|previewNotice\s*\?/.test(landing));
check("úvodná obrazovka dostane štítok z dát", /previewNotice=\{mysteriumGame\.previewNotice\}/.test(read("./app/page.tsx")));

const zaz = read("./docs/KONCEPT-ZAZITKU.md");
const part = (from, to) => zaz.slice(zaz.indexOf(from), zaz.indexOf(to));
const d = part("## D.", "## E."), e = part("## E.", "## F.");
check("KONCEPT-ZAZITKU D: fotografia sa skladá (nie „neexistuje“)", !/Skladanie ani otáčanie fotografie neexistuje/.test(d) && /zlož/.test(d) && /otoč/.test(d));
check("KONCEPT-ZAZITKU E: karta „Ďalšie miesto“ existuje (nie „neexistuje“)", !/\*\*Dnes v hre:\*\* neexistuje/.test(e) && /Ďalšie miesto/.test(e) && /preklep/.test(e));

const kontrola = read("./docs/KONTROLA-PRED-VYDANIM.md");
check("kontrola: zmena ďalšieho miesta naraz na 4 miestach dát", /4 miestach|štyroch miestach/.test(kontrola) && kontrola.includes("acceptedAnswers") && kontrola.includes("backLines"));
check("kontrola: cesta k ďalšiemu miestu overiť pešo", /cest[auy]/i.test(kontrola) && kontrola.includes("directions"));
check("kontrola: video Strážcu (video 3) na skutočnom mobile", /Video 3 \(Strážca prináša truhlicu\)/.test(kontrola));
// Od kroku T5c odkazuje bod na spoločný zoznam docs/ZOZNAM-ZVUKOV.md (kontroluje O14).
// Od 1. 12. 2026: 19 zvukov hotových, chýba photo-piece-snap (kontroluje O14).
check("kontrola: zvuky (stav a čo vyskúšať na mobile)", kontrola.includes("ZOZNAM-ZVUKOV.md") && kontrola.includes("photo-piece-snap") && kontrola.includes("button-click"));
check("kontrola: štítok ukážkovej verzie odstrániť pred vydaním", kontrola.includes("previewNotice"));
check("kontrola: kódy zámkov z dokumentov pred zverejnením repozitára", /kód\w* zámkov/i.test(kontrola) && kontrola.includes("KARTY-USLOH"));
check("kontrola: verzia uloženia v3 tesne pred prvým testerom (začať odznova, zálohy ostanú, testy)", kontrola.includes("mysterium-progress-v3") && /tesne pred prvým testerom/i.test(kontrola) && /odznova/.test(kontrola) && /zálo/.test(kontrola));
check("verzia uloženia sa v tomto kroku nemení (v2)", read("./engine/constants.ts").includes('"mysterium-progress-v2"'));
const codes = V.anyCodeRegex();
check("v upravených dokumentoch nie sú kódy zámkov", !codes.test(zaz) && !codes.test(kontrola));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
