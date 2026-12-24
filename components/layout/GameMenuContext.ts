"use client";

import { createContext } from "react";

/**
 * „Menu“ v hornej lište počas hry (24. 12. 2026): otvorí úvod
 * s „Pokračovať v kapitole …“. Uloženie sa nemení. Bez poskytovateľa
 * (null) sa tlačidlo neukáže.
 */
export const GameMenuContext = createContext<(() => void) | null>(null);
