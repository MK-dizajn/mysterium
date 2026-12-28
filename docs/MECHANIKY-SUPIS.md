# Súpis mechaník – ako hra dnes dáva číslice a kódy (kapitola I)

Stav k 20. 11. 2026. Dokument opisuje, čo hra **robí dnes**. Návrh zmien je v `docs/NAVRH-MINIHIER.md`.

## Ako to funguje v skratke

1. Hráč príde na miesto a vyrieši **úlohu**: zapíše odpoveď (napríklad „Viedeň“). Odpoveď vidí na mieste.
2. Za vyriešenie dostane **body** a **predmet** (napríklad žetón, kus mapy, zub kľúča).
3. V predmete je ukrytá **jedna číslica**. Hráč ju objaví v okne **„Prezrieť“**: otáča predmetom, ťuká na detaily alebo na slovo.
4. Číslica sa sama zapíše do **zápisníka kódov**.
5. Po troch scénach (jeden **akt**) má hráč tri číslice, teda kód jedného **zámku truhlice**.
6. Vo finále otvorí truhlicu: tri zámky (I, II, III) po tri číslice a nakoniec vloží **Zlatý kľúč** zložený z troch zubov.

Číslicu dáva 9 scén (1 až 9). **Scéna 10 číslicu nedáva.** Dá celý Zlatý kľúč, ktorý sa vkladá do truhlice po troch zámkoch.

## Scény 1 až 10

### Scéna 1 – Michalská brána (Akt I)

| | |
|---|---|
| Čo hráč robí na mieste | Stojí pod bránou pri bronzovom kruhu v dlažbe so vzdialenosťami do miest sveta. |
| Úloha a odpoveď | „Zapíš názov mesta, ku ktorému vedie najkratšia cesta.“ → **Viedeň** (aj „Vienna“, „Wien“) |
| Predmet | Žetón nultého kilometra |
| Mechanika číslice | **Otáčanie a hľadanie (hotspot):** žetón treba otočiť a nájsť vyrytú číslicu na hrane. |
| Číslica | číslica (v kóde) (zámok I, 1. miesto) |
| Kde sa ukáže | na hrane žetónu (v 3D po otočení, v 2D po prepnutí strany) |
| Nápovedy v okne „Prezrieť“ | po 20 s nečinnosti nápoveda „Skús predmet otočiť a pozrieť si ho zblízka.“ a miesto sa rozžiari, po 40 s tlačidlo „Ukáž číslicu“ |
| Nápovedy k úlohe | 3 (posledná prezradí odpoveď) |
| Body | 100 za úlohu, každá prečítaná nápoveda −20 (najmenej 20) |

### Scéna 2 – Najužší dom (Akt I)

| | |
|---|---|
| Čo hráč robí na mieste | Hľadá najužší dom pri bráne a jeho číslo. |
| Úloha a odpoveď | „Zapíš orientačné číslo najužšieho domu.“ → **15** |
| Predmet | Kus mapy: staré mesto |
| Mechanika číslice | **Mini hra „Posuvné puzzle“ (od 7. 12. 2026, krok M2):** obraz Michalskej veže s bránou a najužšieho domu je rozstrihaný na 3 × 3 dieliky (jeden chýba), hráč ich posúva ťuknutím, ťahom prstom aj klávesnicou. Na dielikoch sa ukážu písmená A až H. Po poskladaní sa v múre odsunie kameň a vo výklenku leží mosadzný žetón s vyrytou číslicou; po hre ostane otvorený výklenok ako pokojný obrázok. Zvuky `tile-slide` (posun), `minigame-correct-step` (dielik na svojom mieste), `compartment-open`, `digit-reveal`. Staršie ťukanie na veže na mape v dátach ostalo, kým mini hra beží, nepoužíva sa. |
| Číslica | číslica (v kóde) (zámok I, 2. miesto) |
| Kde sa ukáže | na žetóne vo výklenku po poskladaní obrazu |
| Nápovedy v okne „Prezrieť“ | 3 nápovedy mini hry zadarmo (1. začni rohom s bránou, 2. kam patrí úzky dom a dlažba, 3. písmená A až H na dielikoch), „Preskočiť (−10 bodov)“ po 3 nápovedách alebo 2 minútach, pre čítačku skryté preskočenie bez pokuty |
| Nápovedy k úlohe | 3 |
| Body | 100 / −20 za nápovedu |

### Scéna 3 – Lekáreň U Salvátora (Akt I)

| | |
|---|---|
| Čo hráč robí na mieste | Počíta krídlatých anjelikov pri tabuliach s názvom lekárne nad výkladmi a násobí ich počtom tabúľ (od 8. 12. 2026; latinský nápis na fasáde nie je). |
| Úloha a odpoveď | „Spočítaj všetkých anjelikov, ktorí držia tabule s názvom lekárne, a vynásob ich počet počtom týchto tabúľ. Aký je výsledok?“ → **18** (počty anjelikov a tabúľ nesmú byť v žiadnom texte hry) |
| Predmet | Pátračova strana z denníka |
| Mechanika číslice | **Mini hra „Lekárnické váhy“ (od 8. 12. 2026, krok M4):** na ľavej miske je liečivá látka so známou hmotnosťou, hráč kladie závažia 2, 5, 7 a 10 drachiem na pravú misku (ťuknutím, ťahom prstom, „Zobrať späť“), kým sa ramienko nevyrovná. Tri kolá: šalvia, harmanček, myrha. Po poslednom kole sa pravá miska nadvihne a na jej dne je vyrytá číslica; po hre ostane ako pokojný obrázok. Zvuky `weight-clink` (závažie), `minigame-correct-step` (vyrovnanie), `digit-reveal`. Na rube listu je namiesto číslice veta „Zvyšok prezradia váhy.“ |
| Číslica | číslica (v kóde) (zámok I, 3. miesto) |
| Nápovedy v okne „Prezrieť“ | 3 nápovedy mini hry zadarmo (tretia prezradí závažia každého kola), „Preskočiť (−10 bodov)“ po 3 nápovedách alebo 2 minútach, skryté preskočenie bez pokuty pre čítačku |
| Nápovedy k úlohe | 2 |
| Body | 100 / −20 |

### Scéna 4 – Academia Istropolitana (Akt II)

| | |
|---|---|
| Čo hráč robí na mieste | Hľadá pamätnú tabuľu na Ventúrskej ulici. |
| Úloha a odpoveď | „Zadaj meno panovníka, ktorý školu založil.“ → **Matej Korvín** |
| Predmet | Pečať vzdelanosti |
| Mechanika číslice | **Počítanie ťukaním:** lúče okolo koruny na pečati. |
| Číslica | číslica (v kóde) (zámok II, 1. miesto) |
| Nápovedy v okne „Prezrieť“ | 20 s / 40 s / 60 s ako pri scéne 2 |
| Nápovedy k úlohe | 2 |
| Body | 100 / −20 |

### Scéna 5 – Mirbachov palác (Akt II)

| | |
|---|---|
| Čo hráč robí na mieste | Pozerá na erb pod korunou hore na priečelí. |
| Úloha a odpoveď | „Zadaj, čo sa nachádza pod korunou.“ → **erb** (aj „znak“) |
| Predmet | Kus mapy: námestie |
| Mechanika číslice | **Mini hra „Tajný atrament“ (od 9. 12. 2026):** hráč obráti mapu (ťuknutím, ťahom prstom alebo myšou po prednej strane alebo „Obrátiť mapu“, zvuk `paper-flip`; na prednej strane je nápoveda „Ťukni a obráť mapu“ so šípkou) a ťahá sviečku prstom po zadnej strane, alebo ju posúva šípkami. Predná strana má rovnaký starý papier ako zadná (zrkadlový natrhnutý okraj, prehyby, škvrny). Plameň je asi 1,5 cm nad prstom; pri prvom dotyku prstom to na 3 s pripomenie nápoveda „Plameň je nad prstom“. Kde plameň prejde, papier jemne zhnedne (stopa tepla všade rovnaká, čiaru neprezradí); kde je skrytý atrament, objaví sa tmavší (pri dlhšom teple ešte tmavší): najprv hnedá prerušovaná čiara, po nej veterná ružica v pravej dolnej štvrtine a nakoniec stred ružice. Pri čiare a vzore zaznie `minigame-correct-step`, krátka vibrácia a oznámenie pre čítačku. Po zohriatí stredu sa v ňom vynorí číslica (`digit-reveal`); stred s číslicou sa počas hry nekreslí vôbec. Počas ťahania praská `candle-flame` (slučka, pri vypnutých animáciách nie). Po hre ostane pokojný obrázok celej kresby. Staršie ťuknutie na zadnú stranu mapy ostalo v dátach, kým mini hra beží, nepoužíva sa. |
| Číslica | číslica (v kóde) (zámok II, 2. miesto) |
| Nápovedy v okne „Prezrieť“ | 3 nápovedy mini hry zadarmo (tretia ukáže, kde ťahať, a jemne rozžiari stred ružice), „Preskočiť (−10 bodov)“ po 3 nápovedách alebo 2 minútach, pre čítačku skryté preskočenie bez pokuty; po F5 ostane obrátenie, objavené miesta aj prečítané nápovedy |
| Nápovedy k úlohe | 2 |
| Body | 100 / −20 |

### Scéna 6 – Stará radnica (Akt II)

