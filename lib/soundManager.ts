export type SoundId =
  | "puzzle-success"
  | "digit-found"
  | "button-click"
  | "npc-message"
  | "city-ambient"
  // Mini hry (docs/NAVRH-MINIHIER.md, „Zoznam zvukov“).
  | "dial-click"
  | "tile-slide"
  | "minigame-correct-step"
  | "minigame-wrong"
  | "compartment-open"
  | "digit-reveal"
  | "hint-open"
  // Útržok fotografie cvakne na miesto (úprava 3).
  | "photo-piece-snap"
  // Závažie cvakne o misku lekárnických váh (scéna 3).
  | "weight-clink"
  // Tajný atrament (scéna 5): praskanie plameňa (slučka) a obrátenie mapy.
  | "candle-flame"
  | "paper-flip"
  // Svetlá na javisku (kapitola II, scéna 1): pásmo sa rozsvieti, celé priečelie.
  | "stage-zone-lit"
  | "stage-all-lit"
  // Oživ fontánu (kapitola II, scéna 2): otočenie rúry, voda tečie, minca padne.
  | "pipe-rotate"
  | "fountain-water-flow"
  | "fountain-coin-drop"
  | "fountain-coin-insert"
  | "fountain-stone-slide"
  // Napni laná (kapitola II, scéna 4): napnutie lana, vyrovnaný úsek, vyvážený most.
  | "bridge-cable-tighten"
  | "bridge-deck-level"
  | "bridge-solved"
  // Lanovka s doskou III: uvoľnenie kabínky pod UFO (meno z pôvodnej páky) a spúšťanie.
  | "cable-car-lever"
  | "cable-car-descend"
  // Hviezdna mapa (kapitola II, scéna 5): spojená úsečka, chybná dvojica, hotová mapa.
  | "star-link"
  | "star-wrong"
  | "star-map-done"
  // Pečať (kapitola II, scéna 5): list, liaty vosk, pritlačenie a odlepenie pečate.
  | "seal-letter"
  | "seal-wax-pour"
  | "seal-press"
  | "seal-lift"
  // Kružba a lúč (kapitola II, scéna 6): otočenie prstenca, zarovnanie, lúč, škára, doska.
  | "tracery-turn"
  | "tracery-aligned"
  | "tower-beam"
  | "tower-slit-open"
  | "tower-plate-slide"
  | "nonogram-fill"
  | "nonogram-cross"
  | "nonogram-wrong"
  | "nonogram-solved"
  | "pixel-sign-glow"
  | "symbol-stamp"
  // Zámky truhlice (úprava 4, krok T2).
  | "chest-dial-click"
  | "chest-lock-open"
  | "chest-lock-wrong"
  | "chest-shine"
  // Otvorenie truhlice a spony (úprava 4, krok T4).
  | "chest-key-insert"
  | "chest-key-turn"
  | "chest-lid-creak"
  | "chest-hasp-release";

type SoundConfig = {
  src: string;
  volume?: number;
  loop?: boolean;
  /** false = súbor ešte neexistuje: zvuk sa nespúšťa (ticho), nič sa nesťahuje. */
  ready?: boolean;
};

type FadeState = {
  frameId: number;
};

const SOUND_STORAGE_KEY = "mysterium-sound-muted";

export const SOUND_SETTING_EVENT =
  "mysterium-sound-setting-change";

/*
 * Všetky zvuky hry a kedy zaznejú: docs/ZOZNAM-ZVUKOV.md.
 * Kým súbor chýba alebo je prázdny (0 B), má ready: false – zvuk sa
 * nespúšťa a nič sa nesťahuje (tiché miesto). Po dodaní súboru stačí
 * ready: false odstrániť.
 * Zvuky starej truhlice (artifact-unlock, chest-unlock) sú vyradené
 * (23. 11. 2026) – stará truhlica sa v hre nepoužíva.
 * 1. 12. 2026: 19 hotových zvukov (ElevenLabs Sound Effects) je zapnutých.
 * 8. 12. 2026: dodaný aj photo-piece-snap a weight-clink; tichý ostáva iba button-click
 * (voliteľný, nezapojený) a zvuk mesta (vypnutý rozhodnutím Miloša).
 */
