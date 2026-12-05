import React from "react";
import { cn } from "@/lib/utils";

/*
 * Pixel-art flame, 7×7 (14px at 2px a pixel): a main tongue with a smaller one beside it,
 * widest low down, a rounded base and a bright core. Legend:
 *   .  empty     r  deep red (shadow side)     o  orange
 *   y  amber     w  pale core                  s  spark
 * Frames play as a sprite: the tips sway and a spark jumps off.
 */
const FRAMES = [
  [
    "..o....",
    "..oo...",
    ".ooo.o.",
    ".ooooo.",
    "rooyyoo",
    "royywyo",
    ".ryyyo.",
  ],
  [
    "...o...",
    "..oo...",
    "..oo.o.",
    ".ooooo.",
    "rooyyoo",
    "royywyo",
    ".ryyyo.",
  ],
  [
    "..o...s",
    "..oo...",
    ".ooo...",
    ".oooo..",
    "rooyyoo",
    "royywyo",
    ".ryyyo.",
  ],
];
const SEQUENCE = [0, 1, 0, 2];
const W = 7;
const H = 7;

// Fixed fire palette: the theme's orange scale inverts in dark mode, fire shouldn't.
const COLOR = {
  r: "hsl(12 85% 40%)",
  o: "hsl(22 95% 52%)",
  y: "hsl(38 100% 58%)",
  w: "hsl(50 100% 86%)",
  s: "hsl(30 100% 68%)",
} as const;

function pixelColor(ch: string): string | null {
  return ch in COLOR ? COLOR[ch as keyof typeof COLOR] : null;
}

function pixels(frame: string[], color: (ch: string, x: number, y: number) => string | null) {
  return frame.flatMap((row, y) =>
    [...row].flatMap((ch, x) => {
      const fill = color(ch, x, y);
      return fill ? [<rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={fill} />] : [];
    })
  );
}

/**
 * Streak flame. Lit: a pixel flame that flickers frame by frame (first frame only under
 * reduced motion). Unlit: the same silhouette in the text colour, its core fainter.
 * Size it in whole multiples of 7×7 (e.g. 14×14) so the pixels stay crisp.
 */
export function StreakFlame({ lit, className }: { lit: boolean; className?: string }) {
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      shapeRendering="crispEdges"
      aria-hidden
      className={cn("h-3.5 w-3.5 shrink-0", className)}
    >
      {lit ? (
        SEQUENCE.map((f, i) => (
          <g key={i} className="streak-flame-frame" style={{ animationDelay: `${-i * 300}ms` }}>
            {pixels(FRAMES[f], pixelColor)}
          </g>
        ))
      ) : (
        <>
          {pixels(FRAMES[0], (ch) => (ch === "r" || ch === "o" ? "currentColor" : null))}
          <g opacity={0.45}>{pixels(FRAMES[0], (ch) => (ch === "y" || ch === "w" ? "currentColor" : null))}</g>
        </>
      )}
    </svg>
  );
}
