"use client";

import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import type { MiniGameSpec, StageLightsZone } from "../../types/game";
import {
  getLitStageZones,
  isStageLabelCorrect,
  isStageLightsSolved,
  placeStageLabel,
} from "../../engine";
import { HAPTIC, vibrate } from "../../lib/haptics";
import { soundManager } from "../../lib/soundManager";
import { StageLightsArt } from "../chapter-two/StageLightsArt";
import { ActionButton } from "../ui/ActionButton";

type StageLightsSpec = Extract<MiniGameSpec, { type: "stageLights" }>;

type StageLightsGameProps = {
  spec: StageLightsSpec;
  values: number[];
  onChange: (values: number[]) => void;
  onSolved: () => void;
};

/**
 * Pásma na výreze strednej budovy (viewBox 240 0 320 560), zhora nadol v percentách
 * výšky. Hranice ležia medzi tvarmi siluety, pásma sa neprekrývajú.
 */
const BANDS: readonly [number, number][] = [
  [0, 20],
  [20, 30],
  [30, 51.8],
  [51.8, 73.2],
  [73.2, 100],
];

/** Od koľkých pixelov pohybu je ťuknutie už ťahanie. */
const DRAG_THRESHOLD_PX = 8;

type DragStart = {
  zone: StageLightsZone;
  x: number;
  y: number;
  moved: boolean;
};

function getTargetIndexAt(x: number, y: number) {
  const target = document
    .elementFromPoint(x, y)
    ?.closest<HTMLElement>("[data-stage-target]");

  return target ? Number(target.dataset.stageTarget) : null;
}

/**
 * Svetlá na javisku (kapitola II, scéna 1): štítky s časťami priečelia a tmavá
 * silueta. Štítok sa potiahne na pásmo, alebo sa ťukne na štítok a potom na
 * pásmo (to funguje aj s klávesnicou a čítačkou). Správne pásmo sa rozsvieti,
 * zlé: štítok sa vráti, krátky text a zvuk. Pásma majú pre čítačku iba mená
 * podľa polohy, aby neprezradili, čo kam patrí.
 */