| | |
|---|---|
| Čo hráč robí na mieste | Hľadá delovú guľu zamurovanú vo veži radnice. |
| Úloha a odpoveď | „Zadaj, aký predmet zostal v stene veže.“ → **delová guľa** |
| Predmet | Nahrávka Strážcu (prepis jeho slov) |
| Mechanika číslice | **Slovo v prepise (transcript), od 9. 12. 2026:** každé slovo prepisu sa dá ťuknúť a všetky vyzerajú rovnako, nič nie je zvýraznené ani nežiari. Hráč musí hľadané slovo (číslovku) nájsť sám. Ťuknutie na iné slovo nerobí nič a nemá pokutu. Správne slovo zozelenie, zaznie `digit-found` a číslica sa zapíše do zápisníka. V prepise ostane iba slovo, bez zátvorky s číslicou. Zelené okienko s číslicou ostáva ako pri ostatných predmetoch. Pod prepisom je pokyn „Ťukni na slovo, ktoré pátrač chcel, aby si si zapamätal.“ Čítačka po nájdení oznámi „Našiel si číslovku. Zapísané do zápisníka kódov.“ (bez číslice). |
| Číslica | číslica (v kóde) (zámok II, 3. miesto) |
| Nápovedy v okne „Prezrieť“ | 20 s: „Strážca opakuje pátračove slová. Jedno z nich nesie viac, než sa zdá.“; 40 s: „Hľadaj vo vete, ktorú povedal pátrač. Ťukni na slovo, ktoré niečo počíta.“; 60 s: „Preskočiť (−10 bodov)“ ukáže a zapíše číslicu |
| Nápovedy k úlohe | 2 |
| Body | 100 / −20 |

### Scéna 7 – Maximiliánova fontána (Akt III)

| | |
|---|---|
| Čo hráč robí na mieste | Pozerá na rytiera na vrchole fontány. |
| Úloha a odpoveď | „Zadaj, čo má postava oblečené na ochranu v boji.“ → **brnenie** (aj „zbroj“) |
| Predmet | Prvý zub Zlatého kľúča |
| Mechanika číslice | **Počítanie ťukaním:** zárezy na hranách zubu. |
| Číslica | číslica (v kóde) (zámok III, 1. miesto) |
| Nápovedy v okne „Prezrieť“ | 20 s / 40 s / 60 s |
| Nápovedy k úlohe | 2 |
| Body | 100 / −20 |

### Scéna 8 – Primaciálny palác (Akt III)

| | |
|---|---|
| Čo hráč robí na mieste | Hľadá na fasáde dve detské postavy s písmenami. |
| Úloha a odpoveď | „Zadaj obe písmená v poradí zľava doprava.“ → **C I** |
| Predmet | Druhý zub Zlatého kľúča |
| Mechanika číslice | **Počítanie ťukaním:** zárezy na zube. |
| Číslica | číslica (v kóde) (zámok III, 2. miesto) |
| Nápovedy v okne „Prezrieť“ | 20 s / 40 s / 60 s |
| Nápovedy k úlohe | 2 |
| Body | 100 / −20 |

### Scéna 9 – Primaciálny palác, Bratislavský mier (Akt III)

| | |
|---|---|
| Čo hráč robí na mieste | Číta pamätnú tabuľu na stene paláca (26. XII. 1805). |
| Úloha a odpoveď | „Zapíš, aký mier sa v tomto paláci podpísal.“ → **Bratislavský mier** (pri „Slavkovský mier“ vlastná hláška) |
| Predmet | Tretí zub Zlatého kľúča |
| Mechanika číslice | **Počítanie ťukaním:** zárezy na zube. |
| Číslica | číslica (v kóde) (zámok III, 3. miesto) |
| Nápovedy v okne „Prezrieť“ | 20 s / 40 s / 60 s |
| Nápovedy k úlohe | 2 |
| Body | 100 / −20 |

### Scéna 10 – Pátračov denník (Akt III)

| | |
|---|---|
| Čo hráč robí na mieste | Ostáva pri Primaciálnom paláci a spája všetky stopy. |
| Úloha a odpoveď | „Zadaj dvoma slovami, čo všetky stopy spoločne uchovávajú.“ → **pamäť mesta** |
| Predmet | Celý Zlatý prešporský kľúč (bez číslice) |
| Mechanika | **Skladanie kľúča:** na konci aktu III sa tri zuby animovane zložia do kľúča. |
| Body | 100 / −20 a navyše **10** za splnenú úlohu (quest) „Zlatý kľúč“ |

**Najviac bodov:** 10 × 100 + 10 = **1010**.

## Spoločné časti

### Dátový model (kde je čo zapísané)

- **Scéna** (`data/chapter-one/<miesto>.ts`):
  - úvodný text a hlas,
  - zadanie úlohy (`investigation`),
  - úloha (`puzzle`: pole na odpoveď, prijaté odpovede, nápovedy, blízke odpovede),
  - príbeh miesta, artefakt, cesta na ďalšie miesto,
  - **udalosti**: po vyriešení úlohy pribudne predmet.
- **Predmet** (v udalosti scény):
  - názov, opis,
  - **`secretCode`** – číslica,
  - **`evidenceOrder`** – poradie v kóde,
  - `actId` – zámok,
  - **`inspect`** – ako sa číslica hľadá v okne „Prezrieť“:
    - `kind`: `hotspot` (miesto na predmete), `count` (počítanie prvkov) alebo `transcript` (slovo v texte; všetky slová ťukateľné a rovnaké, hľadané slovo nie je zvýraznené),
    - `art`: ktorý obrázok predmetu sa nakreslí (žetón, strana denníka, mapa, pečať, zub kľúča),
    - texty: úvod, nápoveda, druhá nápoveda, text po objavení,
    - `timing`: kedy sa ukážu nápovedy a „Ukáž číslicu“,
    - `countPoints`: kde ležia prvky na počítanie (ich počet = číslica).
- **Obrázky predmetov** sú nakreslené v kóde (SVG v `components/items/art/`), nie ako súbory.

### Okno „Prezrieť“ (`components/items/ItemInspector.tsx`)

- Otvorí sa po vyriešení úlohy (obrazovka príbehu miesta, „Nový predmet“), z Inventára alebo zo zápisníka pri truhlici.
- **3D:** predmet sa dá otáčať prstom (knižnica Three.js, ktorú hra už má).
- **2D záloha:** ak prehliadač nevie 3D (WebGL), ak 3D spadne alebo pri skrytom prepínači `?bez3d` sa ukáže kreslený obrázok s tlačidlom na otočenie strany.
- **Vypnuté animácie:** bez pohybu a zábleskov.
- **Čítačka obrazovky:** každé miesto a prvok má popis, okno je dialóg.
- **Nápovedy podľa nečinnosti:** časovač sa spustí pri otvorení a po každom ťuknutí začne odznova.
- **„Ukáž číslicu“** odhalí číslicu bez hľadania. Hra si to zapamätá (`revealedCodeItemIds`), **ale skóre to neznižuje**.

### Zápisník kódov (`components/ui/CodeNotebook.tsx`, `engine/codeNotebook.ts`)

- Tri riadky: Zámok I, II, III. V každom sú tri miesta podľa `evidenceOrder`.
- Nájdená číslica sa zapíše sama (`foundCodeItemIds`). Nenájdená ostáva „?“ a pri truhlici má tlačidlo „Prezrieť“.
- Kód zámku tvoria číslice troch predmetov aktu v poradí `evidenceOrder`. Celé kódy zámkov sa do dokumentov nepíšu, vyplývajú z dát hry.

### Truhlica a zámky (`components/screens/FinaleChestScreen.tsx`, `components/finale/chest3d/`)

- Jedna truhlica s tromi zámkami, ktoré sa otvárajú v poradí I → II → III.
- Každý zámok má tri kolieska. Hráč nastaví číslice zo zápisníka a ťukne na „Odomknúť zámok“.
- Zlý kód: zámok sa zatrasie, nič sa neuloží. Dobrý kód: zámok sa otvorí a uloží sa.
- Po troch zámkoch: „Vložiť Zlatý kľúč“, animácia otvorenia, štvrtý útržok fotografie.
- 3D truhlica s 2D zálohou a ovládaním pre klávesnicu a čítačku.

### Skóre

- Za úlohu 100 bodov, každá prečítaná nápoveda −20, najmenej 20.
- Úloha „Zlatý kľúč“ +10. Najviac 1010.
- Hľadanie číslice v okne „Prezrieť“ ani „Ukáž číslicu“ skóre neovplyvní.

### Uloženie

