// Načítanie hodnôt z fixtures.json (vytvára ho prepare.ps1 v pracovnom priečinku testov).
// Testy v prehliadači tak nemajú v sebe zapísané kódy zámkov ani odpovede úloh.
import { readFileSync } from "node:fs";
import { join } from "node:path";

const work = process.env.MYSTERIUM_TEST_WORK;

if (!work) {
  throw new Error("Chýba MYSTERIUM_TEST_WORK (testy spúšťaj cez tests\\run-browser.ps1 alebo run-series.ps1).");
}

export const fixtures = JSON.parse(readFileSync(join(work, "fixtures.json"), "utf8"));

/** Kód zámku truhlice podľa označenia („I“, „II“, „III“). */
export const lockCode = (label) => fixtures.lockCodes[label];

/** Regulárny výraz, ktorý nájde ktorýkoľvek kód zámku (aj s medzerami alebo pomlčkami medzi číslicami). */
export const anyLockCodeRegex = () =>
  new RegExp(
    Object.values(fixtures.lockCodes)
      .map((code) => code.split("").join("\\s*[–-]?\\s*"))
      .join("|")
  );

/** Kapitola II: prijímané odpovede úlohy scény (podľa id scény). */
export const chapterTwoAnswers = (sceneId) => fixtures.chapterTwo?.answers?.[sceneId] ?? [];

/** Kapitola II: číslica predmetu podľa id (z dát hry). */
export const chapterTwoItemDigit = (itemId) => fixtures.chapterTwo?.itemDigits?.[itemId];

/** Kapitola II: riešenie mriežky s rúrami (uložený stav) podľa id mini hry. */
export const pipesSolution = (minigameId) => fixtures.chapterTwo?.pipesSolutions?.[minigameId] ?? null;

/** Kapitola II: Napni laná – ťuknutia na každé lano od začiatku, podľa id mini hry. */
export const bridgeSolution = (minigameId) => fixtures.chapterTwo?.bridgeSolutions?.[minigameId] ?? null;

/** Prvá prijímaná odpoveď úlohy scény (podľa id scény). */
export const answerOf = (sceneId, index = 0) => fixtures.answers[sceneId][index];

/** Id scény podľa poradia (od 0). */
/** Číslica predmetu podľa id (z dát hry). */
export const itemDigit = (itemId) => fixtures.itemDigits[itemId];

export const sceneId = (index) => fixtures.sceneIds[index];

/** Prijímané odpovede scény podľa poradia (od 0). */
export const answersAt = (index) => fixtures.answers[fixtures.sceneIds[index]];

/** Prvé písmeno veľké (odpoveď na začiatku vety). */
export const upperFirst = (text) => text.charAt(0).toUpperCase() + text.slice(1);

/** Prijímaná odpoveď na názov ďalšieho miesta vo finále. */
export const finaleAnswer = (index = 0) => fixtures.finaleAnswers[index];

/** Nápovedy úlohy scény s daným poradím (0 = scéna 1); tretia obsahuje odpoveď. */
export const hintsAt = (index) => fixtures.hints[fixtures.sceneIds[index]];

/** Špeciálne hlášky pre takmer správne odpovede ({ answers, message }) scény s daným poradím. */
export const nearMissesAt = (index) => fixtures.nearMisses[fixtures.sceneIds[index]];

/** Riešenie číselníkov dátumu predmetu: [deň, mesiac, rok]. */
export const dateDialsOf = (itemId) => fixtures.dateDials[itemId];
