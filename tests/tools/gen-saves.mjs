// Vyrobí uložené hry pre testy v prehliadači (stratené pri upratovaní dočasných súborov):
// - b4b/after/save-guardian.json: celá kapitola prejdená, obrazovka Strážcu vo finále (skóre 1010),
// - b3b/after/save-act3.json: koniec aktu III (zložený kľúč).
// Postup ako v teste B7 (engine hry), videá A a Strážcu označené ako videné (ako pri hraní v prehliadači).
import { mkdirSync, writeFileSync } from "node:fs";
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const E = await import("./engine/index.ts");
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const chapter = game.chapters[0];
const quests = chapter.quests;
const outDir = process.argv[2];

function step(s) {
  if (s.screen === "puzzle") return E.solvePuzzle(s, chapter.scenes[s.currentSceneIndex], quests);
  if (s.screen === "history") return E.continueAfterHistory(s, chapter);
  if (s.screen === "actTransition") return E.completeActEnding(chapter, s);
  return s;
}
let s = { ...E.createNewGameState(), screen: "puzzle" };
s = E.applyDialogueChoiceActions(s, chapter.scenes[0].dialogues[0].nodes.find(n => n.id === "handover-note").choices[0], quests);
const seen = { [chapter.scenes[0].detectiveNote.readFlagId]: true, seen_intro_city_video: true, seen_guardian_handover_video: true };
s = { ...s, flags: { ...s.flags, ...seen } };
let act3 = null, guardian = null, guard = 0;
while (!guardian && guard++ < 100) {
  if (s.screen === "actTransition" && s.currentActId === "act-3" && !act3) act3 = s;
  if (s.screen === "finaleGuardian") guardian = s;
  else s = step(s);
}
mkdirSync(`${outDir}/b4b/after`, { recursive: true });
mkdirSync(`${outDir}/b3b/after`, { recursive: true });
writeFileSync(`${outDir}/b4b/after/save-guardian.json`, JSON.stringify(guardian));
writeFileSync(`${outDir}/b3b/after/save-act3.json`, JSON.stringify(act3));
console.log(`guardian: ${guardian?.screen} skóre ${guardian?.score} scéna ${guardian?.currentSceneIndex + 1} ${guardian?.currentActId} predmety ${guardian?.inventory.length}`);
console.log(`act3: ${act3?.screen} skóre ${act3?.score} scéna ${act3?.currentSceneIndex + 1} ${act3?.currentActId} predmety ${act3?.inventory.length}`);
console.log("kľúče: " + Object.keys(guardian ?? {}).join(", "));
