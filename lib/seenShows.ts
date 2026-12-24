/*
 * Predstavenia, ktoré hráč v tejto karte prehliadača už videl (napr.
 * rozsvietenie mosta s lanovkou, 24. 12. 2026). Pamätá si to iba otvorená
 * karta (sessionStorage): po F5 sa predstavenie nezopakuje a hra skočí rovno
 * na jeho koniec. Samotné uloženie hry je inde a táto pamäť ho nemení.
 */
const SEEN_SHOWS_KEY = "mysterium-seen-shows";

function readSeenShows(): string[] {
  try {
    const value: unknown = JSON.parse(window.sessionStorage.getItem(SEEN_SHOWS_KEY) ?? "[]");
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

/** Videl hráč v tejto karte predstavenie s týmto menom? */
export function hasSeenShow(name: string): boolean {
  return readSeenShows().includes(name);
}

/** Zapamätá si, že predstavenie začalo (chyba úložiska hru nezastaví). */
export function markShowSeen(name: string) {
  try {
    const seen = readSeenShows();
    if (!seen.includes(name)) {
      window.sessionStorage.setItem(SEEN_SHOWS_KEY, JSON.stringify([...seen, name]));
    }
  } catch {
    // Bez pamäte karty sa predstavenie po F5 zopakuje.
  }
}
