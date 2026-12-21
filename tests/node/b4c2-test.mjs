// Test kroku B4c-2: zadávanie číslic v 3D s priblížením na zámok – dáta, výpočty a zapojenie.
import { readFileSync, existsSync } from "node:fs";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => existsSync(new URL(p, import.meta.url)) ? readFileSync(new URL(p, import.meta.url), "utf8") : "";
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const V = await import("./test-values.mjs");
const C = game.chapters[0].finale.chest;

// schválené texty
check("dáta: hláška po odomknutí", C.lockOpenedText === "Gratulujem, zámok sa otvoril. Pokračuj ďalším zámkom.", C.lockOpenedText);
check("dáta: hláška po poslednom zámku", C.lastLockOpenedText === "Gratulujem, posledný zámok sa otvoril. Teraz vlož Zlatý kľúč.", C.lastLockOpenedText);
check("dáta: „Späť“", C.backLabel === "Späť", C.backLabel);
check("dáta: pokyn ku koliesku", C.dialHint === "Ťukni hore alebo dole na koliesko, alebo ním potiahni prstom.", C.dialHint);
check("dáta: popis kolieska pre čítačku", C.dialWheelLabel === "Koliesko {index} z {count}", C.dialWheelLabel);
check("dáta: nadpis rozbaliteľného bloku", C.accessibleControlsTitle === "Ovládanie pre klávesnicu a čítačku", C.accessibleControlsTitle);
check("dáta: zlý kód bez zmeny", C.wrongCodeText === "Zámok sa ani nepohol. Niektorá číslica nesedí.");

let Z = null;
try { Z = await import("./components/finale/chest3d/chestZoom.ts"); } catch (e) { check("chestZoom.ts existuje", false, e.message.slice(0, 80)); }
if (Z) {
  const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
  check("koliesko: z 9 na 0 o krok dopredu, z 0 na 9 o krok späť", Z.getDialStep(9, 0) === 1 && Z.getDialStep(0, 9) === -1 && Z.getDialStep(3, 3) === 0);
  check("koliesko: najkratšia cesta (2 → 4 o +2, 4 → 1 o −3)", Z.getDialStep(2, 4) === 2 && Z.getDialStep(4, 1) === -3);
  check("číslica dokola 0 až 9", Z.normalizeDigit(10) === 0 && Z.normalizeDigit(-1) === 9 && Z.normalizeDigit(7) === 7);
  check("ťuknutie: horná polovica +1, dolná −1", Z.getTapStep(10, 100) === 1 && Z.getTapStep(90, 100) === -1);
  check("ťahanie: hore pridáva, dole uberá, malý posun nič", Z.getDragSteps(-2 * Z.DIAL_DRAG_STEP_PX) === 2 && Z.getDragSteps(Z.DIAL_DRAG_STEP_PX) === -1 && Z.getDragSteps(-Z.DIAL_DRAG_STEP_PX / 2) === 0);
  check("priblíženie pri vypnutých animáciách okamžite", Z.stepZoom(0, 1, 0.016, true) === 1 && Z.stepZoom(1, 0, 0.016, true) === 0);
  let p = 0, frames = 0; while (p < 1 && frames < 200) { p = Z.stepZoom(p, 1, 1 / 60, false); frames++; }
  check("priblíženie plynulé (viac snímok) a do 1 s hotové", frames > 20 && frames <= 60, `${frames} snímok`);
  check("plynulý priebeh: začiatok a koniec pomaly", Z.easeZoom(0) === 0 && Z.easeZoom(1) === 1 && Z.easeZoom(0.1) < 0.1 && Z.easeZoom(0.9) > 0.9);
  for (const [name, y, depth] of [["I/III (bok)", -0.28, 1.73], ["II (vpredu)", 0.02, 1.1]]) {
    const t = Z.getZoomTransform(y, depth);
    const frontZ = t.z + t.scale * (depth + Z.DIAL_FRONT_Z);
    const distance = Z.CAMERA_Z - frontZ;
    const visibleWidth = 2 * distance * Math.tan(Z.CAMERA_FOV_RAD / 2) * Z.VIEW_ASPECT;
    const visibleHeight = 2 * distance * Math.tan(Z.CAMERA_FOV_RAD / 2);
    const spacing = (t.scale * Z.DIAL_SPACING) / visibleWidth;
    const centerY = t.y + t.scale * (y + Z.DIAL_CENTER_Y);
    const fromTop = 0.5 - centerY / visibleHeight;
    const wheelHeightPart = (t.scale * 2 * Z.DIAL_RADIUS) / visibleHeight;
    check(`priblíženie ${name}: kolieska v tretinách šírky (dotykové stĺpce)`, near(spacing, 1 / 3, 0.01), spacing.toFixed(3));
    check(`priblíženie ${name}: kolieska nad tlačidlami (stred v hornej časti)`, near(fromTop, Z.DIAL_AREA_CENTER, 0.01) && wheelHeightPart < 0.8, `${fromTop.toFixed(3)} / ${wheelHeightPart.toFixed(2)}`);
    check(`priblíženie ${name}: zámok pred kamerou, nie za ňou`, distance > 0.3, distance.toFixed(2));
  }
  const ov = Z.OVERVIEW_TRANSFORM, zt = Z.getZoomTransform(-0.28, 1.73);
  check("prelínanie celkový pohľad ↔ priblíženie", JSON.stringify(Z.blendTransform(ov, zt, 0)) === JSON.stringify(ov) && near(Z.blendTransform(ov, zt, 1).scale, zt.scale) && near(Z.blendTransform(ov, zt, 1).tilt, 0));
  check("zatrasenie: krátke, na konci pokoj", Z.getShakeOffset(0) === 0 && Math.abs(Z.getShakeOffset(Z.SHAKE_SEC * 0.15)) > 0.005 && Z.getShakeOffset(Z.SHAKE_SEC + 0.01) === 0 && Z.SHAKE_SEC <= 0.6);
  check("plynulé dobiehanie (oblúk, koliesko) a okamžite pri vypnutých animáciách", Z.stepToward(0, 1, 0.016, true) === 1 && Z.stepToward(0, 1, 0.016, false) > 0 && Z.stepToward(0, 1, 0.016, false) < 1 && Z.stepToward(0.9999, 1, 0.016, false) === 1);
}

