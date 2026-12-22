"use client";

import { type PointerEvent, type ReactNode, useRef, useState } from "react";

type Point = [number, number];

type ZoomPanViewerProps = {
  /** Popis obrázka pre čítačku obrazovky. */
  label: string;
  /** Pomer strán obrázka (šírka / výška). */
  aspectRatio: number;
  zoomInLabel: string;
  zoomOutLabel: string;
  children: ReactNode;
};

const ZOOM_STEPS = [1, 1.5, 2, 3];
const MAX_ZOOM = 3;
const TAP_ZOOM = 2;
/** Posun prsta do 6 px sa ešte počíta ako ťuknutie. */
const TAP_SLOP = 6;

/**
 * Prezretie predmetu: priblíženie (tlačidlá, ťuknutie, štipnutie) a posúvanie
 * priblíženého obrázka. Bez otáčania. Rovnaké ovládanie ako pri fotografii
 * v kapitole I (FinalePhotoViewer), ten sa však nemení.
 */
export function ZoomPanViewer({
  label,
  aspectRatio,
  zoomInLabel,
  zoomOutLabel,
  children,
}: ZoomPanViewerProps) {
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState<Point>([0, 0]);
  const frameRef = useRef<HTMLDivElement>(null);
  const pointersRef = useRef(new Map<number, Point>());
  const gestureRef = useRef<{
    start: Point;
    moved: boolean;
    pinchDistance: number | null;
    pinchZoom: number;
  } | null>(null);

  function clampOffset([x, y]: Point, scale: number): Point {
    const frame = frameRef.current;

    if (!frame || scale <= 1) {
      return [0, 0];
    }

    const maxX = ((scale - 1) * frame.clientWidth) / 2;
    const maxY = ((scale - 1) * frame.clientHeight) / 2;

    return [
      Math.max(-maxX, Math.min(maxX, x)),
      Math.max(-maxY, Math.min(maxY, y)),
    ];
  }

  function applyZoom(nextZoom: number, focus?: Point) {
    const scale = Math.max(1, Math.min(MAX_ZOOM, nextZoom));
    // Bod pod prstom ostane na mieste.
    const [fx, fy] = focus ?? [0, 0];
    const ratio = scale / zoom;
    const next: Point = [
      fx - (fx - offset[0]) * ratio,
      fy - (fy - offset[1]) * ratio,
    ];

    setZoom(scale);
    setOffset(clampOffset(next, scale));
  }

  function stepZoom(direction: 1 | -1) {
    const current = ZOOM_STEPS.findIndex((step) => step >= zoom - 0.01);
    const index = Math.max(
      0,
      Math.min(ZOOM_STEPS.length - 1, (current === -1 ? 0 : current) + direction)
    );

    applyZoom(ZOOM_STEPS[index]);
  }

  function fromCenter(event: PointerEvent<HTMLDivElement>): Point {
    const rect = event.currentTarget.getBoundingClientRect();

    return [
      event.clientX - rect.left - rect.width / 2,
      event.clientY - rect.top - rect.height / 2,
    ];
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    pointersRef.current.set(event.pointerId, [event.clientX, event.clientY]);

    const points = [...pointersRef.current.values()];

    gestureRef.current = {
      start: [event.clientX, event.clientY],
      moved: points.length > 1,
      pinchDistance:
        points.length === 2
          ? Math.hypot(points[0][0] - points[1][0], points[0][1] - points[1][1])
          : null,
      pinchZoom: zoom,
    };
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const gesture = gestureRef.current;
    const previous = pointersRef.current.get(event.pointerId);

    if (!gesture || !previous) {
      return;
    }

    pointersRef.current.set(event.pointerId, [event.clientX, event.clientY]);
    const points = [...pointersRef.current.values()];

    if (points.length === 2 && gesture.pinchDistance) {
      const distance = Math.hypot(
        points[0][0] - points[1][0],
        points[0][1] - points[1][1]
      );
      const scale = Math.max(
        1,
        Math.min(MAX_ZOOM, (gesture.pinchZoom * distance) / gesture.pinchDistance)
      );

      setZoom(scale);
      setOffset((current) => clampOffset(current, scale));
      return;
    }

    if (
      Math.hypot(
        event.clientX - gesture.start[0],
        event.clientY - gesture.start[1]
      ) > TAP_SLOP
    ) {
      gesture.moved = true;
    }

    if (zoom > 1) {
      const dx = event.clientX - previous[0];
      const dy = event.clientY - previous[1];

      setOffset((current) => clampOffset([current[0] + dx, current[1] + dy], zoom));
    }
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    const gesture = gestureRef.current;
    pointersRef.current.delete(event.pointerId);

    if (pointersRef.current.size > 0) {
      return;
    }

    gestureRef.current = null;

    // Ťuknutie: priblížiť na mieste ťuknutia, ďalšie ťuknutie vráti späť.
    if (gesture && !gesture.moved) {
      if (zoom > 1) {
        setZoom(1);
        setOffset([0, 0]);
      } else {
        applyZoom(TAP_ZOOM, fromCenter(event));
      }
    }
  }

  const buttonClass =
    "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-slate-600 bg-slate-900 text-2xl font-black text-slate-100 transition hover:border-amber-300/40 disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none";

  return (
    <>
      <div
        className="mx-auto"
        data-zoom-viewer
        // Celá doska sa zmestí na výšku obrazovky (najviac 60 %).
        style={{ maxWidth: `calc(60dvh * ${aspectRatio})` }}
      >
        <div
          ref={frameRef}
          role="img"
          aria-label={label}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative w-full cursor-zoom-in touch-none overflow-hidden rounded-2xl"
          style={{ aspectRatio: String(aspectRatio) }}
        >
          <div
            data-zoom-layer
            className="h-full w-full"
            style={{
              transform: `translate(${offset[0]}px, ${offset[1]}px) scale(${zoom})`,
            }}
          >
            {children}
          </div>
        </div>
      </div>

      <div className="mt-6 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => stepZoom(-1)}
          disabled={zoom <= 1}
          aria-label={zoomOutLabel}
          className={buttonClass}
        >
          −
        </button>

        <button
          type="button"
          onClick={() => stepZoom(1)}
          disabled={zoom >= MAX_ZOOM}
          aria-label={zoomInLabel}
          className={buttonClass}
        >
          +
        </button>
      </div>
    </>
  );
}
