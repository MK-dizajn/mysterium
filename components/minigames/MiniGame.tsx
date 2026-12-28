"use client";

import { useEffect, useState } from "react";
import type { MiniGameSavedState, MiniGameSpec } from "../../types/game";
import {
  SKIP_PENALTY,
  createCryptexState,
  createDateDialsState,
  createScalesState,
  createSecretInkState,
  createSlidingPuzzleState,
  createStageLightsState,
  createFountainPipesState,
  isValidCryptexState,
  isValidScalesState,
  isValidSecretInkState,
  isValidSlidingState,
  isValidStageLightsState,
  isStageLightsSolved,
  isValidFountainPipesState,
  isFountainPipesSolved,
  createBridgeCablesState,
  isValidBridgeCablesState,
  isBridgeCablesSolved,
  createStarMapState,
  isValidStarMapState,
  isStarMapSolved,
  createTraceryState,
  isValidTraceryState,
  isTracerySolved,
  createNonogramState,
  isValidNonogramState,
  isNonogramSolved,
} from "../../engine";
import { soundManager } from "../../lib/soundManager";
import { ActionButton } from "../ui/ActionButton";
import { CryptexGame } from "./CryptexGame";
import { DateDialsGame } from "./DateDialsGame";
import { BridgeCablesGame } from "./BridgeCablesGame";
import { FountainPipesGame } from "./FountainPipesGame";
import { ScalesGame } from "./ScalesGame";
import { SecretInkGame } from "./SecretInkGame";
import { SlidingPuzzleGame } from "./SlidingPuzzleGame";
import { StageLightsGame } from "./StageLightsGame";
import { StarMapGame } from "./StarMapGame";
import { TraceryGame } from "./TraceryGame";
import { NonogramGame } from "./NonogramGame";
import { SecretCompartment, type CompartmentToothArt } from "./SecretCompartment";

type MiniGameProps = {
  spec: MiniGameSpec;
  /** Číslica v tajnej schránke; bez nej (mini hra scény) sa po hre hneď pokračuje. */
  digit?: string;
  /** Zub kľúča, ktorý leží v tajnej schránke (ak predmet je zub). */
  tooth?: CompartmentToothArt;
  introId: string;
  savedState?: MiniGameSavedState;
  onStateChange: (state: MiniGameSavedState) => void;
  /** Hra skončila: vyriešená, alebo preskočená (free = bez pokuty pre čítačku). */
  onComplete: (result: { skipped: boolean; free?: boolean }) => void;
};

/** Po koľkých sekundách nečinnosti sa nápoveda sama ponúkne. */
const HINT_OFFER_MS = 30_000;
/** Po koľkých sekundách je „Preskočiť“ dostupné aj bez troch nápovedí. */
const SKIP_AVAILABLE_MS = 120_000;

/** Začiatočné nastavenie hry: uložené (ak je platné), inak nové. */
function getInitialValues(spec: MiniGameSpec, saved?: number[]) {
  if (spec.type === "slidingPuzzle") {
    return isValidSlidingState(saved, spec.size) ? saved : createSlidingPuzzleState(spec);
  }

  if (spec.type === "cryptex") {
    // Poškodený uložený stav: začiatok 0 · 0 · 0 · 0.
    return isValidCryptexState(saved, spec.answer.length) ? saved : createCryptexState(spec);
  }

  if (spec.type === "scales") {
    // Poškodený uložený stav: prvé kolo, prázdna miska.
    return isValidScalesState(saved, spec) ? saved : createScalesState(spec);
  }

  if (spec.type === "secretInk") {
    // Poškodený uložený stav: mapa líce hore, nič zohriate.
    return isValidSecretInkState(saved) ? saved : createSecretInkState();
  }

  if (spec.type === "stageLights") {
    // Poškodený uložený stav: všetky pásma tmavé.
    return isValidStageLightsState(saved) ? saved : createStageLightsState();
  }

  if (spec.type === "fountainPipes") {
    // Poškodený uložený stav: rúry v začiatočnom otočení, prázdne polia prázdne.
    return isValidFountainPipesState(saved, spec) ? saved : createFountainPipesState(spec);
  }

  if (spec.type === "bridgeCables") {
    // Poškodený uložený stav: všetky laná povolené.
    return isValidBridgeCablesState(saved, spec) ? saved : createBridgeCablesState(spec);
  }

  if (spec.type === "starMap") {
    return isValidStarMapState(saved, spec) ? saved : createStarMapState(spec);
  }

  if (spec.type === "tracery") {
    // Poškodený uložený stav: prstence v začiatočnej polohe z dát.
    return isValidTraceryState(saved, spec) ? saved : createTraceryState(spec);
  }

  if (spec.type === "nonogram") {
    // Poškodený uložený stav: prázdna mriežka.
    return isValidNonogramState(saved, spec) ? saved : createNonogramState(spec);
  }

  return saved ?? createDateDialsState(spec);
}

