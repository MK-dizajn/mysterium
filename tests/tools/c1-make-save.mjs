// Uloženia pre test vodidiel: história scény 3 (stará kópia predmetov bez vodidla), úloha scény 1, história scény 10.
import { writeFileSync } from "node:fs";
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const E = await import("./engine/index.ts");
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const chapter = game.chapters[0];
let s = { ...E.createNewGameState(), screen: "puzzle" };
s = E.applyDialogueChoiceActions(s, chapter.scenes[0].dialogues[0].nodes.find(n => n.id === "handover-note").choices[0], chapter.quests);
s = { ...s, flags: { ...s.flags, [chapter.scenes[0].detectiveNote.readFlagId]: true } };
writeFileSync(new URL("./save-scene1.json", import.meta.url), JSON.stringify(s));
const out = {};
let guard = 0;
while (guard++ < 80 && !(s.screen === "history" && s.currentSceneIndex === 9)) {
  if (s.screen === "history" && s.currentSceneIndex === 2) out.h3 = s;
  if (s.screen === "puzzle") s = E.solvePuzzle(s, chapter.scenes[s.currentSceneIndex], chapter.quests);
  else if (s.screen === "history") s = E.continueAfterHistory(s, chapter);
  else if (s.screen === "actTransition") s = E.completeActEnding(chapter, s);
}
// stará uložená kópia predmetov: bez vodidla (vodidlo musí prísť z dát kapitoly)
const stripClue = st => ({ ...st, inventory: st.inventory.map(({ clue: _c, ...item }) => item) });
writeFileSync(new URL("./save-history3.json", import.meta.url), JSON.stringify(stripClue(out.h3)));
writeFileSync(new URL("./save-history10.json", import.meta.url), JSON.stringify(s));
console.log("ulozenia:", out.h3.screen, out.h3.currentSceneIndex + 1, "|", s.screen, s.currentSceneIndex + 1);
