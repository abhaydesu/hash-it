"use client";

import React, { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { PixelClock } from "@/components/ui/pixel-clock";
import type { Contest } from "@/lib/contests";
import { formatCountdown } from "@/lib/dates";

const startFormat = new Intl.DateTimeFormat(undefined, { weekday: "short", hour: "numeric", minute: "2-digit" });

/** Top-bar chip for the next LeetCode contest: a countdown to the start, or the time left while one is live. */
export function ContestReminder({ contests, className }: { contests: Contest[]; className?: string }) {
  // Time-dependent text only renders after mount, so server and client HTML match.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  const current = now == null ? contests[0] : contests.find((c) => c.startTime + c.durationMs > now);
  if (!current) return null;

  const live = now != null && now >= current.startTime;
  const countdown = now == null ? null : live ? formatCountdown(current.startTime + current.durationMs - now) : formatCountdown(current.startTime - now);
  // Before mount, no locale/timezone-dependent text: the server's would differ from the browser's.
  const label =
    now == null
      ? `Next LeetCode contest: ${current.title}`
      : live
        ? `${current.title} is live, ends in ${countdown}`
        : `${current.title} starts ${startFormat.format(current.startTime)}, in ${countdown}`;

  return (
    <a
      href={current.url}
      target="_blank"
      rel="noopener noreferrer"
      title={label}
      aria-label={label}
      className={cn(
        "pressable btn-secondary flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-sm px-2.5 text-xs",
        live ? "text-foreground" : "text-ink-2",
        className,
      )}
    >
      <PixelClock live={live} className={live ? undefined : "text-ink-3"} />
      {countdown && (
        <span className="font-medium tabular-nums">
          {countdown}
          {live && <span className="font-normal text-ink-2"> left</span>}
        </span>
      )}
    </a>
  );
}
