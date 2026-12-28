# Zoznam zvukov hry

Spoločný zoznam všetkých zvukov hry (kapitola I): kedy zaznejú a ako majú znieť, aby ich Miloš mohol pripraviť. Stav k 1. 12. 2026.

**Hra má 54 zvukov.**
- **23 je hotových** (19 ElevenLabs Sound Effects z 1. 12. 2026, `photo-piece-snap` a `weight-clink` dodané 8. 12. 2026, `candle-flame` a `paper-flip` z ElevenLabs Sound Effects dodané 9. 12. 2026). Zapnuté sú všetky okrem zvuku mesta (vypnutý rozhodnutím Miloša, 7. 12. 2026).
- `button-click` je voliteľný a nezapojený (v kapitole I jediný bez súboru).
- Kapitola II (22. 12. 2026): `stage-zone-lit` a `stage-all-lit` sú iba pripravené miesta v mini hre „Svetlá na javisku“, súbory ešte nie sú.
- Kapitola II (23. 12. 2026): `pipe-rotate`, `fountain-water-flow` a `fountain-coin-drop` sú iba pripravené miesta v mini hre „Oživ fontánu“, súbory ešte nie sú.
- Kapitola II (23. 12. 2026): `fountain-coin-insert` a `fountain-stone-slide` sú iba pripravené miesta pri obrade s mincou na spodnej obruči fontány, súbory ešte nie sú.
- Kapitola II (24. 12. 2026): `bridge-cable-tighten`, `bridge-deck-level` a `bridge-solved` sú iba pripravené miesta v mini hre „Napni laná“ (Most SNP), `cable-car-lever` a `cable-car-descend` pri lanovke s Tieňovou doskou III; súbory ešte nie sú.
- Kapitola II (27. 12. 2026): `star-link`, `star-wrong` a `star-map-done` sú iba pripravené miesta v mini hre „Hviezdna mapa“ (Sad Janka Kráľa), `seal-letter`, `seal-wax-pour`, `seal-press` a `seal-lift` pri pečatení listu; súbory ešte nie sú.
- Kapitola II (28. 12. 2026): `tracery-turn` a `tracery-aligned` sú iba pripravené miesta v mini hre „Kružba“ (Gotická veža), `tower-beam`, `tower-slit-open` a `tower-plate-slide` pri lúči s Tieňovou doskou IV; súbory ešte nie sú.
- Kapitola II (28. 12. 2026): `nonogram-fill`, `nonogram-cross`, `nonogram-wrong` a `nonogram-solved` sú iba pripravené miesta v mini hre „Pixelový znak“ (Starý most), `pixel-sign-glow` a `symbol-stamp` pri znaku na moste; súbory ešte nie sú.
- Kým súbor chýba alebo je prázdny, zvuk sa nespúšťa a nič sa nesťahuje (tiché miesto, `ready: false`).

## Spoločné pravidlá

- **Formát:** mp3, súbor priamo do priečinka `public/sounds/` (nie do podpriečinka) s presne takým názvom ako v tabuľke.
- **Začiatok:** bez ticha na začiatku (zvuk musí začať hneď, inak nesedí s pohybom na obrazovke).
- **Hlasitosť:** súbor normalizovať na rovnakú úroveň; jemnú hlasitosť v hre nastavuje stĺpec „Hlasitosť“ (0 až 1).
- **Licencia:** každý zvuk zapísať do `docs/MEDIA-LICENCIE.md` (zdroj, autor, licencia, či je povolené komerčné použitie).
- **Prepínač zvuku v lište:** všetky zvuky ho rešpektujú. Pri vypnutom zvuku nehrá nič, ani zvuk mesta.
- **Nahraté hlasy:**
  - krátke zvuky nikdy neznejú súčasne s nahratým hlasom (rozprávač, pátrač, Strážca) ani s videom s hlasom, vtedy sa nespustia,
  - zvuk pred videom Strážcu zaznie tesne pred ním a video začne až po ňom.
- **Zvuk mesta je vypnutý** rozhodnutím Miloša (7. 12. 2026): zvuk pozadia v hre nechceme, ruší pri hre.
  - Súbor `city-ambient.mp3` aj zapojenie ostávajú, v `lib/soundManager.ts` má `ready: false`, takže nehrá nikde (ani v menu) a nič sa nesťahuje.
  - Keby sa raz zapol: slučka tichšie na pozadí (hlasitosť 0,2), pri nahratom hlase a videu plynulo stíchne.
