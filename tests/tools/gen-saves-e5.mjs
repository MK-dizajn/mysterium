// Vyrobí uloženia pre test E5: akt II a akt III odomknuté kódom (funkcia hry createUnlockedGameState).
// Použije záznamy kódov z dát (iba odtlačky a cieľ), samotný kód sa nikde nepoužije ani nezapíše.
import { mkdirSync, writeFileSync } from "node:fs";
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const E = await import("./engine/index.ts");
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const { unlockCodes } = await import("./data/unlock-codes.ts");
const outDir = process.argv[2];
mkdirSync(`${outDir}/e5`, { recursive: true });
for (const act of ["act-2", "act-3"]) {
  const code = unlockCodes.find(c => c.target?.actId === act);
  const state = code && E.createUnlockedGameState(game, code);
  if (!state) { console.log(`${act}: CHYBA – kód alebo uloženie sa nenašlo`); continue; }
  writeFileSync(`${outDir}/e5/save-${act}.json`, JSON.stringify(state));
  console.log(`${act}: ${state.screen}, scéna ${state.currentSceneIndex + 1}, ${state.currentActId}, skóre ${state.score}`);
}
