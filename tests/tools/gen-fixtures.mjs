// Hodnoty pre testy v prehliadači, vypočítané z dát hry pri každom behu:
// kódy zámkov truhlice (z číslic predmetov), odpovede úloh a názov ďalšieho miesta.
// Zapisuje sa iba do pracovného priečinka mimo projektu (fixtures.json), nikdy do repozitára.
// Spúšťa sa v kópii projektu (mirror.mjs). Použitie: node gen-fixtures.mjs <výstupný súbor>
import { writeFileSync } from "node:fs";

const [, , outPath] = process.argv;
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const chapter = game.chapters[0];

const items = chapter.scenes
  .flatMap((scene) => (scene.events ?? []).flatMap((event) => event.actions ?? []))
  .map((action) => action.item)
  .filter((item) => item?.secretCode);

const lockCodes = Object.fromEntries(
  chapter.acts.map((act) => [
    act.lockLabel,
    items
      .filter((item) => item.actId === act.id)
      .sort((a, b) => a.evidenceOrder - b.evidenceOrder)
      .map((item) => item.secretCode)
      .join(""),
  ])
);

const answers = Object.fromEntries(
  chapter.scenes.map((scene) => [scene.id, scene.puzzle.acceptedAnswers ?? []])
);

writeFileSync(
  outPath,
  JSON.stringify({
    lockCodes,
    answers,
    sceneIds: chapter.scenes.map((scene) => scene.id),
    itemDigits: Object.fromEntries(items.map((item) => [item.id, item.secretCode])),
    finaleAnswers: chapter.finale?.nextPlace?.acceptedAnswers ?? [],
    // nápovedy úloh (tretia obsahuje odpoveď) a špeciálne hlášky pre takmer správne odpovede
    hints: Object.fromEntries(chapter.scenes.map((scene) => [scene.id, scene.puzzle.hints ?? []])),
    nearMisses: Object.fromEntries(chapter.scenes.map((scene) => [scene.id, scene.puzzle.nearMisses ?? []])),
    // riešenia číselníkov dátumu (mini hra predmetu), podľa id predmetu
    dateDials: Object.fromEntries(
      items
        .filter((item) => item.minigame?.type === "dateDials")
        .map((item) => [item.id, item.minigame.dials.map((dial) => dial.answer)])
    ),
    // kapitola II (od kroku 2a): odpovede a nápovedy úloh podľa id scény
    chapterTwo: {
      answers: Object.fromEntries((game.chapters[1]?.scenes ?? []).map((scene) => [scene.id, scene.puzzle.acceptedAnswers ?? []])),
      hints: Object.fromEntries((game.chapters[1]?.scenes ?? []).map((scene) => [scene.id, scene.puzzle.hints ?? []])),
    },
  })
);
console.log(`fixtures: ${Object.keys(lockCodes).length} zámky, ${Object.keys(answers).length} úloh`);
