// Uložená hra pre test O16: scéna 4 po vyriešenej úlohe (obrazovka príbehu miesta s „Prezrieť“).
// Spúšťa sa v kópii projektu (mirror.mjs); predmety sú čerstvo z dát hry (aj s mini hrou).
// Použitie: node o16-make-save.mjs <save-guardian.json> <výstup.json>
import { readFileSync, writeFileSync } from "node:fs";
const [, , basePath, outPath] = process.argv;
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const ch = game.chapters[0];
const base = JSON.parse(readFileSync(basePath, "utf8"));
const itemsOf = s => (s.events ?? []).flatMap(e => e.actions).filter(a => a.type === "addInventoryItem").map(a => a.item);
const firstFour = ch.scenes.slice(0, 4);
const fresh = new Map(firstFour.flatMap(itemsOf).map(i => [i.id, i]));
// Predmety v poradí uloženej hry až po Pečať vzdelanosti (vrátane útržku fotografie aktu I).
const last = base.inventory.findIndex(i => i.id === "evidence-academia-seal");
const inventory = base.inventory.slice(0, last + 1).map(i => fresh.get(i.id) ?? i);
const artifactIds = new Set(firstFour.map(s => s.artifact?.id).filter(Boolean));
const s4item = itemsOf(ch.scenes[3]).find(i => i.secretCode);
const keep = /^(talked_to_michalska_guardian|read_detective_note_nulty_bod|seen_intro_city_video|seen_guardian_handover_video|michalska_brana_solved|puzzle-solved-michalska-brana|tajna_stopa_solved|puzzle-solved-tajna-stopa-michalska|lekaren_solved|puzzle-solved-lekaren-u-salvatora|venturska_solved|puzzle-solved-venturska-brana-spomienok)$/;
const flags = Object.fromEntries(Object.entries(base.flags).filter(([k]) => keep.test(k)));
const earlierCodes = ch.scenes.slice(0, 3).flatMap(itemsOf).filter(i => i.secretCode).map(i => i.id);
const save = {
  ...base,
  screen: "history",
  currentSceneIndex: 3,
  currentActId: "act-2",
  inventory,
  artifacts: base.artifacts.filter(a => artifactIds.has(a.id)),
  quests: base.quests.map(q => ({ questId: q.questId, status: "active" })),
  flags,
  foundCodeItemIds: earlierCodes,
  revealedCodeItemIds: [],
  skippedCodeItemIds: [],
  minigameState: {},
  score: 500,
};
for (const k of ["finale", "finaleState", "unlockedActIds", "openedActChestIds"]) if (k in save && Array.isArray(save[k])) save[k] = [];
writeFileSync(outPath, JSON.stringify(save));
console.log(`uložená hra: ${inventory.length} predmetov, predmet scény 4 ${s4item?.minigame?.type ?? "BEZ MINI HRY"}`);
