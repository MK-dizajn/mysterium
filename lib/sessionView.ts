/*
 * Kde bol hráč v tejto karte prehliadača: v hre, na úvode alebo v menu kapitol
 * (24. 12. 2026). Pamätá si to iba otvorená karta (sessionStorage): F5 ho
 * nezmaže, zatvorenie karty áno. Preto:
 * - F5 počas hry vráti hráča rovno do uloženej hry (bez zastávky na úvode),
 * - F5 na úvode alebo v menu kapitol ostane na úvode alebo v menu,
 * - nová návšteva (nová karta) začne na úvode s „Pokračovať v kapitole …“.
 * Samotné uloženie hry je inde (engine/gameStorage.ts) a táto pamäť ho nemení.
 */
const SESSION_VIEW_KEY = "mysterium-session-view";

export type SessionView = "game" | "landing" | "chapters";

function isSessionView(value: unknown): value is SessionView {
  return value === "game" || value === "landing" || value === "chapters";
}

/** Kde bol hráč pred F5; null pri novej návšteve (alebo ak sa nedá čítať). */
export function readSessionView(): SessionView | null {
  try {
    const value = window.sessionStorage.getItem(SESSION_VIEW_KEY);
    return isSessionView(value) ? value : null;
  } catch {
    return null;
  }
}

/** Zapamätá si, kde hráč práve je (chyba úložiska hru nezastaví). */
export function writeSessionView(view: SessionView) {
  try {
    window.sessionStorage.setItem(SESSION_VIEW_KEY, view);
  } catch {
    // Bez pamäte karty sa po F5 ukáže úvod ako doteraz.
  }
}
