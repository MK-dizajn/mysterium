# Vývojový server na telefóne (npm run dev cez Wi-Fi)

Na čo to je: vyskúšať na telefóne veci, ktoré fungujú iba na vývojovom serveri. Napríklad odomknutie kapitol adresou `?dev-odomknut=1`.

Hotová verzia pre hráčov (`npm run build`, `npm run test:server`) sa tým nemení. `?dev-odomknut=1` tam ostáva bez účinku.

Bežné testovanie na mobile ostáva cez `npm run test:server`.

## Prečo treba lokálny súbor

Vývojový server pustí telefón len z adresy počítača, ktorú mu povolíš. Adresa sa mení podľa toho, na ktorej Wi-Fi je počítač. Preto nie je zapísaná v projekte, ale v súbore `.env.local`:

- je iba v tvojom počítači,
- do Gitu nejde (`.gitignore` ho vynecháva),
- v GitHub Desktop ho medzi zmenami neuvidíš.

## Jednorazové nastavenie

1. Počítač aj telefón pripoj na rovnakú Wi-Fi.
2. Vo VS Code otvor terminál (menu **Terminal → New Terminal**) a napíš:
   ```
   npm run dev
   ```
3. Hneď na začiatku sa vypíše riadok:
   `Adresa 192.168.x.x nie je v súbore .env.local – telefón by sa nepripojil.`
   Číslo `192.168.x.x` je adresa tvojho počítača, opíš si ho.
4. Server zastav: v termináli stlač **Ctrl + C**, potom napíš `npm run stop`.
5. Vo VS Code vytvor v hlavnom priečinku projektu (tam, kde je `package.json`) nový súbor s názvom `.env.local`, s bodkou na začiatku. Postup:
   - pravým tlačidlom klikni na voľné miesto v zozname súborov,
   - vyber **New File…**,
   - napíš názov `.env.local`.
6. Do súboru napíš jeden riadok s adresou z kroku 3, napríklad:
   ```
   MYSTERIUM_TELEFON_ADRESY=192.168.0.120
   ```
   Ak používaš dve siete (doma a inde), napíš obe adresy oddelené čiarkou:
   ```
   MYSTERIUM_TELEFON_ADRESY=192.168.0.120,192.168.1.168
   ```
   Súbor ulož (Ctrl + S).

## Spustenie pre telefón (vždy)

1. Počítač aj telefón na rovnakej Wi-Fi.
2. V termináli: `npm run dev`
3. Vypíše sa riadok `Telefón (rovnaká Wi-Fi): http://192.168.x.x:3000/?dev-odomknut=1`. Túto adresu otvor v prehliadači telefónu.
   - Ak sa namiesto toho vypíše „nie je v súbore .env.local“, počítač je na inej sieti. Doplň novú adresu do `.env.local` (krok 6 vyššie), zastav server a spusti ho znova.
4. Prvé otvorenie trvá dlhšie (pol minúty až minútu), server stránku najprv pripravuje.
5. Ak sa Windows opýta, či povoliť Node.js v sieti, povoľ ho pre **súkromné siete**.
6. Po skončení: v termináli **Ctrl + C**, potom `npm run stop`. Vývojový server zaberá veľa pamäte, nenechávaj ho bežať.