- Kľúč `mysterium-progress-v2` v prehliadači (kapitola I).
- **Uloženie po kapitolách (krok 1b, 21. 12. 2026):** každá kapitola má vlastné uloženie. Kapitola I ostáva pod `mysterium-progress-v2`, ďalšie kapitoly pod `mysterium-progress-v2:<id kapitoly>` (rovnaký tvar). Začatie inej kapitoly neprepíše kapitolu I.
- **Posledná hraná kapitola:** `mysterium-active-chapter-v1` (`{ version: 1, chapterId }`), podľa nej „Pokračovať v kapitole …“ na úvodnej obrazovke. Ak chýba, je poškodený alebo ukazuje na kapitolu, ktorá v hre nie je, platí kapitola I.
- **Prepnutie na inú kapitolu:** 1. zápis jej uloženia, 2. overenie spätným prečítaním, 3. až potom prepnutie ukazovateľa. Uloženie inej kapitoly sa pri tom nezapisuje. Zavretie karty medzi krokmi nechá hráča v pôvodnej kapitole. Ak sa novú kapitolu nepodarí uložiť (plné úložisko), nespustí sa a menu ukáže upozornenie.
- **Záloha:** pri prvom spustení s uložením po kapitolách sa uloženie kapitoly I raz skopíruje pod `mysterium-progress-v2-backup-before-chapters`. Záloha sa overí a už sa neprepíše.
- Menu kapitol berie stav, akt a body každej kapitoly z jej uloženia. „Začať odznova“ zmaže iba svoju kapitolu.
- Ukladá sa: obrazovka, scéna, akt, body, predmety, artefakty, úlohy, príznaky, prečítané nápovedy, nájdené a odhalené číslice.
- Stav hľadania v okne „Prezrieť“ (koľko veží je už označených) sa **neukladá**. Po F5 alebo zatvorení okna hráč začína odznova.
- **F5 a úvodná obrazovka (24. 12. 2026):**
  - Hra si v otvorenej karte prehliadača pamätá, kde hráč je: v hre, na úvode alebo v menu kapitol (`lib/sessionView.ts`, kľúč `mysterium-session-view` v `sessionStorage`). F5 túto pamäť nezmaže, zatvorenie karty áno. Uloženie hry sa tým nemení.
  - **F5 počas hry** vráti hráča rovno do uloženej hry, na tú istú obrazovku, ako keby ťukol „Pokračovať“. Kým sa uloženie načíta, ukáže sa iba tmavé pozadie, úvod nezabliká.
  - **F5 na úvode alebo v menu kapitol** ostane na úvode alebo v menu (aj na obrazovke kódu: vráti sa tam, odkiaľ hráč kód otváral).
  - **Nová návšteva** (nová karta, nové otvorenie stránky): úvodná obrazovka. Nadpis „Kapitola …“ a tlačidlo „Pokračovať v kapitole …“ podľa uloženej hry (poslednej hranej kapitoly). Bez uloženej hry nadpis „Kapitola I“ a iba „Kapitoly“ a „Mám kód“.
  - Pamäť „v hre“ bez uloženej hry (napríklad po vymazaní dát) ukáže úvod.
  - **„Menu“ v hornej lište** (ikona ☰, vľavo, 44 × 44 px, pre čítačku „Menu – úvodná obrazovka“): otvorí úvod s „Pokračovať v kapitole …“. Nič nezmaže ani neuloží znova. Okno „Prezrieť“ sa zavrie. Pod 360 px má lišta menšie medzery a skóre bez hviezdičky, aby sa všetko zmestilo do riadku.
  - „Menu“ je všade, kde je horná lišta. Obrazovky bez lišty (videá, koniec aktu, finále, prológ kapitoly II) ju nemajú; prológ a dočasná karta majú vlastné „Späť do menu“.
  - **F5 počas videa** (video A, Strážca, Strážca s truhlicou): video začne od začiatku. Prehliadač bez ťuknutia nepustí zvuk, preto sa ukáže zlatá pečať „Prehrať“ a „Preskočiť“ ostáva. **F5 počas hlasu:** hlas stíchne, tlačidlo „Prečítať nahlas“ ostane.
  - **F5 v mini hre a pri otvorenom okne (aj 3D):** stav z uloženia ostáva ako doteraz (otočenia, dielce, prečítané nápovedy), okno sa zavrie.
  - **F5 na záverečnej obrazovke kapitoly** alebo na dočasnej karte „pripravujeme“: hráč sa vráti tam.
  - Parametre v adrese (`?ladenie=1`, `?bez3d`, `?dev-odomknut=1`) ostanú po F5 v adrese a fungujú ako doteraz.
- Pred prvým testerom je plánovaný prechod na v3 (`docs/KONTROLA-PRED-VYDANIM.md`).

### Kapitola II – úvod (krok 1c, 22. 12. 2026)

- **Dáta:** `data/chapter-two.ts` (pole `prologue`). Kapitola II zatiaľ nemá scény, akty ani úlohy. `data/chapter-one/` sa nemenil.
- **Menu:** dlaždica „Kapitola II“ s nadpisom „Stratený denník starého pátrača“ a podnadpisom „Tiene starého Prešporka“. Je zamknutá kódom ako kapitola I.
  - Kód kapitoly II má zatiaľ iba zástupný odtlačok, skutočný kód vznikne pri predaji.
  - Na vývojovom serveri ju odomkne `?dev-odomknut=1`, v testoch skúšobný kód.
  - „Mám kód časti“ sa ukáže iba pri kapitole, ktorá má kódy častí (dnes iba kapitola I).
- **Priebeh** (`components/screens/ChapterPrologueScreen.tsx`, `engine/prologue.ts`):
  1. úvod „Kapitola II / Tiene starého Prešporka“, tlačidlo „Pokračovať“,
  2. „Strážca sa vracia“ (text; miesto pre video a hlas v dátach), tlačidlo „Prevziať dosku“,
  3. hláška „Pribudlo do Inventára: Tieňová doska I“, tlačidlo „Ísť k divadlu“,
  4. karta „Ďalšie miesto“ (názov, adresa, „Otvoriť v mapách“, bez popisu cesty a času), pod ňou „Späť do menu“.
- **Uloženie:** krok je v príznakoch (`prologue_intro_seen`, `prologue_item_received`, `prologue_place_opened`). F5 aj „Pokračovať“ vrátia hráča na ten istý krok. „Späť do menu“ nechá uloženie na karte, kapitola je v menu „Rozohraná“.
- **Poistky pre kapitolu bez scén:** oprava uloženia (`repairGameProgress`) nechá kapitolu bez scén vždy na úvode, nikdy „dohraná“. Hra bez aktuálnej scény ukáže úvod kapitoly alebo menu, nikdy obrazovku úlohy.
- **Tieňová doska I:** bežný predmet v Inventári, nie artefakt. Artefakty sú v kapitole I odmeny scén, kapitola II zatiaľ žiadne nemá; lišta ukazuje 0 bodov a 0 artefaktov.
  - „Prezrieť“ (`components/items/ZoomPanViewer.tsx`): zväčšenie tlačidlami, ťuknutím a štipnutím, posúvanie ťahom, bez otáčania.
  - Kresba je zástupná: mosadz s tmavým výrezom bez tvaru a rímske „I“ (`components/items/ShadowPlateArt.tsx`, náhľad `docs/nahlady/tienova-doska-nahlad.svg`).
  - Predmet nemá číslicu kódu.

### Kapitola II – scéna 1 „Svetlá na javisku“ (krok 2a, 22. 12. 2026)

- **Dáta:** `data/chapter-two.ts`, prvá scéna (`scenes[0]`) a dočasná karta `upcoming`. Odpoveď úlohy je iba v `acceptedAnswers`, v 3. nápovede a v histórii (tá sa ukáže až po vyriešení).
- **Prechod z úvodu:** karta „Ďalšie miesto“ má od kroku 2a tlačidlo „Som pri divadle“ (`arriveLabel`). Úvod kapitoly trvá, kým ho hráč neťukne (príznak `prologue_arrived`, `engine/prologue.ts`: `isPrologueActive`, `arriveAtFirstScene`). Dovtedy oprava uloženia nechá hráča na úvode.
- **Priebeh:**
  1. „Pátračova poznámka“: názov scény a text, tlačidlo „Pokračovať“ (`components/screens/SceneOpeningScreen.tsx`, pole `opening`; po ťuknutí príznak, F5 sa k poznámke nevráti).
  2. Úloha s otázkou, stále viditeľnou poznámkou pri lešení (`fieldNote`) a vlastným textom zlej odpovede (`wrongText`). Nad úlohou sa poznámka už neopakuje, citát „Hlas pátrača“ sa pri prázdnom texte nezobrazí.
     - Nápovedy −5, −5 a −10 bodov, tretia „Ukázať odpoveď“. Hráč potom odpoveď ešte napíše ako v kapitole I.
     - Odpoveď prijme číslom aj slovom (bez ohľadu na veľké písmená a diakritiku).
  3. Mini hra „Svetlá na javisku“ po správnej odpovedi (od kroku 2c, pozri nižšie).
  4. História miesta: najprv pokojný obrázok rozsvieteného priečelia (`solvedImage`), potom text, potom hláška o symbole. Karta artefaktu a „Ďalšia stopa“ sa zobrazia, iba ak ich scéna má.
  5. „Pokračovať“: od kroku 3a karta miesta scény 2 „Som pri fontáne“ (predtým dočasná karta „Ďalšia zastávka: Ganymedova fontána – pripravujeme“).
- **Body:** úloha 100 bodov bez artefaktu (po troch nápovedách 80). Mini hra body nemení.
- **Zápisník symbolov** (`components/ui/SymbolNotebook.tsx`, `getFoundSymbols` v `engine/codeNotebook.ts`):
  - V Inventári sú iba nájdené symboly, bez prázdnych miest. Zápisník kódov sa zobrazí iba v kapitole so zámkami.
  - Symbol sa neukladá zvlášť, odvodí sa z vyriešenej úlohy scény so `symbolReward`. F5 ho preto nestratí.
