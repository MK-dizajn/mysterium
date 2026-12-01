"use client";

import { useEffect } from "react";
import type { GameScreen } from "../../types/game";
import {
  SOUND_SETTING_EVENT,
  soundManager,
} from "../../lib/soundManager";

type CityAmbientProps = {
  currentScreen: GameScreen;
};

export function CityAmbient({
  currentScreen,
}: CityAmbientProps) {
  useEffect(() => {
    const shouldPlayAmbient =
      currentScreen !== "landing" &&
      currentScreen !== "artifact" &&
      currentScreen !== "npc";

    // Slučka mesta na pozadí; pri nahratom hlase a videu ju soundManager
    // sám stíši (setQuiet) a vypínač zvuku v lište ju vypne.
    function updateAmbient() {
      if (shouldPlayAmbient) {
        soundManager.startAmbient();
      } else {
        soundManager.stopAmbient();
      }
    }

    updateAmbient();

    window.addEventListener(
      SOUND_SETTING_EVENT,
      updateAmbient
    );

    return () => {
      window.removeEventListener(
        SOUND_SETTING_EVENT,
        updateAmbient
      );

      soundManager.stopAmbient();
    };
  }, [currentScreen]);

  return null;
}