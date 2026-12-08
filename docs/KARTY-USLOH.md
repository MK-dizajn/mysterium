# Karty úloh – odmeny, kódy a truhlica (kapitola I)

Návrh odmien po úlohách pre kapitolu I. Pôvodne išlo iba o návrh; k 25. 10. 2026 je naprogramovaný (pozri poznámky „Dnes v hre“).

Súvisí s `docs/KONCEPT-ZAZITKU.md` (časti B, C, D a F).

---

## 1. Kódy zámkov

**Rozhodnutie:** kódy zámkov sú **jednociferné**. Každý predmet nesie **jednu číslicu** a každý zámok má **3 číslice**.

| Zámok | Scény | Kód |
|---|---|---|
| I | 1 až 3 | **3 – 8 – 1** |
| II | 4 až 6 | **6 – 0 – 4** |
| III | 7 až 9 | **9 – 2 – 7** |

**Starý dvojciferný systém sa nahradil** (pôvodne niesol každý dôkaz dvojicu číslic; krok B1a).

**Dnes v hre (25. 10. 2026):**
- každý predmet nesie jednu ukrytú číslicu, ktorú hráč objaví v okne „Prezrieť“ a ktorá sa zapíše do Zápisníka kódov,
- truhlica je jedna, vo finále, s tromi zámkami a Zlatým kľúčom; konce aktov sú bez truhlice (pôvodne boli dve truhlice, po akte I a II – pozri časť „Zmeny konceptu“ v `docs/KONCEPT-KAPITOL.md`),
- kódy zámkov sa odvodzujú z dát scén (kroky A1 a A2) a kontroluje ich iba engine (`engine/finale.ts`).

## 2. Odmeny po úlohách

| Scéna | Miesto | Odmena (predmet) | Číslica | Ako je číslica ukrytá |
|---|---|---|---|---|
| 1 | Michalská brána | mosadzný žetón nultého kilometra | **3** | vyrytá na okraji – predmet treba otočiť na hranu |
| 2 | Najužší dom | kus starej mapy s vyznačeným domom č. 15 | **8** | spočítať veže v starom meste |
| 3 | Lekáreň U Salvátora | strana z denníka s perokresbou váh a radou „Čokoľvek robíš, mysli na koniec“ (od 8. 12. 2026) | **1** | podčiarknutá číslica v poznámke na okraji |
| 4 | Academia Istropolitana | pečať vzdelanosti | **6** | spočítať lúče okolo koruny |
| 5 | Mirbachov palác | druhý kus mapy | **0** | číslica pri kompase |
| 6 | Stará radnica | hlasová nahrávka Strážcu (zatiaľ iba text) | **4** | Strážca povie číslicu a v prepise sa zvýrazní |
| 7 | Maximiliánova fontána | prvý zub Zlatého kľúča | **9** | počet zárezov |
| 8 | Primaciálny palác | druhý zub Zlatého kľúča | **2** | počet zárezov |
| 9 | Bratislavský mier | tretí zub Zlatého kľúča | **7** | počet zárezov |
| 10 | Finále | Zlatý prešporský kľúč zložený z troch zubov | – | – |

**Kontrola pri kreslení:** pri predmetoch, kde sa číslica počíta, musí obrázok obsahovať presne toľko prvkov, koľko je číslica:
- mapa: **8 veží**,
- pečať: **6 lúčov**,
- zuby kľúča: **9**, **2** a **7 zárezov**.

- **Vodidlá na ďalšie miesto:** každá odmena nesie vodidlo na ďalšie miesto. Presné znenie doplní autor podľa terénu (pozri Otvorené veci).
- **Tlačidlo „Ukáž cestu“:** pri každej odmene je tlačidlo, ktoré ukáže dnešný text trasy (`nextInstruction` scény), **bez straty bodov**.

### Vodidlá na ďalšie miesto a „Ukáž cestu“ (krok C1, hotové)

Vodidlo je v dátach pri odmene scény (`clue`) a zobrazí sa na obrazovke histórie v karte „Ďalšia stopa“ a v Inventári pri predmete („Stopa: …“). Pôvodný `nextInstruction` je rozdelený na poznámku pátrača (`nextReflection`) a cestu (`route`). Cestu ukáže tlačidlo „Ukáž cestu“ na obrazovke histórie a na úlohe ďalšej scény – bez straty bodov, nepočíta sa ako nápoveda.

