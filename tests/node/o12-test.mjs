// Krok T5a: nová 2D záloha truhlice – rozmery, spoločné časovanie s 3D a zapojenie do obrazovky truhlice.
import { readFileSync, existsSync } from "node:fs";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "";
const Z = await import("./components/finale/chest3d/chestZoom.ts");
let L = {};
try { L = await import("./components/finale/chest2d/chest2dLayout.ts"); } catch (e) { console.log("chýba chest2dLayout: " + e.message); }

// časovanie spoločné s 3D
check("otvorenie 4,5 s ako v 3D", L.OPENING_SEC === Z.OPENING_SEC && Z.OPENING_SEC === 4.5);
check("spony: po zámku (1,1 s) povolenie 0,8 s, spolu 1,9 s", L.HASP_DELAY_SEC === Z.LOCK_UNLOCK_SEC && Math.abs(L.HASP_TOTAL_SEC - 1.9) < 1e-9);
check("priebeh spôn: pred koncom zámku 0, na konci 1", L.getHasp2DFrame?.(1.0) === 0 && L.getHasp2DFrame?.(1.9) === 1 && L.getHasp2DFrame(1.5) > 0 && L.getHasp2DFrame(1.5) < 1);
check("zatrasenie: počas 0,45 s nenulové, potom 0", Math.abs(L.getShake2DOffset?.(0.05) ?? 0) > 0.5 && L.getShake2DOffset(0.45) === 0 && L.getShake2DOffset(0) === 0);

// rozmery kresby
const lk = L.LOCK_2D, hs = L.HASPS_2D, v = L.CHEST_2D_VIEW;
check("tri zámky na prednej stene (30 až 330), neprekrývajú sa navzájom ani so sponami", !!lk && lk.centers.length === 3 && lk.centers.every(c => c - lk.bodyWidth / 2 >= 30 && c + lk.bodyWidth / 2 <= 330) && lk.centers.every((c, i, a) => i === 0 || c - a[i - 1] > lk.bodyWidth + 10) && hs.xs[0] + hs.width / 2 < lk.centers[0] - lk.bodyWidth / 2 && hs.xs[1] - hs.width / 2 > lk.centers[2] + lk.bodyWidth / 2);
check("ťukacia plocha zámku aspoň 44 px aj pri šírke 280 px", !!L.LOCK_HIT_2D && L.LOCK_HIT_2D.width * 280 / v.width >= 44 && L.LOCK_HIT_2D.height * 280 / v.width >= 44);
check("ťukacie plochy sa neprekrývajú", lk.centers.every((c, i, a) => i === 0 || c - a[i - 1] >= L.LOCK_HIT_2D.width));

// kresba
const view = read("components/finale/chest2d/Chest2DView.tsx");
check("Chest2DView: znak hry na veku aj vpredu (M s kompasom)", /data-chest-emblem=\{tag\}/.test(view) && /tag="lid"/.test(view) && /tag="front"/.test(view) && /data-compass/.test(view));
check("Chest2DView: časová os otvárania a zámku z 3D (getOpeningFrame, getLockUnlockFrame)", /getOpeningFrame\(/.test(view) && /getLockUnlockFrame\(/.test(view));
check("Chest2DView: zvuk a vibrácia spôn", /chest-hasp-release/.test(view) && /vibrate\(HAPTIC\.lock\)/.test(view));
check("Chest2DView: vypnuté animácie – zámok, spony aj otvorenie bez časovej osi", /animateOpen=\{lock\.isOpen && !initiallyOpen\[index\] && !reducedMotion\}/.test(view) && /!reducedMotion/.test(view));
check("Chest2DView: kreslí sa iba počas animácie (requestAnimationFrame sa zastaví)", /cancelAnimationFrame/.test(view) && /seconds < durationSec/.test(view));
check("Chest2DView: štvrtý útržok a Zlatý kľúč", /PhotoPieceArt/.test(view) && /getGoldenKeySvg/.test(view));

// obrazovka truhlice
const screen = read("components/screens/FinaleChestScreen.tsx");
check("obrazovka: 2D záloha je nová Chest2DView", /<Chest2DView/.test(screen));
check("obrazovka: bez starej 2D truhlice (ChestLid, ChestBody, ChestStage…)", !/ChestLid|ChestBody|ChestStage|ChestMist|ChestParticles|ChestInnerLight|ChestLightEffects/.test(screen));
check("obrazovka: otvorenie s rovnakými zvukmi v 2D aj 3D (bez KEY_INSERT_MS a artifact-unlock)", !/KEY_INSERT_MS|LID_OPEN_MS|artifact-unlock/.test(screen) && /OPENING_SOUND_SEC\.keyInsert/.test(screen));
check("obrazovka: v 2D „Vložiť Zlatý kľúč“ až po povolení spôn", /haspsReleased/.test(screen));
check("obrazovka: riadky zámkov majú data-lock-row (posun po ťuknutí)", /data-lock-row=\{lockIndex\}/.test(screen) && /scrollIntoView/.test(screen));

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
