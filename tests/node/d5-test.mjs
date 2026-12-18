// Test kroku D5: zvyšné nálezy z auditu D1 (dáta z kópie, zdrojáky priamo z projektu).
import { readFileSync, existsSync } from "node:fs";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "";
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const chapter = game.chapters[0];
const F = chapter.finale;

// 1) animácia otvárania stránky bez presahu
const css = read("app/globals.css");
const kf = (css.match(/@keyframes codex-page-open\s*\{([\s\S]*?)\n\}/) ?? [])[1] ?? "";
check("1: animácia otvárania stránky sa nezväčší nad 100 % a nenakloní dozadu", kf && !/scale\(1\.0[1-9]/.test(kf) && !/rotateX\(-/.test(kf), kf.replace(/\s+/g, " ").slice(0, 120));
check("1: na konci animácie žiadny 3D posun (transform: none)", /100%\s*\{[^}]*transform:\s*none/.test(kf));
check("1: poistka proti posúvaniu do strany (overflow-x: clip)", /\.codex-page-perspective\s*\{[^}]*overflow-x:\s*clip/.test(css));

// 2) rozhovor a nápisy
const btn = read("components/ui/ActionButton.tsx"), npc = read("components/screens/NpcScreen.tsx");
check("2: tlačidlo má voľbu písma (bežné písmená)", /normal-case/.test(btn) && /textCase|casing|letterCase/.test(btn));
check("2: otázky v rozhovore bežnými písmenami", /(textCase|casing|letterCase)="(sentence|normal)"/.test(npc));
check("2: menšie rozostupy písmen na tlačidlách (0,1 em)", btn.includes("tracking-[0.1em]") && !btn.includes("tracking-[0.18em]"));
// Od E2 je nápis v dátach (chapter.arrival.confirmLabel).
check("2: „Som pri bráne“", chapter.arrival?.confirmLabel === "Som pri bráne", chapter.arrival?.confirmLabel);
check("2: „Prijať útržok“ pri koncoch aktov a truhlici", chapter.acts.every(a => a.ending?.continueLabel === "Prijať útržok") && F.chest.continueLabel === "Prijať útržok", JSON.stringify(chapter.acts.map(a => a.ending?.continueLabel)));

// 3) texty podľa stavu
check("3: truhlica – pokyn po otvorení všetkých zámkov „Ťahaj a otáčaj truhlicu.“", F.chest.rotateHintAllOpen === "Ťahaj a otáčaj truhlicu.", F.chest.rotateHintAllOpen);
check("3: truhlica – úvod po otvorení zámkov", F.chest.introAllOpen === "Všetky tri zámky povolili. Zostáva posledný krok: Zlatý kľúč.", F.chest.introAllOpen);
check("3: truhlica – úvod po otvorení veka", F.chest.introOpened === "Truhlica je otvorená. Pátrač ti v nej nechal posledný útržok.", F.chest.introOpened);
const chestScreen = read("components/screens/FinaleChestScreen.tsx");
check("3: obrazovka truhlice používa nové texty", chestScreen.includes("introAllOpen") && chestScreen.includes("introOpened") && chestScreen.includes("rotateHintAllOpen"));
const guard = read("components/screens/FinaleGuardianScreen.tsx");
// od videa 3 rieši video Strážcu app/page.tsx (StoryVideo so skipLabel); obrazovka Strážcu je textová náhrada bez videa
check("3: Strážca – „Preskočiť“ iba pri videu", (p => /if \(guardian\.videoSrc && !isFinaleVideoUnavailable\)/.test(p) && /skipLabel=\{guardian\.skipLabel\}/.test(p))(read("app/page.tsx")) && !/videoSrc/.test(guard));
check("3: Ďalšia stopa, scéna 1", chapter.scenes[0].nextReflection === "Meno najbližšieho mesta odkrylo prvú vetu denníka.", chapter.scenes[0].nextReflection);
const n10 = chapter.scenes[9].nextReflection;
check("3: Ďalšia stopa, scéna 10", n10.endsWith("„Kľúč otvára viac, než si myslíš.“ Kľúč máš. Zostáva otvoriť to, čo pátrač zamkol.") && !n10.includes("Prvý prípad sa skončil"), n10.slice(-90));

// 4) väčšia truhlica
const zoom = read("components/finale/chest3d/chestZoom.ts");
const scaleOf = name => Number((zoom.match(new RegExp(`${name}[^=]*=\\s*\\{[\\s\\S]*?scale:\\s*([0-9.]+)`)) ?? [])[1]);
// Hranice podľa merania v prehliadači (rámček 4 : 3 je nízky, útržok nad otvorenou truhlicou potrebuje miesto).
check("4: celkový pohľad na truhlicu väčší (aspoň 0,62, predtým 0,55)", scaleOf("OVERVIEW_TRANSFORM") >= 0.62, String(scaleOf("OVERVIEW_TRANSFORM")));
check("4: otvorená truhlica nie menšia (aspoň 0,48, predtým 0,46)", scaleOf("OPEN_TRANSFORM") >= 0.48, String(scaleOf("OPEN_TRANSFORM")));
check("4: pri nakláňaní sa truhlica mierne oddiali (nič sa neodreže)", /export function getTiltFitScale/.test(zoom) && read("components/finale/chest3d/Chest3DView.tsx").includes("getTiltFitScale(tilt)"));
check("4: rámček ostáva 4 : 3", zoom.includes("VIEW_ASPECT = 4 / 3"));

// 5) vypnuté tlačidlo bez priesvitnosti
check("5: vypnuté tlačidlo bez priesvitnosti, vlastné farby", !/disabled:opacity/.test(btn) && /disabled:bg-/.test(btn) && /disabled:text-/.test(btn) && /disabled:border-/.test(btn));

// 6) rozhovor a Artefakty
const tw = read("components/ui/Typewriter.tsx");
check("6: pokyn „Ťukni na text a zobrazí sa celý.“", tw.includes("Ťukni na text a zobrazí sa celý."));
check("6: čítačka dostane celý text (bez aria-label, ktorý by ho prekryl)", !tw.includes('aria-label="Zobraziť celý text"') && /sr-only/.test(tw));
check("6: pri vypnutých animáciách hneď celý text", /useReducedMotion|prefers-reduced-motion/.test(tw));
const arts = read("components/screens/ArtifactsScreen.tsx");
const artsLine = (arts.match(/<p className="([^"]*)">\s*Prečítať príbeh miesta/) ?? [])[1] ?? "";
check("6: „Prečítať príbeh miesta“ bežnými písmenami", artsLine && !/uppercase|tracking-widest/.test(artsLine), artsLine);
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
