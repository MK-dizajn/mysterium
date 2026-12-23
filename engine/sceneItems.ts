import type { InventoryItem, Scene } from "../types/game";

/**
 * Predmet s číslicou, ktorý dáva mini hra scény (pole `codeItemId`), z dát
 * scény (udalosti s pridaním predmetu). Kapitola II, scéna 2: minca z fontány.
 * Číslica sa tak číta za behu z dát hry, nikde inde nie je napísaná.
 */
export function getSceneCodeItem(scene: Scene): InventoryItem | null {
  const itemId = scene.minigame?.codeItemId;

  if (!itemId) {
    return null;
  }

  for (const event of scene.events ?? []) {
    for (const action of event.actions) {
      if (action.type === "addInventoryItem" && action.item.id === itemId) {
        return action.item;
      }
    }
  }

  return null;
}
