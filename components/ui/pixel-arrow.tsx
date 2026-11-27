import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * A crisp right-pointing chevron arrow built on a 9×9 pixel grid with 1px gaps between cells,
 * matching the spaced pixel-matrix language of the footer wordmark.
 * Each cell is a 2×2 square on a 3-unit pitch (viewBox 26×26), so the gaps stay sharp at any size.
 */
const CELLS: Array<[number, number]> = [
  // Upper arm of chevron
  [4, 0],
  [5, 1],
  [6, 2],
  [7, 3],
  // Horizontal shaft + tip
  [0, 4],
  [1, 4],
  [2, 4],
  [3, 4],
  [4, 4],
  [5, 4],
  [6, 4],
  [7, 4],
  [8, 4],
  // Lower arm of chevron
  [7, 5],
  [6, 6],
  [5, 7],
  [4, 8],
];

const PITCH = 3;
const DOT = 2;
const VIEW = 9 * PITCH - (PITCH - DOT); // 26

export function PixelArrow({ className, ...props }: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox={`0 0 ${VIEW} ${VIEW}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={cn("h-5 w-5", className)}
      {...props}
    >
      {CELLS.map(([col, row]) => (
        <rect
          key={`${col}-${row}`}
          x={col * PITCH}
          y={row * PITCH}
          width={DOT}
          height={DOT}
          fill="currentColor"
        />
      ))}
    </svg>
  );
}
