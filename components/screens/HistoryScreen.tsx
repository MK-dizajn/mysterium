import { getSceneMapsUrl, type CodeItemInfo } from "../../engine";
import type { ChapterGuidance, Scene } from "../../types/game";
import { StageLightsArt } from "../chapter-two/StageLightsArt";
import { TheatreMaskArt } from "../chapter-two/TheatreMaskArt";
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

type HistoryScreenProps = {
  scene: Scene;
  /** Nasledujúca zastávka – „Ukáž cestu“ odkáže na jej bod v mapách. */
  nextScene?: Scene;
  /** Nový predmet s ukrytou číslicou (iba predmet s obrazovkou „Prezrieť“). */
  codeItem?: CodeItemInfo | null;
  /** Vodidlo na ďalšie miesto z odmeny scény. */
  clue?: string;
  guidance: ChapterGuidance;
  onInspectItem: (itemId: string) => void;
  onContinue: () => void;
};

export function HistoryScreen({
  scene,
  nextScene,
  codeItem,
  clue,
  guidance,
  onInspectItem,
  onContinue,
}: HistoryScreenProps) {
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

        {/* Symbol do Zápisníka symbolov (kapitola II). */}
        {scene.symbolReward && (
          <div
            data-symbol-reward={scene.symbolReward.id}
            role="status"
            className="flex items-center gap-4 rounded-2xl border border-amber-300/30 bg-amber-400/10 p-4"
          >
            <TheatreMaskArt className="h-16 w-16 shrink-0" />
            <p className="text-[16px] font-bold leading-snug text-amber-100">
              {scene.symbolReward.notice}
            </p>
          </div>
        )}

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
      </StoryCard>
    </ScreenContainer>
  );
}