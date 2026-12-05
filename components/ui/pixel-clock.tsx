import React from "react";
import { cn } from "@/lib/utils";

/*
 * Pixel-art clock, 7×7 (14px at 2px a pixel), drawn like the streak flame so the two top-bar chips match.
 *   k  rim           h  hands          .  face (checker-dithered)
 */
const CLOCK = [
  "  kkk  ",
  " k...k ",
  "k..h..k",
  "k..hh.k",
  "k.....k",
  " k...k ",
  "  kkk  ",
];
const SIZE = 7;

/**
 * Clock in the flame's pixel style. Live: brand-coloured rim over a dithered brand face,
 * hands in the text colour. Idle: rim and hands only, in the text colour. Size it in whole
 * multiples of 7 (e.g. 14×14) so the pixels stay crisp.
 */
export function PixelClock({ live = false, className }: { live?: boolean; className?: string }) {
  const cells = (want: (ch: string, x: number, y: number) => boolean) =>
    CLOCK.flatMap((row, y) =>
      [...row].flatMap((ch, x) =>
        want(ch, x, y) ? [<rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="currentColor" />] : []
      )
    );
  return (
    <svg
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      shapeRendering="crispEdges"
      aria-hidden
      className={cn("h-3.5 w-3.5 shrink-0", className)}
    >
      {live ? (
        <>
          <g className="text-brand-ink">
            {cells((ch) => ch === "k")}
            <g opacity={0.3}>{cells((ch, x, y) => ch === "." && (x + y) % 2 === 0)}</g>
          </g>
          {cells((ch) => ch === "h")}
        </>
      ) : (
        cells((ch) => ch === "k" || ch === "h")
      )}
    </svg>
  );
}
