"use client";

import React, { useRef, useState } from "react";
import s from "./landing.module.css";

/** The sample schedule: reviews on day 3, 10, 26 and 61, and how far recall falls before each one (illustrative). */
const DAYS = [0, 3, 10, 26, 61];
const GAPS = [3, 7, 16, 35];
const LOWS = [0.62, 0.7, 0.77, 0.83];
const TOTAL_DAYS = 61;
/** The drop is drawn larger than life so the slowing is easy to see. */
const EXAGGERATE = 1.6;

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

/** Four reviews of one problem, drawn whole. Pointing at it reads a day. */
export function RecallChart() {
  const [day, setDay] = useState<number | null>(null);
  const pointer = useRef({ x: -1, y: -1 });
  const recall = day === null ? null : recallAt(day);
  const x = day === null ? 0 : (day / TOTAL_DAYS) * 100;

  return (
    <div>
      <div
        className={s.chart}
        onPointerMove={(e) => {
          // Browsers send a move when the page scrolls under a still pointer. Only a real one counts.
          const { x: px, y: py } = pointer.current;
          pointer.current = { x: e.clientX, y: e.clientY };
          if (e.clientX === px && e.clientY === py) return;
          const r = e.currentTarget.getBoundingClientRect();
          setDay(Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * TOTAL_DAYS));
        }}
        onPointerLeave={() => setDay(null)}
      >
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label="Recall over 61 days. It falls after each review, more slowly every time.">
          {TEETH.map((d, i) => <path key={d} d={d} fill="#fff" fillOpacity={0.16 + i * 0.2} />)}
        </svg>
        {recall !== null && day !== null && (
          <div className={s.reading} style={{ left: `${x}%`, top: `${(1 - recall) * EXAGGERATE * 100}%` }} data-flip={x > 50 || undefined} aria-hidden="true">
            <p><b>Day {day}</b>{Math.round(recall * 100)}% recall</p>
          </div>
        )}
      </div>
      <div className={s.axis} aria-hidden="true">
        {DAYS.slice(1).map((d) => (
          <span key={d} style={{ left: `${(d / TOTAL_DAYS) * 100}%` }} data-end={d === TOTAL_DAYS || undefined}>day {d}</span>
        ))}
      </div>
    </div>
  );
}
