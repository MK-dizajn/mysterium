// Test kroku T4 (úprava 4): otvorenie truhlice – časy, teplé svetlo, lúč, prach, odlesky, spony, zvuky.
import { readFileSync, existsSync } from "node:fs";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "";
const Z = await import("./components/finale/chest3d/chestZoom.ts");
const F = Z.getOpeningFrame;
const model = read("components/finale/chest3d/ChestModel3D.tsx");
const view = read("components/finale/chest3d/Chest3DView.tsx");
const screen = read("components/screens/FinaleChestScreen.tsx");

// časy
check("celé otvorenie 4,5 s", Z.OPENING_SEC === 4.5);
const f = t => F(t);
check("0–0,6 s: priblíženie, kľúč ešte nie", f(0.3).zoomIn > 0 && !f(0.3).keyVisible);
check("0,6–1,2 s: kľúč sa zasúva, odlesk po kľúči", f(0.9).keyVisible && f(0.9).keyDepth > 0 && f(0.9).keyDepth < 1 && f(1.1).keyGlint > 0 && f(0.5).keyGlint === 0);
check("1,2–1,8 s: kľúč sa otočí", f(1.5).keyTurn > 0 && f(1.5).keyTurn < 1 && f(1.8).keyTurn === 1);
check("1,8–2,1 s: veko sa pootvorí, prúžok svetla zo škáry", f(1.95).crack > 0 && f(1.95).lid > 0 && f(1.95).lid < 0.12 && f(1.7).crack === 0);
check("2,1–3,1 s: veko sa otvorí, svetlo, lúč a prach", f(2.6).lid > 0.12 && f(2.6).lid < 1 && f(2.6).light > 0 && f(2.6).beam > 0 && f(2.6).dust > 0 && f(3.1).lid === 1);
check("3,1–4,1 s: útržok vystúpi", f(2.9).fragment === 0 && f(3.6).fragment > 0 && f(3.6).fragment < 1 && f(4.1).fragment === 1);
check("3,9–4,3 s: odlesk po útržku", f(3.8).fragmentGlint === 0 && f(4.1).fragmentGlint > 0.5 && f(4.35).fragmentGlint === 0);
check("4,1–4,5 s: prach dosadne a zmizne", f(4.2).dust > 0 && F(Z.OPENING_SEC).dust === 0);
check("konečný stav: otvorené, svetlo a lúč, bez prachu a odleskov (pokoj)", JSON.stringify(F(Z.OPENING_SEC)) === JSON.stringify(Z.OPEN_FRAME) && Z.OPEN_FRAME.lid === 1 && Z.OPEN_FRAME.light === 1 && Z.OPEN_FRAME.beam === 1 && Z.OPEN_FRAME.dust === 0 && Z.OPEN_FRAME.keyGlint === 0 && Z.OPEN_FRAME.fragmentGlint === 0);
let mono = true; for (let t = 0.01; t <= Z.OPENING_SEC; t += 0.01) { const a = F(t - 0.01), b = F(t); if (b.lid < a.lid || b.fragment < a.fragment || b.keyTurn < a.keyTurn || b.light < a.light) mono = false; }
check("veko, svetlo, kľúč a útržok sa hýbu iba jedným smerom", mono);
check("zvuky v časoch otvárania", JSON.stringify(Z.OPENING_SOUND_SEC) === JSON.stringify({ keyInsert: 0.6, keyTurn: 1.8, lidCreak: 2.1, shine: 3.9 }));

// spony
check("povolenie spôn: 0,8 s, plynulo hore", Z.HASP_RELEASE_SEC === 0.8 && typeof Z.getHaspFrame === "function" && Z.getHaspFrame(0) === 0 && Z.getHaspFrame(0.8) === 1 && Z.getHaspFrame(0.4) > 0 && Z.getHaspFrame(0.4) < 1);
check("spony na veku a očká na tele", /HASPS/.test(model) && /HaspStaples|HASP_STAPLES/.test(model));
check("„Vložiť Zlatý kľúč“ až po povolení spôn", /hasps === "released"|haspsReleased/.test(view));
check("pri vypnutých animáciách a po F5 sú spony hneď povolené", /reducedMotion[\s\S]{0,200}released/.test(view) && /areAllLocksOpen \? "released"/.test(view));

// svetlo
const hex = model.match(/GLOW_LIGHT_COLOR = "#([0-9a-f]{6})"/i)?.[1];
const [r, g, b] = hex ? [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16)) : [0, 0, 0];
check("svetlo z vnútra je teplé zlaté (jantár), nie ružové ani zelené", hex && r > g && g > b && r - b > 100 && g / r > 0.55 && g / r < 0.85, hex);
check("svetlo slabšie (najviac 3,5)", Number(model.match(/GLOW_LIGHT_INTENSITY = ([\d.]+)/)?.[1]) <= 3.5);
check("lúč: kužeľ, ktorý sa stráca (prechod kreslený kódom)", /createBeamTexture|beamTexture/.test(model + read("components/finale/chest3d/chestMaterials.ts")));
check("prach: najviac 40 zrniek, jedno kreslenie (points), iba v plnej verzii a bez vypnutých animácií", /DUST_COUNT = (\d+)/.test(model) && Number(model.match(/DUST_COUNT = (\d+)/)[1]) <= 40 && /<points/.test(model) && /quality === "full" && !reducedMotion/.test(model));
check("odlesky na kľúči a útržku", /keyGlint/.test(read("components/finale/chest3d/ChestKey3D.tsx")) && /fragmentGlint/.test(read("components/finale/chest3d/PhotoFragment3D.tsx")));

// zvuky a vibrácie
const sm = read("lib/soundManager.ts");
// Od 1. 12. 2026 sú zvuky hotové a zapnuté (ElevenLabs, kontroluje O14).
check("zvuky otvárania zapnuté", ["chest-key-insert", "chest-key-turn", "chest-lid-creak", "chest-hasp-release"].every(id => new RegExp(`"${id}": \\{`).test(sm) && !new RegExp(`"${id}": \\{[^}]*ready: false`).test(sm)));
check("otvorenie: zvuky a vibrácie podľa časov (kľúč, veko, odlesk)", /OPENING_SOUND_SEC/.test(screen) && /chest-key-turn/.test(screen) && /chest-lid-creak/.test(screen) && /chest-shine/.test(screen) && /HAPTIC\.open/.test(screen));
check("spony: zvuk a vibrácia", /chest-hasp-release/.test(view) && /vibrate/.test(view));

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