| Scéna → ďalšia | Vodidlo | Cesta („Ukáž cestu“) |
|---|---|---|
| 1 → 2 | Brána je iba začiatok. Ďalšia stopa býva v dome, ktorý mal medzi susedmi sotva miesto – nehľadaj ďaleko od brány. | Najužší dom stojí len pár krokov od Michalskej brány. Prejdi bránou a obzri sa po úzkych domoch hneď pri nej. |
| 2 → 3 | Choď tam, kde sa mesto kedysi liečilo. Nad vchodom dodnes bdie Spasiteľ. | Pokračuj Michalskou ulicou smerom na Ventúrsku a následne na Panskú ulicu. Tvojou ďalšou zastávkou je historická Lekáreň U Salvátora. |
| 3 → 4 | Vráť sa na ulicu, kde sa v meste prvýkrát učilo ako na univerzite. Hľadaj dom poznania. | Pokračuj po Panskej ulici späť na Ventúrsku. Zastav sa pri budove Academie Istropolitany s pamätnou tabuľou. |
| 4 → 5 | Pri františkánoch stojí palác, ktorý nesie meno svojho posledného majiteľa. | Pokračuj po Ventúrskej smerom na Františkánske námestie. Zastav sa pred Mirbachovým palácom. |
| 5 → 6 | Hlavné námestie je blízko. Choď k veži, z ktorej sa mesto kedysi spravovalo samo. | Z Františkánskeho námestia pokračuj krátkou cestou na Hlavné námestie. Zastav sa pred vežou Starej radnice. |
| 6 → 7 | V strede námestia už stáročia tečie voda. Niekto nad ňou drží stráž. | Zostaň na Hlavnom námestí a prejdi niekoľko krokov do jeho stredu k Maximiliánovej fontáne. |
| 7 → 8 | Prejdi krátkym priechodom k palácu, kde kedysi sídlili arcibiskupi. | Z Hlavného námestia pokračuj cez krátky priechod na Primaciálne námestie. Zastav sa pred hlavným priečelím Primaciálneho paláca. |
| 8 → 9 | Ostaň pri paláci. Jeho steny pamätajú viac, než ukazuje priečelie. | Zostaň pri Primaciálnom paláci. Ďalšia úloha sa odohráva na tom istom mieste. |
| 9 → 10 | Všetky stopy máš pri sebe. Neodchádzaj – otvor denník a pozri sa na ne spolu. | Zostaň pri Primaciálnom paláci a otvor poslednú časť pátračovho prípadu. |
| 10 → finále | Kľúč otvára viac, než si myslíš. Strážca vie, ktorý zámok. | – (finále nasleduje na tom istom mieste) |

Odstránené úniky: „na Ventúrskej 3“ (scéna 3), „…a rodovým znakom“ (scéna 4, odpoveď úlohy 5) a „…k jeho Zrkadlovej sieni“ (scéna 8, odpoveď úlohy 9). Všetko je dostupné zvonku, nič neposiela hráča dovnútra budov.

**Dnes v hre:**
- po každej úlohe hráč dostane dôkaz s dvojcifernou číslicou: žetón, mosadzný štítok, lekárnickú pečať, pečať Academie, pečať rodu Nyáry, úlomok delovej gule, rytiersku sponu, emblém C · I, pečať mieru,
- ďalšie miesto sa ukáže iba v texte „Ďalšia stopa“ na obrazovke histórie.

### Mechanika: hľadanie číslice a Zápisník kódov

1. Pri odmene hráč klikne na **„Prezrieť“**. Predmet sa zväčší.
2. Hráč na predmete číslicu **nájde** alebo **spočíta** (podľa stĺpca „Ako je číslica ukrytá“).
3. Po nájdení **zaznie zvuk** a číslica sa **sama zapíše do „Zápisníka kódov“**.
4. Zápisník kódov má **tri zámky po troch miestach**. Číslice, ktoré hráč ešte nenašiel, sú **prázdne**.
5. Keď hráč chvíľu nič nerobí, miesto s číslicou na predmete **jemne žiari**.
6. Tlačidlo **„Ukáž číslicu“** je **posledná možnosť**, ak hráč číslicu nenájde ani po žiare.
7. Pri truhlici hráč **nastavuje kolieska podľa Zápisníka kódov**.

### Obrázky predmetov