- **Programovo vyrobené zvuky sa nepoužijú:** prvá dávka (19 zvukov, vlastná syntéza, 23. 11. 2026) bola zamietnutá, lebo znie umelo.
- **Vypnuté animácie:** zvuky a vibrácie ostávajú, iba sa nehýbe obraz.
- **Po dodaní súboru:** v `lib/soundManager.ts` pri danom zvuku odstrániť `ready: false` (alebo o to požiadať) a vyskúšať na mobile.
- **Rovnaký súbor pre 2D aj 3D truhlicu:** obe verzie púšťajú zvuky v rovnakých chvíľach.

Stĺpec „Dĺžka“ je cieľová dĺžka zo zadania; pri hotových zvukoch je v stĺpci „Stav súboru“ skutočná dĺžka dodaného súboru.

## Hra a úlohy

| Súbor | Kedy zaznie | Ako má znieť | Dĺžka | Hlasitosť | Stav súboru | Zapojenie |
|---|---|---|---|---|---|---|
| `puzzle-success.mp3` | správna odpoveď v úlohe („Odpoveď potvrdená…“); od 7. 12. 2026 aj odomknutie kapitoly alebo aktu kódom („Odomknuté“), správne zadané ďalšie miesto vo finále a poskladaný obraz v posuvnom puzzle scény 2 | krátky jasný pozitívny tón, ako cvaknutie zámku s ťingom; nie fanfára | 0,4–0,7 s | 0,65 | hotový (0,31 s) | zapojený |
| `npc-message.mp3` | každá nová replika v písanom rozhovore so Strážcom; tesne pred videom Strážcu pri bráne (video začne 0,5 s po ňom, nie súčasne s hlasom) | tichý šuchot pergamenu alebo jemné cinknutie, „niekto prehovorí“ | 0,2–0,4 s | 0,45 | hotový (0,29 s) | zapojený |
| `digit-found.mp3` | v okne „Prezrieť“ sa objaví číslica (hľadanie číslice na predmete) | krátke svetlé cinknutie, objav | 0,4–0,8 s | 0,5 | hotový (0,68 s) | zapojený |
| `city-ambient.mp3` | zvuk mesta v pozadí počas hry (okrem úvodnej obrazovky, artefaktu a rozhovoru); pri nahratom hlase a videu stíchne | tiché staré mesto: kroky na dlažbe, vzdialené hlasy, holuby, bez hudby a bez áut; bez výrazných udalostí | 30–60 s, plynulá slučka (koniec nadväzuje na začiatok) | 0,2 | hotový (28,6 s) | **vypnutý** rozhodnutím Miloša (7. 12. 2026), nehrá nikde |
| `button-click.mp3` | ťuknutie na tlačidlo | veľmi krátke tiché ťuknutie | 0,05–0,1 s | 0,35 | chýba | voliteľný, nezapojený (pri každom ťuknutí by rušil; rozhodnutie z 23. 11. 2026) |

## Mini hry (scéna 9 a ďalšie)

