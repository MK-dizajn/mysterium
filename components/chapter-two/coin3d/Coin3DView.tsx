"use client";

import { useFrame, useThree } from "@react-three/fiber";
import {
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { Group } from "three";
import { InspectStage } from "../../items/3d/InspectStage";
import {
  applyDrag,
  createRotationState,
  isRotationAtRest,
  KEYBOARD_TILT_STEP,
  KEYBOARD_YAW_STEP,
  type RotationState,
  releaseDrag,
  snapToYaw,
  stepRotation,
  tiltByStep,
} from "../../items/3d/rotationPhysics";
import { useSvgTexture } from "../../items/3d/useSvgTexture";
import {
  COIN_TEXTURE_SIZE,
  getCoinEdgeSvg,
  getCoinObverseSvg,
  getCoinReverseSvg,
} from "../coinArt";

/*
 * 3D minca z fontány (kapitola II). Používa spoločné diely 3D predmetov
 * kapitoly I (javisko, fyzika otáčania, textúry z SVG) bez ich zmeny.
 * Na začiatku je k hráčovi otočené líce s fontánou; číslicu na rube hráč
 * nájde sám, keď mincu otočí. Textúry majú dvojnásobné rozlíšenie kresby,
 * aby bola číslica ostrá aj pri priblížení. Kreslí sa iba počas pohybu
 * (javisko „na požiadanie“).
 */

const COIN_RADIUS = 1;
const COIN_THICKNESS = 0.12;
/** Líce k hráčovi (rub je pri 180°). */
const OBVERSE_YAW = 0;
/** Najdlhší krok jednej snímky – po prepnutí karty minca neskočí. */
const MAX_FRAME_SECONDS = 0.05;

const OBVERSE_SVG = getCoinObverseSvg(COIN_TEXTURE_SIZE);
const EDGE_SVG = getCoinEdgeSvg();
const EDGE_REPEAT: [number, number] = [90, 1];

/** Stav otáčania mimo Reactu: ťahanie a šípky ho menia, plátno ho číta. */
class CoinRotation {
  state: RotationState = { ...createRotationState(), yaw: OBVERSE_YAW };
  private drag: { pointerId: number; x: number; y: number; time: number } | null = null;
  private invalidate: (() => void) | null = null;

  setInvalidate(invalidate: (() => void) | null) {
    this.invalidate = invalidate;
  }

  update(change: (state: RotationState) => RotationState) {
    this.state = change(this.state);
    this.invalidate?.();
  }

  advance(change: (state: RotationState) => RotationState) {
    this.state = change(this.state);
  }

  startDrag(pointerId: number, x: number, y: number) {
    this.drag = { pointerId, x, y, time: performance.now() };
    this.update((state) => applyDrag(state, 0, 0, 0));
  }

  moveDrag(pointerId: number, x: number, y: number) {
    if (!this.drag || this.drag.pointerId !== pointerId) {
      return;
    }

    const now = performance.now();
    const dx = x - this.drag.x;
    const dy = y - this.drag.y;
    const dtSec = (now - this.drag.time) / 1000;

    this.drag = { pointerId, x, y, time: now };
    this.update((state) => applyDrag(state, dx, dy, dtSec));
  }

  endDrag(pointerId: number) {
    if (this.drag?.pointerId !== pointerId) {
      return;
    }

    this.drag = null;
    this.update((state) => releaseDrag(state, false));
  }
}

function CoinRotator({ rotation, surfaceRef, children }: { rotation: CoinRotation; surfaceRef: RefObject<HTMLDivElement | null>; children: ReactNode }) {
  const groupRef = useRef<Group>(null);
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    rotation.setInvalidate(invalidate);
    invalidate();

    return () => rotation.setInvalidate(null);
  }, [rotation, invalidate]);

  useFrame((_, delta) => {
    rotation.advance((state) => stepRotation(state, Math.min(delta, MAX_FRAME_SECONDS), false));

    const { yaw, tilt } = rotation.state;
    groupRef.current?.rotation.set(tilt, yaw, 0);

    // Pre testy: natočenie mince v stupňoch (0 = líce, 180 = rub k hráčovi).
    const yawDeg = String(Math.round((yaw * 180) / Math.PI));

    if (surfaceRef.current && surfaceRef.current.dataset.coinYaw !== yawDeg) {
      surfaceRef.current.dataset.coinYaw = yawDeg;
    }

    if (!isRotationAtRest(rotation.state)) {
      invalidate();
    }
  });

  return <group ref={groupRef}>{children}</group>;
}

