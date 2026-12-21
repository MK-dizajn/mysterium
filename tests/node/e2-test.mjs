// Test kroku E2: úvodné video A a obrazovka „Vydaj sa k Michalskej bráne“ (dáta z kópie, zdrojáky a súbory priamo z projektu).
import { readFileSync, existsSync, statSync } from "node:fs";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "";
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const { getMapsSearchUrl, getFinaleMapsUrl, createNewGameState } = await import("./engine/index.ts");
const chapter = game.chapters[0];
const V = chapter.introVideo, A = chapter.arrival;

// 1) dáta videa A
check("video A: súbor, plagát, titulky", V?.videoSrc === "/videos/uvod-bratislava.mp4" && V?.posterSrc === "/videos/uvod-bratislava.poster.jpg" && V?.captionsSrc === "/videos/uvod-bratislava.sk.vtt");
check("video A: popis pre čítačku", V?.videoDescription === "Video: prelet nad Bratislavou až k Michalskej bráne. Hlas rozpráva o zmiznutom pátračovi.", V?.videoDescription);
check("video A: „Preskočiť“, príznak seen_intro_city_video", V?.skipLabel === "Preskočiť" && V?.seenFlagId === "seen_intro_city_video");
for (const key of ["videoSrc", "posterSrc", "captionsSrc"]) {
  const p = "public" + V?.[key];
  check(`súbor existuje: ${p}`, existsSync(ROOT + p) && statSync(ROOT + p).size > 0);
}
const mp4 = readFileSync(ROOT + "public/videos/uvod-bratislava.mp4");
check("video A: rýchly štart (hlavička moov pred dátami)", mp4.indexOf("moov") > 0 && mp4.indexOf("moov") < mp4.indexOf("mdat"), `${mp4.indexOf("moov")} < ${mp4.indexOf("mdat")}`);
check("video A: menej ako 50 MB (limit varovania GitHubu)", mp4.length < 50 * 1024 * 1024, `${(mp4.length / 1e6).toFixed(1)} MB`);
const vtt = read("public/videos/uvod-bratislava.sk.vtt");
check("titulky A: WEBVTT s 12 časťami", vtt.startsWith("WEBVTT") && (vtt.match(/-->/g) ?? []).length === 12, String((vtt.match(/-->/g) ?? []).length));

// 2) obrazovka „Vydaj sa k Michalskej bráne“
check("štítok „Prvá stopa“, nadpis", A?.label === "Prvá stopa" && A?.title === "Vydaj sa k Michalskej bráne");
check("pokyn", A?.text === "Posledná stopa pátrača sa končí pod Michalskou bránou. Postav sa pod jej oblúk a nájdi v dlažbe bronzový kruh.", A?.text);
check("náhradný text bez videa", A?.fallbackTitle === "Pátračov denník" && A?.fallbackText?.startsWith("Kedysi tu žil pátrač") && A?.fallbackText?.endsWith("Poslednú z nich nájdeš pod Michalskou bránou."));
check("„Otvoriť v mapách“, „Som pri bráne“", A?.mapsLabel === "Otvoriť v mapách" && A?.confirmLabel === "Som pri bráne");
check("odkaz do máp", getMapsSearchUrl(A.mapsQuery) === "https://www.google.com/maps/search/?api=1&query=Michalsk%C3%A1%20br%C3%A1na%2C%20Michalsk%C3%A1%20ulica%2C%20Bratislava", getMapsSearchUrl(A.mapsQuery));
check("odkaz do máp vo finále sa nezmenil", getFinaleMapsUrl({ name: "A b", address: "C" }) === "https://www.google.com/maps/search/?api=1&query=A%20b%2C%20C");
check("tri vety starého úvodu sú preč", !("introLines" in chapter) && !read("components/screens/IntroScreen.tsx").includes("introLines"));

// 3) uložený stav
const fresh = createNewGameState();
check("nová hra: príznak videa A ešte nie je (po „Začať odznova“ sa video ukáže)", !fresh.flags?.seen_intro_city_video);

// 4) zdrojáky
const page = read("app/page.tsx"), screen = read("components/screens/StoryVideoScreen.tsx") + read("components/ui/StoryVideo.tsx");
check("hra: video A iba bez príznaku, inak „Vydaj sa…“", page.includes("StoryVideoScreen") && /!gameState\.flags\[introVideo\.seenFlagId\]/.test(page));
check("hra: bez súboru sa príznak neukladá, ukáže sa náhradný text", page.includes("setIsIntroVideoUnavailable(true)") && page.includes("showFallbackText={isIntroVideoUnavailable}"));
check("obrazovka videa: StoryVideo, koniec aj „Preskočiť“ vedú ďalej", screen.includes("<StoryVideo") && screen.includes("onDone={onDone}") && /skipLabel/.test(screen));
// posledná verzia z 27. 10. 2026 (od G1, obnovené 21. 12.): spoločný prehrávač a tlačidlo na konci videa A
check("obrazovka videa: spoločný prehrávač StoryVideo", screen.includes("<StoryVideo") && screen.includes("endLabel={video.endLabel}"));
check("video A: po konci „Spustiť kapitolu“ (od G1)", V?.endLabel === "Spustiť kapitolu");
check("obrazovka videa: video na celú obrazovku, „Preskočiť“ vidno", /skipLabel/.test(screen) && /fixed inset-0|h-\[100dvh\]|100dvh/.test(screen));

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