export function StageLightsGame({ spec, values, onChange, onSolved }: StageLightsGameProps) {
  const [selected, setSelected] = useState<StageLightsZone | null>(null);
  const [isWrong, setIsWrong] = useState(false);
  const [wrongCount, setWrongCount] = useState(0);
  const [status, setStatus] = useState("");
  const [drag, setDrag] = useState<{ zone: StageLightsZone; text: string; x: number; y: number } | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const dragStart = useRef<DragStart | null>(null);
  const suppressClick = useRef(false);

  const isDone = isStageLightsSolved(values);
  const litZones = getLitStageZones(values);
  const remaining = spec.labels.filter((label) => !litZones.includes(label.zone));
  const isChoosing = selected !== null || drag !== null;

  function place(labelZone: StageLightsZone, zoneIndex: number) {
    const label = spec.labels.find((item) => item.zone === labelZone);
    setSelected(null);

    if (values.includes(zoneIndex)) {
      return;
    }

    if (isStageLabelCorrect(labelZone, zoneIndex)) {
      const next = placeStageLabel(values, labelZone, zoneIndex);
      setIsWrong(false);
      setStatus(`${spec.zoneNames[zoneIndex]} svieti: ${label?.text ?? ""}.`);

      if (isStageLightsSolved(next)) {
        soundManager.play("stage-all-lit");
        vibrate(HAPTIC.open);
      } else {
        soundManager.play("stage-zone-lit");
        vibrate(HAPTIC.step);
      }

      onChange(next);
      return;
    }

    setIsWrong(true);
    setWrongCount((count) => count + 1);
    setStatus("");
    soundManager.play("minigame-wrong");
    vibrate(HAPTIC.wrong);
  }

  function selectLabel(zone: StageLightsZone) {
    setIsWrong(false);
    setSelected((current) => (current === zone ? null : zone));
  }

  function tapZone(zoneIndex: number) {
    if (!selected) {
      setIsWrong(false);
      setStatus("Najprv ťukni na štítok.");
      return;
    }

    place(selected, zoneIndex);
  }

  function onLabelPointerDown(event: ReactPointerEvent<HTMLButtonElement>, zone: StageLightsZone) {
    if (event.button !== 0) {
      return;
    }

    dragStart.current = { zone, x: event.clientX, y: event.clientY, moved: false };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  }

  function onLabelPointerMove(event: ReactPointerEvent<HTMLButtonElement>, text: string) {
    const start = dragStart.current;

    if (!start) {
      return;
    }

    const distance = Math.hypot(event.clientX - start.x, event.clientY - start.y);

    if (!start.moved && distance < DRAG_THRESHOLD_PX) {
      return;
    }

    start.moved = true;
    setIsWrong(false);
    setDrag({ zone: start.zone, text, x: event.clientX, y: event.clientY });
    setHoverIndex(getTargetIndexAt(event.clientX, event.clientY));
  }

  function onLabelPointerUp(event: ReactPointerEvent<HTMLButtonElement>) {
    const start = dragStart.current;
    dragStart.current = null;
    setDrag(null);
    setHoverIndex(null);

    if (!start?.moved) {
      return;
    }

    // Po ťahaní neprepnúť výber kliknutím, ktoré prehliadač pošle hneď potom.
    suppressClick.current = true;
    window.setTimeout(() => {
      suppressClick.current = false;
    }, 0);
    const zoneIndex = getTargetIndexAt(event.clientX, event.clientY);

    if (zoneIndex !== null) {
      place(start.zone, zoneIndex);
    }
  }

  function cancelDrag() {
    dragStart.current = null;
    setDrag(null);
    setHoverIndex(null);
  }

  return (
    <div data-stage-game className="mt-4 w-full">
      {!isDone && (
        <div role="group" aria-label="Štítky" className="flex flex-wrap justify-center gap-2">
          {remaining.map((label) => (
            <button
              key={label.zone}
              type="button"
              data-stage-label={label.zone}
              aria-pressed={selected === label.zone}
              onClick={() => {
                if (suppressClick.current) {
                  suppressClick.current = false;
                  return;
                }

                selectLabel(label.zone);
              }}
              onPointerDown={(event) => onLabelPointerDown(event, label.zone)}
              onPointerMove={(event) => onLabelPointerMove(event, label.text)}
              onPointerUp={onLabelPointerUp}
              onPointerCancel={cancelDrag}
              className={`min-h-11 touch-none select-none rounded-full border px-4 py-2 text-sm font-bold transition motion-reduce:transition-none ${
                selected === label.zone
                  ? "border-amber-200 bg-amber-400 text-black"
                  : "border-amber-300/50 bg-slate-900 text-amber-100"
              } ${drag?.zone === label.zone ? "opacity-40" : ""}`}
            >
              {label.text}
            </button>
          ))}
        </div>
      )}

      <div key={wrongCount} className={`relative mx-auto mt-4 aspect-[320/560] h-[28rem] max-w-full ${isWrong ? "minigame-shake" : ""}`}>
        <StageLightsArt
          lit={litZones}
          cropped
          label={spec.artLabel}
          className="absolute inset-0 h-full w-full"
        />
        {!isDone &&
          BANDS.map(([top, bottom], index) => {
            const isLit = values.includes(index);
            const litLabel = spec.labels.find((label) => label.zone === litZones[values.indexOf(index)]);

            return (
              <button
                key={spec.zoneNames[index]}
                type="button"
                data-stage-target={index}
                aria-label={isLit && litLabel ? `${spec.zoneNames[index]}, svieti: ${litLabel.text}` : spec.zoneNames[index]}
                aria-disabled={isLit}
                onClick={() => tapZone(index)}
                style={{ top: `${top}%`, height: `${bottom - top}%` }}
                className={`absolute inset-x-0 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                  isLit
                    ? "cursor-default"
                    : hoverIndex === index
                      ? "border-2 border-amber-300 bg-amber-300/15"
                      : isChoosing
                        ? "border border-dashed border-amber-300/50"
                        : ""
                }`}
              />
            );
          })}
      </div>

      <div aria-live="polite" className="w-full">
        {isWrong && (
          <p className="mt-3 rounded-2xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm leading-6 text-red-100">
            {spec.wrongText}
          </p>
        )}
        {!isWrong && status && !isDone && (
          <p data-stage-status className="mt-3 text-sm leading-6 text-amber-100/90">
            {status}
          </p>
        )}
        {isDone && (
          <p data-stage-solved className="mt-4 rounded-2xl border border-amber-300/30 bg-amber-400/10 px-4 py-3 text-sm leading-6 text-amber-100">
            {spec.solvedText}
          </p>
        )}
      </div>

      {isDone && (
        <ActionButton onClick={onSolved} className="mt-4">
          {spec.continueLabel}
        </ActionButton>
      )}

      {drag &&
        createPortal(
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 rounded-full border border-amber-200 bg-amber-400 px-4 py-2 text-sm font-bold text-black shadow-lg"
          style={{ left: drag.x, top: drag.y }}
        >
          {drag.text}
        </div>,
          document.body
        )}
    </div>
  );
}