const sounds: Record<SoundId, SoundConfig> = {
  "puzzle-success": { src: "/sounds/puzzle-success.mp3", volume: 0.65 },
  "digit-found": { src: "/sounds/digit-found.mp3", volume: 0.5 },
  // Voliteľný, nezapojený (rozhodnutie z 23. 11. 2026).
  "button-click": {
    src: "/sounds/button-click.mp3",
    volume: 0.35,
    ready: false,
  },
  "npc-message": { src: "/sounds/npc-message.mp3", volume: 0.45 },
  // Slučka mesta tichšie na pozadí; pri nahratom hlase a videu sa stíši (startAmbient).
  // Vypnutá rozhodnutím Miloša (7. 12. 2026): zvuk pozadia ruší pri hre. Súbor aj
  // zapojenie ostávajú; zapnúť sa dá odstránením ready: false.
  "city-ambient": { src: "/sounds/city-ambient.mp3", volume: 0.2, loop: true, ready: false },
  // Mini hry.
  "dial-click": { src: "/sounds/dial-click.mp3", volume: 0.5 },
  "tile-slide": { src: "/sounds/tile-slide.mp3", volume: 0.5 },
  "minigame-correct-step": { src: "/sounds/minigame-correct-step.mp3", volume: 0.5 },
  "minigame-wrong": { src: "/sounds/minigame-wrong.mp3", volume: 0.5 },
  "compartment-open": { src: "/sounds/compartment-open.mp3", volume: 0.7 },
  "digit-reveal": { src: "/sounds/digit-reveal.mp3", volume: 0.6 },
  "hint-open": { src: "/sounds/hint-open.mp3", volume: 0.4 },
  // Súbor dodaný 8. 12. 2026.
  "photo-piece-snap": { src: "/sounds/photo-piece-snap.mp3", volume: 0.5 },
  // Vlastný zvuk Miloša, dodaný 8. 12. 2026 (lekárnické váhy).
  "weight-clink": { src: "/sounds/weight-clink.mp3", volume: 0.5 },
  // Tajný atrament (scéna 5), súbory dodané 9. 12. 2026 (ElevenLabs Sound Effects).
  // Plameň je slučka počas ťahania sviečky (startLoop/stopLoop): stíši ho hlas aj video.
  "candle-flame": { src: "/sounds/candle-flame.mp3", volume: 0.3, loop: true },
  "paper-flip": { src: "/sounds/paper-flip.mp3", volume: 0.4 },
  // Kapitola II, scéna 1 (22. 12. 2026): iba pripravené miesta, súbory ešte nie sú.
  "stage-zone-lit": { src: "/sounds/stage-zone-lit.mp3", volume: 0.5, ready: false },
  "stage-all-lit": { src: "/sounds/stage-all-lit.mp3", volume: 0.6, ready: false },
  // Kapitola II, scéna 2 (23. 12. 2026): iba pripravené miesta, súbory ešte nie sú.
  "pipe-rotate": { src: "/sounds/pipe-rotate.mp3", volume: 0.4, ready: false },
  "fountain-water-flow": { src: "/sounds/fountain-water-flow.mp3", volume: 0.5, ready: false },
  "fountain-coin-drop": { src: "/sounds/fountain-coin-drop.mp3", volume: 0.6, ready: false },
  // Obrad s mincou na spodnej obruči fontány (23. 12. 2026): iba pripravené miesta.
  "fountain-coin-insert": { src: "/sounds/fountain-coin-insert.mp3", volume: 0.6, ready: false },
  "fountain-stone-slide": { src: "/sounds/fountain-stone-slide.mp3", volume: 0.6, ready: false },
  // Kapitola II, scéna 4 (24. 12. 2026): mini hra „Napni laná“ a lanovka, iba pripravené miesta.
  "bridge-cable-tighten": { src: "/sounds/bridge-cable-tighten.mp3", volume: 0.4, ready: false },
  "bridge-deck-level": { src: "/sounds/bridge-deck-level.mp3", volume: 0.4, ready: false },
  "bridge-solved": { src: "/sounds/bridge-solved.mp3", volume: 0.6, ready: false },
  "cable-car-lever": { src: "/sounds/cable-car-lever.mp3", volume: 0.5, ready: false },
  "cable-car-descend": { src: "/sounds/cable-car-descend.mp3", volume: 0.5, ready: false },
  // Kapitola II, scéna 5 (27. 12. 2026): Hviezdna mapa a pečať, iba pripravené miesta.
  "star-link": { src: "/sounds/star-link.mp3", volume: 0.4, ready: false },
  "star-wrong": { src: "/sounds/star-wrong.mp3", volume: 0.35, ready: false },
  "star-map-done": { src: "/sounds/star-map-done.mp3", volume: 0.6, ready: false },
  "seal-letter": { src: "/sounds/seal-letter.mp3", volume: 0.4, ready: false },
  "seal-wax-pour": { src: "/sounds/seal-wax-pour.mp3", volume: 0.5, ready: false },
  "seal-press": { src: "/sounds/seal-press.mp3", volume: 0.6, ready: false },
  "seal-lift": { src: "/sounds/seal-lift.mp3", volume: 0.5, ready: false },
  // Kapitola II, scéna 6 (28. 12. 2026): Kružba a lúč s doskou IV, iba pripravené miesta.
  "tracery-turn": { src: "/sounds/tracery-turn.mp3", volume: 0.4, ready: false },
  "tracery-aligned": { src: "/sounds/tracery-aligned.mp3", volume: 0.6, ready: false },
  "tower-beam": { src: "/sounds/tower-beam.mp3", volume: 0.5, ready: false },
  "tower-slit-open": { src: "/sounds/tower-slit-open.mp3", volume: 0.6, ready: false },
  "tower-plate-slide": { src: "/sounds/tower-plate-slide.mp3", volume: 0.5, ready: false },
  "nonogram-fill": { src: "/sounds/nonogram-fill.mp3", volume: 0.35, ready: false },
  "nonogram-cross": { src: "/sounds/nonogram-cross.mp3", volume: 0.3, ready: false },
  "nonogram-wrong": { src: "/sounds/nonogram-wrong.mp3", volume: 0.4, ready: false },
  "nonogram-solved": { src: "/sounds/nonogram-solved.mp3", volume: 0.6, ready: false },
  "pixel-sign-glow": { src: "/sounds/pixel-sign-glow.mp3", volume: 0.5, ready: false },
  "symbol-stamp": { src: "/sounds/symbol-stamp.mp3", volume: 0.6, ready: false },
  // Truhlica vo finále (3D aj 2D).
  "chest-dial-click": { src: "/sounds/chest-dial-click.mp3", volume: 0.4 },
  "chest-lock-open": { src: "/sounds/chest-lock-open.mp3", volume: 0.7 },
  "chest-lock-wrong": { src: "/sounds/chest-lock-wrong.mp3", volume: 0.6 },
  "chest-shine": { src: "/sounds/chest-shine.mp3", volume: 0.5 },
  "chest-key-insert": { src: "/sounds/chest-key-insert.mp3", volume: 0.5 },
  "chest-key-turn": { src: "/sounds/chest-key-turn.mp3", volume: 0.6 },
  "chest-lid-creak": { src: "/sounds/chest-lid-creak.mp3", volume: 0.6 },
  "chest-hasp-release": { src: "/sounds/chest-hasp-release.mp3", volume: 0.6 },
};