| Súbor | Kedy zaznie | Ako má znieť | Dĺžka | Hlasitosť | Stav súboru | Zapojenie |
|---|---|---|---|---|---|---|
| `dial-click.mp3` | otočenie číselníka v mini hre o jeden krok (scéna 9); od 8. 12. 2026 aj otočenie krúžku kryptexu v scéne 4 (tlačidlo, ťah prstom, šípka); neskôr šifrovacie koliesko | suché mechanické cvaknutie kovu, ako zámok s kolieskami, tiché | 0,1–0,2 s | 0,5 | hotový (0,42 s) | zapojený (scény 4 a 9) |
| `minigame-wrong.mp3` | nesprávny pokus v mini hre (zlý dátum, zlé poradie, zlý rok na kryptexe); od 7. 12. 2026 aj zlá odpoveď v úlohe (aj blízka odpoveď, napríklad „Slavkovský mier“) | tlmený tupý úder, nie nepríjemný bzučiak | 0,3–0,4 s | 0,5 | hotový (0,18 s) | zapojený (scény 4 a 9, úlohy) |
| `hint-open.mp3` | otvorenie nápovedy v mini hre; od 7. 12. 2026 aj prečítanie nápovedy v úlohe („Prečítať ďalšiu poznámku“, „Ukázať odpoveď“) | šuchot papiera (otočenie strany zápisníka) | 0,3–0,5 s | 0,4 | hotový (0,43 s) | zapojený (mini hra, úlohy) |
| `compartment-open.mp3` | otvorenie tajnej schránky (pečať praskne, veko sa odklopí; v scéne 2 sa odsunie kameň, v scéne 4 sa rozostúpia koncovky kryptexu) | cvaknutie, škrípnutie pántu a krátke zvonenie, tajomné | 1,2–1,8 s | 0,7 | hotový (1,49 s) | zapojený (scény 2, 4 a 9) |
| `digit-reveal.mp3` | číslica sa vynorí zo schránky a vpíše do zápisníka; od 7. 12. 2026 aj objavený artefakt po vyriešení úlohy (okno „Tajomstvo odhalené“), keď sa rozbehne svetlo a čiastočky (0,45 s po otvorení okna, asi 1,15 s po správnej odpovedi; pri vypnutých animáciách hneď) | magický svetelný zvuk, trblietanie, končí čistým tónom | 1,0–1,5 s | 0,6 | hotový (1,03 s) | zapojený (scény 2, 4 a 9, artefakty) |
| `tile-slide.mp3` | posun dielika v posuvnom puzzle scény 2 (od 7. 12. 2026); neskôr aj položenie úlomku v scéne 7 | krátke šúchnutie dreva alebo kameňa | 0,2–0,3 s | 0,5 | hotový (0,42 s) | zapojený (scéna 2) |
| `minigame-correct-step.mp3` | správny čiastkový krok: v scéne 2 dielik dosadne na svoje miesto (namiesto `tile-slide`, od 7. 12. 2026); v scéne 4 krúžky kryptexu zapadnú pri správnom roku (od 8. 12. 2026); v scéne 3 sa váhy vyrovnajú (každé kolo, od 8. 12. 2026); neskôr správny symbol v poradí, nájdený rozdiel | jemný jasný tón, „ťing“ | 0,3 s | 0,5 | hotový (0,42 s) | zapojený (scény 2, 3 a 4) |
| `weight-clink.mp3` | závažie sa položí na misku lekárnických váh alebo sa z nej zoberie (scéna 3, od 8. 12. 2026; ťuknutie, ťah prstom aj „Zobrať späť“) | krátke cinknutie mosadzného závažia o kovovú misku | 0,2–0,4 s | 0,5 | hotový (0,33 s) | zapojený (scéna 3) |
| `candle-flame.mp3` | tajný atrament (scéna 5, od 9. 12. 2026): slučka, kým hráč ťahá sviečku po mape (prstom aj šípkami); zastaví sa po pustení, pri nahratom hlase a videu, vypnutým zvukom v lište; pri vypnutých animáciách sa nehrá | tiché praskanie plameňa sviečky, bez syčania | slučka 2–3 s | 0,3 | hotový (2,59 s) | zapojený (scéna 5) |
| `paper-flip.mp3` | tajný atrament (scéna 5, od 9. 12. 2026): obrátenie mapy na zadnú stranu | šuchot papiera pri otočení | 0,3–0,5 s | 0,4 | hotový (0,39 s) | zapojený (scéna 5) |

## Finále: fotografia

| Súbor | Kedy zaznie | Ako má znieť | Dĺžka | Hlasitosť | Stav súboru | Zapojenie |
|---|---|---|---|---|---|---|
| `photo-piece-snap.mp3` | útržok fotografie zapadne na svoje miesto pri skladaní (4×) | suché cvaknutie kartónu, ako keď sa fotka zasunie do rámika | 0,2–0,3 s | 0,5 | hotový (0,26 s, spracovaná verzia 8. 12. 2026) | zapojený |

## Kapitola II: Svetlá na javisku (scéna 1)

| Súbor | Kedy zaznie | Ako má znieť | Dĺžka | Hlasitosť | Stav súboru | Zapojenie |
|---|---|---|---|---|---|---|
| `stage-zone-lit.mp3` | štítok je na správnom pásme a pásmo priečelia sa rozsvieti (ťuknutím aj potiahnutím); pri zlom pásme znie `minigame-wrong` | tiché zapnutie divadelného reflektora: krátke cvaknutie a jemné zabzučanie | 0,3–0,6 s | 0,5 | chýba | pripravené miesto (`ready: false`), zapojené v kóde |
| `stage-all-lit.mp3` | rozsvieti sa posledné pásmo, svieti celé priečelie | krátky teplý akord alebo zvonivý tón, ako keď sa rozsvieti javisko | 1,0–1,5 s | 0,6 | chýba | pripravené miesto (`ready: false`), zapojené v kóde |