- **Menu:** kapitola s `upcoming` ostáva po dočasnej karte „Rozohraná“, nikdy „Dokončená“. „Pokračovať“ otvorí znova dočasnú kartu.
- **Kresba priečelia** (`components/chapter-two/StageLightsArt.tsx` a vygenerované `StageLightsShapes.tsx` zo siluety `docs/nahlady/snd-priecelie-silueta.svg`):
  - Má 5 pásiem zhora nadol: súsošie, nápis, medailóny, balkón, vchody. Rozsvietené pásmo má triedu `lit` a dostane svoju farbu zo SVG.
  - Od 22. 12. 2026 sú farby budovy CSS premenné. Keď svietia všetky pásma, koreň kresby dostane triedu `all-lit` a rozsvieti sa aj zvyšok budovy v skutočných farbách. Platí to na konci mini hry aj v Histórii.
  - Prechod farieb trvá 0,8 s. Pri vypnutých animáciách prechod nie je a farba sa zmení hneď.
  - Štýly sa generujú zo `<style>` v SVG do `components/chapter-two/stage-lights.css` (pripojené v `app/globals.css`). Všetky pravidlá platia iba pre `.stage-art`.
  - Generátor je pomocný skript mimo projektu. Pri zmene SVG treba znova vygenerovať `StageLightsShapes.tsx` aj `stage-lights.css`, ručne sa neupravujú.
  - Tyč sochy (`.zs`) má zo staršej siluety doplnený tvar čiary: bez výplne, hrúbka 4, oblé konce. Nové SVG má pri nej iba farbu.
  - Tailwind nečíta priečinok `docs` (`@source not "../docs"` v `app/globals.css`). Server pre mobil predtým pri čítaní SVG z `docs/nahlady` spadol a posielal starý vzhľad bez svetiel.
  - Test `kap2s1` v prehliadači kontroluje skutočnú farbu každého tvaru (`getComputedStyle`) v oboch režimoch. Kontroluje stav pred priradením, po prvom priradení, po rozsvietení všetkého a v Histórii. Očakávané farby číta priamo zo SVG.
  - Od kroku 2c (nová silueta) sú v pásme medailónov jednotlivé medailóny s bustami. Kresba sa preto ukáže až po vyriešení úlohy (mini hra a História), pred ním nie je v stránke vôbec. Nápis je prázdny, kresba nemá text.
  - Maska je zástupná kresba v kóde (`TheatreMaskArt.tsx`).

#### Mini hra „Svetlá na javisku“ (krok 2b, poradie a preskočenie zmenené krokom 2c, 22. 12. 2026)

- **Kde:** po správnej odpovedi na úlohu, pred Históriou miesta (od kroku 2c, rozhodnutie Miloša). Je to mini hra scény (`minigame` v scéne, typ `stageLights`), nie predmetu, a nedáva číslicu.
  - Kód: `components/minigames/StageLightsGame.tsx`, `components/screens/SceneMiniGameScreen.tsx`, `engine/minigames/stageLights.ts`.
  - Zobrazí ju `components/game/HistoryFlow.tsx`: kým hra nie je hotová, namiesto Histórie miesta sa ukáže mini hra.
  - Používa spoločný rám mini hier `MiniGame.tsx`. Číslica a tajná schránka sú v ňom od kroku 2b nepovinné. Bez číslice sa po hre hneď pokračuje.
- **Hra:**
  - Hore je 5 štítkov: Nápis, Súsošie na streche, Medailóny s bustami, Balkón, Vchody. Pod nimi je tmavá silueta strednej budovy s piatimi pásmami.
  - Štítok sa dá potiahnuť prstom (alebo myšou) na pásmo, alebo sa ťukne na štítok a potom na pásmo. Druhý spôsob funguje aj s klávesnicou a čítačkou.
  - Správne pásmo sa rozsvieti (trieda `lit`, pri vypnutých animáciách bez prechodu) a štítok zmizne.
  - Zlé pásmo: „Sem to nepatrí. Skús iné pásmo.“, štítok ostane, krátky zvuk `minigame-wrong` a vibrácia.
  - Ťuknutie na pásmo bez vybraného štítka: „Najprv ťukni na štítok.“
  - Keď svietia všetky pásma: „Priečelie svieti. Každá jeho časť má svoje miesto.“ a „Pokračovať“, potom História miesta.
- **Čítačka:**
  - Pásma majú iba mená podľa polohy, bez čísel (rozhodnutie Miloša): Najvyššie pásmo, Druhé pásmo zhora, Prostredné pásmo, Druhé pásmo zdola, Najnižšie pásmo.
  - Číslo by prezradilo odpoveď úlohy, preto tam nie je.
  - Po rozsvietení čítačka oznámi napríklad „Najnižšie pásmo svieti: Vchody.“
- **Nápovedy:** v hre zadarmo, tri stupne podľa zadania.
- **Preskočenie (od kroku 2c bez pokuty, odpoveď hráč už pozná):**
  - „Preskočiť“ (voľba `freeSkip` v spoločnom ráme) je dostupné po troch nápovedách alebo po 2 minútach. Potvrdenie: „Pokračuješ rovno k histórii miesta.“
  - Pre čítačku je „Preskočiť bez pokuty“ dostupné hneď.
  - Pokuta strhávaná pri vyriešení úlohy (krok 2b) je odstránená, výpočet bodov za úlohu je ako pred krokom 2b.
- **Uloženie:** rozsvietené pásma a prečítané nápovedy sa ukladajú (`minigameState`), F5 pokračuje. Hotová hra má príznak `kap2_divadlo_svetla_hotove`, po F5 sa už neukáže.
- **Zvuky a vibrácia:**
  - `stage-zone-lit` (pásmo) a `stage-all-lit` (celé priečelie) sú iba pripravené miesta (`ready: false`, `docs/ZOZNAM-ZVUKOV.md`).
  - Vibrácia je iba tam, kde ju prehliadač vie (Android áno, iPhone nie).

### Kapitola II – scéna 2 „Ganymedova fontána“ (kroky 3a a 3b, 23. 12. 2026)

- **Dáta:** `data/chapter-two.ts`, druhá scéna (`scenes[1]`). Odpoveď úlohy je iba v `acceptedAnswers`, v 3. nápovede, v histórii a v úvode mini hry (tá je až po vyriešení).
- **Priebeh:**
  1. **Karta miesta** (`components/screens/SceneArrivalScreen.tsx`, pole `arrival`): „Ďalšie miesto“, „Ganymedova fontána“, veta, kde fontána stojí, a tlačidlo „Som pri fontáne“.
     - Fontána stojí priamo pred divadlom, preto karta nemá adresu, mapy ani navigáciu.
     - Po ťuknutí sa uloží príznak `kap2_fontana_prichod`, F5 sa ku karte nevráti.
  2. „Pátračova poznámka“ ako v scéne 1.
  3. **Úloha** (zmena 23. 12. 2026: hráč hľadá, čo drží Ganymedes v zdvihnutej ruke; id `kap2-fontana-ganymedes`):
     - nápovedy −5, −5, −10 bodov, tretia „Ukázať odpoveď“,
     - vlastný text zlej odpovede (`wrongText`),
     - prijímaných je niekoľko slov podľa Miloša (iba v `acceptedAnswers`), iné slová nie,
     - úloha má `allowTypos`: odpustí diakritiku, veľké písmená aj drobné preklepy, rovnakým porovnaním ako otázka na miesto vo finále kapitoly I (`isAnswerAccepted`: od 5 znakov 1 preklep, od 10 znakov 2),
     - úlohy bez `allowTypos` (všetky ostatné) porovnávajú ako doteraz.
  4. **Mini hra „Oživ fontánu“** (krok 3b, `components/minigames/FountainPipesGame.tsx`, herné jadro `engine/minigames/fountainPipes.ts`, spoločný rám `MiniGame`):
     - mriežka 4 × 5: bazén pod mriežkou, výtok nad ňou, 7 rúr na otáčanie (ťuknutím o 90°), 3 prázdne polia a lišta s 5 dielcami (3 dobré, prasknutá a zaslepená),
     - dielec sa položí ťuknutím na dielec v lište a potom na prázdne pole; dielec, ktorý tam ležal, sa vráti do lišty; položený dielec sa ťuknutím otáča,
     - pokazený dielec sa nepoloží: „Táto rúra vodu neprevedie.“, zvuk a vibrácia,
     - voda je vidieť v rúrach, kam už dotečie; keď dotečie k výtoku, rozleje sa po celej ceste (1,2 s), potom sa fontána rozsvieti (0,8 s), objavia sa prúdy vody a do bazéna padne minca (1 s). Pri vypnutých animáciách hneď konečný stav, prúdy stoja,
     - text „Fontána ožila. Z fontány vypadla minca s vyrytou číslicou.“ a „Pokračovať“,
     - klávesnica: šípky medzi poľami, Enter alebo medzerník otočí či položí dielec; popisy pre čítačku podľa polohy slovami (bez číslic) a s otvormi rúry,
     - nápovedy zadarmo, tretia opíše cestu; „Preskočiť (−10 bodov)“ po troch nápovedách alebo po 2 minútach, číslicu hráč dostane aj tak; pre čítačku preskočenie bez pokuty,
     - stav (otočenia, dielce, nápovedy) sa ukladá, F5 pokračuje.
  5. **História miesta – najprv obrad s mincou** (23. 12. 2026, pole `keyRitual`, `engine/keyRitual.ts`):
     - obrázok fontány rozsvietený a s tečúcou vodou (História je až po mini hre), minca leží v bazéne a dá sa na ňu ťuknúť (okno mince),
     - na hornej ploche spodnej obruče bazéna jemne žiari okrúhly výklenok, pod ním je kus bočnej steny obruče; veta „Na obruči fontány sa objavil okrúhly výklenok. Ťukni naň.“ (čítačka ju oznámi),
     - výklenok je tlačidlo „Vložiť mincu“ (ťuknutie, Tab a Enter, čítačka); vloženie sa hneď uloží (príznak `kap2_fontana_vyklenok_otvoreny`, udalosť `keyUsed` dá Tieňovú dosku II),
     - obrad asi 3 s: obraz sa priblíži k obruči, minca lícom navrch vletí z bazéna do výklenku a otočí sa ako kľúč, kus bočnej steny sa odsunie, za ním zažiari doska; minca sa vráti do Inventára (z bazéna zmizne). Veta „Minca zapadla do výklenku. Kus kamennej steny sa odsúva.“; číslica sa nikdy neukáže (iba líce),
     - pri vypnutých animáciách hneď koniec obradu (bez priblíženia a pohybu),
     - bez bodov, chýb, pokuty a zdržania; funguje aj po preskočení mini hry; doska príde iba raz; F5 pred obradom vráti výklenok, po obrade koniec obradu,
     - zvuky `fountain-coin-insert` (minca zapadne) a `fountain-stone-slide` (posun kameňa) sú iba pripravené miesta (`ready: false`).
  6. **História miesta – po obrade:** text Histórie a karty „Minca z fontány sa vrátila do Inventára“ (bez číslice) a „Pribudlo do Inventára: Tieňová doska II“ (pole `itemNotices`); zameranie prejde na kartu dosky. Dovtedy text ani „Pokračovať“ nie sú vidieť.
  7. „Pokračovať“: scéna 3 „Rybné námestie“ (do kroku 4 tu bola dočasná karta).
