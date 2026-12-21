/** Uložená hra kapitoly I (prvá kapitola v dátach) – kľúč ostáva bez zmeny. */
export const SAVE_KEY = "mysterium-progress-v2";
/** Posledná hraná kapitola (pre „Pokračovať“): { version: 1, chapterId }. */
export const ACTIVE_CHAPTER_KEY = "mysterium-active-chapter-v1";
/** Jednorazová záloha uloženia kapitoly I pred zavedením uložení po kapitolách. */
export const CHAPTERS_BACKUP_KEY = `${SAVE_KEY}-backup-before-chapters`;

/**
 * Kľúč uloženej hry kapitoly: prvá kapitola používa doterajší kľúč,
 * ďalšie kapitoly vlastný (napríklad „mysterium-progress-v2:bratislava-chapter-2“).
 */
export function getChapterSaveKey(chapterId: string, firstChapterId: string) {
  return chapterId === firstChapterId ? SAVE_KEY : `${SAVE_KEY}:${chapterId}`;
}

export const DEFAULT_PUZZLE_SCORE = 100;
/**
 * Cena nápovied k úlohe podľa poradia (21. 11. 2026): nápoveda 1 a 2 po
 * 5 bodov, 3. nápoveda „Ukázať odpoveď“ 10 bodov. Úloha dá najmenej 80 bodov.
 */
export const HINT_COSTS = [5, 5, 10] as const;
/** Pokuta za „Preskočiť“ pri hľadaní číslice alebo v mini hre. */
export const SKIP_PENALTY = 10;
