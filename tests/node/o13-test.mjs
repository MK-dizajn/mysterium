// Krok T5b: meranie snímok a pamäte (3D aj 2D), ladiaci text, vypnuté animácie, kontrola pred vydaním.
import { readFileSync, existsSync } from "node:fs";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "";
let M = {};
try { M = await import("./components/finale/chest3d/frameMeter.ts"); } catch (e) { console.log("chýba frameMeter: " + e.message); }

// meranie snímok: okno 1 s
const m = M.createFrameMeter?.(0);
check("frameMeter: počíta snímky a snímky za sekundu za posledné 1 s", !!m && (() => { for (let t = 16; t <= 1000; t += 16) M.tickFrameMeter(m, t); M.tickFrameMeter(m, 1010); return m.frames === 63 && m.fps >= 60 && m.fps <= 64; })(), JSON.stringify(m));
// po pauze (truhlica sa nekreslí) sa ráta až od prvej novej snímky: 21 snímok za 1 s = 21/s
check("frameMeter: pauza sa do snímok/s nezapočíta", !!m && (() => { for (let t = 6000; t <= 7000; t += 50) M.tickFrameMeter(m, t); M.tickFrameMeter(m, 7010); return m.fps >= 20 && m.fps <= 22; })(), JSON.stringify(m));
check("frameMeter: pamäť JS v MB (null, ak prehliadač nehlási)", typeof M.readJsHeapMB === "function" && M.readJsHeapMB() === null);
check("frameMeter: ladiaci riadok po slovensky", typeof M.formatMeterText === "function" && M.formatMeterText({ fps: 58, heapMB: 42.4 }) === "58 snímok/s · pamäť JS 42 MB" && M.formatMeterText({ fps: 0, heapMB: null }) === "snímky: zatiaľ bez pohybu");

// 3D
const stats = read("components/finale/chest3d/ChestStageExtras.tsx");
check("3D: počet snímok, snímky/s a pamäť JS v atribútoch (chestFrames, chestFps, chestHeapMb)", /dataset\.chestFrames/.test(stats) && /dataset\.chestFps/.test(stats) && /dataset\.chestHeapMb/.test(stats) && /tickFrameMeter/.test(stats));
check("3D: ladiaci text ukáže aj snímky a pamäť", /formatMeterText/.test(stats));

// 2D
const v2 = read("components/finale/chest2d/Chest2DView.tsx");
check("2D: počet snímok, snímky/s a pamäť v atribútoch (frames, fps, heapMb)", /dataset\.frames/.test(v2) && /dataset\.fps/.test(v2) && /dataset\.heapMb/.test(v2));
check("2D: ladiaci text pri ?ladenie=1", /isChestDebugOn/.test(v2) && /data-chest-debug/.test(v2) && /formatMeterText/.test(v2));

// kontrola pred vydaním
const k = read("docs/KONTROLA-PRED-VYDANIM.md");
check("KONTROLA: meranie truhlice na telefóne (plná, ľahká, 2D, ?ladenie=1)", /Meranie truhlice/.test(k) && /\?ladenie=1/.test(k) && /truhlica=plna/.test(k) && /truhlica=lahka/.test(k) && /bez3d/.test(k));

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
