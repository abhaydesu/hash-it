"use client";

import React, { useEffect, useRef } from "react";
import s from "../marketing.module.css";

const WORD = "Hash-It";
/** Where each letter ends across the word (0 to 1), so the resting fill can step from letter to letter. */
const ENDS = [0.204, 0.37, 0.517, 0.687, 0.847, 0.897, 1];
const COLS = 180;
/** How far to either side of the cursor the surface is pulled up. */
const REACH = 0.06;

/** At rest each letter holds a little more than the last, and slopes like a tooth of the recall chart. */
const REST = Array.from({ length: COLS + 1 }, (_, c) => {
  const u = c / COLS;
  const i = ENDS.findIndex((e) => u <= e);
  const from = i ? ENDS[i - 1] : 0;
  return (0.1 + i * 0.075) * (1 - 0.4 * ((u - from) / (ENDS[i] - from)));
});

/** Caps run from 9.5% to 79.5% of the line box; a level of 1 reaches the top of them. */
const surface = (levels: ArrayLike<number>) =>
  `polygon(${Array.from(levels, (l, c) => `${((c / COLS) * 100).toFixed(2)}% ${((1 - l) * 72 + 7.5).toFixed(2)}%`).join(",")},100% 100%,0 100%)`;

/**
 * The footer wordmark, remembered under the cursor. Its blue surface rises to meet the pointer and follows it;
 * where the pointer has been, it falls away on a forgetting curve. Going back over the same letters makes them
 * fade more slowly. It fills once by itself when it arrives.
 */
export function Wordmark() {
  const root = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLSpanElement>(null);
  const fill = useRef<HTMLElement>(null);

  useEffect(() => {
    const area = root.current;
    const text = word.current;
    const blue = fill.current;
    if (!area || !text || !blue || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const level = Float32Array.from(REST);
    const aim = Float32Array.from(REST);
    const memory = new Float32Array(COLS + 1);
    let pointer: { u: number; h: number } | null = null;
    let last: number | null = null; // where the surface was last pulled, so quick moves leave no gaps
    let sweep = 0; // start time of the arrival sweep
    let frame = 0;
    let then = 0;

    const fade = (c: number) => 900 + memory[c] * 5000;

    const pull = (u: number, h: number, dt: number) => {
      const from = last ?? u;
      const a = Math.min(from, u);
      const b = Math.max(from, u);
      last = u;
      for (let c = 0; c <= COLS; c++) {
        const x = c / COLS;
        const d = Math.max(a - x, x - b, 0) / REACH;
        if (d > 3) continue;
        const near = Math.exp(-d * d);
        // Letters passed early in this step have already faded a little, which keeps the trail smooth.
        const age = a === b ? 0 : dt * (1 - Math.min(1, Math.max(0, (x - from) / (u - from))));
        aim[c] = Math.max(aim[c], REST[c] + (h - REST[c]) * near * Math.exp(-age / fade(c)));
        if (pointer) memory[c] = Math.min(1, memory[c] + (near * dt) / 2500);
      }
    };

    const draw = (now: number) => {
      const dt = Math.min(50, now - then);
      then = now;
      if (sweep) {
        const t = (now - sweep) / 1300;
        pull(-0.1 + t * 1.2, 1, dt);
        if (t >= 1) {
          sweep = 0;
          last = null;
        }
      }
      if (pointer) pull(pointer.u, pointer.h, dt);
      let moving = Boolean(pointer || sweep);
      for (let c = 0; c <= COLS; c++) {
        aim[c] = REST[c] + (aim[c] - REST[c]) * Math.exp(-dt / fade(c));
        level[c] += (aim[c] - level[c]) * (1 - Math.exp(-dt / 70));
        if (Math.abs(level[c] - REST[c]) > 0.002) moving = true;
      }
      blue.style.clipPath = surface(level);
      frame = moving ? requestAnimationFrame(draw) : 0;
    };
    const start = () => {
      if (frame) return;
      then = performance.now();
      frame = requestAnimationFrame(draw);
    };

    const onMove = (e: PointerEvent) => {
      const r = text.getBoundingClientRect();
      const y = (e.clientY - r.top) / r.height;
      // The surface comes up to the pointer, and never less than half way.
      pointer = { u: (e.clientX - r.left) / r.width, h: Math.min(1, Math.max(0.5, 1.08 - (y - 0.095) / 0.7)) };
      sweep = 0;
      start();
    };
    const onLeave = () => {
      pointer = null;
      last = null;
    };
    area.addEventListener("pointerdown", onMove);
    area.addEventListener("pointermove", onMove);
    area.addEventListener("pointerleave", onLeave);
    area.addEventListener("pointercancel", onLeave);

    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      if (pointer) return;
      sweep = performance.now();
      start();
    }, { threshold: 0.6 });
    io.observe(area);

    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      area.removeEventListener("pointerdown", onMove);
      area.removeEventListener("pointermove", onMove);
      area.removeEventListener("pointerleave", onLeave);
      area.removeEventListener("pointercancel", onLeave);
    };
  }, []);

  return (
    <div ref={root} className={s.wordmark} aria-hidden="true">
      <span ref={word}>
        {WORD}
        <b ref={fill} style={{ clipPath: surface(REST) }}>{WORD}</b>
      </span>
    </div>
  );
}
