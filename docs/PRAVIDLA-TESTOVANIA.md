# Pravidlá testovania

Schválené 21. 11. 2026, **nové pravidlo 22. 12. 2026** (rozhodnutie Miloša), **počítadlo krokov zrušené 22. 12. 2026** (rozhodnutie Miloša). Celá séria testov v prehliadači trvá asi 80 minút, preto sa nespúšťa po každom kroku a nespúšťa ju Claude sám.

## Po každom kroku

1. Test pred zmenou a po nej: nový alebo rozšírený test najprv ukáže chybu, po zmene prejde.
2. Kontrola typov (`npx tsc --noEmit`).
3. Lint: v upravených súboroch žiadny nový problém.
4. Všetky Node testy (`tests\run-node.ps1`).
5. V prehliadači **iba cielené testy** toho, čoho sa krok dotkol (tabuľka nižšie). Pri spustení testovacieho servera vznikne aj hotová verzia hry (build).
   - **Jeden režim** (s animáciami), napríklad `o3`, nie `o3:reduced` (doplnenie 22. 12. 2026).
   - **Oba režimy** iba vtedy, keď sa v kroku menil vzhľad, animácia alebo vypínanie animácií.
6. **Test S1** (`s1`), ak sa menilo menu kapitol alebo štart kapitol.
7. Počas dlhého behu testov Claude nič nekontroluje opakovane; výsledok si pozrie raz na konci.
8. Záznam v denníku (`docs/PRACOVNY-DENNIK.md`), aj s chybami, a commit iba dotknutých súborov. Žiadny push.

**Vždy povinné** (sú súčasťou všetkých Node testov alebo sa spúšťajú pri dotknutej časti):
- strážny test O19 a testy nápovedí (pravidlo „hráč sa nikdy nezasekne“: každá úloha končí nápovedou s odpoveďou alebo „Preskočiť (−10 bodov)“),
- skóre 1010 za celú kapitolu I,
- texty (schválené znenie, súpis hlasov),
- súradnice zastávok a odkazy „Otvoriť v mapách“,
- všetky Node testy.

**Nová scéna alebo nová mini hra = vždy nový základný test priechodu** (scénu alebo mini hru sa dá prejsť od začiatku do konca, aj po F5).

**Nová scéna kapitoly II** (doplnenie 22. 12. 2026) – stačí:
- typecheck,
- lint,
- Node testy,
- cielený test priechodu tej scény v prehliadači,
- mini hry kapitoly I (N1, O15, O16, O18, O20, O19), ak sa menil spoločný rám mini hier (M0, `components/minigames/MiniGame.tsx`).

S1 iba vtedy, ak sa menilo menu alebo ukladanie.

## Celá séria v prehliadači

- **Kedy je potrebná (iba v týchto prípadoch, od 22. 12. 2026):**
  - pred poslaním hry testerom,
  - na konci kapitoly II a na konci kapitoly III,
  - po zmene ukladania hry, štartu kapitoly, herného jadra (engine) alebo bodovania.
- **Počítadlo krokov „N z 6“ je zrušené** (22. 12. 2026). Záznam v denníku ho už nemá; staršie záznamy ho majú iba ako históriu.
- **Celú sériu Claude nespúšťa sám.** Ak je podľa pravidla potrebná, napíše to Milošovi. Miloš ju spustí skriptom `tests\run-series.ps1` a pošle iba súhrn. Počas dlhých behov Claude nič nekontroluje a nečaká.
- **Náhodné zlyhania pri zaťažení** (doteraz B4c2 a N1): test sa zopakuje samostatne. Ak dvakrát za sebou prejde, zapíše sa ako zaťaženie počítača, nie chyba hry. Ak zlyhá znova, hľadá sa príčina.

## Časť hry → testy v prehliadači

| Časť hry | Testy v prehliadači |
|---|---|
| Truhlica vo finále | B4b, B4c1, B4c2, B4c3, O4, O5, O6, O7 |
| Fotografia a útržky | O3 |
| Finále (Strážca, ďalšie miesto, záver) | I1, B3b, O1, H3 |
| Scéna 9 a mini hra | L1, N1 |
| Cesty, vodidlá, mapy, „Vydaj sa…“ | C1, E5, O9 |
| Kódy, kapitoly, „Mám kód“ | F3, K2, K3, E5 |
| Menu kapitol, štart kapitol, uloženie po kapitolách | S1, K2 |
| Hlasy a videá | H2, H3, G1, I1 |
| Vzhľad a ovládanie celej hry (hlavička, Inventár, kontrast) | D2, D3a, D4, D5, C6 |

Ak krok zasahuje do viacerých častí, spustia sa testy všetkých dotknutých častí. Ak ide o prípad, keď je potrebná celá séria (pozri vyššie), Claude to napíše Milošovi.
