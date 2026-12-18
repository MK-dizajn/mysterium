// Test kroku T1 (úprava 4): vzhľad tela truhlice, ľahká verzia, strop pamäte.
import { readFileSync, existsSync } from "node:fs";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "";

const Q = await import("./components/finale/chest3d/chestQuality.ts").catch(() => null);
check("ľahká verzia: modul chestQuality", Boolean(Q?.chooseChestQuality));
if (Q?.chooseChestQuality) {
  const c = Q.chooseChestQuality;
  check("strop: 16 MB textúr, 60 000 trojuholníkov, 150 kreslení", Q.CHEST_LIMITS?.textureMB === 16 && Q.CHEST_LIMITS.triangles === 60000 && Q.CHEST_LIMITS.drawCalls === 150);
  check("telefón so 4 GB pamäte: ľahká verzia", c({ deviceMemory: 4, cores: 8 }).quality === "light");
  check("telefón s 8 GB a 4 jadrami (Chrome): ľahká verzia", c({ deviceMemory: 8, cores: 4 }).quality === "light");
  check("telefón s 8 GB a 8 jadrami: plná verzia", c({ deviceMemory: 8, cores: 8 }).quality === "full");
  check("Safari (pamäť nehlási): rozhodne meranie snímok, začne plnou", c({ cores: 4 }).quality === "full" && c({ cores: 4 }).probe === true);
  check("plná verzia z výbavy sa ešte overí meraním", c({ deviceMemory: 8, cores: 8 }).probe === true);
  check("vynútenie pre skúšku: ?truhlica=lahka / ?truhlica=plna (bez merania)", c({ deviceMemory: 8, cores: 8, override: "lahka" }).quality === "light" && c({ deviceMemory: 2, cores: 2, override: "plna" }).quality === "full" && c({ deviceMemory: 2, override: "plna" }).probe === false);
  check("meranie: 30 snímok, pomalšie ako 30 snímok za sekundu → ľahká", Q.PROBE_FRAMES === 30 && Q.isProbeTooSlow?.(Array(30).fill(40)) === true && Q.isProbeTooSlow?.(Array(30).fill(16)) === false);
  check("ľahká verzia: ostrosť 1×, bez odleskov okolia a zadného svetla", JSON.stringify(Q.CHEST_QUALITY_SETTINGS?.light) === JSON.stringify({ dpr: 1, environment: false, rimLight: false }) && Q.CHEST_QUALITY_SETTINGS?.full?.environment === true);
}

const mat = read("components/finale/chest3d/chestMaterials.ts");
check("textúry kódom: drevo 512 a železo 256, bez sťahovania obrázkov", /WOOD_TEXTURE_SIZE = 512/.test(mat) && /IRON_TEXTURE_SIZE = 256/.test(mat) && !/TextureLoader|useTexture|\.(jpg|png|webp)/.test(mat));
check("drevo: dosky, letokruhy, suky, škrabance, ošúchané hrany, reliéf", ["planks", "grain", "knots", "scratches", "worn"].every(w => mat.includes(w)) && /bumpMap/.test(read("components/finale/chest3d/ChestModel3D.tsx")));
check("textúry sa pri odchode uvoľnia", /dispose\(\)/.test(mat));
const model = read("components/finale/chest3d/ChestModel3D.tsx");
check("zaoblené hrany (RoundedBox)", /RoundedBox/.test(model));
check("všetky nity ako jedno kreslenie (InstancedMesh)", /instancedMesh|InstancedMesh/.test(model));
check("mosadzné rohy na 8 rohoch", /BRASS_CORNERS/.test(model));
check("tieň pod truhlicou nakreslený raz", /ContactShadows[\s\S]*frames=\{1\}/.test(model + read("components/finale/chest3d/Chest3DView.tsx")));
// odlesky a meranie sú od rozdelenia v ChestStageExtras.tsx
const view = read("components/finale/chest3d/Chest3DView.tsx") + read("components/finale/chest3d/ChestStageExtras.tsx");
check("odlesky okolia iba v plnej verzii, vytvorené raz", /Environment[\s\S]*frames=\{1\}/.test(view) && /settings\.environment/.test(view));
check("meranie pre testy: data-chest-quality, kreslenia, trojuholníky, MB", ["data-chest-quality", "chestCalls", "chestTriangles", "chestTextureMb"].every(a => view.includes(a)));
check("malý text pre skúšku na mobile (?ladenie=1)", /ladenie/.test(view) && /plná verzia|ľahká verzia/.test(view));
check("v truhlici chýba mestský erb", !/bratislav|\berb\b/i.test(model + mat));

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