- **Body:** úloha 100 bodov (po troch nápovedách 80), bez artefaktu; preskočenie mini hry −10 bodov; obrad body nemení.
- **Odmeny:**
  - **Minca z fontány** za mini hru (udalosť `minigameDone`, aj pri preskočení; `completeSceneMiniGame` v `engine/minigames/stageLights.ts`) s číslicou (`secretCode`, pole `codeItemId` mini hry): po vyriešení je číslica nájdená, po preskočení odhalená s pokutou (`skipCodeDigit`). Číslicu hráč nájde sám na rube v okne mince; v Inventári je pri minci iba veta „Na minci je ukrytá číslica. Prezri ju pozorne.“ (bez číslice). Minca po obrade ostáva v Inventári (číslica je potrebná vo finále); Zápisník kódov kapitoly II príde vo finále,
  - **Tieňová doska II** až po vložení mince do výklenku (udalosť `keyUsed`, `insertSceneKey`): zástupná kresba `ShadowPlateArt` so siluetou fontány vo výreze (`cutout: "fountain"`) a vyrytou rybou na hornom okraji (`rimSymbol: "fish"`); ryba nie je v Zápisníku symbolov (rozhodnutie Miloša).
- **Obrázok fontány:**
  - `public/images/chapter-two/fontana-ganymed.webp` (z Gemini, licencia neoverená),
  - stmavenie je tmavý obdĺžnik cez obrázok s priehľadnosťou 0,62 (nie filter, kvôli Safari na iPhone); po rozsvietení zmizne za 0,8 s, pri vypnutých animáciách hneď,
  - **voda** (úprava 23. 12. 2026, `components/chapter-two/FountainWater.tsx`) je plátno nad obrázkom, kreslené kódom (bez videa, zvuku a nových obrázkov), v súradniciach obrázka:
    - štyri oblúky priamo z nádoby v Ganymedovej ruke (dva dozadu, dva tenšie dopredu), končia na úrovni hornej obruče nádrže,
    - z nádrže tečie voda cez zvieratká na jej okraji do bazéna: jašterice na bokoch, žaba vľavo, korytnačka vpravo a tenký priesvitný prúd z kraba v strede,
    - každý prúd z niekoľkých tenkých pramienkov s mierne rôznou rýchlosťou a priesvitnosťou, po nich bežia odlesky; prúdy po rozsvietení narastú od zdroja (1,2 s),
    - kvapky odletujú z prúdov a padajú, pri dopade rozstrek, kruhy na hladine a jemná hmla,
    - hladina bazéna sa jemne vlní a trblieta (iba v bazéne, mimo podstavca),
    - výkon: najviac 40 častíc na mobile (70 na väčšej obrazovke), najviac 12 kruhov, asi 40 snímok za sekundu, ostrosť najviac 1,5-násobok; kreslí sa iba keď je fontána vidieť (skrytá stránka, odrolovanie alebo otvorené okno mince kreslenie zastavia),
    - iba základné kreslenie bez filtrov (Safari); pri vypnutých animáciách jeden pokojný konečný obrázok bez pohybu; plátno je skryté pre čítačku.
- **Okno mince** (úprava 23. 12. 2026, `components/chapter-two/CoinViewer.tsx`, 3D `coin3d/Coin3DView.tsx`, kresba `coinArt.ts` a `coinFaces.ts`):
  - na mincu sa dá ťuknúť (aj Tab a Enter) v mini hre po jej páde, v Histórii miesta pred obradom (leží v bazéne, aj po preskočení mini hry) a v Inventári cez „Prezrieť“ (pole `coinView` pri minci),
  - kresby mince (vyrobil Claude pre Mysterium, zdroj `docs/nahlady/minca-lice-fontana.svg` a `minca-rub-snd.svg`, bez skrytého bloku dát): líce s Ganymedovou fontánou, rub s priečelím divadla a krúžkom pod ním; bodkovaný okraj, farby pevne zadané, bez filtrov a textu; hrana jemne ryhovaná,
  - číslica sa dokreslí do krúžku na rube až za behu z dát: nenápadne vyrytá vo farbe mince (tmavá drážka a svetlá hrana, bez filtra),
  - 3D minca sa otvorí lícom (fontánou) k hráčovi; číslicu nájde, keď ju otočí prstom alebo šípkami (Home vráti líce); textúry majú dvojnásobné rozlíšenie (1024), aby bola číslica ostrá aj pri priblížení,
  - používa spoločné diely 3D predmetov kapitoly I (javisko, fyzika otáčania, textúry z kresby) bez ich zmeny; vlastné okno, lebo okno „Prezrieť“ z kapitoly I je postavené na hľadaní číslice so zámkami,
  - 3D časť sa stiahne až pri prvom otvorení mince; kreslí sa iba počas pohybu,
  - bez 3D (`?bez3d`, bez WebGL, pri chybe) a pri vypnutých animáciách obrázky líca a rubu (rub s číslicou) a veta „Na rube mince je vyrytá číslica: …“; čítačka dostane túto vetu v každom režime,
  - číslica sa číta za behu z dát (`secretCode`, minca z dát scény cez `getSceneCodeItem`), nikde inde nie je napísaná; okno nemení body ani uloženie, nemá zvuky ani vibrácie.
- **Zvuky:** `pipe-rotate`, `fountain-water-flow`, `fountain-coin-drop` sú iba pripravené miesta (`ready: false`), pri zlom dielci `minigame-wrong`.
- **Staré uloženie:**
  - hráč, ktorý pred krokom 3a skončil na dočasnej karte po scéne 1, sa pri načítaní hry presunie na kartu miesta scény 2 (`migrateUpcomingSaveToNextScene` v `engine/gameEngine.ts`, volá ju `loadRepairedGameState`),
  - hráč, ktorý v kroku 3a skončil na dočasnej karte po scéne 2, sa vráti na mini hru (doska II sa nezdvojí, minca pribudne),
  - kto už má Tieňovú dosku II z doterajšej verzie (dostal ju hneď po mini hre), má obrad s mincou hotový a neponúkne sa mu znova; kto je už za scénou 2 a dosku nemá, dostane ju pri načítaní (`migrateKeyRitualSave`, volá ju `loadRepairedGameState`),
  - body a symbol ostanú; pôvodné uloženie sa odloží ako pri prevode do finále.

### Kapitola II – scéna 3 „Rybné námestie“, tichá zastávka (krok 4, 23. 12. 2026)

- **Dáta:** `data/chapter-two.ts`, tretia scéna (`scenes[2]`, id `rybne-namestie`). Scéna nemá úlohu (`puzzle` je od kroku 4 nepovinné), nápovedy, mini hru, predmety, body ani pokutu. Má pole `quietStop` (typ `SceneQuietStop` v `types/game.ts`).
- **Žiadna nová odpoveď ani číslica.** V hre nie je nápis na pamätníku, mená autorov, počet obetí ani presný názov pamätníka (nie sú overené).
- **Priebeh** (herné jadro `engine/quietStop.ts`; postup sa ukladá iba príznakmi, F5 vráti na tú istú obrazovku):
  1. **Karta miesta:** „Ďalšie miesto“, „Rybné námestie“, „Pár minút pešo od fontány.“, odkaz „Otvoriť v mapách“ a „Som pri pamätníku“.
     - Mapy hľadajú iba podľa názvu „Rybné námestie, Bratislava“ (polia `mapsLabel` a `mapsQuery`, bez presného bodu), otvoria sa v novom okne. Karty bez týchto polí (scéna 2) mapy nemajú.
  2. **Pátračova poznámka** ako v iných scénach; jej „Pokračovať“ (`enterQuietStop`) vedie rovno do Histórie miesta.
  3. **História miesta:** text o neologickej synagóge (bez obrázka a bez karty symbolu). „Pokračovať“ zapíše príznak `kap2_ryby_historia_precitana` (`readQuietHistory`).
  4. **Tichý okamih** (`components/screens/QuietStopScreens.tsx`): „Ak chceš, zostaň tu chvíľu ticho.“ a „Pokračovať“, ktoré je dostupné hneď. Po ňom je scéna splnená (`completeQuietStop`, rovnaký príznak ako vyriešená úloha).
  5. **Symbol:** „Do Zápisníka pribudol symbol: prázdny rám.“ a „Pokračovať“. Symbol je v Zápisníku symbolov až od tohto kroku.
  6. „Pokračovať“: scéna 4 „Most SNP“ (do 24. 12. 2026 tu bola dočasná karta).
- **Bez zvukov, vibrácií a efektov:** text tichého okamihu a symbolu sa iba pomaly objaví (0,6 s, trieda `quiet-reveal` v `app/globals.css`), pri vypnutých animáciách hneď. Čítačka dostane iba texty (kresba symbolu je skrytá, text sa zameria).
- **Symbol „prázdny rám“** (`components/chapter-two/EmptyFrameArt.tsx`, výber kresby `SymbolArt.tsx`): tenký prerušovaný mosadzný obrys jednoduchej budovy so stupňovitým štítom a čiara zeme; bez kupoly, oblúkov a náboženských znakov. Zástupná kresba v kóde.
- **Body:** tichá zastávka body nepridá ani neuberie. Pre súhrn bodov po scénach (príde so záverom kapitoly II) vracia `getSceneScoreLabel` text „Tichá zastávka“ (pole `scoreLabel`), pri ostatných scénach `null`. Samotný súhrn zatiaľ nie je.
- **Staré uloženie:** hráč, ktorý skončil na dočasnej karte po scéne 2, sa pri načítaní presunie na kartu miesta scény 3 (`migrateUpcomingSaveToNextScene`).

