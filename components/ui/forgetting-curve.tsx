"use client";

import React, { useEffect, useRef, useState } from "react";
import { REVIEW_DAYS, retentionAt, retentionWithoutReview } from "@/lib/retention-curve";

const DRAW_SECONDS = 1.4;
const CURVE_DAYS = 60;
// Plot space in viewBox units.
const W = 800;
const H = 232;
const L = 36;
const R = 780;
const T = 18;
const B = 222;

const xAt = (day: number) => L + (day / CURVE_DAYS) * (R - L);
const yAt = (r: number) => T + (1 - r) * (B - T);

function sampledPath(fn: (day: number) => number): string {
  const parts: string[] = [];
  for (let i = 0; i <= CURVE_DAYS * 4; i++) {
    const day = i / 4;
    // Draw each review as a vertical reset: end the dip, then jump to the top.
    if (fn === retentionAt && i > 0 && (REVIEW_DAYS as readonly number[]).includes(day)) {
      parts.push(`L ${xAt(day).toFixed(1)},${yAt(retentionAt(day - 0.001)).toFixed(1)}`);
    }
    parts.push(`${i === 0 ? "M" : "L"} ${xAt(day).toFixed(1)},${yAt(fn(day)).toFixed(1)}`);
  }
  return parts.join(" ");
}

const SPACED_PATH = sampledPath(retentionAt);
const SINGLE_PATH = sampledPath(retentionWithoutReview);
const SPACED_AREA = `${SPACED_PATH} L ${R},${B} L ${L},${B} Z`;
const GRID = [1, 0.75, 0.5, 0.25, 0];

export function ForgettingCurveGraph() {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisible(true);
      return;
    }
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="rounded-[16px] border border-border bg-surface p-5 shadow-xs sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-ink-2">
        <div className="flex flex-wrap items-center gap-5">
          <span className="inline-flex items-center gap-2 font-medium text-ink-1">
            <span className="h-0.5 w-4 rounded-full bg-brand" aria-hidden="true" />
            With spaced reviews
          </span>
          <span className="inline-flex items-center gap-2 text-ink-3">
            <span className="w-4 border-t border-dashed border-ink-3" aria-hidden="true" />
            Solved once, never revisited
          </span>
        </div>
        <span className="text-ink-3">Recall over the first 60 days</span>
      </div>

      <div ref={ref} className="mt-6 flex items-stretch gap-3">
        <div className="relative hidden w-9 shrink-0 text-right text-[11px] tabular-nums text-ink-3 sm:block" aria-hidden="true">
          {GRID.map((g) => (
            <span key={g} className="absolute right-0 -translate-y-1/2" style={{ top: `${(yAt(g) / H) * 100}%` }}>
              {Math.round(g * 100)}%
            </span>
          ))}
        </div>

        <div className="min-w-0 flex-1">
          <div className="relative">
            <svg
              viewBox={`0 0 ${W} ${H}`}
              className="h-auto w-full overflow-visible"
              role="img"
              aria-label="Forgetting curve: without review, recall falls below 20% within a month; with reviews on days 3, 9, 24 and 46 it stays above 58%."
            >
              {GRID.map((g) => (
                <line
                  key={g}
                  x1={L}
                  x2={R}
                  y1={yAt(g)}
                  y2={yAt(g)}
                  stroke="var(--border)"
                  strokeWidth="1"
                  strokeDasharray={g === 1 || g === 0 ? undefined : "2 5"}
                />
              ))}

              <defs>
                <linearGradient id="spaced-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.14" />
                  <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d={SPACED_AREA}
                fill="url(#spaced-fill)"
                className={visible ? "transition-opacity duration-500 ease-out motion-reduce:transition-none" : "opacity-0"}
              />
              <path
                d={SINGLE_PATH}
                fill="none"
                stroke="var(--ink-3)"
                strokeWidth="1.5"
                strokeDasharray="4 5"
                opacity="0.7"
              />

              <path
                d={SPACED_PATH}
                fill="none"
                stroke="var(--accent)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength={1}
                className={visible ? "forgetting-curve-draw" : ""}
                style={{ strokeDasharray: 1, strokeDashoffset: 1, animationDuration: `${DRAW_SECONDS}s` }}
              />

              {REVIEW_DAYS.slice(1).map((day) => (
                <g
                  key={day}
                  className={visible ? "forgetting-dot-pop" : ""}
                  style={{
                    opacity: 0,
                    animationDelay: visible ? `${(day / CURVE_DAYS) * DRAW_SECONDS}s` : undefined,
                  }}
                >
                  <circle cx={xAt(day)} cy={yAt(1)} r="4" fill="var(--accent)" stroke="var(--surface)" strokeWidth="2" />
                </g>
              ))}
            </svg>
          </div>

          <div className="relative mt-2 h-4 text-[11px] tabular-nums text-ink-3">
            {[0, 15, 30, 45, 60].map((day) => (
              <span
                key={day}
                className="absolute -translate-x-1/2 whitespace-nowrap"
                style={{ left: `${(xAt(day) / W) * 100}%` }}
              >
                Day {day}
              </span>
            ))}
          </div>
        </div>
      </div>

      <dl className="mt-8 grid grid-cols-1 gap-6 border-t border-border pt-6 text-[13.5px] leading-relaxed sm:grid-cols-3">
        {[
          { term: "Day 0 · first solve", copy: "Without a schedule, the details of a solved problem start fading the same day." },
          { term: "Day 3 · first check-in", copy: "A 90-second recall locks the core idea back in before you have to re-learn it." },
          { term: "Day 24+ · long-term", copy: "Each review stretches the next gap from days to weeks, so the daily queue stays short." },
        ].map((pt) => (
          <div key={pt.term}>
            <dt className="font-medium text-ink-1">{pt.term}</dt>
            <dd className="mt-1.5 text-ink-2">{pt.copy}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
