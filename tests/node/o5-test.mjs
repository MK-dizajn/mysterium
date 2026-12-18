// Test kroku T2 (úprava 4): otvorenie zámku (1,1 s, zlatý odlesk, oblúk nabok), čitateľné číslice, nápoveda pri zámku po 2 a 4 pokusoch.
// Kódy zámkov sa nikde nevypisujú – test iba porovnáva so zápisníkom.
import { readFileSync, existsSync } from "node:fs";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "";
const E = await import("./engine/index.ts");
const Z = await import("./components/finale/chest3d/chestZoom.ts");
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const ch = game.chapters[0];
const C = ch.finale.chest;

// ===== nápoveda pri zámku
const items = ch.scenes.flatMap(s => (s.events ?? []).flatMap(e => e.actions)).filter(a => a.type === "addInventoryItem" && a.item.secretCode).map(a => a.item);
const state = { ...E.createNewGameState(), inventory: items, foundCodeItemIds: items.map(i => i.id) };
check("engine: getFinaleLockHint", typeof E.getFinaleLockHint === "function");
if (E.getFinaleLockHint) {
  const h = n => E.getFinaleLockHint(ch, state, "act-1", n);
  check("0 a 1 zlý pokus: bez nápovedy", h(0) === null && h(1) === null);
  const scenesExpected = items.filter(i => i.actId === "act-1").map(i => i.evidenceOrder).sort((a, b) => a - b);
  check("2 a 3 zlé pokusy: z ktorých scén sú číslice (zámok I: scény 1, 2, 3)", h(2)?.stage === "scenes" && JSON.stringify(h(2).scenes) === JSON.stringify(scenesExpected) && h(3)?.stage === "scenes" && JSON.stringify(scenesExpected) === "[1,2,3]");
  const notebook = E.getCodeNotebook(ch, state).find(l => l.actId === "act-1").slots.map(s => s.digit);
  check("4 a viac zlých pokusov: číslice priamo zo zápisníka", h(4)?.stage === "digits" && JSON.stringify(h(4).digits) === JSON.stringify(notebook) && JSON.stringify(h(7)?.digits) === JSON.stringify(notebook));
  const lockII = E.getFinaleLockHint(ch, state, "act-2", 2);
  check("zámok II: scény 4, 5, 6", JSON.stringify(lockII?.scenes) === "[4,5,6]");
  const missing = { ...state, foundCodeItemIds: [] };
  check("nenájdená číslica v zápisníku: namiesto nej „?“", E.getFinaleLockHint(ch, missing, "act-1", 4)?.digits?.every(d => d === "?"));
  check("formát scén: „1, 2 a 3“", E.formatSceneList?.([1, 2, 3]) === "1, 2 a 3" && E.formatSceneList?.([4]) === "4");
}
check("texty nápovedy v dátach", /\{lock\}/.test(C.lockHintScenesText ?? "") && /\{scenes\}/.test(C.lockHintScenesText ?? "") && /\{digits\}/.test(C.lockHintDigitsText ?? ""), JSON.stringify([C.lockHintScenesText, C.lockHintDigitsText]));
check("v dátach ani v kóde nie je čitateľný kód zámku (nápoveda berie číslice zo zápisníka)", !/\d\s*[·,]?\s*\d\s*[·,]?\s*\d/.test(C.lockHintDigitsText ?? ""));
check("kódy a skóre bez zmeny: odomknutie zámku stále iba správnou trojicou", /lock\.code\.every\(\(digit, index\) => digits\[index\] === digit\)/.test(read("engine/finale.ts")));

// ===== otvorenie zámku
check("časová os otvorenia zámku: 1,1 s", Z.LOCK_UNLOCK_SEC === 1.1 && typeof Z.getLockUnlockFrame === "function");
if (Z.getLockUnlockFrame) {
  const F = Z.getLockUnlockFrame;
  const end = F(1.1), start = F(0);
  check("začiatok: zatvorený (oblúk dole, bez natočenia a odlesku)", start.shackleLift === 0 && start.shackleSwing === 0 && start.tilt === 0 && start.glint === 0);
  check("koniec: oblúk hore a otočený nabok, zámok naklonený, odlesk zhasnutý, ryska svieti", end.shackleLift === 1 && end.shackleSwing === 1 && end.tilt === 1 && end.glint === 0 && end.indicator === 1);
  check("0–0,3 s: kolieska zapadnú postupne (1., 2., 3.)", F(0.05).dialSettle[0] > 0 && F(0.05).dialSettle[2] === 0 && F(0.25).dialSettle[2] > 0 && F(0.35).dialSettle.every(v => v === 0));
  check("0,3–0,45 s: pružina – oblúk vyskočí (s prekmitnutím) a telo poskočí", F(0.2).shackleLift === 0 && F(0.4).shackleLift > 0.8 && Math.max(...[0.36, 0.38, 0.4, 0.42, 0.44].map(t => F(t).shackleLift)) > 1 && Math.abs(F(0.35).jolt) > 0);
  check("0,45–0,9 s: oblúk sa otočí nabok a zámok sa nakloní", F(0.44).shackleSwing === 0 && F(0.7).shackleSwing > 0.2 && F(0.9).shackleSwing === 1 && F(0.9).tilt === 1);
  check("0,6–0,9 s: zlatý odlesk", F(0.5).glint === 0 && F(0.75).glint > 0.5 && F(0.95).glint === 0);
}
check("pohľad sa oddiali až po otvorení zámku", Number(read("components/finale/chest3d/Chest3DView.tsx").match(/UNLOCK_ZOOM_OUT_DELAY_MS = (\d+)/)?.[1]) >= 1100);
const model = read("components/finale/chest3d/ChestModel3D.tsx");
check("žiadny zelený svit zámku", !/#3fa35a|emerald|green/i.test(model) && !/emerald/.test(read("components/finale/chest3d/Chest3DView.tsx")));
check("odomknutý zámok: zlatý odlesk (teplá farba)", /LOCK_GLINT_COLOR = "#ff[cd][0-9a-f]{3}"/i.test(model));
const dials = read("components/finale/chest3d/LockDials3D.tsx");
check("čitateľné číslice: tmavé vyryté číslice na svetlej mosadzi, väčšie písmo", /DIAL_DIGIT_COLOR = "#2[0-9a-f]{5}"/i.test(dials) && /DIAL_BRASS_LIGHT/.test(dials) && Number(dials.match(/bold (\d+)px/)?.[1]) >= 70);
const sm = read("lib/soundManager.ts");
// Od 1. 12. 2026 sú zvuky hotové a zapnuté (ElevenLabs, kontroluje O14).
check("zvuky zámku zapnuté", ["chest-dial-click", "chest-lock-open", "chest-lock-wrong", "chest-shine"].every(id => new RegExp(`"${id}": \\{`).test(sm) && !new RegExp(`"${id}": \\{[^}]*ready: false`).test(sm)));

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
