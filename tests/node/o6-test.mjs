// Test kroku T3 (úprava 4): znak hry na veku, rytiny na rohoch, duté telo so zamatom.
import { readFileSync, existsSync } from "node:fs";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "";
const mat = read("components/finale/chest3d/chestMaterials.ts");
const model = read("components/finale/chest3d/ChestModel3D.tsx");
const fragment = read("components/finale/chest3d/PhotoFragment3D.tsx");

// znak hry
check("textúra znaku 256: kruh s čiarkami, osemcípa ružica, písmeno M", /EMBLEM_TEXTURE_SIZE = 256/.test(mat) && /drawEmblem/.test(mat) && /compass/.test(mat) && /ticks/.test(mat) && /fillText\("M"/.test(mat));
check("veľký medailón na vrchu veka a malý vpredu (ChestEmblem3D)", (model.match(/<ChestEmblem3D/g) ?? []).length >= 2 && /data|LID_TOP_EMBLEM/.test(model) && /LID_FRONT_EMBLEM/.test(model));
check("znak má farbu aj reliéf z tej istej textúry", /map=\{looks\.emblem\}[\s\S]{0,120}bumpMap=\{looks\.emblem\}/.test(model));
check("starý medailón (MysteriumEmblem) vo finále už nie je", !/MysteriumEmblem/.test(model));
check("bez znaku mesta", !/bratislav|\berb\b|coat/i.test(model + mat));

// rytiny
check("rytina rohov 128: lem, lístok, hviezdička", /ENGRAVING_TEXTURE_SIZE = 128/.test(mat) && /drawEngraving/.test(mat) && /leaf/.test(mat) && /star/.test(mat));
check("rohy s rytinou (farba aj reliéf), stále jedno kreslenie", /CornerMaterial|cornerEngraving/.test(model) && /InstancedParts positions=\{BRASS_CORNERS\}/.test(model));
check("mosadzná lišta pod vekom s opakovaným ornamentom", /engravingStrip/.test(model + mat));

// zamat a duté telo
check("textúra zamatu 256: vlas, záhyby, prešívanie", /VELVET_TEXTURE_SIZE = 256/.test(mat) && /drawVelvet/.test(mat) && /pile/.test(mat) && /stitch/.test(mat));
check("duté telo: steny, dno, lišty po obvode (vnútro je otvorené)", /CHEST_WALLS/.test(model) && /INTERIOR/.test(model) && /RIM_PIECES/.test(model));
check("zamat na dne, stenách a vo veku, lôžko pre útržok", /data-velvet|VelvetInterior/.test(model) && /lidVelvet|LidVelvet/.test(model) && /FragmentBed|fragmentBed/.test(model));
check("útržok vystúpi zo zamatu (začína vnútri truhlice)", Number(fragment.match(/FRAGMENT_START_Y = ([\d.]+)/)?.[1]) <= 0.15);
check("útržok končí v rovnakej výške ako doteraz (1,75)", (() => { const s = Number(fragment.match(/FRAGMENT_START_Y = ([\d.]+)/)?.[1]); const r = Number(fragment.match(/FRAGMENT_RISE = ([\d.]+)/)?.[1]); return Math.abs(s + r - 1.75) < 0.001; })());
check("svetlo z vnútra nezakrýva zamat (dno svetla pri zamate)", /GLOW_FLOOR_Y = 0\.0\d/.test(model));

// správanie bez zmeny
check("zámky na rovnakých miestach", /\{ position: \[-1\.73, -0\.28, 0\], rotationY: -Math\.PI \/ 2 \}/.test(model) && /\{ position: \[0, 0\.02, 1\.1\], rotationY: 0 \}/.test(model) && /\{ position: \[1\.73, -0\.28, 0\], rotationY: Math\.PI \/ 2 \}/.test(model));
check("veko sa otvára rovnako (os aj uhol)", /const LID_OPEN_ANGLE = -1\.25;/.test(model) && /<group ref=\{lidRef\} position=\{\[0, 0\.54, -1\.04\]\}>/.test(model));
const zoom = read("components/finale/chest3d/chestZoom.ts");
check("časy otvárania truhlice bez zmeny (4,5 s)", /export const OPENING_SEC = 4\.5;/.test(zoom));

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
