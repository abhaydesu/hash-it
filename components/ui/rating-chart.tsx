"use client";

import React, { useState } from "react";
import type { RatingPoint } from "@/lib/linked-profiles";

const H = 72;
const dayFormat = new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** A contest rating over time. Pointing at it reads the nearest contest. */
export function RatingChart({ history, label }: { history: RatingPoint[]; label: string }) {
  const [at, setAt] = useState<number | null>(null);
  if (history.length < 2) return null;

  const t0 = history[0].t;
  const span = history[history.length - 1].t - t0 || 1;
  const ratings = history.map((p) => p.rating);
  const lo = Math.min(...ratings);
  const range = Math.max(...ratings) - lo || 1;
  const x = (p: RatingPoint) => ((p.t - t0) / span) * 100;
  const y = (p: RatingPoint) => H - 6 - ((p.rating - lo) / range) * (H - 12);
  const shown = at === null ? null : history[at];

  return (
    <div>
      <div
        className="relative touch-pan-y"
        style={{ height: H }}
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          const px = ((e.clientX - box.left) / box.width) * 100;
          let best = 0;
          history.forEach((p, i) => {
            if (Math.abs(x(p) - px) < Math.abs(x(history[best]) - px)) best = i;
          });
          setAt(best);
        }}
        onPointerLeave={() => setAt(null)}
      >
        <svg
          viewBox={`0 0 100 ${H}`}
          preserveAspectRatio="none"
          className="h-full w-full overflow-visible"
          role="img"
          aria-label={`${label} after each of ${history.length} contests, from ${ratings[0]} to ${ratings[ratings.length - 1]}`}
        >
          <polyline
            points={history.map((p) => `${x(p).toFixed(2)},${y(p).toFixed(1)}`).join(" ")}
            fill="none"
            stroke="var(--accent)"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {shown && (
          <div aria-hidden className="pointer-events-none absolute inset-y-0 w-px bg-border-strong" style={{ left: `${x(shown)}%` }}>
            <span
              className="absolute -left-1 h-2 w-2 rounded-full bg-brand ring-2 ring-canvas"
              style={{ top: y(shown) - 4 }}
            />
          </div>
        )}
      </div>
      <p className="mt-2 flex justify-between type-caption tabular-nums">
        {shown ? (
          <>
            <span>{dayFormat.format(shown.t * 1000)}</span>
            <span className="font-medium text-ink-1">{shown.rating.toLocaleString("en-US")}</span>
          </>
        ) : (
          <>
            <span>{dayFormat.format(t0 * 1000)}</span>
            <span>{dayFormat.format((t0 + span) * 1000)}</span>
          </>
        )}
      </p>
    </div>
  );
}