function CoinModel({ digit }: { digit: string }) {
  const reverseSvg = useMemo(() => getCoinReverseSvg(digit, COIN_TEXTURE_SIZE), [digit]);
  const obverse = useSvgTexture(OBVERSE_SVG, COIN_TEXTURE_SIZE, COIN_TEXTURE_SIZE);
  const reverse = useSvgTexture(reverseSvg, COIN_TEXTURE_SIZE, COIN_TEXTURE_SIZE);
  const edge = useSvgTexture(EDGE_SVG, 16, 64, EDGE_REPEAT);

  // Materiál sa po príchode textúry vytvorí nanovo (key), ako pri žetóne.
  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[COIN_RADIUS, COIN_RADIUS, COIN_THICKNESS, 96, 1, true]} />
        <meshStandardMaterial
          key={edge ? "edge" : "plain"}
          color={edge ? "#ffffff" : "#b8862c"}
          map={edge}
          metalness={0.4}
          roughness={0.45}
        />
      </mesh>

      {/* Líce */}
      <mesh position={[0, 0, COIN_THICKNESS / 2]}>
        <circleGeometry args={[COIN_RADIUS, 96]} />
        <meshStandardMaterial
          key={obverse ? "front" : "plain"}
          color={obverse ? "#ffffff" : "#cf9d36"}
          map={obverse}
          metalness={0.3}
          roughness={0.5}
        />
      </mesh>

      {/* Rub s vyrytou číslicou */}
      <mesh position={[0, 0, -COIN_THICKNESS / 2]} rotation={[0, Math.PI, 0]}>
        <circleGeometry args={[COIN_RADIUS, 96]} />
        <meshStandardMaterial
          key={reverse ? "back" : "plain"}
          color={reverse ? "#ffffff" : "#cf9d36"}
          map={reverse}
          metalness={0.3}
          roughness={0.5}
        />
      </mesh>
    </group>
  );
}

type Coin3DViewProps = {
  digit: string;
  /** Id textu s číslicou pre čítačku (aria-describedby). */
  describedBy: string;
  onFailure: () => void;
};

/** 3D minca v okne mince (načítava sa až pri prvom otvorení). */
export default function Coin3DView({ digit, describedBy, onFailure }: Coin3DViewProps) {
  const [rotation] = useState(() => new CoinRotation());
  const surfaceRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    surfaceRef.current?.focus({ preventScroll: true });
  }, []);

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    rotation.startDrag(event.pointerId, event.clientX, event.clientY);
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    rotation.moveDrag(event.pointerId, event.clientX, event.clientY);
  }

  function handlePointerEnd(event: PointerEvent<HTMLDivElement>) {
    rotation.endDrag(event.pointerId);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const turnBy = (deltaYaw: number) =>
      rotation.update((state) => snapToYaw(state, (state.targetYaw ?? state.yaw) + deltaYaw, false));

    switch (event.key) {
      case "ArrowLeft":
        turnBy(-KEYBOARD_YAW_STEP);
        break;
      case "ArrowRight":
        turnBy(KEYBOARD_YAW_STEP);
        break;
      case "ArrowUp":
        rotation.update((state) => tiltByStep(state, -KEYBOARD_TILT_STEP));
        break;
      case "ArrowDown":
        rotation.update((state) => tiltByStep(state, KEYBOARD_TILT_STEP));
        break;
      case "Home":
        // Späť na líce (ako po otvorení).
        rotation.update((state) => ({ ...snapToYaw(state, OBVERSE_YAW, false), tilt: 0, tiltHoldMs: 0 }));
        break;
      default:
        return;
    }

    event.preventDefault();
  }

  return (
    <div
      ref={surfaceRef}
      data-coin-3d
      role="group"
      tabIndex={0}
      aria-label="Minca – otáčaj ju ťahaním alebo šípkami doľava a doprava, nakláňaj šípkami hore a dole"
      aria-describedby={describedBy}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onKeyDown={handleKeyDown}
      className="relative h-full w-full cursor-grab touch-none select-none rounded-2xl outline-none focus-visible:ring-4 focus-visible:ring-amber-300/60 active:cursor-grabbing"
    >
      <InspectStage onFailure={onFailure}>
        <CoinRotator rotation={rotation} surfaceRef={surfaceRef}>
          <CoinModel digit={digit} />
        </CoinRotator>
      </InspectStage>
    </div>
  );
}
