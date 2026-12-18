// Oprava 2: odmerané súradnice zastávok a odkazy „Otvoriť v mapách“ (https://www.google.com/maps?q=šírka,dĺžka).
import { readFileSync, existsSync } from "node:fs";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "";
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const E = await import("./engine/index.ts");
const ch = game.chapters[0];

// súradnice odmerané Milošom v Google Maps (21. 11. 2026)
const EXPECTED = [
  ["michalska-brana", "48.145136", "17.106789"],
  ["tajna-stopa-michalska", "48.145179", "17.106679"],
  ["lekaren-u-salvatora", "48.141446", "17.105571"],
  ["venturska-brana-spomienok", "48.1423873", "17.1063151"],
  ["mirbachov-palac", "48.1448137", "17.1078713"],
  ["stara-radnica", "48.1438731", "17.1086841"],
  ["maximilianova-fontana", "48.143377", "17.108169"],
  ["primacialny-palac", "48.1439145", "17.1096556"],
  [ch.scenes[8].id, "48.1439145", "17.1096556"],
];
const PLACE_POINT = ["48.142235", "17.109815"];
const URL_SHAPE = /^https:\/\/www\.google\.com\/maps\?q=-?\d{1,2}\.\d+,-?\d{1,3}\.\d+$/;

check("engine: getMapPointUrl a getSceneMapsUrl existujú", typeof E.getMapPointUrl === "function" && typeof E.getSceneMapsUrl === "function");
const mapUrl = p => (typeof E.getMapPointUrl === "function" ? E.getMapPointUrl(p) : "");
const sceneUrl = s => (typeof E.getSceneMapsUrl === "function" ? E.getSceneMapsUrl(s) : undefined);

// každá zastávka: správne súradnice a odkaz presne na jej bod
for (const [i, [id, lat, lng]] of EXPECTED.entries()) {
  const scene = ch.scenes[i];
  const want = `https://www.google.com/maps?q=${lat},${lng}`;
  check(`scéna ${i + 1} (${id}): súradnice ${lat}, ${lng}`, scene?.id === id && scene.mapPoint?.lat === Number(lat) && scene.mapPoint?.lng === Number(lng), JSON.stringify(scene?.mapPoint));
  const got = sceneUrl(scene);
  check(`scéna ${i + 1}: odkaz má správny tvar a ukazuje na jej bod`, URL_SHAPE.test(got ?? "") && got === want, got);
}
check("scéna 10 (Pátračov denník) nemá miesto ani odkaz", !("mapPoint" in ch.scenes[9]) && sceneUrl(ch.scenes[9]) === null);
check("scény 8 a 9 ukazujú na ten istý bod (Primaciálny palác)", sceneUrl(ch.scenes[7]) === sceneUrl(ch.scenes[8]));
const allUrls = ch.scenes.slice(0, 7).map(sceneUrl);
check("scény 1 až 8 majú každá iný bod", new Set(allUrls.concat(sceneUrl(ch.scenes[7]))).size === 8);

// finále: ďalšie miesto pri hlavnom vstupe historickej budovy
const np = ch.finale.nextPlace;
check("finále: ďalšie miesto má súradnice hlavného vstupu", np.mapPoint?.lat === Number(PLACE_POINT[0]) && np.mapPoint?.lng === Number(PLACE_POINT[1]), JSON.stringify(np.mapPoint));
const finaleUrl = E.getFinaleMapsUrl(np);
check("finále: odkaz má správny tvar a ukazuje na ďalšie miesto", URL_SHAPE.test(finaleUrl) && finaleUrl === `https://www.google.com/maps?q=${PLACE_POINT[0]},${PLACE_POINT[1]}`, finaleUrl);

// bez súradníc: pri scéne sa odkaz neukáže, vo finále ostane hľadanie podľa názvu
check("zastávka bez súradníc nemá odkaz", sceneUrl({ ...ch.scenes[0], mapPoint: null }) === null && sceneUrl({ ...ch.scenes[0], mapPoint: undefined }) === null && sceneUrl(undefined) === null);
check("finále bez súradníc: hľadanie podľa názvu (ako doteraz)", E.getFinaleMapsUrl({ ...np, mapPoint: null }).startsWith("https://www.google.com/maps/search/?api=1&query="));
check("tvar odkazu: šírka a dĺžka presne ako odmerané (bez zaokrúhlenia)", mapUrl({ lat: 48.1423873, lng: 17.1063151 }) === "https://www.google.com/maps?q=48.1423873,17.1063151");

// zapojenie v obrazovkách
const routeHint = read("components/ui/RouteHint.tsx");
check("„Ukáž cestu“: odkaz v rozbalenej ceste, iba keď je bod, v novom okne", /mapUrl/.test(routeHint) && /\{mapUrl && \(/.test(routeHint) && /target="_blank"/.test(routeHint) && /rel="noopener noreferrer"/.test(routeHint));
const puzzle = read("components/screens/PuzzleScreen.tsx");
check("úloha: „Ukáž cestu“ ukazuje na bod tejto zastávky", /mapUrl=\{getSceneMapsUrl\(scene\)/.test(puzzle));
const history = read("components/screens/HistoryScreen.tsx");
check("„Ďalšia stopa“: odkaz na bod nasledujúcej zastávky", /nextScene/.test(history) && /mapUrl=\{getSceneMapsUrl\(nextScene\)/.test(history));
const intro = read("components/screens/IntroScreen.tsx");
check("úvod: „Otvoriť v mapách“ na bod zastávky, inak hľadanie podľa názvu", /mapPoint \? getMapPointUrl\(mapPoint\) : getMapsSearchUrl\(arrival\.mapsQuery\)/.test(intro) && /target="_blank"/.test(intro));
const label = read("data/chapter-one.ts");
check("text odkazu v dátach: „Otvoriť v mapách“", /routeMapsLabel: "Otvoriť v mapách"/.test(label));

// hra stále nezisťuje polohu
const code = ["engine/finale.ts", "engine/index.ts", "components/ui/RouteHint.tsx", "components/screens/IntroScreen.tsx", "components/screens/HistoryScreen.tsx", "components/screens/PuzzleScreen.tsx", "components/finale/NextPlaceCard.tsx", "app/page.tsx"].map(read).join("\n");
check("hra nezisťuje polohu telefónu (žiadna kontrola GPS)", !/navigator\.geolocation|watchPosition|getCurrentPosition/.test(code));

// súpis miest
const miesta = read("docs/SUPIS-MIEST.md");
check("súpis miest: všetky odmerané súradnice zapísané", EXPECTED.concat([["miesto", ...PLACE_POINT]]).every(([, lat, lng]) => miesta.includes(`${lat}, ${lng}`)));
check("súpis miest: odkaz každej zastávky", EXPECTED.concat([["miesto", ...PLACE_POINT]]).every(([, lat, lng]) => miesta.includes(`https://www.google.com/maps?q=${lat},${lng}`)));

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
