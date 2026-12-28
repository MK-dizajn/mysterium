"use client";

import { useId, useState } from "react";
import type { ChapterGuidance, PuzzleScene } from "../../types/game";
import {
  getHintCost,
  getSceneMapsUrl,
  isAnswerAccepted,
  isPuzzleAnswerCorrect,
  isPuzzleAnswerHashCorrect,
} from "../../engine";
import { soundManager } from "../../lib/soundManager";
import { ActionButton } from "../ui/ActionButton";
import { RouteHint } from "../ui/RouteHint";
import { TextInput } from "../ui/TextInput";
import { ScreenContainer } from "../ui/ScreenContainer";
import { LightbulbIcon, SearchIcon } from "../ui/MysteriumIcons";
import { SectionCard } from "../ui/SectionCard";
import { StoryCard } from "../ui/StoryCard";
import { VoiceButton } from "../ui/VoiceButton";

type PuzzleScreenProps = {
  /** Scéna s úlohou (tichá zastávka sem nepríde). */
  scene: PuzzleScene;
  hintsUsed: number;
  /** Cesta, ktorá hráča mala doviesť sem (z predchádzajúcej scény). */
  arrivalRoute?: string;
  guidance: ChapterGuidance;
  /** Políčko „Je hmla…“ je zaškrtnuté (iba úloha s `fogOption`). */
  isFogOn?: boolean;
  /** Indexy prečítaných nápovedí, ktoré boli zadarmo (políčko „Je hmla…“). */
  freeHintIndexes?: number[];
  onToggleFog?: (isOn: boolean) => void;
  onRevealHint: () => void;
  onSolved: () => void;
};

