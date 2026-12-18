// Uložená hra pre test O20: scéna 5 po vyriešenej úlohe (obrazovka príbehu miesta s „Prezrieť“).
// Spúšťa sa v kópii projektu (mirror.mjs); predmety sú čerstvo z dát hry (aj s mini hrou).
// Použitie: node o20-make-save.mjs <save-scene4.json z O16> <save-guardian.json> <výstup.json>
import { readFileSync, writeFileSync } from "node:fs";
const [, , scene4Path, guardianPath, outPath] = process.argv;
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const ch = game.chapters[0];
const s4 = JSON.parse(readFileSync(scene4Path, "utf8"));
const g = JSON.parse(readFileSync(guardianPath, "utf8"));
const itemsOf = s => (s.events ?? []).flatMap(e => e.actions).filter(a => a.type === "addInventoryItem").map(a => a.item);
const fresh = new Map(ch.scenes.slice(0, 5).flatMap(itemsOf).map(i => [i.id, i]));
const s5 = ch.scenes[4];
const s5item = itemsOf(s5).find(i => i.secretCode);
const inventory = [...s4.inventory.map(i => fresh.get(i.id) ?? i), s5item];
const artifactIds = new Set(ch.scenes.slice(0, 5).map(s => s.artifact?.id).filter(Boolean));
const save = {
  ...s4,
  screen: "history",
  currentSceneIndex: 4,
  currentActId: "act-2",
  inventory,
  artifacts: g.artifacts.filter(a => artifactIds.has(a.id)),
  flags: { ...s4.flags, mirbachov_palac_solved: true, "puzzle-solved-mirbachov-palac": true },
  foundCodeItemIds: ["evidence-zero-kilometre-token", "evidence-brass-house-token", "evidence-apothecary-seal", "evidence-academia-seal"],
  revealedCodeItemIds: [],
  skippedCodeItemIds: [],
  minigameState: {},
  score: 500,
};
writeFileSync(outPath, JSON.stringify(save));
console.log(`uložená hra: ${inventory.length} predmetov, predmet scény 5 ${s5item?.minigame?.type ?? "BEZ MINI HRY"}`);
