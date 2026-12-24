"use client";

import { useEffect, useRef, useState } from "react";
import { getSceneMapsUrl, type CodeItemInfo } from "../../engine";
import type { ChapterGuidance, InventoryItem, Scene } from "../../types/game";
import { clearShowSeen, hasSeenShow, hasShowMarker, isPageReload, markShowSeen } from "../../lib/seenShows";
import {
  BridgeArt,
  CABLE_CAR_DESCEND_MS,
  CABLE_CAR_INPUT_GUARD_MS,
  CABLE_CAR_OPEN_MS,
  CABLE_CAR_SHOW_MS,
  type CableCarPhase,
} from "../chapter-two/BridgeArt";
import { FountainArt, type FountainKeyPhase, KEY_RITUAL_MS } from "../chapter-two/FountainArt";
import { StageLightsArt } from "../chapter-two/StageLightsArt";
import { SymbolArt } from "../chapter-two/SymbolArt";
import { ShadowPlateArt } from "../items/ShadowPlateArt";
import { ActionButton } from "../ui/ActionButton";
import { RouteHint } from "../ui/RouteHint";
import { ScreenContainer } from "../ui/ScreenContainer";
import { MessageBox } from "../ui/MessageBox";
import {
  DetectiveIcon,
  SearchIcon,
} from "../ui/MysteriumIcons";
import { SectionCard } from "../ui/SectionCard";
import { StoryCard } from "../ui/StoryCard";

/** Predmet, ktorý scéna dáva udalosťou (pre kartu predmetu v Histórii miesta). */
function getSceneEventItem(scene: Scene, itemId: string): InventoryItem | undefined {
  for (const event of scene.events ?? []) {
    for (const action of event.actions) {
      if (action.type === "addInventoryItem" && action.item.id === itemId) {
        return action.item;
      }
    }
  }

  return undefined;
}

type HistoryScreenProps = {
  scene: Scene;
  /** Nasledujúca zastávka – „Ukáž cestu“ odkáže na jej bod v mapách. */
  nextScene?: Scene;
  /** Nový predmet s ukrytou číslicou (iba predmet s obrazovkou „Prezrieť“). */
  codeItem?: CodeItemInfo | null;
  /** Vodidlo na ďalšie miesto z odmeny scény. */
  clue?: string;
  guidance: ChapterGuidance;
  /** Obrad s kľúčom scény (`keyRitual`) je hotový (príznak v uložení). */
  keyRitualDone?: boolean;
  /** Hráč vložil kľúč (minca do výklenku): zapíše sa hneď, F5 ukáže koniec obradu. */
  onUseKey?: () => void;
  onInspectItem: (itemId: string) => void;
  onContinue: () => void;
};

/** Fázy obradu: minca čaká na vloženie („waiting“), inak fázy lanovky (spoločné „playing“ a „open“). */
type RitualPhase = "waiting" | CableCarPhase;

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