### Kapitola II – scéna 4 „Most SNP“ (24. 12. 2026)

- **Dáta:** `data/chapter-two.ts`, štvrtá scéna (id `most-snp`). Odpoveď úlohy a jej tvary sú iba v dátach (`acceptedAnswers`), nie v dokumentoch ani testoch. Scéna nemá predmet s číslicou.
- **Priebeh:**
  1. **Karta miesta:** „Ďalšie miesto“, „Most SNP“, cesta od morového stĺpa, veta o bezpečnosti v samostatnom riadku (nové pole `safetyNote`), „Otvoriť v mapách“ (iba podľa názvu) a „Som pri moste“.
  2. **Pátračova poznámka**, potom **úloha** o tvare pylónu s 3 nápovedami (−5, −5, −10). Odpoveď nie je v žiadnom texte pred vyriešením; obrázok mosta sa ukáže až po vyriešení úlohy.
  3. **Mini hra „Napni laná“** (`components/minigames/BridgeCablesGame.tsx`, herné jadro `engine/minigames/bridgeCables.ts`, typ `bridgeCables` v spoločnom ráme `MiniGame.tsx`):
     - Ťuknutie na lano ho napne o stupeň; po poslednom stupni sa lano znova povolí (cyklicky). Každé lano dvíha svoj úsek mostovky a trochu aj susedné.
     - Kontrolky úsekov nie sú iba farebné: zelená ✓ „rovno“, modrá ▼ „prehnuté“, oranžová ▲ „príliš napnuté“ (úsek je nad čiarou).
     - Žiadna slepá ulička: z každého stavu vedie cesta k riešeniu iba ťuknutím (overené testom všetkých stavov); „Znova“ je len pomocné. Riešenie je jediné.
     - Laná sú aj tlačidlá v zozname (aspoň 48 px, meno a stav pre čítačku, šípky, Enter, medzerník). Čítačka ohlási počet rovných úsekov slovom. Počet lán nie je napísaný nikde.
     - Preskočenie: −10 bodov s vlastnou vetou z dát; pre čítačku bez pokuty.
     - Po vyriešení sa ukáže obrázok mosta ešte bez svetiel a veta „Most je vyvážený.“ len krátko (1,8 s), potom sa História s predstavením spustí sama (bez tlačidla „Pokračovať“).
  4. **História miesta** s obrázkom mosta (Gemini, `public/images/chapter-two/most-snp.webp`, kresba `components/chapter-two/BridgeArt.tsx`). Obrázok je stmavený obdĺžnikom; bez filtrov (Safari).
  5. **Rozsvietenie a lanovka** (obrad `keyRitual` typu `cableCar`, bez kľúča a bez páky; časy v `BridgeArt.tsx`, Web Animations, iba priehľadnosť a transform):
     - Tmavý záber asi 1,5 s. Potom sa lampy na moste jedna po druhej rozblikajú (od najbližšej k nám smerom k pylónu, každá nanajvýš tri záblesky za sekundu, iba malé plochy) a ostanú svietiť; potom žltý pás pozdĺž hrany mostovky a nakoniec svetlo UFO: jeden súvislý, takmer biely pás po oknách obruče (podľa vzoru `docs/nahlady/ufo-svetlo-vzor.jpeg.jpeg`) s veľmi jemnou žiarou aj na spodok disku. Laná nesvietia. S UFO sa pod ním objaví kabínka (asi 5,9 s spolu).
     - Kabínka sa potom sama spustí z UFO po lane (dráha odmeraná z lana na fotke) a obraz ju sleduje a pomaly sa približuje až na 2,6-násobok (asi 3,2 s). Kabínka je z Milošových kresieb (`docs/nahlady/kabinka-zatvorena.svg` a `kabinka-otvorena.svg`, v hre modul `components/chapter-two/cabinArt.ts`): skupina kolies sa otočí podľa sklonu lana okolo bodu (160, 70) a kolesá sa opierajú o lano, kabínka ostane zvislá.
     - Kabínka dorazí: „Kapsula dorazila. Ťukni na západku…“ a **doska III sa zapíše do Inventára** (iba raz). Ťuknutie na západku (prvok „zapadka“ v kresbe) → zatvorená kresba sa plynulo vymení za otvorenú (0,4 s) a v tmavom obdĺžniku „doska-miesto“ sa ukáže Tieňová doska III a jemne zažiari (nevysúva sa); obraz sa plynulo priblíži na dosku v kabínke (1,2 s), aby ju bolo dobre vidno, a tak ostane.
     - **Ťuknutie kdekoľvek na obrázok** počas rozsvecovania alebo spúšťania skočí hneď na koniec (všetko svieti, kabínka visí pri západke). **Prvých 1,5 s predstavenia sa ťuknutia a klávesy nerátajú** (aby ťuknutie z mini hry predstavenie hneď neskončilo).
     - **F5 počas predstavenia aj pri západke** vráti hráča ku kabínke pri západke (bez tmy a rozsvecovania). Pamätá si to karta prehliadača (`lib/seenShows.ts`, `sessionStorage`). Značka nesie id stránky, ktorá ju zapísala, a použije sa **iba po skutočnom F5** (typ načítania „reload“) a iba vtedy, keď ju zapísala predošlá stránka. Pri bežnom prechode scénou (aj druhýkrát v tej istej karte, po „Menu“ a „Pokračovať“, po novej hre alebo načítaní uloženia) ide predstavenie vždy od tmy. Starý tvar značky sa nepoužije. Po otvorení kabínky sa značka zmaže; F5 po otvorení: koniec hneď. Značka sa zmaže aj pri odchode zo scény počas predstavenia (napr. cez „Menu“), takže neskoršie F5 mimo scény a „Pokračovať“ pustia predstavenie od tmy (platí aj pre pečatenie v scéne 5).
     - **Ladenie:** s `?ladenie=1` v adrese je pod obrázkom riadok „prefers-reduced-motion: áno/nie · značka predstavenia: áno/nie · F5: áno/nie · krok: …“ (značka a krok v čase vykreslenia; „F5“ znamená, že stránka bola načítaná obnovením).
     - Pre čítačku a klávesnicu je jedno tlačidlo „Otvoriť kapsulu“ (viditeľné pri zameraní), ktoré rovno skončí obrad a zameria kartu dosky.
     - Pri vypnutých animáciách hneď všetko svieti a kabínka visí pri západke, bez blikania; ťuknutie na západku hneď ukáže otvorenú kabínku s doskou zblízka (bez prechodu a žiarenia).
     - Text Histórie, karta dosky a „Pokračovať“ sú až po priblížení na dosku.
  6. „Pokračovať“: karta scény 5 „Sad Janka Kráľa“ (do 27. 12. 2026 tu bola dočasná karta).
- **Tieňová doska III** (`tienova-doska-3`, výrez `bridge` v spoločnej kresbe `ShadowPlateArt.tsx`, schválené): zástupná silueta mosta. Dosky I a II ostali presne ako predtým (overené odtlačkom kresby).
- **Zvuky:** 5 pripravených miest (3 v mini hre, 2 pri lanovke), spolu 36 zvukov.
- **Staré uloženie** na dočasnej karte po scéne 3 sa presunie na kartu mosta.

### Kapitola II – scéna 5 „Sad Janka Kráľa“ (27. 12. 2026)

