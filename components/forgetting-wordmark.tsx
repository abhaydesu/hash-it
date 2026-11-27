"use client";

import React, { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * The footer wordmark, drawn in dither pixels that fade like memory.
 * Moving the pointer over it "reviews" that area: the pixels re-ink to full strength, and each
 * review raises that spot's stability so it fades more slowly next time (spaced repetition, in miniature).
 * Animates only while something is fading and the canvas is on screen; static under reduced motion.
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

/** Faintest the word ever gets, so it never disappears entirely. */
const FLOOR = 0.16;
/** Seconds for a fresh, never-reviewed pixel to fade most of the way. */
const BASE_STABILITY = 1.6;
const MAX_STABILITY = 40;
/** Each review multiplies stability by this. */
const GROWTH = 1.8;

type Grid = {
  cols: number;
  rows: number;
  pitch: number;
  dot: number;
  inside: Uint8Array;
  strength: Float32Array;
  stability: Float32Array;
  reviewedAt: Float32Array;
};

function buildGrid(text: string, w: number, h: number): Grid | null {
  const pitch = w < 640 ? 4 : 6;
  const dot = w < 640 ? 3 : 4;
  const cols = Math.ceil(w / pitch);
  const rows = Math.ceil(h / pitch);
  const off = document.createElement("canvas");
  off.width = cols;
  off.height = rows;
  const ctx = off.getContext("2d");
  if (!ctx) return null;
  const family = getComputedStyle(document.body).fontFamily;
  // Fit the word to the width in grid units, sitting low so the bottom edge crops it.
  ctx.font = `600 100px ${family}`;
  let size = (cols * 100) / ctx.measureText(text).width;
  ctx.font = `600 ${size}px ${family}`;
  ctx.letterSpacing = `${-0.05 * size}px`;
  size *= (cols * 0.97) / ctx.measureText(text).width;
  ctx.font = `600 ${size}px ${family}`;
  ctx.letterSpacing = `${-0.05 * size}px`;
  const width = ctx.measureText(text).width;
  ctx.fillText(text, (cols - width) / 2, rows + size * 0.09);
  const data = ctx.getImageData(0, 0, cols, rows).data;
  const n = cols * rows;
  const inside = new Uint8Array(n);
  for (let i = 0; i < n; i++) inside[i] = data[i * 4 + 3] > 110 ? 1 : 0;
  return {
    cols,
    rows,
    pitch,
    dot,
    inside,
    strength: new Float32Array(n).fill(1),
    stability: new Float32Array(n).fill(BASE_STABILITY),
    reviewedAt: new Float32Array(n),
  };
}

export function ForgettingWordmark({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let grid: Grid | null = null;
    let frame = 0;
    let running = false;
    let visible = false;
    let ink = "#6b7bb8";
    let seen = false;

    const now = () => performance.now() / 1000;

    const paint = () => {
      if (!grid) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const { width: w, height: h } = canvas.getBoundingClientRect();
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = ink;
      const t = now();
      const { cols, rows, pitch, dot, inside, strength, stability, reviewedAt } = grid;
      const inset = (pitch - dot) / 2;
      let fading = false;
      const path = new Path2D();
      for (let j = 0; j < rows; j++) {
        const bayer = BAYER_8[j % 8];
        // Slightly denser toward the top, so the crop at the bottom reads as fading away.
        const lift = 0.12 * (1 - j / rows);
        for (let i = 0; i < cols; i++) {
          const k = j * cols + i;
          if (!inside[k]) continue;
          let s = strength[k];
          if (!reduced) {
            s = FLOOR + (1 - FLOOR) * Math.exp(-(t - reviewedAt[k]) / stability[k]);
            strength[k] = s;
            if (s > FLOOR + 0.01) fading = true;
          }
          if (Math.min(1, s + lift) > bayer[i % 8]) path.rect(i * pitch + inset, j * pitch + inset, dot, dot);
        }
      }
      ctx.fill(path);
      return fading;
    };

    const loop = () => {
      const fading = paint();
      if (fading && visible) {
        frame = requestAnimationFrame(loop);
      } else {
        running = false;
      }
    };
    const start = () => {
      if (reduced || running || !visible) return;
      running = true;
      frame = requestAnimationFrame(loop);
    };

    const setup = () => {
      const { width: w, height: h } = canvas.getBoundingClientRect();
      if (w === 0 || h === 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.getContext("2d")?.setTransform(dpr, 0, 0, dpr, 0, 0);
      ink = getComputedStyle(canvas).getPropertyValue("--wordmark-ink").trim() || ink;
      grid = buildGrid(text, w, h);
      if (grid && reduced) grid.strength.fill(0.62);
      if (grid) grid.reviewedAt.fill(now());
      paint();
      start();
    };

    const review = (e: PointerEvent) => {
      if (!grid || reduced) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const { cols, rows, pitch, inside, stability, reviewedAt } = grid;
      const radius = Math.max(36, rect.width * 0.05);
      const r = Math.ceil(radius / pitch);
      const ci = Math.floor(x / pitch);
      const cj = Math.floor(y / pitch);
      const t = now();
      for (let j = Math.max(0, cj - r); j <= Math.min(rows - 1, cj + r); j++) {
        for (let i = Math.max(0, ci - r); i <= Math.min(cols - 1, ci + r); i++) {
          const k = j * cols + i;
          if (!inside[k]) continue;
          if (Math.hypot((i - ci) * pitch, (j - cj) * pitch) > radius) continue;
          // Only count it as a new review once the pixel has started to fade; holding still isn't studying.
          if (t - reviewedAt[k] > 0.35) stability[k] = Math.min(MAX_STABILITY, stability[k] * GROWTH);
          reviewedAt[k] = t;
        }
      }
      start();
    };

    setup();
    void document.fonts?.ready.then(setup);
    const resize = new ResizeObserver(setup);
    resize.observe(canvas);
    const theme = new MutationObserver(() => {
      ink = getComputedStyle(canvas).getPropertyValue("--wordmark-ink").trim() || ink;
      paint();
    });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme"] });
    const io = new IntersectionObserver(([entry]) => {
      const wasVisible = visible;
      visible = entry.isIntersecting;
      // First time it scrolls into view, it starts fresh and you watch it begin to fade.
      if (visible && !wasVisible && !seen && grid && !reduced) {
        seen = true;
        const t = now();
        for (let k = 0; k < grid.reviewedAt.length; k++) if (grid.strength[k] <= FLOOR + 0.01) grid.reviewedAt[k] = t - 0.2;
      }
      start();
    });
    io.observe(canvas);
    canvas.addEventListener("pointermove", review);
    canvas.addEventListener("pointerdown", review);

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      theme.disconnect();
      io.disconnect();
      canvas.removeEventListener("pointermove", review);
      canvas.removeEventListener("pointerdown", review);
    };
  }, [text]);

  return <canvas ref={ref} aria-hidden="true" className={cn("block touch-pan-y", className)} />;
}
