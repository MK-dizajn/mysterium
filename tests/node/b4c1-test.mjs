// Test kroku B4c-1: 3D truhlica (scéna, otáčanie, tri zámky) – dáta, matematika natočenia a zapojenie.
import { readFileSync, existsSync } from "node:fs";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => existsSync(new URL(p, import.meta.url)) ? readFileSync(new URL(p, import.meta.url), "utf8") : "";
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const C = game.chapters[0].finale.chest;

check("dáta: „Ťahaj a otáčaj truhlicu. Ťukni na zámok.“", C.rotateHint === "Ťahaj a otáčaj truhlicu. Ťukni na zámok.", C.rotateHint);
check("dáta: stav „na rade“ pre čítačku", C.lockNextLabel === "na rade", C.lockNextLabel);

let F = null;
try { F = await import("./components/finale/chest3d/chestFacing.ts"); } catch (e) { check("chestFacing.ts existuje", false, e.message.slice(0, 80)); }
if (F) {
  const near = (a, b) => Math.abs(a - b) < 1e-9;
  check("rozloženie: I vľavo (natočenie +90°), II vpredu (0°), III vpravo (−90°)", near(F.LOCK_FACE_YAWS[0], Math.PI / 2) && near(F.LOCK_FACE_YAWS[1], 0) && near(F.LOCK_FACE_YAWS[2], -Math.PI / 2));
  const visible = yaw => [0, 1, 2].filter(i => F.isLockFacing(yaw, 0, i));
  check("pri natočení 0° je viditeľný iba zámok II", JSON.stringify(visible(0)) === "[1]", JSON.stringify(visible(0)));
  check("pri +90° iba zámok I, pri −90° iba zámok III", JSON.stringify(visible(Math.PI / 2)) === "[0]" && JSON.stringify(visible(-Math.PI / 2)) === "[2]");
  check("pri otočení o celý kruh sa zámky správajú rovnako", JSON.stringify(visible(2 * Math.PI)) === "[1]");
  check("najbližšie natočenie bez zbytočnej celej otáčky", near(F.getNearestYaw(2 * Math.PI + 0.1, 0), 2 * Math.PI) && near(F.getNearestYaw(0.2, Math.PI / 2), Math.PI / 2) && near(F.getNearestYaw(-3, Math.PI / 2), -3 * Math.PI / 2));
  const lock = (isOpen, isNext) => ({ isOpen, isNext });
  check("úvodné natočenie: k zámku na rade (II → 0°, III → −90°, I → +90°)", near(F.getFacingYawForLocks([lock(true, false), lock(false, true), lock(false, false)]), 0) && near(F.getFacingYawForLocks([lock(true, false), lock(true, false), lock(false, true)]), -Math.PI / 2) && near(F.getFacingYawForLocks([lock(false, true), lock(false, false), lock(false, false)]), Math.PI / 2));
  check("všetko odomknuté: natočenie dopredu ku kľúčovej dierke", near(F.getFacingYawForLocks([lock(true, false), lock(true, false), lock(true, false)]), 0));
}

const screen = read("./components/screens/FinaleChestScreen.tsx");
check("obrazovka truhlice: 3D sa načíta až na nej (dynamic import Chest3DView)", /dynamic\(\s*\(\)\s*=>\s*import\(["']\.\.\/finale\/chest3d\/Chest3DView["']\)/.test(screen));
// Od kroku T5a je 2D záloha nová Chest2DView (kontroluje O12).
check("obrazovka truhlice: záloha 2D pri ?bez3d a chybe WebGL (canUse3D, InspectErrorBoundary, Chest2DView)", screen.includes("canUse3D") && screen.includes("InspectErrorBoundary") && screen.includes("Chest2DView"));
check("obrazovka truhlice: 2D ovládanie ostáva (číselníky, Odomknúť zámok, zápisník)", screen.includes("ChestDial") && screen.includes("unlockLabel") && screen.includes("CodeNotebook"));
check("obrazovka truhlice: pri vypnutých animáciách ostáva 3D (bez prepnutia na 2D)", !/reducedMotion\s*\?\s*["']2d["']|reducedMotion\s*&&\s*setMode/.test(screen));
const view = read("./components/finale/chest3d/Chest3DView.tsx");
check("3D truhlica: spoločné plátno InspectStage (kreslí iba pri pohybe)", view.includes("InspectStage"));
check("3D truhlica: štítky „Zámok …“ ako tlačidlá s popisom a výberom", view.includes("aria-pressed") && view.includes("Zámok "));
check("3D truhlica: plynulé natočenie k zámku na rade (snapToYaw, vypnuté animácie okamžite)", view.includes("snapToYaw") && view.includes("reducedMotion"));
const model = read("./components/finale/chest3d/ChestModel3D.tsx");
check("model: vzhľad z pôvodného modelu (ChestParts)", model.includes("ChestParts"));
check("pôvodný model používa presunuté časti (ChestParts)", read("./components/ui/chest-3d/ChestModel.tsx").includes("ChestParts"));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
