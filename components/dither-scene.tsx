"use client";

import React, { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * Hash-It's one visual world: a small landscape (sky gradient + layered hills) rendered with an
 * ordered dither, like a print. Every place the product UI sits uses a scene from this file, so the
 * hero, the feature cards, the routine panel, sign-in and the footer read as one place.
 * Drawn once per size/theme change; never animated.
 */

const BAYER_8 = [
  [0, 32, 8, 40, 2, 34, 10, 42],
  [48, 16, 56, 24, 50, 18, 58, 26],
  [12, 44, 4, 36, 14, 46, 6, 38],
  [60, 28, 52, 20, 62, 30, 54, 22],
  [3, 35, 11, 43, 1, 33, 9, 41],
  [51, 19, 59, 27, 49, 17, 57, 25],
  [15, 47, 7, 39, 13, 45, 5, 37],
  [63, 31, 55, 23, 61, 29, 53, 21],
].map((row) => row.map((v) => (v + 0.5) / 64));

type Hill = {
  /** Ridge colour and the colour it deepens to at the bottom edge. */
  top: string;
  bottom: string;
  /** Average ridge height, as a fraction of the field from the top. */
  base: number;
  amp: number;
  freq: number;
  seed: number;
};
type Palette = {
  sky: string[];
  hills: Hill[];
  stars?: string;
  /** Where stars may fall, as fractions of the field from the top. Without it they scatter across the
   * upper sky; set it on a scene that carries text up there, so no star lands in the type. */
  starBand?: [number, number];
};
export type SceneName = "dawn" | "lilac" | "sky" | "meadow" | "night" | "dune" | "tide";

const SCENES: Record<SceneName, { light: Palette; dark: Palette }> = {
  dawn: {
    light: {
      sky: ["#fbf5ee", "#f9e6d4", "#f3cfba", "#dccff0"],
      hills: [
        {
          top: "#bfbfee",
          bottom: "#a9abe6",
          base: 0.6,
          amp: 0.07,
          freq: 1.2,
          seed: 1.3,
        },
        {
          top: "#b3cfa6",
          bottom: "#93b78d",
          base: 0.8,
          amp: 0.05,
          freq: 0.8,
          seed: 4.1,
        },
      ],
    },
    dark: {
      sky: ["#10121c", "#161a2c", "#25233c", "#3a2c3e"],
      hills: [
        {
          top: "#272b4e",
          bottom: "#212544",
          base: 0.6,
          amp: 0.07,
          freq: 1.2,
          seed: 1.3,
        },
        {
          top: "#1c2b27",
          bottom: "#17231f",
          base: 0.8,
          amp: 0.05,
          freq: 0.8,
          seed: 4.1,
        },
      ],
      stars: "#8c93c9",
    },
  },
  lilac: {
    light: {
      sky: ["#faf6fc", "#efe6fa", "#e0d5f6"],
      hills: [
        {
          top: "#cbbff1",
          bottom: "#b9abea",
          base: 0.74,
          amp: 0.06,
          freq: 1.1,
          seed: 2.2,
        },
      ],
    },
    dark: {
      sky: ["#16141f", "#1d1a2c", "#272240"],
      hills: [
        {
          top: "#2f2850",
          bottom: "#282245",
          base: 0.74,
          amp: 0.06,
          freq: 1.1,
          seed: 2.2,
        },
      ],
    },
  },
  sky: {
    light: {
      sky: ["#f5f9fe", "#e3edfc", "#ccdcfa"],
      hills: [
        {
          top: "#adc4f2",
          bottom: "#9ab4ec",
          base: 0.76,
          amp: 0.06,
          freq: 0.9,
          seed: 5.7,
        },
      ],
    },
    dark: {
      sky: ["#11151f", "#151c2c", "#1b2540"],
      hills: [
        {
          top: "#22305a",
          bottom: "#1d2950",
          base: 0.76,
          amp: 0.06,
          freq: 0.9,
          seed: 5.7,
        },
      ],
    },
  },
  meadow: {
    light: {
      sky: ["#f7f9f1", "#e9f2e2", "#d6e9d4"],
      hills: [
        {
          top: "#add2ab",
          bottom: "#97c398",
          base: 0.76,
          amp: 0.06,
          freq: 1.0,
          seed: 3.4,
        },
      ],
    },
    dark: {
      sky: ["#12161a", "#151e1e", "#1a2824"],
      hills: [
        {
          top: "#1f3a31",
          bottom: "#1a322a",
          base: 0.76,
          amp: 0.06,
          freq: 1.0,
          seed: 3.4,
        },
      ],
    },
  },
  // Golden hour over sand: warmer and lower than dawn, with terracotta ridges. Dark: a brown dusk.
  dune: {
    light: {
      sky: ["#fdf8ea", "#fbedcf", "#f7d9b4", "#f1c2a8"],
      hills: [
        {
          top: "#e9b58f",
          bottom: "#dea07a",
          base: 0.62,
          amp: 0.05,
          freq: 0.9,
          seed: 6.2,
        },
        {
          top: "#cf8e6c",
          bottom: "#bf7b5b",
          base: 0.82,
          amp: 0.04,
          freq: 1.4,
          seed: 1.9,
        },
      ],
    },
    dark: {
      sky: ["#15110e", "#1d1612", "#2a1e17", "#3a261d"],
      hills: [
        {
          top: "#43291f",
          bottom: "#3a231b",
          base: 0.62,
          amp: 0.05,
          freq: 0.9,
          seed: 6.2,
        },
        {
          top: "#2f1c15",
          bottom: "#281711",
          base: 0.82,
          amp: 0.04,
          freq: 1.4,
          seed: 1.9,
        },
      ],
    },
  },
  // The sea: a pale morning in light mode, a petrol-teal night (not night's navy and violet) in dark.
  tide: {
    light: {
      sky: ["#f3faf8", "#e2f3ef", "#cbe9e3", "#b3ddd5"],
      hills: [
        {
          top: "#93cdc2",
          bottom: "#7fc0b4",
          base: 0.68,
          amp: 0.06,
          freq: 1.6,
          seed: 3.8,
        },
        {
          top: "#5ea99c",
          bottom: "#4f9a8d",
          base: 0.86,
          amp: 0.03,
          freq: 1.1,
          seed: 0.4,
        },
      ],
    },
    dark: {
      sky: ["#061215", "#0a1c20", "#0f2a2d", "#163a39"],
      hills: [
        {
          top: "#0d3131",
          bottom: "#0a2829",
          base: 0.68,
          amp: 0.06,
          freq: 1.6,
          seed: 3.8,
        },
        {
          top: "#081e1f",
          bottom: "#06181a",
          base: 0.86,
          amp: 0.03,
          freq: 1.1,
          seed: 0.4,
        },
      ],
      stars: "#7fb8ae",
      // Low in the sky, just above the ridge: the tile's type fills the top third
      starBand: [0.42, 0.64],
    },
  },
  // The page's one dark moment: a night version of the same landscape, not a flat black block.
  night: {
    light: {
      sky: ["#0e1124", "#161b38", "#252957", "#3b2f5c"],
      hills: [
        {
          top: "#22264b",
          bottom: "#1c2042",
          base: 0.66,
          amp: 0.07,
          freq: 1.3,
          seed: 0.7,
        },
        {
          top: "#161a33",
          bottom: "#12152b",
          base: 0.84,
          amp: 0.04,
          freq: 0.9,
          seed: 2.9,
        },
      ],
      stars: "#aab2ec",
    },
    dark: {
      sky: ["#0c0e1c", "#12162d", "#1e2246", "#2f264b"],
      hills: [
        {
          top: "#1c2042",
          bottom: "#181b3a",
          base: 0.66,
          amp: 0.07,
          freq: 1.3,
          seed: 0.7,
        },
        {
          top: "#12152b",
          bottom: "#0f1225",
          base: 0.84,
          amp: 0.04,
          freq: 0.9,
          seed: 2.9,
        },
      ],
      stars: "#8c93c9",
    },
  },
};

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const TAU = Math.PI * 2;

function ridge(h: Hill, u: number): number {
  const n =
    0.6 * Math.sin(u * h.freq * TAU + h.seed) +
    0.3 * Math.sin(u * h.freq * 2.3 * TAU + h.seed * 1.7) +
    0.1 * Math.sin(u * h.freq * 5.1 * TAU + h.seed * 0.3);
  return h.base + h.amp * n;
}

/** Deterministic per-cell hash in [0, 1), for stars. */
function hash(i: number, j: number): number {
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function DitherScene({
  scene,
  pixel = 4,
  className,
  ...rest
}: React.ComponentPropsWithoutRef<"canvas"> & {
  scene: SceneName;
  /** Pixel size in css px. */
  pixel?: number;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let frame = 0;

    const draw = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const { width: w, height: h } = canvas.getBoundingClientRect();
        if (w === 0 || h === 0) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const dark = document.documentElement.classList.contains("dark");
        const pal = SCENES[scene][dark ? "dark" : "light"];
        const p = w < 640 ? Math.max(2, Math.round(pixel * 0.75)) : pixel;
        const cols = Math.ceil(w / p);
        const rows = Math.ceil(h / p);
        const horizon = Math.min(...pal.hills.map((hl) => hl.base)) + 0.05;
        // Batch cells by colour: one path per colour keeps this to a handful of fills.
        const paths = new Map<string, Path2D>();
        const put = (color: string, x: number, y: number) => {
          let path = paths.get(color);
          if (!path) paths.set(color, (path = new Path2D()));
          path.rect(x, y, p, p);
        };

        for (let i = 0; i < cols; i++) {
          const u = (i + 0.5) / cols;
          const ridges = pal.hills.map((hl) => ridge(hl, u));
          for (let j = 0; j < rows; j++) {
            const v = (j + 0.5) / rows;
            // A little per-cell jitter breaks the regular rows of the ordered pattern into print-like grain.
            const threshold = Math.min(
              0.999,
              Math.max(
                0.001,
                BAYER_8[j % 8][i % 8] * 0.75 + hash(i + 17, j + 5) * 0.25,
              ),
            );
            let color: string | null = null;

            for (let k = pal.hills.length - 1; k >= 0; k--) {
              if (v >= ridges[k]) {
                const hl = pal.hills[k];
                const t = clamp((v - ridges[k]) / (1 - ridges[k] + 0.001));
                color = t > threshold ? hl.bottom : hl.top;
                break;
              }
            }

            if (!color) {
              const t = clamp(v / horizon) * (pal.sky.length - 1);
              const s = Math.min(pal.sky.length - 2, Math.floor(t));
              color = t - s > threshold ? pal.sky[s + 1] : pal.sky[s];
              const inBand = pal.starBand
                ? v >= pal.starBand[0] && v <= pal.starBand[1]
                : v < horizon * (0.45 - 0.25 * Math.abs(u - 0.5));
              if (pal.stars && inBand && hash(i, j) > 0.993)
                color = pal.stars;
            }
            put(color, i * p, j * p);
          }
        }
        for (const [color, path] of paths) {
          ctx.fillStyle = color;
          ctx.fill(path);
        }
      });
    };

    draw();
    const resize = new ResizeObserver(draw);
    resize.observe(canvas);
    const theme = new MutationObserver(draw);
    theme.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-theme"],
    });
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      theme.disconnect();
    };
  }, [scene, pixel]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      {...rest}
      className={cn("pointer-events-none block", className)}
    />
  );
}
