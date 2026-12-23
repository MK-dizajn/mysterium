"use client";

import { useEffect, useRef } from "react";

/*
 * Voda Ganymedovej fontány (kapitola II, scéna 2), kreslená kódom na plátno
 * nad obrázkom (súradnice obrázka 1000 × 1251):
 * - každý prúd z niekoľkých tenkých pramienkov s mierne rôznou rýchlosťou
 *   a priesvitnosťou, po nich bežia odlesky,
 * - kvapky, ktoré z prúdov odletujú a padajú,
 * - jemná hmla pri dopade, rozstrek a kruhy na hladine,
 * - hladina bazéna sa jemne vlní a trblieta (iba v bazéne, mimo podstavca).
 * Voda vyteká priamo z nádoby v Ganymedovej ruke a steká aj dopredu.
 * Výkon: pevný strop častíc a kruhov, najviac asi 40 snímok za sekundu,
 * ostrosť najviac 1,5-násobok; kreslí sa iba keď je fontána vidieť (skrytá
 * stránka, odrolovanie alebo otvorené okno mince kreslenie zastavia).
 * Iba základné kreslenie (bez filtrov), aby fungovalo aj v Safari.
 * Pri vypnutých animáciách jeden pokojný konečný obrázok bez pohybu.
 */

const VIEW_W = 1000;
const VIEW_H = 1251;

/** Strop častíc (kvapky a rozstrek spolu): mobil / väčšia obrazovka. */
export const MAX_PARTICLES_SMALL = 40;
export const MAX_PARTICLES_LARGE = 70;
/** Strop kruhov na hladine naraz. */
export const MAX_RIPPLES = 12;
/** Najkratší čas medzi snímkami (asi 40 snímok za sekundu). */
const MIN_FRAME_MS = 24;
/** Najvyššia ostrosť plátna. */
const MAX_DPR = 1.5;
/** Ako dlho prúdy narastajú od zdroja po rozsvietení. */
const GROW_SECONDS = 1.2;
const GRAVITY = 900;

type Point = [number, number];
type Bezier = [Point, Point, Point, Point];

/** Odkiaľ voda vyteká: nádoba v Ganymedovej zdvihnutej ruke (súradnice obrázka). */
const SOURCE: Point = [533, 92];

/**
 * Prúdy (alpha = priesvitnosť prúdu):
 * - štyri oblúky priamo z nádoby v ruke: dva dozadu po stranách a dva tenšie
 *   dopredu; všetky končia na úrovni hornej obruče nádrže (dopadnú do nej),
 * - z nádrže voda tečie cez zvieratká na jej okraji do bazéna: jašterice na
 *   oboch bokoch, žaba vľavo, korytnačka vpravo a tenký priesvitný prúd
 *   z kraba v strede (aby bolo vidieť sochy pod ním).
 */
const STREAMS: { curve: Bezier; width: number; delay: number; alpha: number }[] = [
  { curve: [SOURCE, [470, 18], [350, 170], [338, 536]], width: 9, delay: 0, alpha: 1 },
  { curve: [SOURCE, [596, 18], [684, 170], [666, 536]], width: 9, delay: 0, alpha: 1 },
  { curve: [SOURCE, [500, 58], [450, 210], [458, 518]], width: 6, delay: 0.1, alpha: 0.8 },
  { curve: [SOURCE, [566, 58], [602, 210], [602, 518]], width: 6, delay: 0.1, alpha: 0.8 },
  // jašterica vľavo a vpravo na boku nádrže
  { curve: [[284, 582], [246, 596], [226, 760], [238, 975]], width: 11, delay: 0.45, alpha: 1 },
  { curve: [[711, 577], [750, 592], [772, 760], [762, 975]], width: 11, delay: 0.45, alpha: 1 },
  // žaba vľavo a korytnačka vpravo na hornom okraji
  { curve: [[357, 533], [326, 522], [298, 620], [300, 982]], width: 8, delay: 0.5, alpha: 0.9 },
  { curve: [[650, 533], [680, 522], [706, 620], [700, 982]], width: 8, delay: 0.5, alpha: 0.9 },
  // krab v strede: tenký prúd dopredu
  { curve: [[500, 533], [500, 520], [506, 610], [500, 1010]], width: 6, delay: 0.6, alpha: 0.5 },
];

/** Prúdy, ktoré dopadajú do bazéna (kruhy na hladine iba tam). */
const POOL_STREAMS = STREAMS.filter((stream) => stream.curve[3][1] > 900);

