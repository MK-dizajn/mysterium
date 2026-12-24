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

/** Riešenie mriežky s rúrami (uložený stav values), hľadané od bazéna po výtok. */
async function solvePipes(spec) {
  const E = await import("./engine/index.ts");
  const solve = (values, row, col, entry, depth) => {
    if (depth > spec.rows * spec.cols) return null;
    const cell = E.getFountainCell(spec, values, row, col);
    const tries = [];
    if (cell.type === "pipe") for (let r = 0; r < 4; r++) { const v = [...values]; v[cell.pipeIndex] = r; tries.push(v); }
    if (cell.type === "slot") {
      for (const t of E.getTrayPieces(spec, values).filter((i) => E.isGoodPipePiece(spec.tray[i]))) {
        let v = E.placeFountainPiece(spec, values, t, cell.slotIndex);
        for (let r = 0; r < 4; r++) { tries.push(v); v = E.rotateFountainSlot(spec, v, cell.slotIndex); }
      }
    }
    for (const v of tries) {
      const c = E.getFountainCell(spec, v, row, col);
      const open = E.getPipeOpenings(c.kind, c.rotation);
      if (!open.includes(entry)) continue;
      const exit = open.find((x) => x !== entry);
      if (row === spec.outlet.row && col === spec.outlet.col && exit === 0) return v;
      const [dr, dc] = [[-1, 0], [0, 1], [1, 0], [0, -1]][exit];
      const nr = row + dr, nc = col + dc;
      if (nr < 0 || nr >= spec.rows || nc < 0 || nc >= spec.cols) continue;
      const done = solve(v, nr, nc, (exit + 2) % 4, depth + 1);
      if (done) return done;
    }
    return null;
  };
  const values = solve(E.createFountainPipesState(spec), spec.source.row, spec.source.col, 2, 0);
  if (!values) return null;
  // Pre prehliadač po poliach: „riadok-stĺpec“, otočenie a pri prázdnom poli dielec z lišty.
  return {
    pipes: spec.pipes.map((pipe, index) => ({ cell: `${pipe.row}-${pipe.col}`, rotation: values[index] })),
    slots: spec.slots.map((slot, index) => ({
      cell: `${slot.row}-${slot.col}`,
      tray: E.getSlotPiece(spec, values, index),
      rotation: values[spec.pipes.length + spec.slots.length + index],
    })),
  };
}

const pipesSolutions = {};
for (const scene of game.chapters[1]?.scenes ?? []) {
  if (scene.minigame?.spec.type === "fountainPipes") {
    pipesSolutions[scene.minigame.id] = await solvePipes(scene.minigame.spec);
  }
}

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
    hints: Object.fromEntries(chapter.scenes.map((scene) => [scene.id, scene.puzzle?.hints ?? []])),
    nearMisses: Object.fromEntries(chapter.scenes.map((scene) => [scene.id, scene.puzzle.nearMisses ?? []])),
    // riešenia číselníkov dátumu (mini hra predmetu), podľa id predmetu
    dateDials: Object.fromEntries(
      items
        .filter((item) => item.minigame?.type === "dateDials")
        .map((item) => [item.id, item.minigame.dials.map((dial) => dial.answer)])
    ),
    // kapitola II (od kroku 2a): odpovede a nápovedy úloh podľa id scény
    chapterTwo: {
      answers: Object.fromEntries((game.chapters[1]?.scenes ?? []).map((scene) => [scene.id, scene.puzzle?.acceptedAnswers ?? []])),
      hints: Object.fromEntries((game.chapters[1]?.scenes ?? []).map((scene) => [scene.id, scene.puzzle?.hints ?? []])),
      // číslice predmetov kapitoly II (od kroku 3b: minca z fontány), podľa id predmetu
      itemDigits: Object.fromEntries(
        (game.chapters[1]?.scenes ?? [])
          .flatMap((scene) => (scene.events ?? []).flatMap((event) => event.actions ?? []))
          .map((action) => action.item)
          .filter((item) => item?.secretCode)
          .map((item) => [item.id, item.secretCode])
      ),
      // riešenia mriežky s rúrami (Oživ fontánu) podľa id mini hry, nájdené herným jadrom
      pipesSolutions,
      // Napni laná (Most SNP): koľkokrát ťuknúť na každé lano od začiatku, podľa id mini hry
      bridgeSolutions: Object.fromEntries(
        (game.chapters[1]?.scenes ?? [])
          .filter((scene) => scene.minigame?.spec.type === "bridgeCables")
          .map((scene) => [scene.minigame.id, scene.minigame.spec.solution])
      ),
    },
  })
);
console.log(`fixtures: ${Object.keys(lockCodes).length} zámky, ${Object.keys(answers).length} úloh`);
