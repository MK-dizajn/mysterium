"use client";

import { createContext, useContext } from "react";
import type { InventoryItem } from "../../types/game";

/**
 * Minca z fontány pre obrázok fontány (mini hra aj História miesta), aby sa
 * na ňu dalo ťuknúť a otvoriť ju v okne mince. Dodáva ju HistoryFlow z dát
 * scény (`getSceneCodeItem`), mimo scény s mincou je null.
 */
const FountainCoinContext = createContext<InventoryItem | null>(null);

export const FountainCoinProvider = FountainCoinContext.Provider;

export function useFountainCoin() {
  return useContext(FountainCoinContext);
}