- **Dáta:** `data/chapter-two.ts`, piata scéna (id `sad-janka-krala`). Odpoveď úlohy je v dátach **iba ako odtlačok** (`acceptedAnswerHashes`, SHA-256 normalizovanej odpovede, `engine/answerMatching.ts`), nie ako text; zoznam `acceptedAnswers` je prázdny. Číslica je iba v dátach predmetu (`secretCode`), rovnako ako pri minci. Ani jedno nie je v dokumentoch, testoch ani v názvoch súborov a kľúčov.
- **Priebeh:**
  1. **Karta miesta:** „Ďalšie miesto: Sad Janka Kráľa“, cesta cez Most SNP pešo na druhý breh a orientačný bod (kruh s lavičkou a kamennou guľou), „Otvoriť v mapách“ a „Som pri kruhu“. Odkaz na mapu je pevný (nové pole `mapsUrl`, má prednosť pred hľadaním podľa názvu): OpenStreetMap so špendlíkom pri vstupe do parku pri konci mosta (48.13615, 17.10487), priblíženie 16. Pri väčšom priblížení OpenStreetMap aj Google Mapy ukazujú pri kruhoch ich názvy, preto bod nie je pri kruhu a priblíženie je menšie.
  2. **Pátračova poznámka**, potom **úloha** o znaku na šikmej ploche kamennej gule s 3 nápovedami (−5, −5, −10). Odpoveď sa porovnáva cez odtlačok, bez tolerancie preklepov. Pri odtlačku hra nevie odpoveď ukázať, preto tretia nápoveda má tlačidlo „Prečítať ďalšiu poznámku“ (nie „Ukáž odpoveď“).
  3. **Mini hra „Hviezdna mapa“** (`components/minigames/StarMapGame.tsx`, herné jadro `engine/minigames/starMap.ts`, typ `starMap` v spoločnom ráme `MiniGame.tsx`):
     - Nočná obloha s 9 hviezdami súhvezdia a 4 návnadami; v ľavom hornom rohu pátračov náčrt (menší, pootočený o 25°). Hráč ťukne na dve hviezdy: ak ich náčrt spája, čiara sa rozsvieti; ak nie, čiara krátko zabliká a zhasne, bez pokuty. Spolu 10 čiar.
     - Najjasnejšia hviezda pulzuje, kým hráč nespojí prvú čiaru. Ťuknutie berie najbližšiu hviezdu (dve hviezdy sú blízko seba, tlačidlá by sa prekrývali).
     - Žiadna slepá ulička: spojené čiary ostávajú, chybné spojenie nič nepokazí.
     - Pre čítačku a klávesnicu je zoznam hviezd „Hviezda 1“ až „Hviezda 13“ (poradie zamiešané pevným semenom, šípky, Enter, medzerník) a počet „Spojené: … z 10 úsečiek“. Názov súhvezdia ani znamenia nie je nikde.
     - 3 nápovedy zadarmo; preskočenie −10 bodov s vlastnou vetou z dát; pre čítačku bez pokuty.
     - Po vyriešení „Hviezdna mapa je hotová.“ 1,8 s, potom sa História spustí sama.
  4. **História miesta:** text z katalógu Umenie mesta Bratislavy (sochár, roky vzniku gúľ a parku).
  5. **Pečatenie** (obrad `keyRitual` typu `seal`, kresby `components/chapter-two/sealDrawings.ts`, predstavenie `components/chapter-two/SealArt.tsx`; Web Animations, iba priehľadnosť a transform, bez filtrov; asi 8,1 s):
     - Tmavý záber → zjaví sa starý list → na kruhové miesto na liste sa leje červený vosk → zhora zostúpi bronzové pečatidlo, pritlačí sa (krátke zatrasenie) a zdvihne sa → v otlačku sa postupne ukáže znak na pečati → obraz sa priblíži na vosk (3,8-násobok, inak by bola číslica na mobile priveľmi malá) → v kartuši sa pomaly zjaví číslica.
     - Číslica sa kreslí za behu z dát ako vystúpený vosk (tmavý tieň vpravo dolu, svetlý okraj vľavo hore). Pred odhalením nie je v stránke ani ako text, ani v popise pre čítačku.
     - Po odhalení pribudnú do Inventára **dva predmety** (udalosť `keyUsed`, iba raz): „Bronzová pečať“ (nespotrebuje sa, bude potrebná vo finále) a „Otlačok pečate“ (vosk s číslicou; v Inventári pri zväčšení veta „V otlačku je ukrytá číslica. Prezri ho pozorne.“). Čítačka dostane jednu vetu z dát s číslicou (`revealText`).
     - Pred koncom predstavenia nie je žiadne tlačidlo; „Pokračovať“ a text Histórie sú až na konci. Ťuknutie na obrázok skočí na koniec (prvých 1,5 s sa nepočíta). Pre čítačku jedno tlačidlo „Ukázať otlačok pečate“.
     - Odmena príde aj po preskočení mini hry.
     - **F5 počas predstavenia** vráti hráča na koniec (otlačok s odhalenou číslicou, predmety v Inventári). Značka je tá istá ako pri lanovke (`lib/seenShows.ts`, iba po skutočnom F5, po konci sa zmaže). Pri bežnom prechode ide predstavenie vždy od tmy.
     - Pri vypnutých animáciách hneď koniec bez pohybu. `?ladenie=1`: riadok so stavom ako pri moste.
  6. „Pokračovať“: karta Gotickej veže (scéna 6; do 28. 12. 2026 tu bola dočasná karta „Ďalšie miesto: pripravujeme“).
- **Spoločné zmeny:** obrázok predmetu v Inventári a v oznámeniach kreslí `components/items/ItemViewArt.tsx` (Tieňová doska, pečatidlo, otlačok); dosky I až III vyzerajú ako predtým.
- **Zvuky:** 7 pripravených miest (3 v mini hre, 4 pri pečatení), spolu 43 zvukov.
- **Staré uloženie** na dočasnej karte po scéne 4 sa presunie na kartu Sadu Janka Kráľa.

### Kapitola II – scéna 6 „Gotická veža“ (28. 12. 2026)

- **Dáta:** `data/chapter-two.ts`, scéna s id `goticka-veza`. Odpoveď úlohy je v dátach **iba ako odtlačok** (`acceptedAnswerHashes`, číslom aj slovom), zoznam `acceptedAnswers` je prázdny. Číslo odpovede nie je v žiadnom texte pred vyriešením úlohy (karta, poznámka, úloha, nápovedy, popisy pre čítačku) ani v názvoch súborov, id a kľúčoch. Scéna nedáva číslicu.
- **Priebeh:**
  1. **Karta miesta:** „Ďalšie miesto: Gotická veža“, cesta z kruhu parkom (asi päťsto metrov, približne sedem minút) a orientačný bod (kamenná veža s ostrými oblúkmi, dá sa postaviť pod ňu), „Otvoriť v mapách“ a „Som pri veži“. Pevný odkaz (`mapsUrl`): OpenStreetMap so špendlíkom priamo na veži (48.134036, 17.113943, stred obrysu veže v OpenStreetMap), priblíženie 18. Mapa kreslí obrys veže ako kruh a ukazuje jej názov; počet oblúkov neprezradí.
  2. **Pátračova poznámka**, potom **úloha** o oblúkových otvoroch v spodnej časti veže s 3 nápovedami (−5, −5, −10). Porovnanie cez odtlačok, bez tolerancie preklepov; tretia nápoveda má tlačidlo „Prečítať ďalšiu poznámku“.
  3. **Mini hra „Kružba“** (`components/minigames/TraceryGame.tsx`, herné jadro `engine/minigames/tracery.ts`, typ `tracery` v spoločnom ráme `MiniGame.tsx`):
     - Kruhové gotické okno v tmavom kameni s tromi sústrednými kamennými prstencami. Na každom sú výrezy v tvare štvorlístka (architektonický ornament, štyri prekrývajúce sa kruhy okolo stredného); hlavný výrez má zlatý krúžok a zlatú bodku na okraji (nielen farba). Hore je pevná zlatá značka lúča.
     - Cieľ: hlavný výrez každého prstenca pod značkou. Ťuknutie aj ťah po prstenci ho otočí o jeden krok v smere hodinových ručičiek.
     - **Prepojenie:** otočenie vonkajšieho prstenca pohne aj stredným, otočenie stredného aj vnútorným, vnútorný sa otáča sám. Každé otočenie sa dá vrátiť, takže z každého stavu sa dá dostať do každého a mŕtvy stav nevznikne. Najkratšie riešenie: zarovnať vonkajší, potom stredný, nakoniec vnútorný. Štart z dát je 8 ťahov od riešenia (test prejde všetky stavy, BFS).
     - Tlačidlo „Späť o krok“ vráti posledné otočenie; zoznam otočení sa ukladá (najviac 60), takže funguje aj po F5.
     - Pre čítačku a klávesnicu sú tlačidlá prstencov so stavom („Prstenec 1, poloha 3 z …, výrez nie je pod značkou“), šípky vyberú prstenec, medzerník ho otočí; stav „Zarovnané: x z 3 prstencov“ je vidno aj ho čítačka oznámi. Pri vypnutých animáciách sa prstenec otočí bez prechodu.
     - 3 nápovedy zadarmo; preskočenie −10 bodov s vetou z dát; pre čítačku bez pokuty. Po zarovnaní „Kružba je zarovnaná.“ 1,8 s, potom sa História spustí sama.
  4. **História miesta:** text od Miloša (horná časť veže z Františkánskeho kostola, zemetrasenie, novogotická časť vysvätená 16. mája 1897, záhradný altánok), bez roku presunu.
  5. **Lúč a Tieňová doska IV** (obrad `keyRitual` typu `beam`, predstavenie `components/chapter-two/TowerArt.tsx`; Web Animations, iba priehľadnosť a transform, bez filtrov; asi 8,2 s):
     - Tmavá kamenná stena → zjaví sa okno so zarovnanými prstencami → lúč svetla prejde oknom a dopadne na stenu ako svetlý štvorlístok → pod ním sa v kameni otvorí vodorovná škára → zo škáry sa nahor vysunie Tieňová doska IV → pomalé priblíženie na dosku (2,3-násobok). Až potom text Histórie a „Pokračovať“.
     - **Doska IV sa zapíše do Inventára hneď na začiatku Histórie** (udalosť `keyUsed`, iba raz), aj po preskočení mini hry. Preto F5 alebo návrat do scény (aj po „Menu“) ukáže hneď koniec a nič sa nezdvojí.
     - Značka predstavenia `beam:` ako pri pečati: iba po skutočnom F5, zmaže sa po konci aj pri odchode zo scény. Ťuknutie na obrázok po 1,5 s skočí na koniec; pre čítačku jedno tlačidlo „Ukázať dosku“; pri vypnutých animáciách hneď koniec; `?ladenie=1` ukáže riadok so stavom.
     - Silueta veže na doske IV je kresba `docs/nahlady/doska-iv-silueta.svg` (Claude pre Mysterium, bez bloku C2PA), dráha v `components/items/towerSilhouette.ts`, kreslená v spoločnom `ShadowPlateArt.tsx` (výrez `tower`). Dosky I až III sa nezmenili (test porovnáva ich kresbu).
  6. „Pokračovať“: karta Starého mosta (scéna 7; do 28. 12. 2026 tu bola dočasná karta „Ďalšie miesto: pripravujeme“).
- **Zvuky:** 5 pripravených miest (2 v mini hre, 3 pri lúči), spolu 48 zvukov.
- **Staré uloženie** na dočasnej karte po scéne 5 sa presunie na kartu Gotickej veže.

### Kapitola II – scéna 7 „Starý most“ (28. 12. 2026)