export function PuzzleScreen({
  scene,
  hintsUsed,
  arrivalRoute,
  guidance,
  isFogOn = false,
  freeHintIndexes = [],
  onToggleFog,
  onRevealHint,
  onSolved,
}: PuzzleScreenProps) {
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const answerLabelId = useId();
  const feedbackId = useId();
  const fogDescriptionId = useId();
  const fog = scene.puzzle.fogOption;
  // Hmla zaškrtnutá: ďalšia nápoveda je zadarmo.
  const isNextHintFree = Boolean(fog && isFogOn);

  const visibleHints = scene.puzzle.hints.slice(0, hintsUsed);
  const hasMoreHints = hintsUsed < scene.puzzle.hints.length;
  // Posledná poznámka v úlohe prezradí odpoveď – tlačidlo na to upozorní. Úloha
  // s odpoveďou iba ako hash (Sad Janka Kráľa) odpoveď nepíše ani v poznámke.
  const isAnswerHashed = Boolean(scene.puzzle.acceptedAnswerHashes?.length);
  const isNextHintAnswer = !isAnswerHashed && hintsUsed === scene.puzzle.hints.length - 1;

  const investigationObjective =
    scene.investigation?.objective ??
    scene.puzzle.question ??
    "Rozhliadni sa okolo seba. Odpoveď nie je ukrytá v texte, ale v detaile, ktorý máš priamo pred očami.";

  const answerLabel =
    scene.puzzle.answerLabel ?? "Zapíš výsledok svojho pátrania.";

  function checkAnswer() {
    if (
      document.activeElement instanceof HTMLElement
    ) {
      document.activeElement.blur();
    }
    // Bez ohľadu na veľké a malé písmená, diakritiku, medzery a interpunkciu;
    // s allowTypos aj drobné preklepy (kapitola II, scéna 2); s odpoveďami iba
    // ako hash presná zhoda po úprave textu (kapitola II, scéna 5).
    const isCorrect = isAnswerHashed
      ? isPuzzleAnswerHashCorrect(answer, scene.puzzle.acceptedAnswerHashes ?? [])
      : scene.puzzle.allowTypos
        ? isAnswerAccepted(answer, scene.puzzle.acceptedAnswers)
        : isPuzzleAnswerCorrect(answer, scene.puzzle.acceptedAnswers);

    if (!isCorrect) {
      // Známa blízka odpoveď má vlastnú hlášku (napríklad „Slavkovský mier“).
      const nearMiss = scene.puzzle.nearMisses?.find((miss) =>
        isPuzzleAnswerCorrect(answer, miss.answers)
      );

      setSuccessMessage("");
      // Zlá odpoveď: tlmený úder (počas nahratého hlasu nezaznie).
      soundManager.play("minigame-wrong");
      setError(
        nearMiss?.message ??
          scene.puzzle.wrongText ??
          "Táto odpoveď zatiaľ nesedí. Vráť sa pohľadom k detailu pred sebou a skús nájsť niečo, čo si si predtým nevšimol."
      );
      return;
    }

    setError("");
    setSuccessMessage("Odpoveď potvrdená. Pátračov záznam sa otvára.");
    // Krátky zvuk správnej odpovede (tiché miesto, kým súbor nie je hotový).
    soundManager.play("puzzle-success");

    window.setTimeout(() => {
      onSolved();
    }, 700);
  }

  function showHint() {
    if (!hasMoreHints) {
      return;
    }

    // Prečítaná nápoveda: šuchot papiera (ten istý ako v mini hre).
    soundManager.play("hint-open");
    onRevealHint();
  }

  return (
    <ScreenContainer>
      <StoryCard label={scene.location} title={scene.title}>
        {/* Ak sa hráč cestou stratil: bez straty bodov. */}
        {arrivalRoute && (
          <RouteHint
            route={arrivalRoute}
            showLabel={guidance.showRouteLabel}
            hideLabel={guidance.hideRouteLabel}
            mapUrl={getSceneMapsUrl(scene)}
            mapLabel={guidance.routeMapsLabel}
          />
        )}

        {/* Text ostáva vždy zobrazený, hlas rozprávača je na požiadanie.
            Scéna s úvodnou obrazovkou (opening) ho tu už neopakuje. */}
        {!scene.opening && (
          <div className="flex items-start gap-3">
            <p className="min-w-0 flex-1 text-amber-200">{scene.cinematicText}</p>
            <VoiceButton src={scene.cinematicAudioSrc} />
          </div>
        )}

        {/* Hlas pátrača ako krátky citát (bez veľkej karty), aby bola úloha bližšie. */}
        {scene.voiceLine && (
          <figure className="border-l-2 border-amber-300/50 pl-4">
            <figcaption className="flex min-h-11 items-center justify-between gap-3 text-xs font-bold uppercase tracking-[0.22em] text-amber-300/80">
              Hlas pátrača
              <VoiceButton src={scene.voiceLineAudioSrc} />
            </figcaption>
            <blockquote className="mt-2 italic leading-normal text-slate-300">
              „{scene.voiceLine}“
            </blockquote>
          </figure>
        )}

        <SectionCard
          icon={<SearchIcon className="h-9 w-9" />}
          title="Tvoja úloha"
          variant="gold"
        >
          {/* Odseky zadania s polriadkovou medzerou (nie prázdny riadok). */}
          <div className="space-y-3 text-left text-sm leading-normal text-amber-100">
            {investigationObjective.split(/\n\s*\n/).map((paragraph) => (
              <p key={paragraph} className="whitespace-pre-line">
                {paragraph.trim()}
              </p>
            ))}
          </div>

          {/* Poznámka pod úlohou, stále viditeľná a zadarmo (napríklad pri lešení). */}
          {scene.puzzle.fieldNote && (
            <p
              data-field-note
              className="mt-4 border-l-2 border-amber-300/50 pl-3 text-left text-sm italic leading-normal text-slate-300"
            >
              {scene.puzzle.fieldNote}
            </p>
          )}

          {/*
            Políčko „Je hmla…“ pod otázkou (Starý most). Kresba miesta sa do
            stránky dostane až po zaškrtnutí (pred ním ju nevidno ani v popise).
          */}
          {fog && (
            <div data-fog-option className="mt-4 text-left">
              <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-amber-300/25 bg-slate-950/40 px-3 py-2 text-sm font-bold text-amber-100">
                <input
                  type="checkbox"
                  data-fog-checkbox
                  checked={isFogOn}
                  onChange={(event) => onToggleFog?.(event.target.checked)}
                  aria-describedby={fogDescriptionId}
                  className="h-5 w-5 shrink-0 accent-amber-300"
                />
                <span>{fog.label}</span>
              </label>
              <p id={fogDescriptionId} className="sr-only">
                {fog.description}
              </p>

              {isFogOn && (
                <div className="mt-3 space-y-2">
                  {/* eslint-disable-next-line @next/next/no-img-element -- kresba (SVG), načíta sa až po zaškrtnutí */}
                  <img
                    data-fog-image
                    src={fog.imageSrc}
                    alt={fog.imageAlt}
                    width={fog.imageWidth}
                    height={fog.imageHeight}
                    className="block h-auto w-full rounded-xl border border-amber-300/20"
                  />
                  <p data-fog-free-hints className="text-sm leading-normal text-emerald-200">
                    {fog.freeHintsText}
                  </p>
                </div>
              )}
            </div>
          )}
        </SectionCard>

        <SectionCard
          icon={<LightbulbIcon className="h-9 w-9" />}
          title="Pátračove poznámky"
        >
          <div className="space-y-3">
            <p className="text-center text-sm text-slate-400">
              {visibleHints.length === 0
                ? "Zatiaľ si neprečítal žiadnu poznámku."
                : `Prečítané poznámky: ${visibleHints.length}`}
            </p>

            <div className="mx-auto w-full max-w-sm">
              <ActionButton
                onClick={showHint}
                disabled={!hasMoreHints}
                variant="secondary"
                className="w-full py-3 text-xs"
              >
                {!hasMoreHints ? (
                  "Všetky poznámky prečítané"
                ) : (
                  <>
                    {isNextHintAnswer
                      ? "Ukázať odpoveď"
                      : "Prečítať ďalšiu poznámku"}{" "}
                    {/* Cena ostane pokope, neláme sa na dva riadky. */}
                    <span data-hint-cost className="whitespace-nowrap">
                      {isNextHintFree ? "(zadarmo)" : `(−${getHintCost(hintsUsed)} bodov)`}
                    </span>
                  </>
                )}
              </ActionButton>

              {visibleHints.length === 0 && !isNextHintFree && (
                <p className="mt-3 text-center text-sm leading-relaxed text-slate-400">
                  Poznámka stojí {getHintCost(0)} bodov, odpoveď {getHintCost(2)} bodov.
                </p>
              )}
            </div>

            {visibleHints.length > 0 && (
              <div className="space-y-2">
                {visibleHints.map((hint, index) => (
                  <p
                    key={`${scene.puzzle.id}-hint-${index}`}
                    className="rounded-xl border border-amber-400/10 bg-amber-400/5 p-3 text-left text-sm leading-relaxed text-amber-100"
                  >
                    <strong>Poznámka {index + 1}:</strong> {hint}
                    {freeHintIndexes.includes(index) && (
                      <span data-hint-free className="ml-1 whitespace-nowrap text-emerald-200">(zadarmo)</span>
                    )}
                  </p>
                ))}
              </div>
            )}
          </div>
        </SectionCard>

        {/*
          Lišta s odpoveďou: prilepená k spodku obrazovky (sticky, nie fixed),
          kým hráč číta obsah nad ňou; na konci obsahu leží pod ním. Výška je
          obmedzená v dvh, aby sa pri otvorenej klávesnici zmestila.
        */}
        <div className="sticky bottom-0 z-20 -mx-6 max-h-[60dvh] overflow-y-auto rounded-t-3xl border-t border-amber-300/25 bg-slate-950/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-12px_30px_rgba(0,0,0,0.6)] backdrop-blur">
          <p id={answerLabelId} className="text-center text-sm leading-normal text-slate-300">
            {answerLabel}
          </p>

          <div aria-live="polite">
            {error && (
              <p
                id={feedbackId}
                className="mt-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm leading-normal text-red-100"
              >
                {error}
              </p>
            )}

            {successMessage && (
              <p className="mt-2 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-sm leading-normal text-emerald-100">
                {successMessage}
              </p>
            )}
          </div>

          <div className="mt-2 flex items-stretch gap-2">
            <div className="min-w-0 flex-1">
              <TextInput
                value={answer}
                onChange={(event) => {
                  setAnswer(event.target.value);

                  if (error) {
                    setError("");
                  }
                }}
                onKeyDown={(event) => {
                  if (
                    event.key !== "Enter" ||
                    event.nativeEvent.isComposing ||
                    !answer.trim() ||
                    successMessage
                  ) {
                    return;
                  }

                  event.preventDefault();
                  checkAnswer();
                }}
                className="h-[52px] py-0!"
                placeholder="Tvoja odpoveď"
                aria-labelledby={answerLabelId}
                aria-describedby={error ? feedbackId : undefined}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="done"
              />
            </div>

            <ActionButton
              onClick={checkAnswer}
              disabled={!answer.trim() || Boolean(successMessage)}
              fullWidth={false}
              className="h-[52px] shrink-0 px-4 py-0 tracking-[0.12em]!"
            >
              Overiť
            </ActionButton>
          </div>
        </div>
      </StoryCard>
    </ScreenContainer>
  );
}