/**
 * Hrá práve nahratý hlas (rozprávač, pátrač, Strážca)? Prehrávač hlasov
 * to zapisuje do dokumentu (lib/voicePlayer.ts), takže netreba vzájomný import.
 */
function isVoicePlaying() {
  return (
    typeof document !== "undefined" &&
    Boolean(document.documentElement.dataset.voicePlaying)
  );
}

function clampVolume(volume: number) {
  return Math.max(0, Math.min(1, volume));
}

/** Čo práve stíši zvuky: nahratý hlas alebo video s hlasom. */
type QuietReason = "voice" | "video";

class SoundManager {
  private activeSounds = new Map<SoundId, HTMLAudioElement>();
  private activeFades = new Map<SoundId, FadeState>();
  private muted = false;
  /** Zvuk mesta: hráč je na obrazovke, kde má hrať (CityAmbient). */
  private ambientWanted = false;
  /** Hrá nahratý hlas alebo video s hlasom: zvuk mesta sa stíši, krátke zvuky nezaznejú. */
  private quietReasons = new Set<QuietReason>();
  /** Slučky, ktoré hra práve chce (plameň sviečky počas ťahania). */
  private wantedLoops = new Set<SoundId>();

  constructor() {
    if (typeof window !== "undefined") {
      this.muted =
        window.localStorage.getItem(SOUND_STORAGE_KEY) === "true";
    }
  }