/**
 * Spoločný rám mini hry: úvod, hracia plocha, nápovedy v troch stupňoch,
 * „Preskočiť“ s pokutou (po troch nápovedách alebo po 2 minútach; mini hra
 * scény po vyriešení úlohy bez pokuty, `freeSkip`), tajná
 * schránka na konci. Stav (nápovedy, nastavenie) sa ukladá – po F5 pokračuje.
 */
export function MiniGame({
  spec,
  digit,
  tooth,
  introId,
  savedState,
  onStateChange,
  onComplete,
}: MiniGameProps) {
  const [hintsRead, setHintsRead] = useState(savedState?.hintsRead ?? 0);
  const [values, setValues] = useState<number[]>(
    () => getInitialValues(spec, savedState?.values)
  );
  const [phase, setPhase] = useState<"play" | "confirmSkip" | "opening">("play");
  const [result, setResult] = useState<{ skipped: boolean; free?: boolean }>({ skipped: false });
  const [isHintOffered, setIsHintOffered] = useState(false);
  const [isSkipTimeUp, setIsSkipTimeUp] = useState(false);
  const [activity, setActivity] = useState(0);

  useEffect(() => {
    if (phase !== "play") {
      return;
    }

    const timer = window.setTimeout(() => setIsHintOffered(true), HINT_OFFER_MS);

    return () => window.clearTimeout(timer);
  }, [activity, phase]);

  useEffect(() => {
    const timer = window.setTimeout(() => setIsSkipTimeUp(true), SKIP_AVAILABLE_MS);

    return () => window.clearTimeout(timer);
  }, []);

  function save(next: MiniGameSavedState) {
    onStateChange({ hintsRead, values, ...next });
  }

  function registerActivity() {
    setIsHintOffered(false);
    setActivity((count) => count + 1);
  }

  function readHint() {
    const next = Math.min(3, hintsRead + 1);
    setHintsRead(next);
    soundManager.play("hint-open");
    save({ hintsRead: next });
  }

  function finish(nextResult: { skipped: boolean; free?: boolean }) {
    // Bez číslice (mini hra scény) nie je schránka: hneď ďalej.
    if (digit === undefined) {
      onComplete(nextResult);
      return;
    }

    setResult(nextResult);
    setPhase("opening");
  }

  if (phase === "opening" && digit !== undefined) {
    return (
      <SecretCompartment
        digit={digit}
        text={spec.compartment?.openText ?? "Objavil si číslicu."}
        look={spec.compartment?.look}
        tooth={tooth}
        values={spec.type === "cryptex" ? values : undefined}
        onDone={() => onComplete(result)}
      />
    );
  }

  const canSkip = hintsRead >= 3 || isSkipTimeUp;
  // Svetlá na javisku (všetko svieti) a Oživ fontánu (voda dotiekla): ostáva iba
  // „Pokračovať“ (bez nápovedy a preskočenia).
  const isBoardDone =
    (spec.type === "stageLights" && isStageLightsSolved(values)) ||
    (spec.type === "fountainPipes" && isFountainPipesSolved(spec, values)) ||
    (spec.type === "bridgeCables" && isBridgeCablesSolved(spec, values)) ||
    (spec.type === "starMap" && isStarMapSolved(spec, values)) ||
    (spec.type === "tracery" && isTracerySolved(spec, values)) ||
    (spec.type === "nonogram" && isNonogramSolved(spec, values));

  return (
    <div data-minigame className="w-full" onPointerDown={registerActivity} onKeyDown={registerActivity}>
      <p id={introId} className="mt-3 text-sm leading-6 text-slate-300">
        {spec.intro}
      </p>

      {phase === "play" && spec.type === "dateDials" && (
        <DateDialsGame
          spec={spec}
          values={values}
          onChange={(next) => {
            setValues(next);
            save({ values: next });
          }}
          onSolved={() => finish({ skipped: false })}
        />
      )}

      {phase === "play" && spec.type === "slidingPuzzle" && (
        <SlidingPuzzleGame
          spec={spec}
          values={values}
          showLetters={hintsRead >= 3}
          onChange={(next) => {
            setValues(next);
            save({ values: next });
          }}
          onSolved={() => finish({ skipped: false })}
        />
      )}

      {phase === "play" && spec.type === "cryptex" && (
        <CryptexGame
          spec={spec}
          values={values}
          onChange={(next) => {
            setValues(next);
            save({ values: next });
          }}
          onSolved={() => finish({ skipped: false })}
        />
      )}

      {phase === "play" && spec.type === "scales" && (
        <ScalesGame
          spec={spec}
          values={values}
          showSolution={hintsRead >= 3}
          onChange={(next) => {
            setValues(next);
            save({ values: next });
          }}
          onSolved={() => finish({ skipped: false })}
        />
      )}

      {phase === "play" && spec.type === "secretInk" && (
        <SecretInkGame
          spec={spec}
          values={values}
          showCenterHint={hintsRead >= 3}
          onChange={(next) => {
            setValues(next);
            save({ values: next });
          }}
          onSolved={() => finish({ skipped: false })}
        />
      )}

      {phase === "play" && spec.type === "stageLights" && (
        <StageLightsGame
          spec={spec}
          values={values}
          onChange={(next) => {
            setValues(next);
            save({ values: next });
          }}
          onSolved={() => finish({ skipped: false })}
        />
      )}

      {phase === "play" && spec.type === "fountainPipes" && (
        <FountainPipesGame
          spec={spec}
          values={values}
          onChange={(next) => {
            setValues(next);
            save({ values: next });
          }}
          onSolved={() => finish({ skipped: false })}
        />
      )}

      {phase === "play" && spec.type === "bridgeCables" && (
        <BridgeCablesGame
          spec={spec}
          values={values}
          onChange={(next) => {
            setValues(next);
            save({ values: next });
          }}
          onSolved={() => finish({ skipped: false })}
        />
      )}

      {phase === "play" && spec.type === "starMap" && (
        <StarMapGame
          spec={spec}
          values={values}
          onChange={(next) => {
            setValues(next);
            save({ values: next });
          }}
          onSolved={() => finish({ skipped: false })}
        />
      )}

      {phase === "play" && spec.type === "tracery" && (
        <TraceryGame
          spec={spec}
          values={values}
          onChange={(next) => {
            setValues(next);
            save({ values: next });
          }}
          onSolved={() => finish({ skipped: false })}
        />
      )}

      {phase === "play" && spec.type === "nonogram" && (
        <NonogramGame
          spec={spec}
          values={values}
          onChange={(next) => {
            setValues(next);
            save({ values: next });
          }}
          onSolved={() => finish({ skipped: false })}
        />
      )}

      <div aria-live="polite" className="w-full">
        {spec.hints.slice(0, hintsRead).map((hint, index) => (
          <p
            key={hint}
            className="mt-3 rounded-2xl border border-amber-300/25 bg-amber-400/10 px-4 py-3 text-left text-sm leading-6 text-amber-100"
          >
            <span className="font-bold">Nápoveda {index + 1}: </span>
            {hint}
          </p>
        ))}
        {isHintOffered && hintsRead < 3 && phase === "play" && !isBoardDone && (
          <p className="mt-3 text-sm italic text-amber-100/80">
            Potrebuješ pomoc? Ťukni na „Nápoveda“.
          </p>
        )}
      </div>

      {isBoardDone ? null : phase === "confirmSkip" ? (
        <div role="alertdialog" aria-labelledby="minigame-skip-title" className="mt-4 rounded-2xl border border-amber-300/30 bg-slate-900 p-4">
          <p id="minigame-skip-title" className="font-bold text-amber-100">
            Preskočiť túto hru?
          </p>
          <p className="mt-1 text-sm leading-6 text-slate-300">
            {spec.type === "stageLights" || spec.type === "bridgeCables" || spec.type === "starMap" || spec.type === "tracery" || spec.type === "nonogram"
              ? spec.skipText
              : `Číslicu dostaneš, ale strhne sa ${SKIP_PENALTY} bodov.`}
          </p>
          <div className="mt-3 flex flex-col gap-3">
            <ActionButton variant="danger" onClick={() => finish({ skipped: true })}>
              Áno, preskočiť
            </ActionButton>
            <ActionButton variant="secondary" onClick={() => setPhase("play")}>
              Späť k hre
            </ActionButton>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex w-full flex-col gap-3">
          {hintsRead < 3 && (
            <ActionButton
              variant="secondary"
              onClick={readHint}
              className={isHintOffered ? "motion-safe:animate-pulse ring-2 ring-amber-300/60" : ""}
            >
              Nápoveda
            </ActionButton>
          )}
          {canSkip && (
            <ActionButton variant="secondary" onClick={() => setPhase("confirmSkip")}>
              {spec.freeSkip ? "Preskočiť" : `Preskočiť (−${SKIP_PENALTY} bodov)`}
            </ActionButton>
          )}
          {spec.accessibleFreeSkip && (
            <button
              type="button"
              data-free-skip
              className="sr-only"
              onClick={() => finish({ skipped: true, free: true })}
            >
              Preskočiť bez pokuty (pre čítačku obrazovky)
            </button>
          )}
        </div>
      )}
    </div>
  );
}