## Kapitola II: Oživ fontánu (scéna 2)

| Súbor | Kedy zaznie | Ako má znieť | Dĺžka | Hlasitosť | Stav súboru | Zapojenie |
|---|---|---|---|---|---|---|
| `pipe-rotate.mp3` | hráč otočí rúru alebo položí dielec z lišty do prázdneho poľa; pri pokazenom dielci znie `minigame-wrong` | krátke kovové cvaknutie, ako keď sa pootočí mosadzná rúra | 0,2–0,4 s | 0,4 | chýba | pripravené miesto (`ready: false`), zapojené v kóde |
| `fountain-water-flow.mp3` | voda dotečie až k výtoku a rozleje sa po rúrach | šumenie vody v rúrach, ktoré prejde do žblnkotu fontány | 1,0–1,5 s | 0,5 | chýba | pripravené miesto (`ready: false`), zapojené v kóde |
| `fountain-coin-drop.mp3` | minca dopadne do bazéna (po rozsvietení fontány) | cinknutie mince o kameň a tiché žbľnknutie do vody | 0,5–0,8 s | 0,6 | chýba | pripravené miesto (`ready: false`), zapojené v kóde |
| `fountain-coin-insert.mp3` | hráč vloží mincu do výklenku na spodnej obruči fontány (po mini hre) | cinknutie mince o kameň a krátke cvaknutie, ako keď zapadne do drážky | 0,3–0,6 s | 0,6 | chýba | pripravené miesto (`ready: false`), zapojené v kóde |
| `fountain-stone-slide.mp3` | kus bočnej steny obruče sa odsunie (asi 1,9 s po vložení mince) | tiché šúchanie kameňa o kameň | 0,6–0,9 s | 0,6 | chýba | pripravené miesto (`ready: false`), zapojené v kóde |
| `bridge-cable-tighten.mp3` | Most SNP, mini hra „Napni laná“: hráč napne lano (ťuknutie v schéme alebo v zozname lán) | krátke napnutie oceľového lana, tiché kovové zabrnknutie | 0,2–0,4 s | 0,4 | chýba | pripravené miesto (`ready: false`), zapojené v kóde |
| `bridge-deck-level.mp3` | po ťuknutí sa niektorý úsek mostovky vyrovná (namiesto `bridge-cable-tighten`) | jemné potvrdzujúce cvaknutie, ako keď niečo zapadne na miesto | 0,2–0,4 s | 0,4 | chýba | pripravené miesto (`ready: false`), zapojené v kóde |
| `bridge-solved.mp3` | celá mostovka leží rovno („Most je vyvážený.“; svetlá sa rozsvietia až v Histórii) | tiché zahučanie svetiel a krátky svetlý tón | 0,8–1,2 s | 0,6 | chýba | pripravené miesto (`ready: false`), zapojené v kóde |
| `cable-car-lever.mp3` | Most SNP, História miesta: po rozsvietení mosta sa kabínka uvoľní pod UFO (páka nie je, kabínka sa spustí sama) | kovové cvaknutie uvoľnenia | 0,2–0,4 s | 0,5 | chýba | pripravené miesto (`ready: false`), zapojené v kóde |
| `cable-car-descend.mp3` | mosadzná kabínka sa spúšťa po lane (asi 0,5 s po uvoľnení, trvá 1,4 s) | tiché šúchanie kladky po lane | 1,0–1,4 s | 0,5 | chýba | pripravené miesto (`ready: false`), zapojené v kóde |
| `star-link.mp3` | Sad Janka Kráľa, mini hra „Hviezdna mapa“: dve hviezdy sa správne spoja a čiara sa rozsvieti | jemné sklenené cinknutie | 0,2–0,4 s | 0,4 | chýba | pripravené miesto (`ready: false`), zapojené v kóde |
| `star-wrong.mp3` | hráč spojí dve hviezdy, ktoré náčrt nespája (čiara zhasne, bez pokuty) | tichý tlmený tón, nie výčitka | 0,2–0,3 s | 0,35 | chýba | pripravené miesto (`ready: false`), zapojené v kóde |
| `star-map-done.mp3` | všetky čiary súhvezdia svietia („Hviezdna mapa je hotová.“) | krátky svetlý akord, ako zažiarenie hviezd | 0,8–1,2 s | 0,6 | chýba | pripravené miesto (`ready: false`), zapojené v kóde |
| `seal-letter.mp3` | História miesta: z tmy sa objaví starý list (asi 0,6 s od začiatku) | šuchot rozkladaného starého papiera | 0,4–0,7 s | 0,4 | chýba | pripravené miesto (`ready: false`), zapojené v kóde |
| `seal-wax-pour.mp3` | na list kvapká a rozleje sa červený vosk (asi 1,7 s) | tiché hustejšie kvapnutie a syčanie teplého vosku | 1,0–1,5 s | 0,5 | chýba | pripravené miesto (`ready: false`), zapojené v kóde |
| `seal-press.mp3` | pečatidlo sa pritlačí do vosku a obraz sa jemne zatrasie (asi 3,9 s) | tupé mäkké pritlačenie kovu do vosku | 0,3–0,5 s | 0,6 | chýba | pripravené miesto (`ready: false`), zapojené v kóde |
| `seal-lift.mp3` | pečatidlo sa odlepí a zdvihne (asi 4,3 s) | krátke lepkavé odlepenie | 0,3–0,6 s | 0,5 | chýba | pripravené miesto (`ready: false`), zapojené v kóde |
| `tracery-turn.mp3` | mini hra „Kružba“: ťuknutie otočí kamenný prstenec (aj „Späť o krok“) | krátke trenie kameňa o kameň s tichým cvaknutím | 0,2–0,4 s | 0,4 | chýba | pripravené miesto (`ready: false`), zapojené v kóde |
| `tracery-aligned.mp3` | všetky prstence sú zarovnané („Kružba je zarovnaná.“) | hlboké kamenné zapadnutie a jemný svetlý tón | 0,8–1,2 s | 0,6 | chýba | pripravené miesto (`ready: false`), zapojené v kóde |
| `tower-beam.mp3` | História miesta: lúč svetla prejde oknom (asi 1,7 s od začiatku) | tichý narastajúci svetlý šum, bez melódie | 1,0–1,5 s | 0,5 | chýba | pripravené miesto (`ready: false`), zapojené v kóde |
| `tower-slit-open.mp3` | pod svetlým štvorlístkom sa v kameni otvorí škára (asi 3,9 s) | suché zaškrípanie a posun kameňa | 0,6–0,9 s | 0,6 | chýba | pripravené miesto (`ready: false`), zapojené v kóde |
| `tower-plate-slide.mp3` | zo škáry sa vysunie Tieňová doska IV (asi 4,8 s) | kovové kĺzanie mosadze po kameni | 1,0–1,4 s | 0,5 | chýba | pripravené miesto (`ready: false`), zapojené v kóde |
| `nonogram-fill.mp3` | mini hra „Pixelový znak“ (Starý most): ťuknutie vyfarbí políčko | krátke mäkké ťuknutie, ako pečiatka na papier | 0,1–0,2 s | 0,35 | chýba | pripravené miesto (`ready: false`), zapojené v kóde |
| `nonogram-cross.mp3` | ťuknutie dá alebo zmaže krížik | tiché škrtnutie ceruzkou | 0,1–0,2 s | 0,3 | chýba | pripravené miesto (`ready: false`), zapojené v kóde |
| `nonogram-wrong.mp3` | „Skontrolovať“, ale vzor ešte nesedí (bez trestu) | tlmený nízky ťuk, nie poplach | 0,2–0,4 s | 0,4 | chýba | pripravené miesto (`ready: false`), zapojené v kóde |
| `nonogram-solved.mp3` | „Znak je hotový.“ | jemný kovový zvon s doznením | 0,8–1,2 s | 0,6 | chýba | pripravené miesto (`ready: false`), zapojené v kóde |
| `pixel-sign-glow.mp3` | História miesta: políčka znaku sa rozsvecujú na oceľovej výplni mosta (asi 1,5 s od začiatku) | tichý narastajúci elektrický bzukot s jemným cinkaním | 1,5–2,0 s | 0,5 | chýba | pripravené miesto (`ready: false`), zapojené v kóde |
| `symbol-stamp.mp3` | znak sa vtlačí do Zápisníka symbolov (asi 5,8 s) | mäkké dupnutie pečiatky na papier | 0,3–0,5 s | 0,6 | chýba | pripravené miesto (`ready: false`), zapojené v kóde |

