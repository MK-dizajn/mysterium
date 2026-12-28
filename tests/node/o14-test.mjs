// Krok T5c: spoločný zoznam zvukov (docs/ZOZNAM-ZVUKOV.md), zapojenie puzzle-success a npc-message, tiché miesta.
import { readFileSync, existsSync, statSync, readdirSync } from "node:fs";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "";
const walk = d => readdirSync(ROOT + d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(`${d}/${e.name}`) : /\.(tsx?|mjs)$/.test(e.name) ? [`${d}/${e.name}`] : []);

const sm = read("lib/soundManager.ts");
const ids = [...sm.matchAll(/^\s*\|\s*"([a-z-]+)"/gm)].map(m => m[1]);
const configs = Object.fromEntries([...sm.matchAll(/^\s*"?([a-z-]+)"?: \{([^}]*)\}/gm)].map(m => [m[1], m[2]]));
// Od 23. 11. 2026 vyradené zvuky starej truhlice (artifact-unlock, chest-unlock): 21 zvukov; 8. 12. 2026 pribudol weight-clink: 22;
// 9. 12. 2026 candle-flame a paper-flip (tajný atrament, test O20): 24.
// 22. 12. 2026 stage-zone-lit a stage-all-lit (kapitola II, Svetlá na javisku, pripravené miesta): 26.
// 23. 12. 2026 pipe-rotate, fountain-water-flow a fountain-coin-drop (kapitola II, Oživ fontánu, pripravené miesta): 29.
// 23. 12. 2026 fountain-coin-insert a fountain-stone-slide (kapitola II, obrad s mincou, pripravené miesta): 31.
// 24. 12. 2026 bridge-cable-tighten, bridge-deck-level, bridge-solved, cable-car-lever a cable-car-descend
// (kapitola II, Most SNP: Napni laná a lanovka, pripravené miesta): 36.
// 27. 12. 2026 star-link, star-wrong, star-map-done, seal-letter, seal-wax-pour, seal-press a seal-lift
// (kapitola II, Sad Janka Kráľa: Hviezdna mapa a pečatenie, pripravené miesta): 43.
// 28. 12. 2026 tracery-turn, tracery-aligned, tower-beam, tower-slit-open a tower-plate-slide
// (kapitola II, Gotická veža: Kružba a lúč s doskou IV, pripravené miesta): 48.
// 28. 12. 2026 nonogram-fill, nonogram-cross, nonogram-wrong, nonogram-solved, pixel-sign-glow a
// symbol-stamp (kapitola II, Starý most: Pixelový znak a znak na moste, pripravené miesta): 54.
check("soundManager: zoznam zvukov (54)", ids.length === 54, String(ids.length));
const REMOVED = ["artifact-unlock", "chest-unlock"];
check("vyradené zvuky starej truhlice nie sú v hre, v zozname, v licenciách ani v public/sounds", REMOVED.every(r => !ids.includes(r) && !existsSync(`${ROOT}public/sounds/${r}.mp3`) && !read("docs/MEDIA-LICENCIE.md").includes(`${r}.mp3`) && !read("docs/ZOZNAM-ZVUKOV.md").includes(`\`${r}.mp3\` |`)) && !/soundManager\.play\("(artifact|chest)-unlock"\)/.test(read("components/ui/chest/useChestUnlockSequence.ts")));
check("zoznam: počet 54 a poznámka o vyradení", /Hra má 54 zvukov/.test(read("docs/ZOZNAM-ZVUKOV.md")) && /Vyradené/.test(read("docs/ZOZNAM-ZVUKOV.md")));
const code = ["components", "app", "lib", "engine"].flatMap(walk).map(p => [p, read(p)]);
const played = new Set(code.flatMap(([, t]) => [...t.matchAll(/soundManager\.(?:play|fadeIn|fadeOut)\("([a-z-]+)"/g)].map(m => m[1])));
check("hra púšťa iba zvuky zo zoznamu soundManager", [...played].every(id => ids.includes(id)), [...played].filter(id => !ids.includes(id)).join(", "));

// tiché miesta: chýbajúci alebo prázdny súbor => ready: false (nič sa nesťahuje ani nehrá)
const fileState = id => { const p = `${ROOT}public/sounds/${id}.mp3`; return !existsSync(p) ? "chýba" : statSync(p).size === 0 ? "prázdny" : "hotový"; };
const notReady = ids.filter(id => fileState(id) !== "hotový" && !/ready:\s*false/.test(configs[id] ?? ""));
check("každý zvuk bez súboru (chýba alebo 0 B) má ready: false (ticho, kým súbor nepríde)", notReady.length === 0, notReady.join(", "));
check("soundManager: aj plynulé zapnutie (fadeIn, zvuk mesta) rešpektuje ready a prepínač zvuku", /fadeIn\(soundId: SoundId[^{]*\{\s*if \([^)]*this\.muted[^)]*ready === false|fadeIn\(soundId: SoundId[^{]*\{\s*if \(\s*!this\.canPlay\(soundId\)/s.test(sm) || /fadeIn[\s\S]{0,200}canPlay\(soundId\)/.test(sm));
check("soundManager: canPlay (prepínač zvuku v lište a pripravený súbor)", /canPlay\(soundId: SoundId\)/.test(sm) && /canPlay[\s\S]{0,200}this\.muted[\s\S]{0,80}ready === false|canPlay[\s\S]{0,200}ready !== false[\s\S]{0,80}!this\.muted|canPlay[\s\S]{0,200}!this\.muted[\s\S]{0,80}ready !== false/.test(sm));

// zapojenie
const puzzle = read("components/screens/PuzzleScreen.tsx");
check("puzzle-success pri správnej odpovedi v úlohe", /setSuccessMessage\("Odpoveď potvrdená[\s\S]{0,200}soundManager\.play\("puzzle-success"\)|soundManager\.play\("puzzle-success"\)[\s\S]{0,200}setSuccessMessage\("Odpoveď potvrdená/.test(puzzle));
const npc = read("components/screens/NpcScreen.tsx");
check("npc-message pri novej replike v písanom rozhovore (bez nahratého hlasu)", /soundManager\.play\("npc-message"\)/.test(npc) && /activeNode\.id/.test(npc));
const video = read("components/ui/StoryVideo.tsx");
check("video Strážcu: krátky zvuk tesne pred videom s hlasom, nie súčasne (video čaká)", /cueSound/.test(video) && /canPlay\(cueSound\)/.test(video) && /CUE_LEAD_MS/.test(video) && /setTimeout\([\s\S]{0,120}play\(\)/.test(video));
check("video bez pripraveného zvuku (alebo s vypnutým zvukom) začne hneď ako doteraz", /canPlay\(cueSound\)\s*\)?\s*\?|if \(cueSound && soundManager\.canPlay\(cueSound\)\)/.test(video));
check("dáta: video Strážcu pri bráne má cueSound npc-message", /guardianVideo: \{[\s\S]{0,600}cueSound: "npc-message"/.test(read("data/chapter-one/michalska-brana.ts")));
check("button-click sa nikde nepúšťa (voliteľný, nezapojený)", !played.has("button-click"));

// zoznam zvukov
const z = read("docs/ZOZNAM-ZVUKOV.md");
check("docs/ZOZNAM-ZVUKOV.md existuje", z.length > 0);
const missing = ids.filter(id => !z.includes(`\`${id}.mp3\``));
check("zoznam: každý zvuk hry (súbor .mp3)", missing.length === 0, missing.join(", "));
const rows = z.split("\n").filter(l => /^\| `[a-z-]+\.mp3` \|/.test(l));
check("zoznam: pri každom zvuku kedy zaznie, ako má znieť, dĺžka, hlasitosť a stav", rows.length === ids.length && rows.every(l => l.split("|").length >= 8), `${rows.length} riadkov`);
const stateOk = ids.filter(id => { const row = rows.find(l => l.includes(`\`${id}.mp3\``)) ?? ""; const s = fileState(id); return s === "hotový" ? /hotový/.test(row) : s === "prázdny" ? /prázdny/.test(row) : /chýba/.test(row); });
check("zoznam: stav súboru sedí so skutočnosťou (chýba, prázdny, hotový)", stateOk.length === ids.length, ids.filter(id => !stateOk.includes(id)).join(", "));
check("zoznam: button-click voliteľný, nezapojený", /`button-click\.mp3`[^\n]*voliteľný, nezapojený/.test(z));
check("zoznam: spoločné pravidlá (mp3, bez ticha na začiatku, licencia, prepínač zvuku)", /mp3/.test(z) && /bez ticha na začiatku/.test(z) && /MEDIA-LICENCIE\.md/.test(z) && /prepínač zvuku/i.test(z));
check("zoznam: npc-message nie súčasne s nahratým hlasom", /`npc-message\.mp3`[^\n]*pred/.test(z));
check("NAVRH-MINIHIER: tabuľka zvukov nahradená odkazom na ZOZNAM-ZVUKOV.md", /ZOZNAM-ZVUKOV\.md/.test(read("docs/NAVRH-MINIHIER.md")) && !/\| `dial-click\.mp3` \|/.test(read("docs/NAVRH-MINIHIER.md")));
check("KONTROLA: zvuky podľa ZOZNAM-ZVUKOV.md", /ZOZNAM-ZVUKOV\.md/.test(read("docs/KONTROLA-PRED-VYDANIM.md")));

// 1. 12. 2026: 19 hotových zvukov (ElevenLabs Sound Effects); tiché ostávajú photo-piece-snap (chýba) a button-click (voliteľný).
// Prvá dávka (programovo vyrobená, 23. 11. 2026) bola zamietnutá.
const DONE = ["puzzle-success", "npc-message", "digit-found", "city-ambient", "dial-click", "minigame-wrong", "hint-open", "compartment-open", "digit-reveal", "tile-slide", "minigame-correct-step", "chest-dial-click", "chest-lock-open", "chest-lock-wrong", "chest-shine", "chest-hasp-release", "chest-key-insert", "chest-key-turn", "chest-lid-creak"];
check("19 hotových zvukov: súbor je platné mp3 (hlavička ID3)", DONE.length === 19 && DONE.every(id => fileState(id) === "hotový" && readFileSync(`${ROOT}public/sounds/${id}.mp3`).subarray(0, 3).toString("latin1") === "ID3"), DONE.filter(id => fileState(id) !== "hotový").join(", "));
// 7. 12. 2026: zvuk mesta vypnutý rozhodnutím Miloša (ready: false), ostatných 18 zapnutých.
const ON = DONE.filter(id => id !== "city-ambient");
check("18 hotových krátkych zvukov je zapnutých (bez ready: false)", ON.every(id => configs[id] && !/ready:\s*false/.test(configs[id])), ON.filter(id => /ready:\s*false/.test(configs[id] ?? "x")).join(", "));
check("zvuk mesta vypnutý (ready: false), súbor ostáva", /"city-ambient": \{[^}]*ready: false/.test(sm) && fileState("city-ambient") === "hotový" && /vypnutý/.test(z));
// nové miesta zvukov (7. 12. 2026)
const au = read("components/ui/ArtifactUnlock.tsx"), at = read("components/screens/ActTransitionScreen.tsx"), ps = read("components/screens/PuzzleScreen.tsx"), uc = read("components/screens/UnlockCodeScreen.tsx"), fp = read("components/screens/FinalePlaceScreen.tsx"), vb = read("components/ui/VoiceButton.tsx");
check("artefakt: digit-reveal keď sa rozbehne svetlo (450 ms), pri vypnutých animáciách hneď", /soundManager\.play\("digit-reveal"\)/.test(au) && /reducedMotion \? 0 : START_MS/.test(au) && /const START_MS = 450/.test(au));
check("koniec aktu: chest-shine pri odmene, hlas o 0,8 s neskôr", /soundManager\.play\("chest-shine"\)/.test(at) && /REWARD_VOICE_DELAY_MS = 800/.test(at) && /autoPlayDelayMs=\{hasRewardSound \? REWARD_VOICE_DELAY_MS : 0\}/.test(at) && /autoPlayDelayMs > 0/.test(vb));
check("odomknutie kódom: puzzle-success", /soundManager\.play\("puzzle-success"\)/.test(uc));
check("ďalšie miesto vo finále: puzzle-success pri správnej odpovedi", /if \(isCorrect\) \{[\s\S]{0,120}soundManager\.play\("puzzle-success"\)/.test(fp));
check("úloha: hint-open pri nápovede, minigame-wrong pri zlej odpovedi", /soundManager\.play\("hint-open"\);\s*onRevealHint\(\)/.test(ps) && /soundManager\.play\("minigame-wrong"\)/.test(ps));
check("záver, zápis č. 1 a video Strážcu bez nového zvuku", !/soundManager/.test(read("components/screens/FinishScreen.tsx")) && !/soundManager/.test(read("components/ui/JournalReveal.tsx")));
// 8. 12. 2026: photo-piece-snap dodaný a zapnutý; tichý ostáva iba button-click (voliteľný).
check("photo-piece-snap: platné mp3, zapnutý, zapojený pri skladaní fotografie", fileState("photo-piece-snap") === "hotový" && readFileSync(`${ROOT}public/sounds/photo-piece-snap.mp3`).subarray(0, 3).toString("latin1") === "ID3" && !/ready:\s*false/.test(configs["photo-piece-snap"]) && /soundManager\.play\("photo-piece-snap"\)/.test(read("components/screens/FinalePhotoScreen.tsx")));
// 8. 12. 2026: weight-clink (vlastný zvuk Miloša) zapnutý v lekárnických váhach scény 3.
check("weight-clink: platné mp3, zapnutý, zapojený v lekárnických váhach", fileState("weight-clink") === "hotový" && /^(ID3|\xff[\xe0-\xff])/.test(readFileSync(`${ROOT}public/sounds/weight-clink.mp3`).subarray(0, 3).toString("latin1")) && configs["weight-clink"] && !/ready:\s*false/.test(configs["weight-clink"]) && /soundManager\.play\("weight-clink"\)/.test(read("components/minigames/ScalesGame.tsx")));
check("zoznam a MEDIA-LICENCIE: weight-clink hotový (0,33 s), 8. 12. 2026, NEOVERENÉ", /`weight-clink\.mp3`[^\n]*hotový \(0,33 s\)/.test(z) && (() => { const row = read("docs/MEDIA-LICENCIE.md").split("\n").find(l => l.includes("public/sounds/weight-clink.mp3")) ?? ""; return /8\. 12\. 2026/.test(row) && /NEOVERENÉ/.test(row); })());
check("button-click (voliteľný, bez súboru) ostáva tichý", fileState("button-click") === "chýba" && /ready:\s*false/.test(configs["button-click"]));
check("v public/sounds nie je podpriečinok ani nič navyše", readdirSync(`${ROOT}public/sounds`).every(f => /^[a-z-]+\.mp3$/.test(f) && ids.includes(f.replace(".mp3", ""))), readdirSync(`${ROOT}public/sounds`).join(", "));
check("krátke zvuky nezaznejú počas nahratého hlasu ani počas videa s hlasom", /play\(soundId: SoundId\)[\s\S]{0,400}isVoicePlaying\(\)[\s\S]{0,120}quietReasons\.has\("video"\)/.test(sm) && /dataset\.voicePlaying/.test(sm));
// zvuk mesta: slučka tichšie na pozadí, pri hlase a videu stíchne
check("zvuk mesta: slučka, hlasitosť 0,2", /"city-ambient": \{[^}]*volume: 0\.2[^}]*loop: true/.test(sm));
check("zvuk mesta: startAmbient / stopAmbient a stíšenie setQuiet (hlas, video)", /startAmbient\(\)/.test(sm) && /stopAmbient\(\)/.test(sm) && /setQuiet\(reason: QuietReason, active: boolean\)/.test(sm) && /quietReasons\.size === 0/.test(sm));
check("prehrávač hlasov hlási začiatok a koniec hlasu (setQuiet voice)", /soundManager\.setQuiet\("voice", Boolean\(this\.state\.src\)\)/.test(read("lib/voicePlayer.ts")));
const sv = read("components/ui/StoryVideo.tsx");
check("video: stíši zvuk mesta a krátke zvuky, po skončení vráti; zvuk pred videom ešte pred stíšením", /soundManager\.setQuiet\("video", true\)/.test(sv) && /soundManager\.setQuiet\("video", false\)/.test(sv) && sv.indexOf("soundManager.play(cueSound)") < sv.indexOf('soundManager.setQuiet("video", true)'));
check("CityAmbient iba hovorí, či má zvuk mesta hrať", /soundManager\.startAmbient\(\)/.test(read("components/audio/CityAmbient.tsx")) && /soundManager\.stopAmbient\(\)/.test(read("components/audio/CityAmbient.tsx")) && !/fadeIn\(/.test(read("components/audio/CityAmbient.tsx")));
const lic = read("docs/MEDIA-LICENCIE.md");
check("MEDIA-LICENCIE: 19 zvukov – ElevenLabs Sound Effects, 1. 12. 2026, komerčné podmienky NEOVERENÉ", DONE.every(id => { const row = lic.split("\n").find(l => l.includes(`public/sounds/${id}.mp3`)) ?? ""; return /ElevenLabs Sound Effects/.test(row) && /1\. 12\. 2026/.test(row) && /NEOVERENÉ/.test(row); }) && !/vlastná syntéza/.test(lic));
check("zoznam: dávka 1 zamietnutá, súbory priamo do public/sounds, photo-piece-snap hotový, chýba iba button-click", /zamietnutá/.test(z) && /nie do podpriečinka/.test(z) && /`photo-piece-snap\.mp3`[^\n]*hotový/.test(z) && /Chýba iba\*\* `button-click`/.test(z));
check("MEDIA-LICENCIE: photo-piece-snap 8. 12. 2026, podmienky NEOVERENÉ (súbor už nechýba)", (() => { const row = lic.split("\n").find(l => l.includes("public/sounds/photo-piece-snap.mp3")) ?? ""; return /8\. 12\. 2026/.test(row) && /NEOVERENÉ/.test(row) && !/súbor chýba/.test(row); })());

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
