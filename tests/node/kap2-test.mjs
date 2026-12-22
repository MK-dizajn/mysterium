// Test kroku 1c (22. 12. 2026): kapitola II – zatiaľ iba úvod (prológ).
// Schválené texty, predmet „Tieňová doska I“, karta miesta bez popisu cesty a času,
// kroky úvodu v príznakoch (F5), poistky kapitoly bez scén (nikdy „dohraná“),
// kód kapitoly II iba ako zástupný odtlačok, data/chapter-one/ bez zmeny.
// Názov a adresa miesta sa v teste nepíšu (sú v dátach kapitoly II).
import { readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
const store = new Map();
globalThis.localStorage = {
  getItem: k => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: k => store.delete(k),
};
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => (existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "");

const E = await import("./engine/index.ts");
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const { chaptersCatalog: catalog } = await import("./data/chapters-catalog.ts");
const { unlockCodes } = await import("./data/unlock-codes.ts");
const [ch1, ch2] = game.chapters;
const p = ch2?.prologue;

// 1) kapitola II v hre a v menu
check("hra: kapitoly I a II (v tomto poradí)", game.chapters.length === 2 && ch1.id === "bratislava-chapter-1" && ch2?.id === "bratislava-chapter-2");
// Od kroku 2a (22. 12. 2026) má kapitola II scénu 1; úvod ostáva pred ňou (podrobne kap2s1-test).
check("kapitola II: úvod, scény od kroku 2a, bez aktov a úloh", ch2.scenes.length >= 1 && ch2.acts.length === 0 && ch2.quests.length === 0 && Boolean(p) && !ch2.arrival && !ch2.introVideo && !ch2.finale);
const k2 = catalog.find(c => c.id === ch2.id);
check("menu: nadpis „Stratený denník starého pátrača“, podnadpis „Tiene starého Prešporka“, dostupná, bez trasy", k2?.title === "Stratený denník starého pátrača" && k2.subtitle === "Tiene starého Prešporka" && k2.status === "available" && k2.number === "II" && !k2.route);
check("kapitola III ostáva „Čoskoro“", catalog[2]?.status === "comingSoon");

// 2) schválené texty (presne)
check("úvod: „Kapitola II“ / „Tiene starého Prešporka“ / „Pokračovať“", p.intro.eyebrow === "Kapitola II" && p.intro.title === "Tiene starého Prešporka" && p.intro.continueLabel === "Pokračovať");
check("Strážca: nadpis „Strážca sa vracia“, tlačidlo „Prevziať dosku“", p.guardian.title === "Strážca sa vracia" && p.guardian.continueLabel === "Prevziať dosku");
check("Strážca: schválený text", p.guardian.text === "Pátrač nenechal len kľúč. Nechal aj päť tieňových dosiek. Každá nesie siluetu niečoho, čo z mesta zmizlo alebo sa zmenilo. Prvú ti odovzdávam. Zatiaľ je tmavá a nič nehovorí. Ostatné ti mesto dá samo, keď sa naučíš čítať jeho tiene.");
check("Strážca: video a hlas zatiaľ nie sú (miesto v dátach ostáva)", !p.guardian.videoSrc && !p.guardian.voiceSrc);
check("hláška „Pribudlo do Inventára: Tieňová doska I“", p.itemNotice === "Pribudlo do Inventára: Tieňová doska I");
check("predmet: „Tieňová doska I“ + schválený popis", p.item.title === "Tieňová doska I" && p.item.description === "Mosadz, studená na dotyk. Výrez ešte nič nehovorí.");
check("predmet: kresba tieňovej dosky s „I“, popis pre čítačku; bez číslice kódu a mini hry", p.item.view?.art === "shadowPlate" && p.item.view.numeral === "I" && p.item.view.alt.length > 10 && !p.item.secretCode && !p.item.inspect && !p.item.minigame);
check("tlačidlá „Ísť k divadlu“ a „Späť do menu“", p.goLabel === "Ísť k divadlu" && p.backLabel === "Späť do menu");
check("karta: „Ďalšie miesto“, „Adresa“, „Otvoriť v mapách“; názov a adresa vyplnené", p.place.cardTitle === "Ďalšie miesto" && p.place.addressLabel === "Adresa" && p.place.mapsButtonLabel === "Otvoriť v mapách" && p.place.name.length > 5 && p.place.address.length > 5);
check("karta: bez popisu cesty a bez riadka s časom", !p.place.directions && !p.place.directionsLabel && !Object.keys(p.place).some(k => /time|duration|cas/i.test(k)));
const url = E.getFinaleMapsUrl(p.place);
check("mapy: hľadanie podľa názvu, adresy a mesta (bod ešte nie je odmeraný)", url === `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.place.mapsQuery)}` && p.place.mapsQuery.startsWith(`${p.place.name}, ${p.place.address}`) && p.place.mapsQuery.endsWith("Bratislava"));

// 3) kroky úvodu (príznaky – F5 vráti hráča na ten istý krok)
const start = { ...E.createNewGameState(), currentChapterIndex: 1, screen: "intro" };
check("nová hra kapitoly II: krok úvod", E.getPrologueStep(start) === "intro");
const s1 = E.finishPrologueIntro(start);
check("„Pokračovať“: krok Strážca, Inventár prázdny", E.getPrologueStep(s1) === "guardian" && s1.inventory.length === 0 && s1.screen === "intro");
const s2 = E.receivePrologueItem(ch2, s1);
check("„Prevziať dosku“: krok hláška, doska v Inventári", E.getPrologueStep(s2) === "received" && s2.inventory.length === 1 && s2.inventory[0].id === p.item.id);
check("opakované prevzatie: doska iba raz", E.receivePrologueItem(ch2, s2).inventory.length === 1);
const s3 = E.openProloguePlace(ch2, s2);
check("„Ísť k divadlu“: krok karta, doska ostáva", E.getPrologueStep(s3) === "place" && s3.inventory.length === 1);
check("karta aj bez dosky (staré uloženie): doska sa doplní", E.openProloguePlace(ch2, start).inventory.length === 1);
check("body sa nemenia (úvod nedáva body)", s3.score === 0);
check("doska nie je artefakt: kapitola II má 0 artefaktov", E.countChapterArtifacts(ch2) === 0 && s3.artifacts.length === 0);
check("Inventár nájde dosku v dátach kapitoly II", E.getChapterItem(ch2, p.item.id) === p.item && !E.getChapterItem(ch1, p.item.id));
check("zápisník kódov kapitoly II je prázdny", E.getCodeNotebook(ch2, s3).length === 0);

// 4) poistky kapitoly bez scén: oprava nikdy nedá „dohraná“
const repaired = s => E.repairGameProgress(game, s);
check("platný úvod ostane bez zmeny (aj ten istý objekt)", repaired(s3) === s3);
for (const screen of ["finish", "puzzle", "history", "npc", "actTransition", "finaleGuardian", "finaleChest", "landing", "neznama"]) {
  const r = repaired({ ...s3, screen, activeNpcId: "x" });
  check(`obrazovka „${screen}“ → úvod kapitoly II`, r.screen === "intro" && r.currentChapterIndex === 1 && r.currentSceneIndex === 0 && !r.activeNpcId && E.getPrologueStep(r) === "place");
}
check("číslo scény 5 alebo -1 → 0, ostane úvod", repaired({ ...s3, currentSceneIndex: 5 }).currentSceneIndex === 0 && repaired({ ...s3, currentSceneIndex: -1 }).screen === "intro");
check("otvorený Inventár ostane, návrat na úvod", (() => { const r = repaired({ ...s3, screen: "inventory", returnScreen: "intro" }); return r.screen === "inventory" && r.returnScreen === "intro"; })());
check("Inventár so zlým návratom: návrat opravený na úvod", repaired({ ...s3, screen: "inventory", returnScreen: "puzzle" }).returnScreen === "intro");
check("kapitola I: oprava ako doteraz (dohraná hra ostane dohraná)", repaired({ ...E.createNewGameState(), currentSceneIndex: 99, screen: "puzzle", flags: Object.fromEntries(ch1.scenes.map(s => [E.getPuzzleSolvedFlagId(s), true])) }).screen === "finish");

// 5) uloženie kapitoly II: načítanie po F5 (zlá obrazovka v uložení sa opraví, ostane kapitola II)
const KEY2 = "mysterium-progress-v2:bratislava-chapter-2";
store.clear();
store.set(KEY2, JSON.stringify({ ...s3, screen: "finish" }));
const loaded = E.loadRepairedGameState(game, ch2.id);
check("F5 s „dohranou“ kapitolou II: znova karta, kapitola II", loaded?.screen === "intro" && loaded.currentChapterIndex === 1 && E.getPrologueStep(loaded) === "place" && JSON.parse(store.get(KEY2)).screen === "intro" && store.has(`${KEY2}-backup-before-repair`));
check("kapitola I sa pri tom nezapísala", !store.has("mysterium-progress-v2"));
store.clear();
store.set(KEY2, JSON.stringify(s2));
check("F5 na hláške: ostane hláška, uloženie sa neprepíše", E.getPrologueStep(E.loadRepairedGameState(game, ch2.id)) === "received" && store.get(KEY2) === JSON.stringify(s2) && store.size === 1);

// 6) kódy: kapitola II iba zástupný odtlačok, žiadne kódy častí
const code2 = unlockCodes.filter(c => c.target.chapterId === ch2.id);
check("kód kapitoly II: jeden, bez aktu, iba odtlačok", code2.length === 1 && !code2[0].target.actId && /^[0-9a-f]{64}$/.test(code2[0].codeHash));
check("KONTROLA-PRED-VYDANIM: skutočný kód kapitoly II pred predajom", /kapitol[ay] II[^\n]*(kód|odtlač)/i.test(read("docs/KONTROLA-PRED-VYDANIM.md")));

// 7) obrazovky a kód hry
const page = read("app/page.tsx"), screen = read("components/screens/ChapterPrologueScreen.tsx"), inv = read("components/screens/InventoryScreen.tsx"), zoom = read("components/items/ZoomPanViewer.tsx"), card = read("components/finale/NextPlaceCard.tsx"), menu = read("components/screens/ChapterMenuScreen.tsx");
check("page: bez scény sa nepoužije scéna (poistka), úvod kapitoly II aj pred „Som pri …“", /const currentScene: Scene \| undefined/.test(page) && /if \(!currentScene \|\| isPrologueActive\(currentChapter, gameState\)\)/.test(page) && page.includes("<ChapterPrologueScreen"));
check("page: „Späť do menu“ – menu kapitol, obrazovka landing (neukladá sa)", /onBackToMenu=\{\(\) => \{[\s\S]{0,300}setMenuView\(\{ view: "chapters" \}\)[\s\S]{0,80}updateGameScreen\("landing"\)/.test(page));
check("obrazovka úvodu: štyri kroky, karta s nadpisom h1 a tlačidlom späť", ["intro", "guardian", "received", "place"].every(s => screen.includes(`"${s}"`)) && screen.includes("isMainHeading") && screen.includes("onBackToMenu"));
check("Inventár: „Prezrieť“ pre kreslený predmet, okno so zväčšením", inv.includes("inventory-view-") && inv.includes("<ZoomPanViewer"));
check("prezretie: zväčšenie a posúvanie, bez otáčania", zoom.includes("setZoom") && zoom.includes("setOffset") && !/rotate|\bturn|flip/i.test(zoom.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "")));
check("karta miesta: popis cesty iba ak je v dátach", /\{nextPlace\.directions && \(/.test(card));
check("menu: „Mám kód časti“ iba pri kapitolách s kódmi častí", menu.includes("partCodeChapterIds.includes(chapter.id)"));

// 8) data/chapter-one/ bez zmeny
const changed = execFileSync("git", ["status", "--porcelain", "--", "data/chapter-one", "data/chapter-one.ts"], { cwd: ROOT, encoding: "utf8" }).trim();
const diffHead = execFileSync("git", ["diff", "--name-only", "HEAD", "--", "data/chapter-one", "data/chapter-one.ts"], { cwd: ROOT, encoding: "utf8" }).trim();
check("data/chapter-one/ a data/chapter-one.ts: bez zmeny", changed === "" && diffHead === "", changed || diffHead);

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