export function HistoryScreen({
  scene,
  nextScene,
  codeItem,
  clue,
  guidance,
  keyRitualDone = false,
  onUseKey,
  onInspectItem,
  onContinue,
}: HistoryScreenProps) {
  const keyRitual = scene.keyRitual;
  const isCableCar = keyRitual?.kind === "cableCar";
  // Predstavenie lanovky v tejto karte prehliadača (po F5 sa nezopakuje).
  const cableCarShow = `cable-car:${scene.id}`;
  // Obrad s mincou (kapitola II, scéna 2): čaká → prebieha (asi 3 s) → skrýša otvorená.
  // Lanovka (scéna 4): most sa rozsvecuje → kabínka sa sama spúšťa → čaká na
  // západku → otvára sa → otvorená. Pri vypnutých animáciách a po F5 počas
  // predstavenia (aj pri západke) rovno „kabínka pri západke“; pamäť
  // predstavenia sa zmaže až po otvorení kabínky.
  const [ritualPhase, setRitualPhase] = useState<RitualPhase>(() => {
    if (isCableCar && hasSeenShow(cableCarShow)) {
      return "latch";
    }

    if (keyRitualDone) {
      return "open";
    }

    if (!isCableCar) {
      return "waiting";
    }

    return prefersReducedMotion() ? "latch" : "show";
  });
  // Začiatok predstavenia: ťuknutia a klávesy v prvých asi 1,5 s sa nerátajú
  // (aby ťuknutie z predchádzajúcej obrazovky predstavenie hneď neskončilo).
  const showStartedAtRef = useRef<number | null>(null);
  // Ladiaci riadok pri lanovke (iba s ?ladenie=1 v adrese).
  const [isDebug] = useState(
    () => typeof window !== "undefined" && new URLSearchParams(window.location.search).get("ladenie") === "1"
  );
  const coinPhase: FountainKeyPhase =
    ritualPhase === "waiting" || ritualPhase === "playing" ? ritualPhase : "open";
  const ritualStatusRef = useRef<HTMLParagraphElement>(null);
  const rewardNoticeRef = useRef<HTMLDivElement>(null);
  const shouldFocusRewardRef = useRef(false);
  const keyUsedRef = useRef(keyRitualDone);
  // Text Histórie, karty predmetov a „Pokračovať“ až po obrade (bez obradu hneď).
  const showRest = !keyRitual || ritualPhase === "open";
  const rewardItem = keyRitual ? getSceneEventItem(scene, keyRitual.rewardItemId) : undefined;

  useEffect(() => {
    if (ritualPhase !== "show" && ritualPhase !== "playing" && ritualPhase !== "opening") {
      return;
    }

    const [next, delay]: [RitualPhase, number] =
      ritualPhase === "show"
        ? ["playing", CABLE_CAR_SHOW_MS]
        : ritualPhase === "opening"
          ? ["open", CABLE_CAR_OPEN_MS]
          : isCableCar
            ? ["latch", CABLE_CAR_DESCEND_MS]
            : ["open", KEY_RITUAL_MS];
    const timer = window.setTimeout(() => setRitualPhase(next), delay);
    return () => window.clearTimeout(timer);
  }, [ritualPhase, isCableCar]);

  // Lanovka: kým predstavenie beží (aj pri západke), značka nesie id tejto
  // stránky – po F5 ju nová stránka použije, ďalší prechod scénou na tejto
  // stránke nie. Po otvorení kabínky sa značka zmaže.
  useEffect(() => {
    if (!isCableCar) {
      return;
    }

    if (ritualPhase === "show") {
      showStartedAtRef.current = performance.now();
    }

    if (ritualPhase === "open") {
      clearShowSeen(cableCarShow);
    } else {
      markShowSeen(cableCarShow);
    }
  }, [isCableCar, ritualPhase, cableCarShow]);

  /** Ťuknutie alebo kláves počas prvých asi 1,5 s predstavenia sa nepočíta. */
  function isShowGuarded() {
    const startedAt = showStartedAtRef.current;
    return (
      (ritualPhase === "show" || ritualPhase === "playing") &&
      startedAt !== null &&
      performance.now() - startedAt < CABLE_CAR_INPUT_GUARD_MS
    );
  }

  // Lanovka: kabínka dorazila k západke, doska III sa zapíše do Inventára (raz).
  useEffect(() => {
    if (isCableCar && ritualPhase === "latch" && !keyUsedRef.current) {
      keyUsedRef.current = true;
      onUseKey?.();
    }
  }, [isCableCar, ritualPhase, onUseKey]);

  // Po obrade sa zameria karta s doskou (klávesnica a čítačka pokračujú odtiaľ).
  useEffect(() => {
    if (ritualPhase === "open" && shouldFocusRewardRef.current) {
      shouldFocusRewardRef.current = false;
      rewardNoticeRef.current?.focus({ preventScroll: true });
    }
  }, [ritualPhase]);

  function insertKey() {
    if (ritualPhase !== "waiting") {
      return;
    }

    onUseKey?.();
    shouldFocusRewardRef.current = true;
    setRitualPhase(prefersReducedMotion() ? "open" : "playing");
    // Tlačidlo na výklenku zmizne: zameranie prejde na vetu o obrade.
    window.requestAnimationFrame(() => ritualStatusRef.current?.focus({ preventScroll: true }));
  }

  /** Lanovka: ťuknutie na obrázok počas rozsvecovania alebo spúšťania – hneď kabínka pri západke. */
  function skipCableCarShow() {
    if (isShowGuarded()) {
      return;
    }

    if (ritualPhase === "show" || ritualPhase === "playing") {
      setRitualPhase("latch");
    }
  }

  /** Lanovka: hráč ťukol na západku kabínky (doska už je v Inventári od dorazenia). */
  function openLatch() {
    if (ritualPhase !== "latch") {
      return;
    }

    shouldFocusRewardRef.current = true;
    setRitualPhase(prefersReducedMotion() ? "open" : "opening");
  }

  /** Lanovka pre čítačku a klávesnicu: jedno tlačidlo na celý postup, hneď koniec. */
  function runCableCarAtOnce() {
    if (ritualPhase === "open" || isShowGuarded()) {
      return;
    }

    if (!keyUsedRef.current) {
      keyUsedRef.current = true;
      onUseKey?.();
    }

    shouldFocusRewardRef.current = true;
    setRitualPhase("open");
  }

  return (
    <ScreenContainer>
      <StoryCard
        label="Zápis do denníka pátrača"
        title={scene.history.title}
      >
        {/* Pokojný obrázok po vyriešení (kapitola II: rozsvietené priečelie, bez čísel). */}
        {scene.solvedImage?.art === "stageLights" && (
          <div data-solved-image className="overflow-hidden rounded-2xl border border-amber-300/20 bg-[#0d0b08]">
            <StageLightsArt
              lit="all"
              label={scene.solvedImage.alt}
              className="block h-auto w-full"
            />
          </div>
        )}

        {/* Ganymedova fontána (kapitola II, scéna 2): História je až po mini hre, ktorá ju rozsvieti. */}
        {scene.solvedImage?.art === "fountain" && (
          <div data-solved-image className="overflow-hidden rounded-2xl border border-amber-300/20 bg-[#0d0b08]">
            <FountainArt
              lit={Boolean(scene.minigame)}
              coin={scene.minigame?.codeItemId ? "resting" : undefined}
              keyRitual={
                keyRitual
                  ? {
                      phase: coinPhase,
                      buttonLabel: keyRitual.buttonLabel,
                      plate: rewardItem?.view,
                      onInsert: insertKey,
                    }
                  : undefined
              }
              label={scene.solvedImage.alt}
              className="block h-auto w-full"
            />
          </div>
        )}

        {/* Most SNP (kapitola II, scéna 4): História je až po úlohe a mini hre, obrázok rozsvietený. */}
        {scene.solvedImage?.art === "bridge" && (
          <div data-solved-image className="overflow-hidden rounded-2xl border border-amber-300/20 bg-[#0d0b08]">
            <BridgeArt
              lit
              cableCar={
                keyRitual && isCableCar
                  ? {
                      phase: ritualPhase === "waiting" ? "latch" : ritualPhase,
                      latchLabel: keyRitual.latchLabel ?? keyRitual.buttonLabel,
                      skipLabel: keyRitual.skipLabel,
                      plate: rewardItem?.view,
                      onLatch: openLatch,
                      onSkip: skipCableCarShow,
                    }
                  : undefined
              }
              label={scene.solvedImage.alt}
              className="block h-auto w-full"
            />
          </div>
        )}

        {/* Ladenie lanovky na mobile: iba s ?ladenie=1 v adrese. */}
        {isDebug && isCableCar && (
          <p data-cable-car-debug className="text-center text-[11px] leading-4 text-slate-500">
            prefers-reduced-motion: {prefersReducedMotion() ? "áno" : "nie"} · značka predstavenia:{" "}
            {hasShowMarker(cableCarShow) ? "áno" : "nie"} · F5: {isPageReload() ? "áno" : "nie"} · krok: {ritualPhase}
          </p>
        )}

        {/* Obrad: veta pod obrázkom, kým nie je skrýša otvorená (čítačka ju oznámi). */}
        {keyRitual && !showRest && (
          <p
            ref={ritualStatusRef}
            data-key-ritual-status={ritualPhase}
            role="status"
            tabIndex={-1}
            className="rounded-2xl border border-amber-300/30 bg-amber-400/10 px-4 py-3 text-[16px] font-bold leading-snug text-amber-100 outline-none"
          >
            {ritualPhase === "waiting" || ritualPhase === "show"
              ? keyRitual.prompt
              : ritualPhase === "latch"
                ? (keyRitual.latchText ?? keyRitual.playingText)
                : ritualPhase === "opening"
                  ? (keyRitual.openingText ?? keyRitual.playingText)
                  : keyRitual.playingText}
          </p>
        )}

        {/* Lanovka pre čítačku a klávesnicu: jedno tlačidlo (páka a západka sú iba na ťuknutie). */}
        {keyRitual && isCableCar && !showRest && (
          <button
            type="button"
            data-cable-car-accessible
            onClick={runCableCarAtOnce}
            className="sr-only focus:not-sr-only focus:block focus:min-h-12 focus:w-full focus:rounded-2xl focus:border focus:border-amber-300/50 focus:bg-slate-900 focus:px-5 focus:py-4 focus:text-sm focus:font-black focus:uppercase focus:tracking-[0.1em] focus:text-amber-100 focus:outline-none focus:ring-2 focus:ring-amber-300"
          >
            {keyRitual.accessibleLabel ?? keyRitual.buttonLabel}
          </button>
        )}

        {showRest && (
        <>
        {scene.history.shortText && (
          <MessageBox
            variant="success"
            title="Tajomstvo odhalené"
          >
            {scene.history.shortText}
          </MessageBox>
        )}

        <SectionCard
          icon={<DetectiveIcon className="h-9 w-9" />}
          title="Pátračov zápis"
        >
          <p className="text-[15px] leading-normal text-slate-300">
            {scene.history.fullText}
          </p>
        </SectionCard>

        {/* Ikony kariet podľa hlavičky: 📖 Artefakty, 🔎 Inventár (predmety); vlastná ikona pri názve. */}
        {scene.artifact && (
          <SectionCard
            icon={
              <span
                className="text-3xl"
                aria-hidden="true"
              >
                📖
              </span>
            }
            title="Získaný artefakt"
            variant="gold"
          >
            <div>
              <h3 className="font-bold text-white">
                <span aria-hidden="true">{scene.artifact.icon} </span>
                {scene.artifact.title}
              </h3>

              <p className="mt-2 text-sm leading-relaxed text-amber-100">
                {scene.artifact.shortFact}
              </p>
            </div>
          </SectionCard>
        )}

        {/* Symbol do Zápisníka symbolov (kapitola II); tichá zastávka ho ukáže až po tichom okamihu. */}
        {scene.symbolReward && !scene.quietStop && (
          <div
            data-symbol-reward={scene.symbolReward.id}
            role="status"
            className="flex items-center gap-4 rounded-2xl border border-amber-300/30 bg-amber-400/10 p-4"
          >
            <SymbolArt art={scene.symbolReward.art} className="h-16 w-16 shrink-0" />
            <p className="text-[16px] font-bold leading-snug text-amber-100">
              {scene.symbolReward.notice}
            </p>
          </div>
        )}

        {/* Predmety za scénu (kapitola II: tieňová doska), kresba z dát predmetu. */}
        {(scene.itemNotices ?? []).map((notice) => {
          const item = getSceneEventItem(scene, notice.itemId);

          return (
            <div
              key={notice.itemId}
              ref={notice.itemId === keyRitual?.rewardItemId ? rewardNoticeRef : undefined}
              data-item-notice={notice.itemId}
              role="status"
              tabIndex={notice.itemId === keyRitual?.rewardItemId ? -1 : undefined}
              className="flex items-center gap-4 rounded-2xl border border-amber-300/30 bg-amber-400/10 p-4 outline-none focus-visible:ring-4 focus-visible:ring-amber-300/60"
            >
              {item?.view ? (
                <ShadowPlateArt
                  numeral={item.view.numeral}
                  cutout={item.view.cutout}
                  rimSymbol={item.view.rimSymbol}
                  isThumb
                  className="h-16 w-auto shrink-0"
                />
              ) : (
                <span className="w-12 shrink-0 text-center text-3xl" aria-hidden="true">
                  {item?.icon}
                </span>
              )}
              <p className="text-[16px] font-bold leading-snug text-amber-100">
                {notice.text}
              </p>
            </div>
          );
        })}

        {codeItem?.item.inspect && (
          <SectionCard
            icon={
              <span
                className="text-3xl"
                aria-hidden="true"
              >
                🔎
              </span>
            }
            title="Nový predmet"
            variant="gold"
          >
            <h3 className="font-bold text-white">
              <span aria-hidden="true">{codeItem.item.icon} </span>
              {codeItem.item.title}
            </h3>

            <p className="mt-2 text-sm leading-relaxed text-amber-100">
              {codeItem.isFound
                ? `Číslica pre zámok ${codeItem.lockLabel} je zapísaná v zápisníku.`
                : "Preskúmaj predmet zblízka."}
            </p>

            <ActionButton
              variant="secondary"
              className="mt-4"
              onClick={() => onInspectItem(codeItem.item.id)}
            >
              Prezrieť
            </ActionButton>
          </SectionCard>
        )}

        {/* Ďalšia stopa – iba ak má scéna čo ukázať (scéna bez ďalšej zastávky ju nemá). */}
        {(scene.nextReflection || clue || scene.route) && (
          <SectionCard
            icon={<SearchIcon className="h-9 w-9" />}
            title={guidance.nextClueTitle}
          >
            {scene.nextReflection && (
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-300">
                {scene.nextReflection}
              </p>
            )}

            {clue && (
              <p className="mt-4 border-l-2 border-amber-300/50 pl-4 font-serif text-[16px] italic leading-7 text-amber-100">
                {clue}
              </p>
            )}

            {scene.route && (
              <div className="mt-4">
                <RouteHint
                  route={scene.route}
                  showLabel={guidance.showRouteLabel}
                  hideLabel={guidance.hideRouteLabel}
                  mapUrl={getSceneMapsUrl(nextScene)}
                  mapLabel={guidance.routeMapsLabel}
                />
              </div>
            )}
          </SectionCard>
        )}

        <ActionButton onClick={onContinue}>
          Pokračovať
        </ActionButton>
        </>
        )}
      </StoryCard>
    </ScreenContainer>
  );
}