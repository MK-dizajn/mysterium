// Test kroku E3: video B (Strážca) namiesto písaného rozhovoru, náhrada rozhovorom (nahrádza test D3b).
// Dáta a engine z kópie, zdrojáky a súbory priamo z projektu.
import { readFileSync, existsSync, statSync } from "node:fs";
const ROOT = "C:/Users/milos/Documents/Projekty/mysterium/";
let failed = 0;
const check = (n, ok, d = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${n}${d ? " – " + d : ""}`); if (!ok) failed++; };
const read = p => existsSync(ROOT + p) ? readFileSync(ROOT + p, "utf8") : "";
const { mysteriumGame: game } = await import("./data/mysterium-game.ts");
const { applyGameActions, applyDialogueChoiceActions, createNewGameState } = await import("./engine/index.ts");
const chapter = game.chapters[0];
const scene = chapter.scenes[0];
const G = scene.guardianVideo, H = scene.noteHandover;

// 1) dáta videa B
check("video B: súbor, plagát, titulky", G?.videoSrc === "/videos/strazca-michalska-brana.mp4" && G?.posterSrc === "/videos/strazca-michalska-brana.poster.jpg" && G?.captionsSrc === "/videos/strazca-michalska-brana.sk.vtt");
check("video B: nadpis, „Preskočiť“", G?.title === "Strážca Michalskej brány" && G?.skipLabel === "Preskočiť");
check("video B: popis pre čítačku", G?.videoDescription === "Video: Strážca Michalskej brány ťa víta a podáva ti zažltnutý list od pátrača.", G?.videoDescription);
check("video B: príznak seen_guardian_handover_video (bez nového príznaku)", G?.seenFlagId === "seen_guardian_handover_video");
for (const key of ["videoSrc", "posterSrc", "captionsSrc"]) {
  const p = "public" + G?.[key];
  check(`súbor existuje: ${p}`, existsSync(ROOT + p) && statSync(ROOT + p).size > 0);
}
const mp4 = readFileSync(ROOT + "public/videos/strazca-michalska-brana.mp4");
check("video B: rýchly štart (moov pred mdat)", mp4.indexOf("moov") > 0 && mp4.indexOf("moov") < mp4.indexOf("mdat"));
check("video B: menej ako 10 MB (mobilné dáta pri bráne)", mp4.length < 10e6, `${(mp4.length / 1e6).toFixed(1)} MB`);
const vtt = read("public/videos/strazca-michalska-brana.sk.vtt");
const cues = vtt.split(/\r?\n\r?\n/).slice(1).map(b => b.split(/\r?\n/).filter(l => l && !/-->/.test(l)).join(" ")).filter(Boolean);
// nová verzia videa B (30,5 s): titulky v 10 častiach
check("titulky B: 10 častí, Strážcov monológ", vtt.startsWith("WEBVTT") && cues.length === 10 && cues[0] === "Videl som ťa prichádzať už zďaleka." && cues[9] === "Veľa šťastia, pátrač.", String(cues.length));

// 2) akcie po videu = akcie po rozhovore (+ príznak videa)
const dialogueChoice = scene.dialogues[0].nodes.flatMap(n => n.choices ?? []).find(c => c.id === "choice-ask-patrac");
const strip = a => a.filter(x => !(x.type === "setFlag" && x.flagId === G.seenFlagId));
check("akcie po videu: tie isté ako po rozhovore", JSON.stringify(strip(G.completeActions)) === JSON.stringify(dialogueChoice.actions));
check("akcie po videu: navyše iba príznak videa", G.completeActions.length === dialogueChoice.actions.length + 1 && G.completeActions.some(a => a.type === "setFlag" && a.flagId === G.seenFlagId));
const start = { ...createNewGameState(), screen: "puzzle" };
const afterVideo = applyGameActions(start, G.completeActions, chapter.quests);
check("po videu: rozhovor zapísaný, zápis v Inventári, úloha, obrazovka úlohy", afterVideo.flags.talked_to_michalska_guardian && afterVideo.flags.seen_guardian_handover_video && afterVideo.inventory.some(i => i.id === "detective-note-nulty-bod") && afterVideo.quests.some(q => q.questId === "quest-golden-key") && afterVideo.screen === "puzzle");
check("po videu: zápis ešte neprečítaný", !afterVideo.flags.read_detective_note_nulty_bod);
check("dvakrát po sebe: zápis v Inventári iba raz", applyGameActions(afterVideo, G.completeActions, chapter.quests).inventory.filter(i => i.id === "detective-note-nulty-bod").length === 1);
const afterDialogue = applyDialogueChoiceActions(start, dialogueChoice, chapter.quests);
check("rozhovor (náhrada) funguje ako doteraz, bez príznaku videa", afterDialogue.flags.talked_to_michalska_guardian && !afterDialogue.flags.seen_guardian_handover_video);

// 3) náhrada: písaný rozhovor a odovzdanie textom
check("náhrada: „Brána mlčí…“ a „Osloviť Strážcu“ ostávajú", scene.npcGate?.title === "Brána mlčí..." && scene.npcGate?.buttonLabel === "Osloviť Strážcu");
check("náhrada: odovzdanie textom bez videa", H?.text?.startsWith("Strážca sa na chvíľu odmlčí.") && H?.viewNoteLabel === "Prezrieť zápis" && H?.closeNoteLabel === "Zavrieť" && !("videoSrc" in H) && !("seenFlagId" in H));
check("starý krok „handover-note“ ostal pre staré uloženia", scene.dialogues[0].nodes.some(n => n.id === "handover-note"));

// 4) zdrojáky
const flow = read("components/game/PuzzleFlow.tsx"), handover = read("components/screens/NoteHandoverScreen.tsx");
check("poradie: video B pred „Brána mlčí“, bez súboru rozhovor", flow.indexOf("<StoryVideoScreen") > 0 && flow.indexOf("<StoryVideoScreen") < flow.indexOf("npcGate.title") && flow.includes("setIsGuardianVideoUnavailable(true)"));
check("po videu: papier hneď, bez odovzdania textom", /isGuardianVideoSeen \? undefined : scene\.noteHandover/.test(flow));
check("obrazovka odovzdania: iba text, bez videa", !handover.includes("StoryVideo") && handover.includes("viewNoteLabel"));
check("spoločná obrazovka videa pre úvod aj Strážcu", read("app/page.tsx").includes("<StoryVideoScreen") && !existsSync(ROOT + "components/screens/IntroVideoScreen.tsx"));
check("prehrávač: titulky, náhrada pri nedostupnom videu (onUnavailable)", (() => { const v = read("components/ui/StoryVideo.tsx"); return /kind="captions"/.test(v) && /onUnavailable/.test(v); })());
// posledná verzia z 27. 10. 2026 (od G1, obnovené 21. 12.)
check("poradie: video B pred „Brána mlčí“ (na celú obrazovku, bez lišty hry), bez súboru rozhovor", flow.indexOf("<StoryVideoScreen") > 0 && flow.indexOf("<StoryVideoScreen") < flow.indexOf("<GameLayout") && flow.includes("setIsGuardianVideoUnavailable(true)"));
check("prehrávač (od G1): titulky kreslí hra, chyba súboru vedie na náhradu", (() => { const v = read("components/ui/StoryVideo.tsx"); return /kind="captions"/.test(v) && /track\.mode = "hidden"/.test(v) && /onError=\{onUnavailable\}/.test(v); })());
check("video B: bez tlačidla na konci (hneď zápis)", !G?.endLabel);

// 5) dokumenty
const media = read("docs/MEDIA-LICENCIE.md"), release = read("docs/KONTROLA-PRED-VYDANIM.md");
check("licencie: video B, hlas „Andrej - Mild, Calm“, NEOVERENÉ", media.includes("strazca-michalska-brana.mp4") && media.includes("Andrej - Mild, Calm") && media.includes("NEOVERENÉ"));
check("licencie: video A, hlas „Peter“, Veo 3.1", media.includes("hlas „Peter“") && media.includes("Veo 3.1"));
check("kontrola pred vydaním: podmienky obrazu, hlasu a fotky", release.includes("komerčné podmienky obrazu") && release.includes("komerčné podmienky hlasu") && release.includes("východiskové fotky"));

console.log(failed ? `TEST: ${failed} chýb` : "TEST: všetko OK");