  private cancelFade(soundId: SoundId) {
    const fade = this.activeFades.get(soundId);

    if (!fade || typeof window === "undefined") {
      return;
    }

    window.cancelAnimationFrame(fade.frameId);
    this.activeFades.delete(soundId);
  }

  private createAudio(soundId: SoundId) {
    const config = sounds[soundId];
    const audio = new Audio(config.src);

    audio.volume = clampVolume(config.volume ?? 1);
    audio.loop = config.loop ?? false;

    audio.addEventListener(
      "ended",
      () => {
        if (!audio.loop) {
          this.activeSounds.delete(soundId);
          this.cancelFade(soundId);
        }
      },
      { once: true }
    );

    this.activeSounds.set(soundId, audio);

    return audio;
  }

  /**
   * Zaznie zvuk? Iba keď je zapnutý prepínač zvuku v lište a súbor je
   * pripravený (nie tiché miesto).
   */
  canPlay(soundId: SoundId) {
    return (
      typeof window !== "undefined" &&
      !this.muted &&
      sounds[soundId].ready !== false
    );
  }

  play(soundId: SoundId) {
    // Krátky zvuk nikdy neznie súčasne s nahratým hlasom ani s videom s hlasom.
    if (
      !this.canPlay(soundId) ||
      isVoicePlaying() ||
      this.quietReasons.has("video")
    ) {
      return;
    }

    this.cancelFade(soundId);
    this.stop(soundId);

    const audio = this.createAudio(soundId);

    audio.play().catch(() => {
      this.activeSounds.delete(soundId);
    });
  }

  fadeIn(soundId: SoundId, duration = 1500) {
    if (!this.canPlay(soundId)) {
      return;
    }

    this.cancelFade(soundId);

    const config = sounds[soundId];
    const targetVolume = clampVolume(config.volume ?? 1);

    let audio = this.activeSounds.get(soundId);

    if (!audio) {
      audio = this.createAudio(soundId);
      audio.volume = 0;

      audio.play().catch(() => {
        this.activeSounds.delete(soundId);
      });
    } else if (audio.paused) {
      audio.play().catch(() => {
        this.activeSounds.delete(soundId);
      });
    }

    const startVolume = clampVolume(audio.volume);
    const startedAt = performance.now();

    const updateVolume = (currentTime: number) => {
      const progress = Math.min(
        Math.max((currentTime - startedAt) / duration, 0),
        1
      );

      const nextVolume =
        startVolume +
        (targetVolume - startVolume) * progress;

      audio.volume = clampVolume(nextVolume);

      if (progress < 1) {
        const frameId =
          window.requestAnimationFrame(updateVolume);

        this.activeFades.set(soundId, { frameId });
      } else {
        audio.volume = targetVolume;
        this.activeFades.delete(soundId);
      }
    };

    const frameId =
      window.requestAnimationFrame(updateVolume);

    this.activeFades.set(soundId, { frameId });
  }