const screen = read("./components/screens/FinaleChestScreen.tsx");
check("obrazovka: rozbaliteľný blok <details> s nadpisom z dát", screen.includes("<details") && screen.includes("accessibleControlsTitle"));
check("obrazovka: hláška po poslednom zámku", screen.includes("lastLockOpenedText"));
check("obrazovka: 2D ovládanie ostáva (ChestDial, Odomknúť, zápisník, záloha)", screen.includes("ChestDial") && screen.includes("unlockLabel") && screen.includes("CodeNotebook") && screen.includes("Chest2DView"));
check("obrazovka: pokyn ku koliesku pri priblížení", screen.includes("dialHint") && screen.includes("rotateHint"));
const view = read("./components/finale/chest3d/Chest3DView.tsx");
check("3D: kolieska pre čítačku (spinbutton, aria-valuenow) a klávesy", view.includes('role="spinbutton"') && view.includes("aria-valuenow") && view.includes("ArrowUp") && view.includes("Escape"));
check("3D: tlačidlá „Späť“ a „Odomknúť zámok“ z dát", view.includes("backLabel") && view.includes("unlockLabel"));
check("3D: priblíženie cez chestZoom", view.includes("chestZoom") && view.includes("getZoomTransform"));
const dials = read("./components/finale/chest3d/LockDials3D.tsx");
check("3D kolieska (LockDials3D) bez sťahovania písma", dials.length > 0 && !/troika|<Text|fontUrl|\.woff/.test(dials));
// od B4c-3: odomknutý zámok v 3D kolieska neukazuje (iba zelený zámok s vysunutým oblúkom)
check("odomknutý zámok v 3D bez koliesok (od T2 iba počas 1,1 s otvárania)", (src => /const showDials = state !== "open" \|\| isAnimating;/.test(src) && /\{showDials && \(\s*<LockDials3D/.test(src))(read("./components/finale/chest3d/ChestModel3D.tsx")));
const code = [screen, view, dials, read("./components/finale/chest3d/ChestModel3D.tsx"), read("./components/finale/chest3d/chestZoom.ts")].join("\n");
check("kódy zámkov (z dát) nie sú v komponentoch", !V.anyCodeRegex().test(code));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
