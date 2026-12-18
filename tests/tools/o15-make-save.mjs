// Uložená hra pre test O15: scéna 2 po vyriešenej úlohe (obrazovka príbehu miesta s „Prezrieť“).
// Spúšťa sa v kópii projektu (mirror.mjs); predmety sú čerstvo z dát hry (aj s mini hrou).
// Použitie: node o15-make-save.mjs <save-guardian.json> <výstup.json>
import { readFileSync, writeFileSync } from "node:fs";
const [, , basePath, outPath] = process.argv;
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const ch = game.chapters[0];
const base = JSON.parse(readFileSync(basePath, "utf8"));
const itemsOf = s => (s.events ?? []).flatMap(e => e.actions).filter(a => a.type === "addInventoryItem").map(a => a.item);
const firstTwo = ch.scenes.slice(0, 2);
// Predmety prvých dvoch scén v poradí uloženej hry (poznámka pátrača je z rozhovoru), čerstvo z dát.
const fresh = new Map(firstTwo.flatMap(itemsOf).map(i => [i.id, i]));
const inventory = base.inventory.slice(0, 3).map(i => fresh.get(i.id) ?? i);
const artifactIds = new Set(firstTwo.map(s => s.artifact?.id).filter(Boolean));
const s2item = itemsOf(ch.scenes[1]).find(i => i.secretCode);
const keep = /^(talked_to_michalska_guardian|read_detective_note_nulty_bod|seen_intro_city_video|seen_guardian_handover_video|michalska_brana_solved|puzzle-solved-michalska-brana|tajna_stopa_solved|puzzle-solved-tajna-stopa-michalska)$/;
const flags = Object.fromEntries(Object.entries(base.flags).filter(([k]) => keep.test(k)));
const firstCode = itemsOf(ch.scenes[0]).filter(i => i.secretCode).map(i => i.id);
const save = {
  ...base,
  screen: "history",
  currentSceneIndex: 1,
  currentActId: "act-1",
  inventory,
  artifacts: base.artifacts.filter(a => artifactIds.has(a.id)),
  quests: base.quests.map(q => ({ questId: q.questId, status: "active" })),
  flags,
  foundCodeItemIds: firstCode,
  revealedCodeItemIds: [],
  skippedCodeItemIds: [],
  minigameState: {},
  score: 300,
};
for (const k of ["finale", "finaleState", "unlockedActIds", "openedActChestIds"]) if (k in save && Array.isArray(save[k])) save[k] = [];
writeFileSync(outPath, JSON.stringify(save));
console.log(`uložená hra: ${inventory.length} predmetov, predmet scény 2 ${s2item?.minigame?.type ?? "BEZ MINI HRY"}`);