  fadeOut(soundId: SoundId, duration = 1000) {
    if (typeof window === "undefined") {
      return;
    }

    const audio = this.activeSounds.get(soundId);

    if (!audio) {
      return;
    }

    this.cancelFade(soundId);

    const startVolume = clampVolume(audio.volume);
    const startedAt = performance.now();

    const updateVolume = (currentTime: number) => {
      const progress = Math.min(
        Math.max((currentTime - startedAt) / duration, 0),
        1
      );

      const nextVolume =
        startVolume * (1 - progress);

      audio.volume = clampVolume(nextVolume);

      if (progress < 1) {
        const frameId =
          window.requestAnimationFrame(updateVolume);

        this.activeFades.set(soundId, { frameId });
      } else {
        audio.pause();
        audio.currentTime = 0;
        audio.volume = clampVolume(
          sounds[soundId].volume ?? 1
        );

        this.activeSounds.delete(soundId);
        this.activeFades.delete(soundId);
      }
    };

    const frameId =
      window.requestAnimationFrame(updateVolume);

    this.activeFades.set(soundId, { frameId });
  }

  stop(soundId: SoundId) {
    const audio = this.activeSounds.get(soundId);

    this.cancelFade(soundId);

    if (!audio) {
      return;
    }

    audio.pause();
    audio.currentTime = 0;
    audio.volume = clampVolume(
      sounds[soundId].volume ?? 1
    );

    this.activeSounds.delete(soundId);
  }

  stopAll() {
    this.activeFades.forEach(({ frameId }) => {
      if (typeof window !== "undefined") {
        window.cancelAnimationFrame(frameId);
      }
    });

    this.activeFades.clear();

    this.activeSounds.forEach((audio) => {
      audio.pause();
      audio.currentTime = 0;
    });

    this.activeSounds.clear();
  }

  setMuted(muted: boolean) {
    this.muted = muted;

    if (typeof window !== "undefined") {
      window.localStorage.setItem(
        SOUND_STORAGE_KEY,
        String(muted)
      );

      window.dispatchEvent(
        new CustomEvent(SOUND_SETTING_EVENT, {
          detail: { muted },
        })
      );
    }

    if (muted) {
      this.stopAll();
    }
  }

  isMuted() {
    return this.muted;
  }

  /** Zvuk mesta má hrať (slučka tichšie na pozadí), ak ho nič nestíši. */
  startAmbient() {
    this.ambientWanted = true;
    this.updateAmbient();
  }

  /** Zvuk mesta nemá hrať (úvodná obrazovka, artefakt, rozhovor). */
  stopAmbient() {
    this.ambientWanted = false;
    this.updateAmbient();
  }

  /**
   * Nahratý hlas alebo video s hlasom začal (true) či skončil (false).
   * Počas neho sa zvuk mesta plynulo stíši a krátke zvuky nezaznejú.
   */
  setQuiet(reason: QuietReason, active: boolean) {
    if (this.quietReasons.has(reason) === active) {
      return;
    }

    if (active) {
      this.quietReasons.add(reason);
    } else {
      this.quietReasons.delete(reason);
    }

    this.updateAmbient();
    this.updateLoops();
  }

  /**
   * Krátka slučka počas hry (plameň sviečky). Hrá iba so zapnutým zvukom
   * a nikdy počas nahratého hlasu alebo videa; po ich skončení sa vráti,
   * ak ju hra ešte chce. Vypnutie prepínača zvuku ju zastaví (stopAll).
   */
  startLoop(soundId: SoundId) {
    this.wantedLoops.add(soundId);
    this.updateLoops();
  }

  stopLoop(soundId: SoundId) {
    this.wantedLoops.delete(soundId);
    this.fadeOut(soundId, 150);
  }

  private updateLoops() {
    const isQuiet = this.quietReasons.size > 0 || isVoicePlaying();

    this.wantedLoops.forEach((soundId) => {
      if (isQuiet || !this.canPlay(soundId)) {
        this.fadeOut(soundId, 150);
      } else if (!this.activeSounds.has(soundId) || this.activeFades.has(soundId)) {
        this.fadeIn(soundId, 150);
      }
    });
  }

  private updateAmbient() {
    if (
      this.ambientWanted &&
      this.quietReasons.size === 0 &&
      this.canPlay("city-ambient")
    ) {
      this.fadeIn("city-ambient", 1800);
    } else {
      this.fadeOut("city-ambient", 600);
    }
  }
}

export const soundManager = new SoundManager();