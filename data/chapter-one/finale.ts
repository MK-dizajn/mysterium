import type { ChapterFinale } from "../../types/game";

/*
 * Finále kapitoly I (kroky B3 až B7). Texty sú schválené autorom; dočasná
 * je ešte cesta k ďalšiemu miestu (isPlaceholder), overí sa v teréne.
 * Obrazovky finále pribudnú v krokoch B4 až B7.
 */
export const chapterOneFinale: ChapterFinale = {
  guardian: {
    title: "Strážca prichádza",
    text:
      "Z tmy pod bránou sa ozvú kroky. Strážca nesie ťažkú truhlicu a kladie ju pred teba. ‚Pátrač ju uzamkol tromi zámkami a jeden kľúč nestačil. Každý zámok sa otvára tým, čo si našiel. Poznáš kódy. Máš aj kľúč.‘",
    // Video 3 (prehrávač Kino); text ostáva ako záloha a popis pre čítačku.
    videoSrc: "/videos/strazca-truhlica.mp4",
    posterSrc: "/videos/strazca-truhlica.poster.jpg",
    captionsSrc: "/videos/strazca-truhlica.sk.vtt",
    skipLabel: "Preskočiť",
    continueLabel: "Otvoriť truhlicu",
  },

  chest: {
    title: "Truhlica starého pátrača",
    intro:
      "Tri zámky, tri trojice číslic. Otváraj ich v poradí, v akom si získaval stopy.",
    introAllOpen: "Všetky tri zámky povolili. Zostáva posledný krok: Zlatý kľúč.",
    introOpened: "Truhlica je otvorená. Pátrač ti v nej nechal posledný útržok.",
    lockActIds: ["act-1", "act-2", "act-3"],
    keyItemId: "golden-pressburg-key-complete",
    wrongCodeText: "Zámok sa ani nepohol. Niektorá číslica nesedí.",
    // Nápoveda bez straty bodov; číslice sa doplnia zo zápisníka v hre.
    lockHintScenesText:
      "Zámok {lock}: číslice zo scén {scenes}. Nájdeš ich v zápisníku pod truhlicou.",
    lockHintDigitsText:
      "Zámok {lock}: v zápisníku sú číslice {digits}. Nastav ich na kolieskach zľava doprava.",
    lockOpenedText: "Gratulujem, zámok sa otvoril. Pokračuj ďalším zámkom.",
    lastLockOpenedText:
      "Gratulujem, posledný zámok sa otvoril. Teraz vlož Zlatý kľúč.",
    unlockLabel: "Odomknúť zámok",
    lockOpenLabel: "odomknutý",
    lockClosedLabel: "zamknutý",
    lockNextLabel: "na rade",
    rotateHint: "Ťahaj a otáčaj truhlicu. Ťukni na zámok.",
    rotateHintAllOpen: "Ťahaj a otáčaj truhlicu.",
    backLabel: "Späť",
    dialHint: "Ťukni hore alebo dole na koliesko, alebo ním potiahni prstom.",
    dialWheelLabel: "Koliesko {index} z {count}",
    accessibleControlsTitle: "Ovládanie pre klávesnicu a čítačku",
    insertKeyLabel: "Vložiť Zlatý kľúč",
    keyTurningText: "Kľúč zapadol. Pomaly ho otáčaš…",
    openedHint: "Štvrtý útržok sa vznáša nad truhlicou.",
    openedText:
      "Veko sa pomaly dvíha. Vnútri leží posledný útržok fotografie.",
    continueLabel: "Prijať útržok",
    reward: {
      id: "torn-photo-fragment-chest",
      title: "Štvrtý útržok fotografie",
      icon: "🖼️",
      description:
        "Posledný útržok, ktorý pátrač ukryl pod zámkami. Teraz sa dajú zložiť všetky štyri.",
      actId: "act-3",
    },
  },

  photo: {
    // Obrázok SND v štýle starej fotografie (Gemini, 20. 11. 2026; licencia
    // v docs/MEDIA-LICENCIE.md). Pomer 4 : 3 – výmena: stačí vymeniť súbory
    // alebo cesty, kód netreba meniť. Malá verzia je pre drobné zmenšeniny.
    imageSrc: "/images/finale/historicka-fotografia.webp",
    thumbnailSrc: "/images/finale/historicka-fotografia-mala.webp",
    backImageSrc: "/images/finale/rub-papier.webp",
    imageAlt: "Stará sépiová fotografia mesta",
    fragmentIds: [
      "torn-photo-fragment-act-1",
      "torn-photo-fragment-act-2",
      "torn-photo-fragment-act-3",
      "torn-photo-fragment-chest",
    ],
    title: "Historická fotografia",
    frontDescription:
      "Štyri útržky sa samy spojili. Na starej snímke stojí budova, ktorú ešte nepoznáš, a na rube je poznámka.",
    backLines: [
      "Prešporok ukrýval viac než jeden kľúč.",
      "Tam, kde sa za oponou skrýva pamäť mesta, nájdeš ďalšiu stopu.",
      "Miesto: Slovenské národné divadlo",
      "— pátrač",
    ],
    turnLabel: "Otočiť",
    zoomInLabel: "Priblížiť",
    zoomOutLabel: "Oddialiť",
    frontSideLabel: "Predná strana fotografie",
    backSideLabel: "Zadná strana fotografie",
    continueLabel: "Pokračovať v pátraní",
  },

  nextPlace: {
    question: "Kde pokračuje pátranie? Zadaj názov miesta z fotografie.",
    acceptedAnswers: [
      "Slovenské národné divadlo",
      "SND",
      "Národné divadlo",
    ],
    wrongAnswerText: "Toto nie je to miesto. Pozri sa na fotografiu ešte raz.",
    // Musí sedieť s textom na zadnej strane fotografie (photo.backLines).
    answerHint: {
      afterWrongAttempts: 2,
      text: "Na zadnej strane fotografie je napísané miesto: Slovenské národné divadlo.",
    },
    submitLabel: "Overiť odpoveď",
    showPhotoLabel: "Pozrieť fotografiu",
    closePhotoLabel: "Zavrieť",
    cardTitle: "Ďalšie miesto",
    addressLabel: "Adresa",
    directionsLabel: "Ako sa tam dostaneš",
    finishLabel: "Dokončiť kapitolu",
    name: "Slovenské národné divadlo",
    address: "Hviezdoslavovo námestie 1, Bratislava",
    // Bod pri hlavnom vstupe historickej budovy z Hviezdoslavovho námestia –
    // odmeral Miloš v Google Maps 21. 11. 2026 (docs/SUPIS-MIEST.md).
    mapPoint: { lat: 48.142235, lng: 17.109815 },
    mapsButtonLabel: "Otvoriť v mapách",
    // Cesta je dočasná, overí sa v teréne.
    directions:
      "Od Primaciálneho námestia sa vráť na Hlavné námestie a prejdi ulicou Rybárska brána na Hviezdoslavovo námestie. Divadlo stojí na jeho konci.",
    isPlaceholder: true,
  },

  ending: {
    label: "Kapitola dokončená",
    title: "Zlatý prešporský kľúč",
    paragraphs: [
      "Kľúč, ktorý si držal, neotvoril dvere, ale pamäť mesta. Michalská brána, úzky dom, lekáreň, stará univerzita, palác, radnica, fontána aj sála, v ktorej sa podpísal mier. Všetko si pamätá, kým sa nenájde niekto, kto si to dokáže prečítať. Pátrač to vedel. Preto nezanechal odpovede, iba stopy.",
    ],
    audioSrc: "/audio/hlas-077-rozpravac.mp3",
    quoteTitle: "Posledná strana denníka",
    // Úvodzovky „…“ doplní záverečná obrazovka.
    journalQuote: "Prešporok neukrýval jeden kľúč. Toto bol iba prvý.",
    journalQuoteAudioSrc: "/audio/hlas-078-patrac.mp3",
    scoreLabel: "Konečné skóre",
    continuationTitle: "Druhý prípad sa blíži",
    continuationText:
      "Fotografia na teba čaká. Hľadaj miesto, na ktoré ukazuje, a pátranie pokračuje.",
    showPlaceLabel: "Zobraziť ďalšie miesto",
    restartLabel: "Hrať kapitolu od začiatku",
    restartConfirmTitle: "Začať odznova?",
    restartConfirmMessage:
      "Dokončenú kapitolu aj získané body vymažeš a začneš od prvej zastávky. Túto akciu nemožno vrátiť.",
    restartConfirmLabel: "Áno, začať odznova",
  },
};