- Obrázky predmetov sa **kreslia v kóde (SVG a CSS)**, nie AI obrázkami.
- Hra má vďaka tomu vlastné obrázky bez cudzích licencií a dajú sa ľahko meniť, napríklad počet veží alebo zárezov.

### Poradie krokov

- **B1a:** prechod na **jednociferné kódy** (číslice 3-8-1, 6-0-4, 9-2-7 v dátach scén namiesto dnešných dvojíc).
- **B1b:** samostatný krok **po B1a**: „Prezrieť“, hľadanie číslice na predmete, Zápisník kódov, žiara a „Ukáž číslicu“, kreslené obrázky predmetov.

## 3. Konce aktov

Konce aktov sú ľahké momenty **bez truhlice**:

| Koniec | Moment | Útržok fotografie |
|---|---|---|
| akt I | hlas Strážcu | prvý väčší útržok fotky |
| akt II | pečať | druhý útržok |
| akt III | zloženie kľúča | tretí útržok |
| truhlica (finále) | – | **štvrtý útržok s adresou** |

**Dnes v hre (25. 10. 2026):** podľa tabuľky – po každom akte obrazovka prechodu aktu bez truhlice (hlas Strážcu, pečať, zloženie kľúča) s útržkom fotografie (`torn-photo-fragment-act-1`, `-act-2`, `-act-3`); štvrtý útržok je v truhlici vo finále. Pôvodne bola po akte I a II truhlica a po akte III nič.

## 4. Truhlica na konci kapitoly

- Truhlica je **jedna, na konci kapitoly**.
- Má **tri zámky**, každý s **kolieskami 0 až 9** a **3 číslicami** na zámok.
- Po zadaní všetkých troch kódov hráč **vloží Zlatý kľúč do stredného zámku** a **veko sa otvorí**.
- V truhlici je štvrtý útržok fotografie s adresou ďalšieho miesta.

**Dnes v hre (25. 10. 2026):** jedna truhlica vo finále s tromi zámkami (kolieska 0 až 9, tri číslice na zámok, v 3D s priblížením na zámok), po nich vloženie Zlatého kľúča a otvorenie veka; vo vnútri štvrtý útržok fotografie. Pôvodne boli dve truhlice po akte I a II, každá s jedným zámkom na dvojciferné dvojice.

## 5. Staré uložené hry

**Rozhodnutie:** po zmene na jednociferné kódy sa staré uložené hry **resetujú** (hráč začne odznova).

Poznámka k realizácii: je to zámerná výnimka z doterajšieho pravidla „uložený postup sa nemaže“. Pred zmenou treba rozhodnúť, ako sa reset spraví a ako sa o ňom hráč dozvie. Napríklad nová verzia kľúča uloženia a krátka správa na úvodnej obrazovke.

## 6. Otvorené veci

| Vec | Stav |
|---|---|
| Presné vodidlá na ďalšie miesto pri každej odmene (po terénnom overení) | doplní autor |
| Texty koncov aktov (hlas Strážcu, pečať, zloženie kľúča) | doplní autor |
| Adresa a názov ďalšieho miesta (štvrtý útržok v truhlici) | doplní autor |
| Zvuk po nájdení číslice (zvukové súbory hry sú dnes prázdne) | treba nájsť alebo vytvoriť a zapísať do `docs/MEDIA-LICENCIE.md` |

---

## Na zosúladenie s ostatnými dokumentmi

Stav k 25. 10. 2026 (krok C4) – všetky body sú vyriešené:

- ~~`docs/KONCEPT-ZAZITKU.md`, časť C, ešte uvádza staré dvojciferné kódy.~~ Vyriešené: časť C odkazuje na ukryté číslice z predmetov úloh, staré kódy v nej už nie sú.
- ~~`docs/KONCEPT-KAPITOL.md` ešte uvádza „truhlica po každom akte“.~~ Vyriešené: platí „jedna truhlica na konci kapitoly“ a konce aktov sú bez truhlice. Pôvodné pravidlo je v časti „Zmeny konceptu“ v `docs/KONCEPT-KAPITOL.md`.
- ~~Zápisy krokov A1 a A2 v `docs/PRACOVNY-DENNIK.md` overovali staré dvojciferné kódy.~~ Vyriešené: pri prechode na jednociferné kódy (krok B1a) sa test dát upravil na nové kódy.
