// Test úpravy 2: nový vzhľad tajnej schránky (dáta, nastaviteľnosť, vlastný znak hry, kontrola pred vydaním).
import { readFileSync, existsSync } from "node:fs";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "";
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const V = await import("./test-values.mjs");
const ch = game.chapters[0];
const s9 = ch.scenes[8];
const item = s9.events.flatMap(e => e.actions).find(a => a.item?.minigame).item;
const comp = item.minigame.compartment;

check("scéna 9: text schránky bez zmeny", comp?.openText === "Pečať praskla. Vnútri leží tretí zub Zlatého kľúča.");
check("scéna 9: vzhľad v dátach – vosková pečať, zub kľúča, dub a mosadz", comp?.look?.seal === "wax" && comp.look.contents === "keyTooth" && comp.look.palette === "oakBrass", JSON.stringify(comp?.look));
check("scéna 9: textúry zatiaľ nie sú (kresba bez obrázkov)", !comp?.look?.textures);

const types = read("types/game.ts");
check("typ: nastaviteľná pečať, obsah, farby a voliteľné textúry (drevo, zamat)", /export type CompartmentLook/.test(types) && /seal\?:/.test(types) && /contents\?:/.test(types) && /palette\?:/.test(types) && /textures\?:\s*\{\s*wood\?: string;\s*lining\?: string;?\s*\}/.test(types));

const sc = read("components/minigames/SecretCompartment.tsx");
check("schránka: vlastný znak hry (M s kompasom), nie znak mesta", /data-seal-emblem=\{isTagged \? "game"/.test(sc) && /data-compass/.test(sc) && />\s*M\s*</.test(sc) && !/bratislav|\berb\b|coat/i.test(sc));
check("schránka: farby aj pre ďalšie kapitoly (železo a čierny vosk)", sc.includes("ironBlack") && sc.includes("oakBrass"));
check("schránka: miesto pre textúry (drevo, zamat) – použijú sa, ak sú v dátach", /textures\?\.wood/.test(sc) && /textures\?\.lining/.test(sc));
check("schránka: ťuknutie dokončí animáciu", /finish\(\)/.test(sc) && /onClick|onPointerDown/.test(sc));
check("schránka: bez animovaných filtrov (rozmazanie, šum)", !/feTurbulence|feGaussianBlur|filter:\s*blur/i.test(sc));
const css = read("app/globals.css");
check("pri vypnutých animáciách sa schránka nehýbe", /prefers-reduced-motion[\s\S]*casket/.test(css));

const k = read("docs/KONTROLA-PRED-VYDANIM.md");
check("kontrola pred vydaním: overiť podmienky znaku mesta Bratislavy", /znaku mesta Bratislavy/i.test(k));

// číslica a hlasy bez zmeny
check("číslica bez zmeny (odtlačok), poradie 9, akt III", (await V.digitsUnchanged()) && item.evidenceOrder === 9 && item.actId === "act-3");
check("nahraté hlasy #57 a #58 bez zmeny", s9.cinematicAudioSrc === "/audio/hlas-057-rozpravac.mp3" && s9.voiceLineAudioSrc === "/audio/hlas-058-patrac.mp3");

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
