// Test kroku B4c-3: kľúč a otvorenie veka v 3D – dáta, časová os, priblíženie na dierku, zapojenie.
import { readFileSync, existsSync } from "node:fs";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => existsSync(new URL(p, import.meta.url)) ? readFileSync(new URL(p, import.meta.url), "utf8") : "";
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const C = game.chapters[0].finale.chest;

check("dáta: „Kľúč zapadol. Pomaly ho otáčaš…“", C.keyTurningText === "Kľúč zapadol. Pomaly ho otáčaš…", C.keyTurningText);
check("dáta: „Štvrtý útržok sa vznáša nad truhlicou.“", C.openedHint === "Štvrtý útržok sa vznáša nad truhlicou.", C.openedHint);
check("dáta: tlačidlo, text otvorenia a karta bez zmeny", C.insertKeyLabel === "Vložiť Zlatý kľúč" && C.openedText === "Veko sa pomaly dvíha. Vnútri leží posledný útržok fotografie." && C.continueLabel === "Prijať útržok"); // tlačidlo skrátené v D5

let Z = null;
try { Z = await import("./components/finale/chest3d/chestZoom.ts"); } catch (e) { check("chestZoom.ts", false, e.message.slice(0, 80)); }
if (Z && Z.getOpeningFrame) {
  const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
  const F = t => Z.getOpeningFrame(t);
  check("začiatok: kľúč skrytý, veko zatvorené, útržok skrytý", !F(0).keyVisible && F(0).lid === 0 && F(0).fragment === 0 && F(0).light === 0);
  check("koniec: rovnaký ako konečný stav (OPEN_FRAME)", JSON.stringify(F(Z.OPENING_SEC)) === JSON.stringify(Z.OPEN_FRAME) && JSON.stringify(F(Z.OPENING_SEC + 5)) === JSON.stringify(Z.OPEN_FRAME));
  check("konečný stav: kľúč zasunutý a otočený, veko otvorené, svetlo, útržok", Z.OPEN_FRAME.keyVisible && Z.OPEN_FRAME.keyDepth === 0 && Z.OPEN_FRAME.keyTurn === 1 && Z.OPEN_FRAME.lid === 1 && Z.OPEN_FRAME.light === 1 && Z.OPEN_FRAME.fragment === 1);
  check("celé otvorenie najviac 5 s", Z.OPENING_SEC > 2 && Z.OPENING_SEC <= 5, String(Z.OPENING_SEC));
  // poradie: priblíženie → zasunutie → otočenie → veko → útržok
  const firstTime = pred => { for (let t = 0; t <= Z.OPENING_SEC; t += 0.01) if (pred(F(t))) return t; return 99; };
  const tKeyIn = firstTime(f => f.keyVisible && f.keyDepth === 0), tTurn = firstTime(f => f.keyTurn > 0), tTurned = firstTime(f => f.keyTurn === 1), tLid = firstTime(f => f.lid > 0), tFrag = firstTime(f => f.fragment > 0);
  check("poradie: najprv priblíženie (kľúč sa ukáže až po ňom)", firstTime(f => f.zoomIn === 1) <= firstTime(f => f.keyVisible) + 0.011);
  check("poradie: zasunutie → otočenie → veko → útržok", tKeyIn <= tTurn + 0.011 && tTurned <= tLid + 0.011 && tLid < tFrag, `${tKeyIn.toFixed(2)} ${tTurn.toFixed(2)} ${tLid.toFixed(2)} ${tFrag.toFixed(2)}`);
  let mono = true; for (let t = 0.01; t <= Z.OPENING_SEC; t += 0.01) { const a = F(t - 0.01), b = F(t); if (b.lid < a.lid || b.fragment < a.fragment || b.keyTurn < a.keyTurn || b.keyDepth > a.keyDepth) mono = false; }
  check("plynulo jedným smerom (veko, útržok, kľúč sa nevracajú)", mono);
  const json = t => JSON.stringify(t);
  const close = (a, b) => Object.keys(a).every(k => near(a[k], b[k], 1e-6));
  check("pohľad na začiatku = celá truhlica, na konci = otvorená truhlica", close(Z.getOpeningTransform(Z.CLOSED_FRAME), Z.OVERVIEW_TRANSFORM) && close(Z.getOpeningTransform(Z.OPEN_FRAME), Z.OPEN_TRANSFORM), json(Z.getOpeningTransform(Z.OPEN_FRAME)));
  const tIn = firstTime(f => f.zoomIn === 1);
  check("bez skoku: po priblížení je pohľad na kľúčovú dierku", close(Z.getOpeningTransform(F(tIn)), Z.getKeyholeTransform()) && close(Z.getOpeningTransform(F(tTurned)), Z.getKeyholeTransform()));
  // kam padne kľúčová dierka pri priblížení
  const t = Z.getKeyholeTransform(); const [px, py, pz] = Z.KEYHOLE_VIEW_POINT;
  const sx = pz * Math.sin(t.yaw) + px * Math.cos(t.yaw), sz0 = pz * Math.cos(t.yaw) - px * Math.sin(t.yaw);
  const ry = py * Math.cos(t.tilt) - sz0 * Math.sin(t.tilt), rz = py * Math.sin(t.tilt) + sz0 * Math.cos(t.tilt);
  const wx = t.x + t.scale * sx, wy = t.y + t.scale * ry, wz = t.z + t.scale * rz;
  check("priblíženie: kľúčová dierka v strede obrázka, pred kamerou", near(wx, 0, 1e-6) && near(wy, 0, 1e-6) && Z.CAMERA_Z - wz > 0.8, `${wx.toFixed(3)} ${wy.toFixed(3)} ${(Z.CAMERA_Z - wz).toFixed(2)}`);
  check("priblíženie: dierka zboku, aby bolo vidieť kľúč", Math.abs(t.yaw) > 0.2 && t.tilt > 0.1);
}

