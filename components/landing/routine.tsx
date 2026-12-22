"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Check, Timer } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import s from "./landing.module.css";
import m from "./motion.module.css";

/* ── Shared: one surface whose content switches in place ───────────────────────────── */

/**
 * One plate for several versions of a preview. The plate keeps its place and
 * eases to the new content's height; the old content fades out before the new
 * fades in, so two translucent versions never overlap. Chrome (border, fill,
 * shadow) goes on the plate via className, never on the layers.
 */
function SwapPlate<K extends string>({
  active,
  layers,
  className,
}: {
  active: K;
  layers: Array<{ id: K; node: React.ReactNode }>;
  className?: string;
}) {
  const plateRef = useRef<HTMLDivElement | null>(null);
  const refs = useRef<Partial<Record<K, HTMLDivElement | null>>>({});
  const [height, setHeight] = useState<number | undefined>(undefined);

  useLayoutEffect(() => {
    const el = refs.current[active];
    if (!el) return;
    const measure = () => setHeight(el.offsetHeight);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [active]);

  useEffect(() => {
    const plate = plateRef.current;
    if (!plate) return;
    const id = requestAnimationFrame(() => plate.setAttribute("data-ready", ""));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <div ref={plateRef} className={cn("swap-plate", className)} style={{ height }}>
      {layers.map((l) => (
        <div
          key={l.id}
          ref={(el) => {
            refs.current[l.id] = el;
          }}
          className="swap-plate-layer"
          data-active={l.id === active}
          aria-hidden={l.id !== active}
          inert={l.id !== active}
        >
          {l.node}
        </div>
      ))}
    </div>
  );
}

/* ── The three routines and their previews ─────────────────────────────────────────── */

type CadenceId = "daily" | "weekly" | "monthly";

const CADENCES: Array<{
  id: CadenceId;
  label: string;
  headline: string;
  description: string;
}> = [
  {
    id: "daily",
    label: "Daily queue",
    headline: "15–20 min a day",
    description:
      "Clear what's due: 90-second recall checks for problems you still know, and full re-solves for the ones that slipped.",
  },
  {
    id: "weekly",
    label: "Weekly review",
    headline: "10 min on Sunday",
    description:
      "Look back at what gave you trouble this week, then pick three problems to focus on next week.",
  },
  {
    id: "monthly",
    label: "Monthly mock",
    headline: "90 min, once a month",
    description:
      "Five blind problems with the topic tags hidden until you submit, like a real interview.",
  },
];

function DailyPreviewStage() {
  const [outcome, setOutcome] = useState<"cold" | "hint" | "saw">("cold");
  const schedule =
    outcome === "cold"
      ? { label: "Next review in 14 days", tone: "text-positive" }
      : outcome === "hint"
        ? { label: "Next review in 4 days", tone: "text-brand-ink" }
        : { label: "Re-queued tomorrow", tone: "text-danger" };

  return (
    <div className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
        <div className="text-[14px] font-medium text-ink-1">
          <span className="font-semibold">Today&apos;s queue</span>{" "}
          <span className="text-ink-2">
            updates every problem&apos;s next due date from your rating.
          </span>
        </div>
        <span
          key={outcome}
          className={cn("state-blur-in text-xs font-medium tabular-nums", schedule.tone)}
        >
          {schedule.label}
        </span>
      </div>

      <div className="divide-y divide-border-subtle">
        {[
          {
            number: 146,
            title: "LRU Cache",
            pattern: "Design",
            lane: "Full re-solve",
          },
          {
            number: 3,
            title: "Longest Substring Without Repeating Characters",
            pattern: "Sliding Window",
            lane: "Quick recall · 2m",
          },
          {
            number: 200,
            title: "Number of Islands",
            pattern: "Graph DFS",
            lane: "Due in 2d",
          },
        ].map((item, idx) => (
          <div
            key={item.number}
            className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-[13px]"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="w-10 shrink-0 tabular-nums text-ink-3">
                #{item.number}
              </span>
              <span
                className={cn(
                  "truncate font-medium",
                  idx < 2 ? "text-ink-1" : "text-ink-2",
                )}
              >
                {item.title}
              </span>
              <span className="hidden text-xs text-ink-3 sm:inline">
                {item.pattern}
              </span>
            </div>
            <span
              className={cn(
                "text-xs font-medium tabular-nums",
                idx === 0 ? "text-brand-ink" : "text-ink-3",
              )}
            >
              {item.lane}
            </span>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
        <span className="text-xs text-ink-3">Try rating #146:</span>
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "cold", label: "Solved cold", fill: "outcome-fill-good" },
              { id: "hint", label: "Used hint", fill: "outcome-fill-hint" },
              { id: "saw", label: "Saw solution", fill: "outcome-fill-failed" },
            ] as const
          ).map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setOutcome(btn.id)}
              className={cn(
                "pressable flex h-[30px] items-center rounded-full border px-3.5 text-xs font-medium",
                outcome === btn.id
                  ? btn.fill
                  : "border-border-strong bg-surface text-ink-2 hover:text-ink-1",
              )}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function WeeklyPreviewStage() {
  const [checked, setChecked] = useState<Record<number, boolean>>({
    0: true,
    1: true,
    2: false,
  });
  const plan = [
    { num: 56, title: "Merge Intervals", note: "Intervals" },
    { num: 207, title: "Course Schedule", note: "Graph" },
    { num: 139, title: "Word Break", note: "DP" },
  ];
  const doneCount = Object.values(checked).filter(Boolean).length;

  return (
    <div className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
        <div className="text-[14px] font-medium text-ink-1">
          <span className="font-semibold">Next week&apos;s plan</span>{" "}
          <span className="text-ink-2">
            picked from this week&apos;s missed problems.
          </span>
        </div>
        <span className="text-xs font-medium tabular-nums text-ink-2">
          {doneCount} of 3 done
        </span>
      </div>

      <div className="divide-y divide-border-subtle">
        {plan.map((item, idx) => {
          const isDone = !!checked[idx];
          return (
            <button
              key={item.num}
              type="button"
              onClick={() => setChecked((c) => ({ ...c, [idx]: !isDone }))}
              className="group flex w-full items-center justify-between gap-3 py-3.5 text-left text-[13px] transition-colors duration-press ease-out hover:bg-surface-hover/50 active:bg-surface-hover/80"
            >
              <span className="flex min-w-0 items-center gap-3">
                <span
                  className={cn(
                    "flex h-4 w-4 shrink-0 items-center justify-center rounded-xs border transition-[transform,background-color,border-color] duration-press ease-out group-active:scale-[0.9] motion-reduce:group-active:scale-100",
                    isDone
                      ? "border-brand bg-brand text-white"
                      : "border-border-strong bg-surface",
                  )}
                >
                  <Check
                    className={cn(
                      "h-2.5 w-2.5 transition-[transform,opacity] duration-press ease-out motion-reduce:transition-opacity",
                      isDone ? "scale-100 opacity-100" : "scale-90 opacity-0",
                    )}
                  />
                </span>
                <span
                  className={cn(
                    "truncate font-medium transition-colors duration-press ease-out",
                    isDone ? "text-ink-3 line-through" : "text-ink-1",
                  )}
                >
                  <span className="tabular-nums text-ink-3">#{item.num}</span>{" "}
                  {item.title}
                </span>
              </span>
              <span className="shrink-0 text-xs text-ink-3">{item.note}</span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between border-t border-border-subtle pt-4 text-xs text-ink-3">
        <span>Needs extra focus: DP · Graphs</span>
        <span className="tabular-nums text-warn">2 misses this week</span>
      </div>
    </div>
  );
}

function MonthlyPreviewStage() {
  const [submitted, setSubmitted] = useState(false);

  return (
    <div className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
        <div className="flex items-center gap-2 text-[14px] font-medium text-ink-1">
          <Timer className="h-3.5 w-3.5 text-brand-ink" />
          <span className="font-semibold">Five blind problems</span>
          <span className="hidden text-ink-2 sm:inline">
            — topic tags stay hidden.
          </span>
        </div>
        <span className="text-xs font-medium tabular-nums text-ink-2">
          68:14 remaining
        </span>
      </div>

      <div className="space-y-2 py-4">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs tabular-nums text-ink-3">
            Problem 2 of 5 · LC #146
          </span>
          <Badge
            key={String(submitted)}
            variant={submitted ? "medium" : "outline"}
            className="state-blur-in"
          >
            {submitted ? "Medium · Design" : "Tags hidden"}
          </Badge>
        </div>
        <div className="text-[16px] font-semibold tracking-tight text-ink-1">
          LRU Cache
        </div>
        <p className="text-[13px] leading-relaxed text-ink-2">
          Design a data structure supporting O(1) lookup and least-recently-used
          eviction without hints or tags.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
        <span key={String(submitted)} className="state-blur-in text-xs text-ink-3">
          {submitted
            ? "Topics revealed after you submit."
            : "2 problems to revisit + 3 fresh questions."}
        </span>
        <button
          type="button"
          onClick={() => setSubmitted((s) => !s)}
          className="pressable btn-secondary h-[30px] rounded-full px-3.5 text-xs font-medium"
        >
          {submitted ? "Hide tags again" : "Simulate submit"}
        </button>
      </div>
    </div>
  );
}

/** Three tabs that share their edges with the page's rails, over one live preview. */
export function Routine() {
  const [active, setActive] = useState<CadenceId>("daily");
  const move = (e: React.KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const i = (CADENCES.findIndex((c) => c.id === active) + step + CADENCES.length) % CADENCES.length;
    setActive(CADENCES[i].id);
    document.getElementById(`rt-${CADENCES[i].id}`)?.focus();
  };
  return (
    <div>
      <div role="tablist" aria-label="Review routine" className={s.tabs} onKeyDown={move}>
        {CADENCES.map((c) => (
          <button
            key={c.id}
            id={`rt-${c.id}`}
            type="button"
            role="tab"
            aria-selected={active === c.id}
            aria-controls="rt-panel"
            tabIndex={active === c.id ? 0 : -1}
            onClick={() => setActive(c.id)}
          >
            <b>{c.label}</b>
            <span>{c.headline}</span>
          </button>
        ))}
      </div>
      <div id="rt-panel" role="tabpanel" aria-labelledby={`rt-${active}`} className={s.stage}>
        <p className={`${s.caption} ${m.rise}`} data-in="">{CADENCES.find((c) => c.id === active)?.description}</p>
        <div className={m.rise} data-in="" style={{ "--rise": "36px", "--wait": "80ms" } as React.CSSProperties}>
          <SwapPlate
            active={active}
            className={`${s.window} ${s.ui}`}
            layers={[
              { id: "daily", node: <DailyPreviewStage /> },
              { id: "weekly", node: <WeeklyPreviewStage /> },
              { id: "monthly", node: <MonthlyPreviewStage /> },
            ]}
          />
        </div>
      </div>
    </div>
  );
}
