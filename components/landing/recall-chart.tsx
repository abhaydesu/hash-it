"use client";

import React, { useEffect, useRef, useState, type CSSProperties } from "react";
import s from "./landing.module.css";

/** The sample schedule: reviews on day 3, 10, 26 and 61, and how far recall falls before each one (illustrative). */
const DAYS = [0, 3, 10, 26, 61];
const GAPS = [3, 7, 16, 35];
const LOWS = [0.62, 0.7, 0.77, 0.83];
const TOTAL_DAYS = 61;
/** The drop is drawn larger than life so the slowing is easy to see. */
const EXAGGERATE = 1.6;
/** The marketing header the pinned chart sits under. */
const HEADER = 64;

function recallAt(day: number): number {
  let i = GAPS.length - 1;
  while (i > 0 && day <= DAYS[i]) i--;
  return Math.pow(LOWS[i], (day - DAYS[i]) / GAPS[i]);
}

/** One tooth of the chart: full recall at the left, falling until the next review. */
function toothPath(i: number, w: number, h: number): string {
  const x = (d: number) => ((d / TOTAL_DAYS) * w).toFixed(1);
  const curve = Array.from({ length: 25 }, (_, k) => {
    const t = k / 24;
    return `${x(DAYS[i] + GAPS[i] * t)} ${((1 - Math.pow(LOWS[i], t)) * h * EXAGGERATE).toFixed(1)}`;
  });
  return `M${x(DAYS[i])} ${h}L${curve.join("L")}L${x(DAYS[i + 1])} ${h}Z`;
}

const W = 1100;
const H = 344;
const TEETH = GAPS.map((_, i) => toothPath(i, W, H));

function Teeth({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <g className={className} style={style}>
      {TEETH.map((d, i) => <path key={d} d={d} fill="#fff" fillOpacity={0.16 + i * 0.2} style={{ "--i": i } as CSSProperties} />)}
    </g>
  );
}

const clamp = (n: number) => Math.max(0, Math.min(1, n));

/** How far through the 61 days the page has scrolled, 0 to 1. */
function scrolled(chart: HTMLElement): number {
  const pin = chart.closest<HTMLElement>("[data-pin]");
  if (pin) {
    const r = pin.getBoundingClientRect();
    const travel = r.height - (innerHeight - HEADER);
    // Pinned: a little of it has already gone by when the section locks, and it's done just before it lets go.
    if (travel > 200) return clamp((HEADER - r.top + travel * 0.12) / (travel * 1.02));
  }
  // Not pinned (phones, short windows): it plays while the chart crosses the middle of the screen.
  const r = chart.getBoundingClientRect();
  return clamp((innerHeight * 0.82 - r.top) / (innerHeight * 0.55));
}

/**
 * Four reviews of one problem. With `scrub`, scrolling is time: the days go by, recall falls, and each review
 * puts it back. Otherwise the teeth rise in turn when the chart arrives. Pointing at it reads a day either way.
 */
export function RecallChart({ scrub = false }: { scrub?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"idle" | "waiting" | "shown">("idle");
  /** Where the scroll has got to. Null draws the whole chart: no JS, reduced motion, or no scrub. */
  const [played, setPlayed] = useState<number | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    if (scrub) {
      let at = scrolled(el);
      let frame = 0;
      let then = 0;
      setPlayed(at);
      // Ease towards the scroll position, so a mouse wheel's steps come out as one movement.
      const step = (now: number) => {
        const to = scrolled(el);
        at += (to - at) * (1 - Math.exp(-Math.min(50, now - then) / 80));
        then = now;
        if (Math.abs(to - at) < 0.0005) at = to;
        setPlayed(at);
        frame = at === to ? 0 : requestAnimationFrame(step);
      };
      const start = () => {
        if (frame) return;
        then = performance.now();
        frame = requestAnimationFrame(step);
      };
      addEventListener("scroll", start, { passive: true });
      addEventListener("resize", start);
      return () => {
        cancelAnimationFrame(frame);
        removeEventListener("scroll", start);
        removeEventListener("resize", start);
      };
    }

    if (el.getBoundingClientRect().top < innerHeight) return;
    setState("waiting");
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      setState("shown");
      io.disconnect();
    }, { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, [scrub]);

  const day = hovered ?? (played ? played * TOTAL_DAYS : null);
  const recall = day === null ? null : recallAt(day);
  const x = day === null ? 0 : (day / TOTAL_DAYS) * 100;

  return (
    <div className={s.recall}>
      <div
        ref={root}
        className={s.chart}
        data-state={state}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setHovered(Math.round(clamp((e.clientX - r.left) / r.width) * TOTAL_DAYS));
        }}
        onPointerLeave={() => setHovered(null)}
      >
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label="Recall over 61 days. It falls after each review, more slowly every time.">
          {/* What's still to come, faintly, so the chart never starts empty. */}
          {played !== null && <Teeth className={s.ahead} />}
          <Teeth style={played === null ? undefined : { clipPath: `inset(0 ${((1 - played) * 100).toFixed(2)}% 0 0)` }} />
        </svg>
        {recall !== null && day !== null && (
          <div className={s.reading} style={{ left: `${x}%`, top: `${(1 - recall) * EXAGGERATE * 100}%` }} data-flip={x > 78 || undefined} aria-hidden="true">
            <p><b>Day {Math.round(day)}</b>{Math.round(recall * 100)}% recall</p>
          </div>
        )}
      </div>
      <div className={s.axis} aria-hidden="true">
        {DAYS.slice(1).map((d) => (
          <span key={d} style={{ left: `${(d / TOTAL_DAYS) * 100}%` }} data-end={d === TOTAL_DAYS || undefined} data-ahead={(played !== null && played * TOTAL_DAYS < d - 0.05) || undefined}>day {d}</span>
        ))}
      </div>
    </div>
  );
}