## Finále: truhlica (3D aj 2D)

Časy sú v sekundách od ťuknutia (otvorenie zámku trvá 1,1 s, otvorenie truhlice 4,5 s).

| Súbor | Kedy zaznie | Ako má znieť | Dĺžka | Hlasitosť | Stav súboru | Zapojenie |
|---|---|---|---|---|---|---|
| `chest-dial-click.mp3` | správny kód: kolieska zámku postupne zapadnú (0,08 / 0,18 / 0,28 s, spolu 3×) | jemné kovové cvaknutie kolieska | 0,05–0,1 s | 0,4 | hotový (0,24 s) | zapojený |
| `chest-lock-open.mp3` | pružina zámku cvakne a oblúk vyskočí (0,3 s); pri vypnutých animáciách hneď | výrazné kovové cvaknutie mosadzného zámku | 0,3–0,5 s | 0,7 | hotový (0,24 s) | zapojený |
| `chest-lock-wrong.mp3` | zlý kód zámku (zámok sa zatrasie) | tupé zadrhnutie, zámok nepovolí | 0,3–0,4 s | 0,6 | hotový (0,34 s) | zapojený |
| `chest-shine.mp3` | zlatý odlesk po otvorení zámku (0,6 s) a odlesk po útržku pri otvorení truhlice (3,9 s); od 7. 12. 2026 aj odmena na konci aktu (útržok fotografie, zložený Zlatý kľúč) pri zobrazení obrazovky – hlas Strážcu (akt I) sa spustí až o 0,8 s neskôr | krátke jemné trblietanie | 0,5–0,8 s | 0,5 | hotový (0,68 s) | zapojený (truhlica, koniec aktu) |
| `chest-hasp-release.mp3` | po treťom zámku sa odklopia železné spony (asi 1,1 s po otvorení posledného zámku) | ťažké železné cvaknutie a krátke vŕzganie | 0,5–0,8 s | 0,6 | hotový (0,57 s) | zapojený |
| `chest-key-insert.mp3` | Zlatý kľúč sa zasunie do dierky (0,6 s po ťuknutí na „Vložiť Zlatý kľúč“) | kovové šúchnutie kľúča do zámku | 0,4–0,6 s | 0,5 | hotový (0,76 s) | zapojený |
| `chest-key-turn.mp3` | kľúč sa otočí a cvakne (1,8 s) | ťažké cvaknutie starého zámku | 0,3–0,5 s | 0,6 | hotový (0,68 s) | zapojený |
| `chest-lid-creak.mp3` | veko sa začne dvíhať (2,1 s); pri vypnutých animáciách hneď po vložení kľúča | pomalé vŕzganie dreveného veka a pántov | 1,0–1,5 s | 0,6 | hotový (1,25 s) | zapojený |