const P = await import("./components/finale/photoPieces.ts").catch(() => null);
check("spoločný tvar útržkov (photoPieces.ts): 4 útržky", P && P.PHOTO_PIECE_POINTS?.length === 4);
const viewer = read("./components/finale/FinalePhotoViewer.tsx");
check("obrazovka fotografie používa spoločný tvar", viewer.includes("photoPieces") && !viewer.includes("const VERTICAL_TOP"));
const key = read("./components/finale/chest3d/ChestKey3D.tsx");
const teeth = key.match(/const TEETH[^=]*=\s*\[([\s\S]*?)\];/)?.[1] ?? "";
check("3D kľúč: hlava, driek, tri zuby, bez sťahovania", key.length > 0 && (teeth.match(/\[/g) ?? []).length === 3 && key.includes("BOW_LOBES") && !/useGLTF|useLoader|\.glb|\.gltf|https?:/.test(key));
const frag = read("./components/finale/chest3d/PhotoFragment3D.tsx");
check("3D útržok: obrázok z dát, nič zvonku", frag.length > 0 && frag.includes("imageSrc") && !/https?:/.test(frag));
const model = read("./components/finale/chest3d/ChestModel3D.tsx");
check("odomknutý zámok v 3D bez koliesok (od T2 iba počas 1,1 s otvárania)", /const showDials = state !== "open" \|\| isAnimating;/.test(model) && /\{showDials && \(\s*<LockDials3D/.test(model));
check("model: kľúč, veko so svetlom, útržok", model.includes("ChestKey3D") && model.includes("PhotoFragment3D") && !model.includes("function InsertedKey"));
const view = read("./components/finale/chest3d/Chest3DView.tsx");
check("3D: tlačidlo „Vložiť Zlatý kľúč“ nad scénou, priebeh a preskočenie ťuknutím", view.includes("insertKeyLabel") && view.includes("startOpening") && view.includes("finishOpening") && view.includes("onOpenSettled"));
const screen = read("./components/screens/FinaleChestScreen.tsx");
check("obrazovka: riadky pod scénou z dát", screen.includes("keyTurningText") && screen.includes("openedHint"));
check("obrazovka: tlačidlo kľúča aj v zbalenom bloku", (screen.match(/insertKeyLabel/g) ?? []).length >= 2);
// Od kroku T5a je 2D záloha nová Chest2DView (kontroluje O12).
check("obrazovka: 2D záloha ostáva (Chest2DView)", screen.includes("Chest2DView"));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
