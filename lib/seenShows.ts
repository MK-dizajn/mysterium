/*
 * Značka „predstavenie už začalo“ (napr. rozsvietenie mosta s lanovkou,
 * 24. 12. 2026). Pamätá si ju iba otvorená karta (sessionStorage), aby po F5
 * hra skočila rovno na koniec predstavenia (kabínka pri západke).
 *
 * Značka sa použije IBA po skutočnom obnovení stránky (F5) a iba vtedy, keď ju
 * zapísala predošlá stránka. Pri bežnom prechode scénou (aj druhýkrát v tej
 * istej karte, po novej hre alebo po načítaní uloženia) sa nepoužije a
 * predstavenie ide od začiatku. Každá stránka má vlastné id; značka nesie id
 * stránky, ktorá ju zapísala. Po dokončení predstavenia sa značka zmaže.
 * Uloženie hry je inde a táto pamäť ho nemení.
 */
const SEEN_SHOWS_KEY = "mysterium-seen-shows";

/** Id tejto stránky (nové pri každom načítaní, aj po F5). */
const PAGE_ID = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

function readSeenShows(): Record<string, string> {
  try {
    const value: unknown = JSON.parse(window.sessionStorage.getItem(SEEN_SHOWS_KEY) ?? "{}");
    // Starý tvar (zoznam mien) sa nepoužije: predstavenie pôjde od začiatku.
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      return {};
    }

    return Object.fromEntries(
      Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === "string")
    );
  } catch {
    return {};
  }
}

function writeSeenShows(seen: Record<string, string>) {
  window.sessionStorage.setItem(SEEN_SHOWS_KEY, JSON.stringify(seen));
}

/** Bola táto stránka načítaná obnovením (F5)? */
export function isPageReload(): boolean {
  try {
    const entry = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    return entry?.type === "reload";
  } catch {
    return false;
  }
}

/** Je v karte značka tohto predstavenia (od tejto alebo predošlej stránky)? Pre ladenie. */
export function hasShowMarker(name: string): boolean {
  return name in readSeenShows();
}

/**
 * Má hra skočiť na koniec predstavenia? Iba po F5 a iba so značkou, ktorú
 * zapísala predošlá stránka (nie táto).
 */
export function hasSeenShow(name: string): boolean {
  const marker = readSeenShows()[name];
  return marker !== undefined && marker !== PAGE_ID && isPageReload();
}

/** Predstavenie beží na tejto stránke (chyba úložiska hru nezastaví). */
export function markShowSeen(name: string) {
  try {
    const seen = readSeenShows();
    if (seen[name] !== PAGE_ID) {
      writeSeenShows({ ...seen, [name]: PAGE_ID });
    }
  } catch {
    // Bez pamäte karty sa predstavenie po F5 zopakuje.
  }
}

/** Predstavenie sa dokončilo: značka sa zmaže. */
export function clearShowSeen(name: string) {
  try {
    const seen = readSeenShows();
    if (name in seen) {
      const rest = { ...seen };
      delete rest[name];
      writeSeenShows(rest);
    }
  } catch {
    // Bez pamäte karty nie je čo mazať.
  }
}