## Prehľad stavu

- **Hotové (1. 12. 2026, ElevenLabs Sound Effects, komerčné podmienky NEOVERENÉ):** 19 zvukov.
  - Zapojených a znejúcich je 16 (zvuk mesta je vypnutý rozhodnutím Miloša, 7. 12. 2026).
  - Od 7. 12. 2026 znejú aj pri artefakte (`digit-reveal`), na konci aktu (`chest-shine`), pri odomknutí kódom a ďalšom mieste vo finále (`puzzle-success`), pri nápovede (`hint-open`) a zlej odpovedi v úlohe (`minigame-wrong`).
  - Bez zvuku zámerne ostáva záver kapitoly (sám sa spustí hlas #77), zápis č. 1 (hlas #8) a video Strážcu (má vlastný zvuk pred sebou).
  - `tile-slide` a `minigame-correct-step` sú od 7. 12. 2026 zapojené v posuvnom puzzle scény 2; po poskladaní obrazu zaznie `puzzle-success`.
  - Kryptex scény 4 (od 8. 12. 2026): `dial-click` pri otočení krúžku, `minigame-wrong` pri zlom roku, `minigame-correct-step` keď krúžky zapadnú, potom `compartment-open` a `digit-reveal`. `puzzle-success` tu zámerne neznie, aby sa za jednu sekundu neprekrývali tri zvuky.
- **`photo-piece-snap` (spracovaná verzia, 8. 12. 2026):**
  - meranie po dekódovaní v prehliadači: dĺžka 0,26 s (súbor podľa Miloša 0,31 s vrátane technickej výplne mp3), najhlasnejšie miesto −6,6 dB (hranica −15 dB splnená), priemer −26,2 dB, mono,
  - rozloženie: zvuk začína hneď (do 0,03 s) tichým nábehom −22 až −28 dB, hlavné cvaknutie je v čase 0,15–0,25 s (vrchol 0,21 s),
  - prvá dodaná verzia (nespracovaná, 0,49 s, 0,27 s ticha na začiatku) je nahradená,
  - nástroj a komerčné podmienky treba doplniť do `docs/MEDIA-LICENCIE.md`.
- **`weight-clink` (vlastný zvuk Miloša, dodaný 8. 12. 2026 o 16:10):**
  - meranie po dekódovaní v prehliadači: dĺžka 0,33 s, najhlasnejšie miesto −8,4 dB v čase 0,072 s (hranica −15 dB splnená), zvuk začína do 0,03 s, mono, súbor 12 115 B,
  - zaznie pri každom položení a zobratí závažia v lekárnických váhach (scéna 3); keď sa kolo vyrovná, zaznie aj `minigame-correct-step`,
  - nástroj a komerčné podmienky treba doplniť do `docs/MEDIA-LICENCIE.md`.
- Lekárnické váhy scény 3 (od 8. 12. 2026): `weight-clink` pri závaží, `minigame-correct-step` pri vyrovnaní, na konci `digit-reveal`. `compartment-open` tu neznie (váhy nemajú veko ani západku).
- **`candle-flame` a `paper-flip` (9. 12. 2026):**
  - vytvorené v ElevenLabs Sound Effects (9. 12. 2026), spracované Claudom; Miloš ich dal do `mysterium-zdroje\zvuky-nove\`, odtiaľ skopírované do `public/sounds/` (zhodné súbory),
  - `candle-flame`: 42 675 B, mono, 44,1 kHz, 128 kb/s, dĺžka 2,59 s; hrá ako slučka (hlasitosť 0,3),
  - `paper-flip`: 7 567 B, mono, 44,1 kHz, 128 kb/s, dĺžka 0,39 s (hlasitosť 0,4),
  - tajný atrament scény 5: `paper-flip` pri obrátení mapy, `candle-flame` počas ťahania sviečky, `minigame-correct-step` pri objavení čiary a vzoru, na konci `digit-reveal`. `compartment-open` tu neznie (mapa nemá veko).
- **Chýba iba** `button-click` (voliteľný, nezapojený). Všetky ostatné zvuky kapitoly I sú hotové.
- **Kapitola II:** chýbajú `stage-zone-lit` a `stage-all-lit` (pripravené miesta, 22. 12. 2026) a `pipe-rotate`, `fountain-water-flow`, `fountain-coin-drop`, `fountain-coin-insert`, `fountain-stone-slide` (pripravené miesta, 23. 12. 2026) a `bridge-cable-tighten`, `bridge-deck-level`, `bridge-solved`, `cable-car-lever`, `cable-car-descend` (pripravené miesta, 24. 12. 2026).
- **Na posúdenie na mobile:** niektoré dodané zvuky sú dlhšie alebo kratšie, než predpokladalo zadanie. Ak sa niektorý počúva dobre, netreba nič meniť:
  - dlhšie: `dial-click` a `chest-dial-click` (pri rýchlom otáčaní nasledujúce cvaknutie preruší predchádzajúce, nehrajú cez seba), `tile-slide`, `minigame-correct-step`, `chest-key-insert`, `chest-key-turn`,
  - kratšie: `puzzle-success`, `minigame-wrong`, `chest-lock-open`,
  - zvuk mesta trvá 28,6 s, zadanie bolo 30 až 60 s.
- **Vyradené (23. 11. 2026):** `artifact-unlock` a `chest-unlock`. Patrili starej truhlici konca aktu, ktorú hra nepoužíva. Ich prázdne súbory sú zmazané a nie sú ani v `lib/soundManager.ts`, ani v `docs/MEDIA-LICENCIE.md`.
