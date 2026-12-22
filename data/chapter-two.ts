import type { Chapter } from "../types/game";
import { chapterOne } from "./chapter-one";

/*
 * Kapitola II – Tiene starého Prešporka (krok 1c, 22. 12. 2026).
 * Zatiaľ iba úvod (prológ): úvodná obrazovka, Strážca odovzdá prvú tieňovú
 * dosku a karta prvého miesta. Scény pribudnú v ďalších krokoch.
 * Texty schválil autor – nemeniť.
 */
export const chapterTwo: Chapter = {
  id: "bratislava-chapter-2",
  city: "Bratislava",
  title: "Stratený denník starého pátrača",
  subtitle: "Kapitola II: Tiene starého Prešporka",

  prologue: {
    intro: {
      eyebrow: "Kapitola II",
      title: "Tiene starého Prešporka",
      continueLabel: "Pokračovať",
    },
    guardian: {
      title: "Strážca sa vracia",
      text: "Pátrač nenechal len kľúč. Nechal aj päť tieňových dosiek. Každá nesie siluetu niečoho, čo z mesta zmizlo alebo sa zmenilo. Prvú ti odovzdávam. Zatiaľ je tmavá a nič nehovorí. Ostatné ti mesto dá samo, keď sa naučíš čítať jeho tiene.",
      continueLabel: "Prevziať dosku",
      // Video a hlas Strážcu pribudnú neskôr (videoSrc, posterSrc, captionsSrc, voiceSrc).
    },
    item: {
      id: "tienova-doska-1",
      title: "Tieňová doska I",
      icon: "▣",
      description: "Mosadz, studená na dotyk. Výrez ešte nič nehovorí.",
      view: {
        art: "shadowPlate",
        numeral: "I",
        alt: "Mosadzná tieňová doska s tmavým výrezom",
      },
    },
    itemNotice: "Pribudlo do Inventára: Tieňová doska I",
    goLabel: "Ísť k divadlu",
    place: {
      cardTitle: "Ďalšie miesto",
      addressLabel: "Adresa",
      name: "Slovenské národné divadlo",
      address: "Hviezdoslavovo námestie 1",
      mapsQuery: "Slovenské národné divadlo, Hviezdoslavovo námestie 1, Bratislava",
      mapsButtonLabel: "Otvoriť v mapách",
      // Bod pri vchode zatiaľ neodmeraný – mapy hľadajú podľa názvu a adresy.
      mapPoint: null,
    },
    backLabel: "Späť do menu",
  },

  quests: [],
  acts: [],
  scenes: [],

  // Rovnaké nápisy navigácie ako v kapitole I.
  guidance: chapterOne.guidance,
};