/** Hladina bazéna (elipsa) a podstavec, ktorý ju zakrýva (bez vĺn). */
const POOL = { x: 500, y: 980, rx: 372, ry: 44 };
const PEDESTAL = { x: 358, y: 900, width: 287, height: 106 };

/** Hmla pri dopade (stred, polomer). */
const MIST: { x: number; y: number; r: number }[] = [
  { x: 250, y: 955, r: 130 },
  { x: 750, y: 955, r: 130 },
  { x: 500, y: 1000, r: 170 },
  { x: 338, y: 530, r: 80 },
  { x: 666, y: 530, r: 80 },
  { x: 530, y: 560, r: 100 },
];

type Strand = {
  curve: Bezier;
  lineWidth: number;
  alpha: number;
  speed: number;
  dash: [number, number];
  phase: number;
};

type Particle = {
  alive: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  floor: number;
  splash: boolean;
};

type Ripple = { alive: boolean; x: number; y: number; age: number; size: number };

/** Jednoduchý generátor náhody so semienkom (rovnaký obrázok pri každom kreslení). */
function createRandom(seed: number) {
  let state = seed >>> 0;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function bezierPoint([p0, p1, p2, p3]: Bezier, t: number): Point {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;

  return [a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]];
}

function bezierTangent([p0, p1, p2, p3]: Bezier, t: number): Point {
  const u = 1 - t;

  return [
    3 * u * u * (p1[0] - p0[0]) + 6 * u * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0]),
    3 * u * u * (p1[1] - p0[1]) + 6 * u * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1]),
  ];
}

/** Prvá časť krivky od 0 po t (narastanie prúdu). */
function splitBezier([p0, p1, p2, p3]: Bezier, t: number): Bezier {
  const lerp = (a: Point, b: Point): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const q0 = lerp(p0, p1);
  const q1 = lerp(p1, p2);
  const q2 = lerp(p2, p3);
  const r0 = lerp(q0, q1);
  const r1 = lerp(q1, q2);

  return [p0, q0, r0, lerp(r0, r1)];
}

/** Pramienky prúdu: vejár okolo krivky, každý trochu iný. */
function createStrands(random: () => number) {
  return STREAMS.map((stream) => {
    const count = Math.round(stream.width / 2.5) + 1;

    return Array.from({ length: count }, (_, index): Strand => {
      const offset = (index / (count - 1) - 0.5) * stream.width * 1.7 + (random() - 0.5) * 3;
      const [p0, p1, p2, p3] = stream.curve;
      const shift = (p: Point, factor: number): Point => [p[0] + offset * factor, p[1]];

      return {
        curve: [shift(p0, 0.25), shift(p1, 0.6), shift(p2, 0.95), shift(p3, 1.3)],
        lineWidth: 3.2 + random() * 3.2,
        alpha: 0.38 + random() * 0.4,
        speed: 170 + random() * 110,
        dash: [18 + random() * 26, 12 + random() * 22],
        phase: random() * 200,
      };
    });
  });
}

function strokeCurve(ctx: CanvasRenderingContext2D, [p0, p1, p2, p3]: Bezier) {
  ctx.beginPath();
  ctx.moveTo(p0[0], p0[1]);
  ctx.bezierCurveTo(p1[0], p1[1], p2[0], p2[1], p3[0], p3[1]);
  ctx.stroke();
}

/** Mäkký obláčik hmly (pripravený raz, potom sa iba kreslí). */
function createMistSprite() {
  const sprite = document.createElement("canvas");
  sprite.width = 64;
  sprite.height = 64;
  const ctx = sprite.getContext("2d");

  if (ctx) {
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, "rgba(236, 246, 255, 1)");
    gradient.addColorStop(0.5, "rgba(236, 246, 255, 0.45)");
    gradient.addColorStop(1, "rgba(236, 246, 255, 0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
  }

  return sprite;
}

type WaterScene = {
  strands: Strand[][];
  particles: Particle[];
  ripples: Ripple[];
  mist: HTMLCanvasElement;
  random: () => number;
  dropTimer: number;
  splashTimer: number;
  rippleTimer: number;
  rippleIndex: number;
};

function createScene(maxParticles: number): WaterScene {
  const random = createRandom(1888);

  return {
    strands: createStrands(random),
    particles: Array.from({ length: maxParticles }, () => ({ alive: false, x: 0, y: 0, vx: 0, vy: 0, r: 0, life: 0, floor: 0, splash: false })),
    ripples: Array.from({ length: MAX_RIPPLES }, () => ({ alive: false, x: 0, y: 0, age: 0, size: 0 })),
    mist: createMistSprite(),
    random,
    dropTimer: 0,
    splashTimer: 0,
    rippleTimer: 0,
    rippleIndex: 0,
  };
}

