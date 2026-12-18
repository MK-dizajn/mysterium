// Test kroku C1: vodidlá na ďalšie miesto a „Ukáž cestu“.
import { readFileSync, existsSync } from "node:fs";
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const E = await import("./engine/index.ts");
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const V = await import("./test-values.mjs");
const chapter = game.chapters[0];
const scenes = chapter.scenes;
const norm = s => (s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const rewardItems = sc => (sc.events ?? []).flatMap(e => e.actions).filter(a => a.type === "addInventoryItem").map(a => a.item);
const clueOf = sc => rewardItems(sc).find(i => i.clue)?.clue;

const CLUES = [
  "Brána je iba začiatok. Ďalšia stopa býva v dome, ktorý mal medzi susedmi sotva miesto – nehľadaj ďaleko od brány.",
  "Choď tam, kde sa mesto kedysi liečilo. Nad vchodom dodnes bdie Spasiteľ.",
  "Vráť sa na ulicu, kde sa v meste prvýkrát učilo ako na univerzite. Hľadaj dom poznania.",
  "Pri františkánoch stojí palác, ktorý nesie meno svojho posledného majiteľa.",
  "Hlavné námestie je blízko. Choď k veži, z ktorej sa mesto kedysi spravovalo samo.",
  "V strede námestia už stáročia tečie voda. Niekto nad ňou drží stráž.",
  "Prejdi krátkym priechodom k palácu, kde kedysi sídlili arcibiskupi.",
  "Ostaň pri paláci. Jeho steny pamätajú viac, než ukazuje priečelie.",
  "Všetky stopy máš pri sebe. Neodchádzaj – otvor denník a pozri sa na ne spolu.",
  "Kľúč otvára viac, než si myslíš. Strážca vie, ktorý zámok.",
];

check("10 scén", scenes.length === 10);
scenes.forEach((sc, i) => {
  const n = i + 1;
  check(`scéna ${n}: vodidlo pri odmene (schválené znenie)`, clueOf(sc) === CLUES[i], clueOf(sc));
  check(`scéna ${n}: poznámka (nextReflection) je v dátach, starý nextInstruction zmizol`, typeof sc.nextReflection === "string" && sc.nextReflection.length > 0 && !("nextInstruction" in sc));
  if (n <= 9) check(`scéna ${n}: cesta (route) je v dátach`, typeof sc.route === "string" && sc.route.length > 0);
  else check("scéna 10: bez cesty (ďalej nasleduje finále)", sc.route === undefined);
  check(`scéna ${n}: vodidlo bez číslic`, !/\d/.test(clueOf(sc) ?? ""));
  if (n <= 9) {
    const next = scenes[i + 1];
    const answers = next.puzzle.acceptedAnswers.map(norm).filter(a => a.replace(/\s/g, "").length >= 3);
    // aj dnešný nextInstruction (pred zmenou), aby sa ukázali skutočné úniky
    const texts = [clueOf(sc), sc.nextReflection, sc.route, sc.nextInstruction].map(norm).join(" | ");
    const leaks = answers.filter(a => texts.includes(a));
    check(`scéna ${n}: vodidlo, poznámka ani cesta neprezrádzajú odpoveď scény ${n + 1}`, leaks.length === 0, leaks.join(", "));
  }
});
const routeOrOld = sc => sc.route ?? sc.nextInstruction ?? "";
check("scéna 3: cesta bez „Ventúrskej 3“", !routeOrOld(scenes[2]).includes("Ventúrskej 3") && !/\d/.test(routeOrOld(scenes[2])), routeOrOld(scenes[2]));
check("scéna 4: poznámka bez „rodovým znakom“", !norm(scenes[3].nextReflection ?? scenes[3].nextInstruction).includes(V.answersOf(4)[5]), scenes[3].nextReflection);
check("scéna 8: vodidlo a cesta neposielajú hráča dovnútra paláca", !/vnutr|dovnutr|zrkadl/.test(norm((clueOf(scenes[7]) ?? "") + " " + routeOrOld(scenes[7]))));
check("scéna 8: schválená cesta", scenes[7].route === "Zostaň pri Primaciálnom paláci. Ďalšia úloha sa odohráva na tom istom mieste.");
check("scéna 1: nová cesta k najužšiemu domu", scenes[0].route === "Najužší dom stojí len pár krokov od Michalskej brány. Prejdi bránou a obzri sa po úzkych domoch hneď pri nej.");
check("scéna 3: schválená cesta", scenes[2].route === "Pokračuj po Panskej ulici späť na Ventúrsku. Zastav sa pri budove Academie Istropolitany s pamätnou tabuľou.");

// texty v dátach
const G = chapter.guidance;
check("texty „Ukáž cestu“, „Skryť cestu“, „Ďalšia stopa“, „Stopa“ v dátach", G?.showRouteLabel === "Ukáž cestu" && G?.hideRouteLabel === "Skryť cestu" && G?.nextClueTitle === "Ďalšia stopa" && G?.inventoryClueLabel === "Stopa");

// engine
check("engine: getSceneClue a getItemClue", typeof E.getSceneClue === "function" && typeof E.getItemClue === "function");
if (typeof E.getItemClue === "function") {
  check("vodidlo predmetu sa berie z dát kapitoly (aj pri starej uloženej kópii bez vodidla)", E.getItemClue(chapter, "evidence-zero-kilometre-token") === CLUES[0] && E.getItemClue(chapter, "golden-pressburg-key-complete") === CLUES[9] && E.getItemClue(chapter, "neexistuje") === undefined);
  check("vodidlo scény (scéna 10: Zlatý kľúč)", E.getSceneClue(scenes[0]) === CLUES[0] && E.getSceneClue(scenes[9]) === CLUES[9]);
}

// obrazovky
const read = p => existsSync(new URL(p, import.meta.url)) ? readFileSync(new URL(p, import.meta.url), "utf8") : "";
const history = read("./components/screens/HistoryScreen.tsx");
check("história: vodidlo, poznámka a „Ukáž cestu“ (bez nextInstruction)", !history.includes("nextInstruction") && history.includes("nextReflection") && history.includes("RouteHint"));
check("úloha ďalšej scény: „Ukáž cestu“", read("./components/screens/PuzzleScreen.tsx").includes("RouteHint"));
check("Inventár: riadok „Stopa“ z dát", read("./components/screens/InventoryScreen.tsx").includes("inventoryClueLabel"));
console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