- **Dáta:** `data/chapter-two.ts`, scéna s id `stary-most`. Odpoveď úlohy je v dátach **iba ako odtlačok** (`acceptedAnswerHashes`; veľké aj malé písmeno majú po úprave textu rovnaký odtlačok), zoznam `acceptedAnswers` je prázdny. Odpoveď nie je v žiadnom texte pred vyriešením úlohy ani v názvoch súborov, id a kľúčoch; meno rieky pred vyriešením nie je v žiadnom texte. Scéna nedáva číslicu ani predmet.
- **Priebeh:**
  1. **Karta miesta:** „Ďalšie miesto: Starý most“, cesta od gotickej veže (asi sedemsto metrov, približne deväť minút), vstup od parku a **pravá strana mosta** (podľa OpenStreetMap je pri ceste od parku most s bielym oblúkom vpravo, Most SNP a hrad vľavo; Miloš potvrdil), plošina s lavičkami v strede mosta. Veta o bezpečnosti, „Otvoriť v mapách“ a „Som na moste“. Pevný odkaz (`mapsUrl`): OpenStreetMap so špendlíkom na plošine nad pilierom bližšie k parku (48.137550, 17.117330), priblíženie 18. Presnosť nie je kritická, v karte stojí „v strede mosta“.
  2. **Pátračova poznámka**, potom **úloha** o tvare druhého mosta (bez jeho mena) s 3 nápovedami (−5, −5, −10); prvá nápoveda je o zlej strane mosta.
  3. **Políčko „Je hmla a most nevidím“** pod otázkou (`fogOption`, `engine/puzzleFog.ts`):
     - Zaškrtnuté: pod políčkom sa ukáže kresba mosta (`public/images/chapter-two/most-v-hmle.svg`, kópia `docs/nahlady/apollo-silueta.svg` bez C2PA) a veta „Nápovedy sú teraz zadarmo.“; pri tlačidle nápovedy je „(zadarmo)“. Odpoveď sa píše ďalej.
     - **Kresba sa načíta až po zaškrtnutí** (pred ním nie je v stránke ani v popise pre čítačku).
     - **Body:** nápoveda otvorená počas zaškrtnutia je zadarmo a ostane zadarmo aj po odškrtnutí; nápovedy otvorené predtým ostanú zaplatené. Zaškrtnutie aj nápovedy zadarmo sú obyčajné príznaky v uložení (F5 ich zachová, formát uloženia sa nemení).
     - Pre čítačku: zaškrtávacie políčko s názvom a doplnkom „Ukáže kresbu mosta. Nápovedy budú bez odpočtu bodov.“
  4. **Mini hra „Pixelový znak“** (`components/minigames/NonogramGame.tsx`, herné jadro `engine/minigames/nonogram.ts`, typ `nonogram` v spoločnom ráme `MiniGame.tsx`):
     - Maľovaná krížovka 7 stĺpcov × 6 riadkov; čísla riadkov a stĺpcov sa počítajú z riešenia v dátach. Riešenie je jediné (test s riešičom) a znak netvorí písmeno.
     - Prepínač „Vyfarbiť / Krížik“ (aj na počítači). „Vyfarbiť“: prázdne → vyfarbené → krížik → prázdne; „Krížik“: krížik dá alebo zmaže. Keď rad sedí so svojimi číslami, čísla pri ňom zosvetlejú.
     - „Skontrolovať“ prijme iba presne vzor z dát (krížiky sa nerátajú), inak „Ešte to nesedí. Porovnaj čísla pri riadkoch a stĺpcoch.“ bez trestu. Po správnej kontrole „Znak je hotový.“ 1,8 s, potom sa História spustí sama.
     - **„Začať odznova“** (vedľa „Skontrolovať“, menšie a nenápadné, plocha na ťuknutie 44 px): vymaže vyfarbené políčka aj krížiky bez potvrdenia, bez trestu, nápovedy aj čas do „Preskočiť“ sa nemenia; prázdna mriežka sa uloží. Pri prázdnej mriežke je neaktívne, po vyriešení zmizne. Čítačka ohlási „Mriežka je vymazaná“ a výber prejde na prvé políčko. Keď sa tlačidlá nezmestia vedľa seba (napr. 320 px), „Začať odznova“ sa zalomí pod „Skontrolovať“; nič sa neprekrýva (test pri 320 px).
     - **Mobil:** políčka 40 px, mriežka s číslami 316 px; na úzkom mobile je širšia ako karta, preto je vycentrovaná na šírku obrazovky a karta ju neoreže. Stránka sa do strán neposúva a mriežka nezakryje tlačidlá (test pri 320 px).
     - Pre čítačku a klávesnicu: políčka sú tlačidlá so stavom („Riadok 2, stĺpec 3, prázdne“), čísla riadkov a stĺpcov ako zoznam, šípky sa pohybujú po mriežke, medzerník vyfarbí, X dá krížik.
     - Rozohraná mriežka sa ukladá (F5 pokračuje). 3 nápovedy zadarmo; preskočenie −10 bodov s vetou z dát; pre čítačku bez pokuty.
  5. **História miesta:** text z karty (prvý stály most, vojna, dočasný most do roku 2013, zelená farba z ankety), bez roku otvorenia obnoveného mosta.
  6. **Znak na moste a symbol** (obrad `keyRitual` typu `pixelSign`, predstavenie `components/chapter-two/BridgeSignArt.tsx`; Web Animations, iba priehľadnosť a transform, bez filtrov; asi 6,7 s):
     - Súmrak, zelená oceľová priehradová konštrukcia mosta a kosoštvorcová oceľová výplň → políčka pixelového znaku sa na výplni rozsvietia jedno po druhom → znak zažiari → jeho kópia sa zmenší a vtlačí do Zápisníka symbolov dole. Až potom text Histórie, karta symbolu a „Pokračovať“.
     - **Symbol „Pixelový znak mosta“ sa zapíše na začiatku predstavenia** (príznak obradu, `symbolReward.awardFlagId`, iba raz), aj po preskočení mini hry. V Zápisníku symbolov je tretí (po maske a prázdnom ráme). Bez dosky, predmetu a číslice.
     - Značka predstavenia `pixel-sign:` ako pri lúči. Ťuknutie na obrázok po 1,5 s skočí na koniec; pre čítačku jedno tlačidlo „Ukázať znak“; pri vypnutých animáciách hneď koniec.
     - Kresba symbolu podľa `docs/nahlady/znak-mosta.svg` (Claude pre Mysterium, bez bloku C2PA) v `components/chapter-two/PixelSignArt.tsx`; vzor políčok je rovnaký ako riešenie mini hry (test).
  7. „Pokračovať“: dočasná karta „Ďalšie miesto: pripravujeme“ (bez názvu miesta).
- **Zvuky:** 6 pripravených miest (4 v mini hre, 2 pri znaku), spolu 54 zvukov.
- **Staré uloženie** na dočasnej karte po scéne 6 sa presunie na kartu Starého mosta.

### Testy

- Node testy overujú dáta (číslice, poradie, nápovedy, časy, popisy pre čítačku) a celú kapitolu so skóre 1010.
- Testy v prehliadači (proti hotovej verzii) overujú okno „Prezrieť“:
  - 3D aj 2D, otáčanie, ťukanie, nápovedy po čase, „Ukáž číslicu“,
  - zápisník, truhlicu, kolieska, zlý a dobrý kód, skladanie kľúča.

## Čo je dobré a čo nefunguje

| Mechanika (scény) | Čo je dobré | Čo nefunguje |
|---|---|---|
| **Otáčanie a hľadanie číslice na hrane** (1 žetón) | 3D otáčanie je pekné a prekvapí. Žetón súvisí s miestom (nultý kilometer). | Číslica sa nájde náhodným otáčaním, s miestom ani s odpoveďou nesúvisí. Hráč na mieste nemusí nič pozorovať. |
| **Otočiť list alebo mapu** (3 strana denníka, 5 mapa námestia) | Jednoduché, zrozumiteľné. | **Príliš ľahké:** jeden ťuk a je hotovo. Dvakrát rovnaký trik. Nesúvisí s miestom. |
| **Počítanie ťukaním** (2 veže, 4 lúče, 7–9 zárezy) | Jasné pravidlo „koľko je X“, dá sa to aj s čítačkou. | **Päťkrát rovnaká hra, z toho trikrát za sebou (zuby 7–9).** Mechanické ťukanie bez logiky. Na 360 px malé ciele (9 zárezov na malom zube). Výsledok nesúvisí so skutočným detailom na budove. Hráča nepobaví. |
| **Slovo v prepise** (6 Strážca) | Príbehové, číslica je „vyslovená“ Strážcom. | Zvýraznené slovo prezrádza odpoveď hneď. Slovo je síce súčasťou príbehu, no hľadanie je príliš ľahké. |
| **Skladanie kľúča** (koniec aktu III) | Silný moment, pekná animácia. | Bez zmeny. |
| **Truhlica so zámkami** (finále) | Wow efekt, kolieska, 3D, logika troch zámkov. | Bez zmeny. Náročnejšia na výkon (3D), má však 2D zálohu. |
| **Nápovedy v okne „Prezrieť“** | Prichádzajú samy podľa nečinnosti, nevtieravo. | Po 40 až 60 s je „Ukáž číslicu“ **bez pokuty**, takže hľadanie sa dá úplne obísť. |
| **Celkovo** | Každý predmet má jednu číslicu, zápisník a truhlica sú prehľadné. | Číslice nevyžadujú byť na mieste (stačí obrazovka). Hľadanie trvá zväčša 10 až 30 sekúnd. Chýba prekvapenie a stupňovanie, hra je skôr kontrola než zábava. |