function freeParticle(scene: WaterScene) {
  return scene.particles.find((particle) => !particle.alive) ?? null;
}

function addRipple(scene: WaterScene, x: number, y: number, size: number, age = 0) {
  const ripple = scene.ripples.find((item) => !item.alive);

  if (ripple) {
    Object.assign(ripple, { alive: true, x, y, age, size });
  }
}

/** Kvapka odletí z náhodného miesta prúdu. */
function spawnDrop(scene: WaterScene, grown: number) {
  const particle = freeParticle(scene);

  if (!particle) {
    return;
  }

  const random = scene.random;
  const streamIndex = Math.floor(random() * STREAMS.length);
  const stream = STREAMS[streamIndex];
  const t = 0.08 + random() * 0.8 * Math.min(1, grown);
  const [x, y] = bezierPoint(stream.curve, t);
  const [tx, ty] = bezierTangent(stream.curve, t);
  const length = Math.hypot(tx, ty) || 1;
  const side = random() < 0.5 ? -1 : 1;

  Object.assign(particle, {
    alive: true,
    x: x + side * stream.width * 0.6,
    y,
    vx: (tx / length) * 120 + side * (30 + random() * 70),
    vy: (ty / length) * 120 - 40 + random() * 60,
    r: 3.8 + random() * 3.4,
    life: 1.6,
    floor: stream.curve[3][1] + random() * 14,
    splash: false,
  });
}

/** Rozstrek pri dopade prúdu. */
function spawnSplash(scene: WaterScene) {
  const particle = freeParticle(scene);

  if (!particle) {
    return;
  }

  const random = scene.random;
  const stream = STREAMS[Math.floor(random() * STREAMS.length)];
  const [x, y] = stream.curve[3];

  Object.assign(particle, {
    alive: true,
    x: x + (random() - 0.5) * stream.width,
    y: y - 2,
    vx: (random() - 0.5) * 170,
    vy: -(110 + random() * 170),
    r: 3 + random() * 2.6,
    life: 0.7,
    floor: y + 6,
    splash: true,
  });
}

function step(scene: WaterScene, dt: number, time: number) {
  const grown = Math.min(1, time / GROW_SECONDS);

  scene.dropTimer += dt;
  scene.splashTimer += dt;
  scene.rippleTimer += dt;

  while (scene.dropTimer > 0.045) {
    scene.dropTimer -= 0.045;
    spawnDrop(scene, grown);
  }

  while (time > GROW_SECONDS * 0.8 && scene.splashTimer > 0.05) {
    scene.splashTimer -= 0.05;
    spawnSplash(scene);
  }

  if (time > GROW_SECONDS * 0.8 && scene.rippleTimer > 0.28) {
    scene.rippleTimer = 0;
    const stream = POOL_STREAMS[scene.rippleIndex % POOL_STREAMS.length];
    scene.rippleIndex += 1;
    addRipple(scene, stream.curve[3][0], stream.curve[3][1] + 4, stream.width > 9 ? 1 : 0.6);
  }

  for (const particle of scene.particles) {
    if (!particle.alive) {
      continue;
    }

    particle.vy += GRAVITY * dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.life -= dt;

    if (particle.y > particle.floor || particle.life <= 0) {
      particle.alive = false;

      if (!particle.splash && particle.floor > 900 && scene.random() < 0.25) {
        addRipple(scene, particle.x, particle.floor, 0.45);
      }
    }
  }

  for (const ripple of scene.ripples) {
    if (ripple.alive) {
      ripple.age += dt;
      ripple.alive = ripple.age < 1.2;
    }
  }
}

/**
 * Hladina bazéna: jemné vlnky s trblietkami, ktoré sa pomaly posúvajú, a kruhy
 * pri dopade prúdov a kvapiek. Iba vo vnútri bazéna a mimo podstavca.
 */
