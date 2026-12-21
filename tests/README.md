# Testy projektu Mysterium

Tento priečinok obsahuje kontrolné skripty hry. Hráči ho nikdy nedostanú: hra ho nenačítava, lint ho preskakuje (`eslint.config.mjs`) a TypeScript tiež (`tsconfig.json`).

## Čo je kde

- `node/`: 47 testov dát a kódu, ktoré bežia bez prehliadača.
  - `test-values.mjs` počíta kódy zámkov a odpovede priamo z dát hry.
- `browser/`: testy v prehliadači (Chrome cez ladiaci port 9333) na mobilnej šírke.
- `tools/`: pomocné skripty:
  - kópia projektu (`mirror.mjs`),
  - príprava uložených hier (`gen-saves.mjs`, `*-make-save.mjs`),
  - hodnoty pre testy v prehliadači (`gen-fixtures.mjs`, `fixtures.mjs`),
  - príprava všetkého naraz (`prepare.ps1`).
- `run-node.ps1`: spustí všetky Node testy.
- `run-browser.ps1`: spustí jeden test v prehliadači.
- `run-series.ps1`: spustí celú sériu testov v prehliadači (64 behov).

## Spustenie (PowerShell, v priečinku projektu)

```
& .\tests\run-node.ps1                         # všetky Node testy
& .\tests\run-node.ps1 -Only o20,n1 -Show      # vybrané testy s celým výpisom
& .\tests\run-series.ps1                       # celá séria v prehliadači (asi 75 minút)
& .\tests\run-series.ps1 -Tests @("o20", "o20:reduced")   # cielené testy
```

`run-series.ps1` sám spustí `npm run test:server` a na konci server vždy zastaví (`npm run stop`).

## Pracovný priečinok mimo projektu

Testy pracujú v `%LOCALAPPDATA%\mysterium-tests`. Ten obsahuje:

- čerstvú kópiu projektu,
- uložené hry,
- `fixtures.json`,
- snímky obrazovky,
- profily Chrome.

`prepare.ps1` tento priečinok pri každom behu pripraví znova. Ak sa niečo z neho stratí, stačí test spustiť ešte raz.

## Pravidlo: žiadne skutočné kódy ani odpovede

V súboroch tohto priečinka nesmú byť zapísané:

- kódy zámkov,
- číslice predmetov,
- odpovede úloh,
- názov ďalšieho miesta.

Testy ich počítajú pri behu z dát hry:

- Node testy cez `node/test-values.mjs`,
- testy v prehliadači cez `tools/fixtures.mjs`, ktorý číta `fixtures.json` z pracovného priečinka.

Kde treba overiť, že sa text nezmenil, test porovnáva odtlačok (sha256), nie samotný text.
