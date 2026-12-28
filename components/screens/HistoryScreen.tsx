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
import { ItemViewArt } from "../items/ItemViewArt";
import { SealShow, SEAL_SHOW_MS } from "../chapter-two/SealArt";
import { TowerBeamShow, TOWER_SHOW_MS } from "../chapter-two/TowerArt";
import { BridgeSignShow, BRIDGE_SIGN_SHOW_MS } from "../chapter-two/BridgeSignArt";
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
  const isSeal = keyRitual?.kind === "seal";
  const isBeam = keyRitual?.kind === "beam";
  const isPixelSign = keyRitual?.kind === "pixelSign";
  // Odmena hneď na začiatku Histórie (lúč: doska IV, znak na moste: symbol).
  const isEarlyReward = isBeam || isPixelSign;
  // Predstavenie samo na koniec (pečať, lúč, znak na moste), bez západky.
  const isAutoShow = isSeal || isEarlyReward;
  // Predstavenie (lanovka, pečať alebo lúč), ktoré sa po F5 nezopakuje.
  const hasShow = isCableCar || isAutoShow;
  const cableCarShow = `${isSeal ? "seal" : isBeam ? "beam" : isPixelSign ? "pixel-sign" : "cable-car"}:${scene.id}`;
  // Obrad s mincou (kapitola II, scéna 2): čaká → prebieha (asi 3 s) → skrýša otvorená.
  // Lanovka (scéna 4): most sa rozsvecuje → kabínka sa sama spúšťa → čaká na
  // západku → otvára sa → otvorená. Pri vypnutých animáciách a po F5 počas
  // predstavenia (aj pri západke) rovno „kabínka pri západke“; pamäť
  // predstavenia sa zmaže až po otvorení kabínky.
  // Pečať (scéna 5): predstavenie samo → koniec (číslica odhalená); po F5 počas
  // predstavenia a pri vypnutých animáciách hneď koniec.
  // Lúč (scéna 6): ako pečať, ale doska IV sa zapíše hneď na začiatku, takže po
  // F5 alebo návrate do scény je predstavenie hotové (koniec).
  const [ritualPhase, setRitualPhase] = useState<RitualPhase>(() => {
    if (isCableCar && hasSeenShow(cableCarShow)) {
      return "latch";
    }

    if (isAutoShow && hasSeenShow(cableCarShow)) {
      return "open";
    }

    if (keyRitualDone) {
      return "open";
    }

    if (!hasShow) {
      return "waiting";
    }

    if (isAutoShow) {
      return prefersReducedMotion() ? "open" : "show";
    }

    return prefersReducedMotion() ? "latch" : "show";
  });
  // Začiatok predstavenia: ťuknutia a klávesy v prvých asi 1,5 s sa nerátajú
  // (aby ťuknutie z predchádzajúcej obrazovky predstavenie hneď neskončilo).
  // Príznak zapne začiatok predstavenia a časovač ho po 1,5 s vypne (bez čítania
  // času pri ťuknutí, aby funkcia ostala čistá aj pri odovzdaní ako vlastnosť).
  const isShowGuardedRef = useRef(false);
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
  const rewardItem = keyRitual?.rewardItemId ? getSceneEventItem(scene, keyRitual.rewardItemId) : undefined;
  const plateView = rewardItem?.view?.art === "shadowPlate" ? rewardItem.view : undefined;

  useEffect(() => {
    if (ritualPhase !== "show" && ritualPhase !== "playing" && ritualPhase !== "opening") {
      return;
    }

    const [next, delay]: [RitualPhase, number] =
      ritualPhase === "show" && isSeal
        ? ["open", SEAL_SHOW_MS]
        : ritualPhase === "show" && isBeam
        ? ["open", TOWER_SHOW_MS]
        : ritualPhase === "show" && isPixelSign
        ? ["open", BRIDGE_SIGN_SHOW_MS]
        : ritualPhase === "show"
        ? ["playing", CABLE_CAR_SHOW_MS]
        : ritualPhase === "opening"
          ? ["open", CABLE_CAR_OPEN_MS]
          : isCableCar
            ? ["latch", CABLE_CAR_DESCEND_MS]
            : ["open", KEY_RITUAL_MS];
    const timer = window.setTimeout(() => setRitualPhase(next), delay);
    return () => window.clearTimeout(timer);
  }, [ritualPhase, isCableCar, isSeal, isBeam, isPixelSign]);

  // Lanovka a pečať: kým predstavenie beží (lanovka aj pri západke), značka
  // nesie id tejto stránky – po F5 ju nová stránka použije, ďalší prechod scénou
  // na tejto stránke nie. Po skončení (kabínka otvorená, číslica odhalená) sa zmaže.
  useEffect(() => {
    if (!hasShow) {
      return;
    }

    if (ritualPhase === "open") {
      clearShowSeen(cableCarShow);
    } else {
      markShowSeen(cableCarShow);
    }
  }, [hasShow, ritualPhase, cableCarShow]);

  // Odchod zo scény počas predstavenia (napr. cez „Menu“): značka sa zmaže, aby
  // neskoršie F5 mimo scény a „Pokračovať“ nepreskočili predstavenie na koniec.
  // Pri F5 počas predstavenia sa obrazovka neodpája, značka ostane.
  useEffect(() => {
    if (!hasShow) {
      return;
    }

    return () => clearShowSeen(cableCarShow);
  }, [hasShow, cableCarShow]);

  // Začiatok predstavenia: prvých asi 1,5 s sa ťuknutia a klávesy nerátajú.
  useEffect(() => {
    if (ritualPhase !== "show") {
      return;
    }

    isShowGuardedRef.current = true;
    const timer = window.setTimeout(() => {
      isShowGuardedRef.current = false;
    }, CABLE_CAR_INPUT_GUARD_MS);
    return () => {
      window.clearTimeout(timer);
      isShowGuardedRef.current = false;
    };
  }, [ritualPhase]);

  /** Ťuknutie alebo kláves počas prvých asi 1,5 s predstavenia sa nepočíta. */
  function isShowGuarded() {
    return (ritualPhase === "show" || ritualPhase === "playing") && isShowGuardedRef.current;
  }

  // Lanovka: kabínka dorazila k západke, doska III sa zapíše do Inventára (raz).
  // Pečať: na konci predstavenia (číslica odhalená) pribudnú pečať a otlačok (raz).
  // Lúč: doska IV sa zapíše hneď na začiatku Histórie (raz), aj po preskočení mini hry.
  // Znak na moste: symbol do Zápisníka symbolov tiež hneď na začiatku (raz).
  useEffect(() => {
    const isRewardMoment =
      (isCableCar && ritualPhase === "latch") || (isSeal && ritualPhase === "open") || isEarlyReward;

    if (isRewardMoment && !keyUsedRef.current) {
      keyUsedRef.current = true;
      onUseKey?.();
    }
  }, [isCableCar, isSeal, isEarlyReward, ritualPhase, onUseKey]);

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

  /**
   * Ťuknutie na obrázok počas predstavenia: lanovka hneď pri západke, pečať
   * hneď na koniec (číslica odhalená).
   */
  function skipCableCarShow() {
    if (isShowGuarded()) {
      return;
    }

    if (ritualPhase === "show" || ritualPhase === "playing") {
      setRitualPhase(isAutoShow ? "open" : "latch");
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
                      plate: plateView,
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
                      plate: plateView,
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

        {/* Pečať (kapitola II, scéna 5): predstavenie samo, na konci otlačok s číslicou z dát. */}
        {scene.solvedImage?.art === "seal" && keyRitual && isSeal && (
          <div data-solved-image className="overflow-hidden rounded-2xl border border-amber-300/20 bg-[#07060a]">
            <SealShow
              phase={ritualPhase === "open" ? "open" : "show"}
              digit={rewardItem?.secretCode ?? ""}
              label={scene.solvedImage.alt}
              skipLabel={keyRitual.skipLabel}
              onSkip={skipCableCarShow}
            />
          </div>
        )}

        {/* Lúč v Gotickej veži (kapitola II, scéna 6): predstavenie samo, na konci doska IV zblízka. */}
        {scene.solvedImage?.art === "tower" && keyRitual && isBeam && (
          <div data-solved-image className="overflow-hidden rounded-2xl border border-amber-300/20 bg-[#0b0a08]">
            <TowerBeamShow
              phase={ritualPhase === "open" ? "open" : "show"}
              steps={scene.minigame?.spec.type === "tracery" ? scene.minigame.spec.steps : 1}
              plate={plateView}
              label={scene.solvedImage.alt}
              skipLabel={keyRitual.skipLabel}
              onSkip={skipCableCarShow}
            />
          </div>
        )}

        {/* Znak na Starom moste (kapitola II, scéna 7): políčka sa rozsvietia a symbol sa vtlačí do Zápisníka. */}
        {scene.solvedImage?.art === "pixelSign" && keyRitual && isPixelSign && (
          <div data-solved-image className="overflow-hidden rounded-2xl border border-amber-300/20 bg-[#0b1220]">
            <BridgeSignShow
              phase={ritualPhase === "open" ? "open" : "show"}
              label={scene.solvedImage.alt}
              skipLabel={keyRitual.skipLabel}
              onSkip={skipCableCarShow}
            />
          </div>
        )}

        {/* Ladenie predstavenia na mobile (lanovka, pečať, lúč, znak): iba s ?ladenie=1 v adrese. */}
        {isDebug && hasShow && (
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
        {keyRitual && hasShow && !showRest && (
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
        {/* Pečať: po odhalení jedna veta pre čítačku s číslicou (z dát). */}
        {isSeal && keyRitual?.revealText && rewardItem?.secretCode && (
          <p data-seal-reveal role="status" className="sr-only">
            {keyRitual.revealText.replace("{cislica}", rewardItem.secretCode)}
          </p>
        )}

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
            ref={isPixelSign ? rewardNoticeRef : undefined}
            data-symbol-reward={scene.symbolReward.id}
            role="status"
            tabIndex={isPixelSign ? -1 : undefined}
            className="flex items-center gap-4 rounded-2xl border border-amber-300/30 bg-amber-400/10 p-4 outline-none focus-visible:ring-4 focus-visible:ring-amber-300/60"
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
                <ItemViewArt
                  view={item.view}
                  digit={item.secretCode}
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