function drawPool(ctx: CanvasRenderingContext2D, scene: WaterScene, time: number) {
  const level = Math.min(1, time / GROW_SECONDS);

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(POOL.x, POOL.y, POOL.rx, POOL.ry, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.beginPath();
  ctx.rect(0, 0, VIEW_W, VIEW_H);
  ctx.rect(PEDESTAL.x, PEDESTAL.y, PEDESTAL.width, PEDESTAL.height);
  ctx.clip("evenodd");

  ctx.lineWidth = 2.6;

  for (let line = 0; line < 9; line += 1) {
    const baseY = POOL.y - POOL.ry + 6 + line * 10;
    const direction = line % 2 === 0 ? 1 : -1;
    const waveLength = 70 + line * 9;
    const phase = time * (0.9 + line * 0.13) * direction;

    ctx.beginPath();

    for (let x = POOL.x - POOL.rx; x <= POOL.x + POOL.rx; x += 16) {
      const y = baseY
        + Math.sin((x / waveLength) * Math.PI * 2 + phase) * 2.4
        + Math.sin(x / 37 + time * 1.7 + line) * 1.3;

      if (x === POOL.x - POOL.rx) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }

    // Trblietky: svetlé úseky vĺn sa pomaly posúvajú po hladine.
    ctx.setLineDash([26 + line * 4, 20 + line * 3]);
    ctx.lineDashOffset = time * (18 + line * 5) * direction;
    ctx.strokeStyle = `rgba(232, 247, 255, ${(0.2 + 0.1 * Math.sin(time * 0.8 + line)) * level})`;
    ctx.stroke();
  }

  ctx.setLineDash([]);

  // Kruhy na hladine
  for (const ripple of scene.ripples) {
    if (!ripple.alive) {
      continue;
    }

    const k = ripple.age / 1.2;
    const rx = (8 + k * 58) * ripple.size;
    ctx.strokeStyle = `rgba(236, 246, 255, ${0.7 * (1 - k)})`;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(ripple.x, ripple.y, rx, rx * 0.28, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function draw(ctx: CanvasRenderingContext2D, scene: WaterScene, time: number) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  ctx.lineCap = "round";
  drawPool(ctx, scene, time);

  STREAMS.forEach((stream, index) => {
    const grown = Math.max(0, Math.min(1, (time - stream.delay) / GROW_SECONDS));

    if (grown <= 0) {
      return;
    }

    const visible = (curve: Bezier) => (grown < 1 ? splitBezier(curve, grown) : curve);
    // Tenší závoj vpredu je priesvitnejší, aby bolo vidieť sochy.
    ctx.globalAlpha = stream.alpha;

    // Modrý lem pod prúdom, aby bol vidieť aj na svetlom kameni.
    ctx.setLineDash([]);
    ctx.strokeStyle = "rgba(60, 120, 180, 0.32)";
    ctx.lineWidth = stream.width * 1.7 + 8;
    strokeCurve(ctx, visible(stream.curve));

    for (const strand of scene.strands[index]) {
      const curve = visible(strand.curve);

      // Pramienok
      ctx.setLineDash([]);
      ctx.strokeStyle = `rgba(214, 236, 252, ${strand.alpha * 0.75})`;
      ctx.lineWidth = strand.lineWidth;
      strokeCurve(ctx, curve);

      // Tečúca voda (svetlejšie úseky idú po pramienku)
      ctx.setLineDash(strand.dash);
      ctx.lineDashOffset = -(strand.phase + time * strand.speed);
      ctx.strokeStyle = `rgba(246, 252, 255, ${Math.min(1, strand.alpha + 0.2)})`;
      ctx.lineWidth = strand.lineWidth * 0.7;
      strokeCurve(ctx, curve);
    }

    // Odlesky: krátke biele záblesky, rýchlejšie ako voda
    ctx.setLineDash([9, 110 + index * 13]);
    ctx.lineDashOffset = -(index * 37 + time * (330 + index * 18));
    ctx.strokeStyle = "rgba(255, 255, 255, 0.95)";
    ctx.lineWidth = 4;
    strokeCurve(ctx, visible(scene.strands[index][Math.floor(scene.strands[index].length / 2)].curve));
  });

  ctx.globalAlpha = 1;
  ctx.setLineDash([]);

  // Kvapky a rozstrek
  for (const particle of scene.particles) {
    if (!particle.alive) {
      continue;
    }

    ctx.fillStyle = particle.splash ? "rgba(240, 249, 255, 0.85)" : "rgba(226, 242, 255, 0.9)";
    ctx.beginPath();
    ctx.ellipse(particle.x, particle.y, particle.r, particle.r * 1.35, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hmla
  const mistLevel = Math.min(1, time / GROW_SECONDS);

  MIST.forEach((mist, index) => {
    const breathe = 0.5 + 0.5 * Math.sin(time * 0.7 + index * 1.7);
    const r = mist.r * (0.9 + 0.15 * breathe);
    ctx.globalAlpha = (0.2 + 0.14 * breathe) * mistLevel;
    ctx.drawImage(scene.mist, mist.x - r + Math.sin(time * 0.4 + index) * 8, mist.y - r * 0.6, r * 2, r * 1.2);
  });

  ctx.globalAlpha = 1;
}

/** Pokojný obrázok pri vypnutých animáciách: plné prúdy, pár zastavených kvapiek a kruhy. */
function drawStill(ctx: CanvasRenderingContext2D, scene: WaterScene) {
  const random = createRandom(7);

  for (const particle of scene.particles) {
    particle.alive = false;
  }

  scene.particles.slice(0, 24).forEach((particle) => {
    const stream = STREAMS[Math.floor(random() * STREAMS.length)];
    const [x, y] = bezierPoint(stream.curve, 0.2 + random() * 0.7);
    const side = random() < 0.5 ? -1 : 1;
    Object.assign(particle, { alive: true, x: x + side * (stream.width * 0.8 + random() * 18), y: y + random() * 20, r: 3.8 + random() * 3, splash: false });
  });

  for (const ripple of scene.ripples) {
    ripple.alive = false;
  }

  POOL_STREAMS.forEach((stream, index) => {
    addRipple(scene, stream.curve[3][0], stream.curve[3][1] + 4, stream.width > 9 ? 1 : 0.6, 0.25 + (index % 3) * 0.25);
  });

  draw(ctx, scene, GROW_SECONDS * 2);
}

type FountainWaterProps = {
  /** Kreslenie zastavené (napríklad je otvorené okno mince). */
  paused?: boolean;
};

/** Plátno s vodou nad obrázkom fontány (iba pri rozsvietenej fontáne). */
export function FountainWater({ paused = false }: FountainWaterProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pausedRef = useRef(paused);
  const wakeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    pausedRef.current = paused;
    wakeRef.current?.();
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");

    if (!canvas || !ctx) {
      return;
    }

    const motionQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    let scene: WaterScene | null = null;
    let frameId: number | null = null;
    let lastFrame = 0;
    let time = 0;
    let frames = 0;
    let isOnScreen = true;

    function isStill() {
      return Boolean(motionQuery?.matches);
    }

    function fitCanvas() {
      if (!canvas || !ctx) {
        return;
      }

      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      const width = Math.max(1, Math.round(rect.width * dpr));
      const height = Math.max(1, Math.round(rect.height * dpr));

      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      ctx.setTransform(width / VIEW_W, 0, 0, height / VIEW_H, 0, 0);

      if (!scene) {
        scene = createScene(rect.width < 500 ? MAX_PARTICLES_SMALL : MAX_PARTICLES_LARGE);
      }
    }

    function setRunning(isRunning: boolean) {
      canvas?.setAttribute("data-water-running", isRunning ? "true" : "false");
    }

    function stop() {
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
        frameId = null;
      }

      setRunning(false);
    }

    function tick(now: number) {
      frameId = window.requestAnimationFrame(tick);

      if (now - lastFrame < MIN_FRAME_MS) {
        return;
      }

      // Po prestávke (skrytá stránka) bez skoku.
      const dt = lastFrame === 0 ? 0 : Math.min((now - lastFrame) / 1000, 0.05);
      lastFrame = now;

      if (!scene) {
        return;
      }

      time += dt;
      step(scene, dt, time);
      draw(ctx!, scene, time);
      frames += 1;

      if (frames % 10 === 0) {
        canvas!.setAttribute("data-water-frames", String(frames));
      }
    }

    function update() {
      fitCanvas();

      if (isStill()) {
        stop();
        canvas!.setAttribute("data-water-mode", "still");

        if (scene) {
          drawStill(ctx!, scene);
        }

        return;
      }

      canvas!.setAttribute("data-water-mode", "flow");
      const shouldRun = !document.hidden && isOnScreen && !pausedRef.current;

      if (shouldRun && frameId === null) {
        lastFrame = 0;
        frameId = window.requestAnimationFrame(tick);
        setRunning(true);
      } else if (!shouldRun) {
        stop();
      }
    }

    wakeRef.current = update;

    const resizeObserver = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => {
      fitCanvas();

      if (isStill() && scene) {
        drawStill(ctx, scene);
      }
    }) : null;
    resizeObserver?.observe(canvas);

    const intersectionObserver = typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver((entries) => {
        isOnScreen = entries.some((entry) => entry.isIntersecting);
        update();
      })
      : null;
    intersectionObserver?.observe(canvas);

    document.addEventListener("visibilitychange", update);
    motionQuery?.addEventListener?.("change", update);
    update();

    return () => {
      stop();
      wakeRef.current = null;
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      document.removeEventListener("visibilitychange", update);
      motionQuery?.removeEventListener?.("change", update);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-fountain-water
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
