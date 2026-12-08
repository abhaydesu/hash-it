"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Check, Sparkles, Timer } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { DitherScene, type SceneName } from "@/components/dither-scene";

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

/* ── 1. Review Cadence Switcher (Fixed Pill Bar + Plain-English Descriptions) ───────── */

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

// Each routine gets its own time of day in the same landscape.
const CADENCE_SCENE: Record<CadenceId, SceneName> = {
  daily: "dawn",
  weekly: "meadow",
  monthly: "night",
};

/** Split section: the three routines as a list on the left, a live preview on a landscape panel. */
export function ReviewCadences({ intro }: { intro?: React.ReactNode }) {
  const [active, setActive] = useState<CadenceId>("daily");

  return (
    <div data-reveal-stagger className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-14">
      <div className="flex flex-col justify-center lg:col-span-5">
        {intro}
        <div
          role="tablist"
          aria-label="Review cadences"
          aria-orientation="vertical"
          className="mt-10 space-y-1"
        >
          {CADENCES.map((c) => {
            const selected = active === c.id;
            return (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActive(c.id)}
                className={cn(
                  "block w-full rounded-md px-4 py-3.5 text-left transition-[transform,background-color,box-shadow,color] duration-press ease-out active:scale-[0.99] motion-reduce:active:scale-100",
                  selected
                    ? "bg-surface shadow-xs ring-1 ring-border"
                    : "hover:bg-surface-subtle",
                )}
              >
                <span
                  className={cn(
                    "text-[15px] font-medium",
                    selected ? "text-ink-1" : "text-ink-2",
                  )}
                >
                  {c.label}
                  <span className="ml-2 font-normal text-ink-3">
                    {c.headline}
                  </span>
                </span>
                <span
                  className="disclose"
                  data-open={selected}
                  aria-hidden={!selected}
                >
                  <span>
                    <span className="block pt-1.5 text-[14px] leading-[1.6] text-ink-2">
                      {c.description}
                    </span>
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="scene flex items-center justify-center p-5 sm:p-10 lg:col-span-7">
        {/* All three scenes and previews stay mounted, so each preview keeps its own state. The new scene
            fades in over the old one (never both half-transparent), and one plate eases between the
            previews' heights while its content changes inside it. */}
        {CADENCES.map((c) => (
          <DitherScene
            key={c.id}
            scene={CADENCE_SCENE[c.id]}
            className="scene-swap absolute inset-0 h-full w-full"
            data-active={active === c.id}
          />
        ))}
        <SwapPlate
          active={active}
          className="w-full max-w-[560px] rounded-[14px] border border-border bg-surface shadow-sheet"
          layers={[
            { id: "daily", node: <DailyPreviewStage /> },
            { id: "weekly", node: <WeeklyPreviewStage /> },
            { id: "monthly", node: <MonthlyPreviewStage /> },
          ]}
        />
      </div>
    </div>
  );
}

/* ── 2. Spreadsheet & Import Source Workbench ─────────────────────────────────────── */

type SourceTab = "screenshot" | "sheet" | "csv";

const SOURCE_TABS: Array<{ id: SourceTab; label: string }> = [
  { id: "screenshot", label: "LeetCode screenshot" },
  { id: "sheet", label: "Spreadsheet / Excel" },
  { id: "csv", label: "CSV text" },
];

const SOURCE_COPY: Record<
  SourceTab,
  {
    heading: string;
    body: string;
    points: Array<{ lead: string; rest: string }>;
  }
> = {
  screenshot: {
    heading: "Import solved problems from a LeetCode screenshot",
    body: "No browser extension or account login needed.",
    points: [
      {
        lead: "Capture once.",
        rest: "Take a screenshot of leetcode.com/progress and run our built-in prompt.",
      },
      {
        lead: "Confirm confidence.",
        rest: "Pick Cold, Used hint, or Saw solution before setting initial due dates.",
      },
    ],
  },
  sheet: {
    heading: "Upload Notion, Google Sheets, or Excel trackers",
    body: "Drop an .xlsx or .csv file with zero manual reformatting.",
    points: [
      {
        lead: "Auto-matched columns.",
        rest: "Maps problem number, title, topic, time, and any extra columns.",
      },
      {
        lead: "Keep your notes.",
        rest: "Extra spreadsheet columns are preserved right inside each problem.",
      },
    ],
  },
  csv: {
    heading: "Paste raw CSV or TSV rows directly",
    body: "Move personal spreadsheets or exports in a few seconds.",
    points: [
      {
        lead: "Duplicate guard.",
        rest: "Matches problem numbers cleanly so existing entries never double up.",
      },
      {
        lead: "Spreads reviews evenly.",
        rest: "Adds your solved problems straight into your review schedule without a backlog spike.",
      },
    ],
  },
};

const SHEET_SAMPLE: Array<[number, string, string, string]> = [
  [146, "LRU Cache", "Design", "42 min"],
  [
    3,
    "Longest Substring Without Repeating Characters",
    "Sliding Window",
    "28 min",
  ],
  [200, "Number of Islands", "Graph · DFS", "35 min"],
];

export function ImportSources({ intro }: { intro?: React.ReactNode }) {
  const [source, setSource] = useState<SourceTab>("screenshot");
  const trackRef = useRef<HTMLDivElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Partial<Record<SourceTab, HTMLButtonElement | null>>>({});
  const [measured, setMeasured] = useState(false);

  useLayoutEffect(() => {
    const track = trackRef.current;
    const overlay = overlayRef.current;
    const btn = tabRefs.current[source];
    if (!track || !overlay || !btn) return;

    const place = () => {
      if (overlay.offsetWidth === 0) return;
      // Use layout geometry (offsetLeft/offsetWidth), not getBoundingClientRect,
      // so an active :active scale(0.97) on the clicked tab never skews the clip inset.
      const left = Math.max(0, btn.offsetLeft - overlay.offsetLeft);
      const right = Math.max(0, overlay.offsetWidth - (left + btn.offsetWidth));
      overlay.style.setProperty("--clip-left", `${left}px`);
      overlay.style.setProperty("--clip-right", `${right}px`);
      track.setAttribute("data-measured", "");
      setMeasured(true);
    };

    place();
    const ro = new ResizeObserver(place);
    ro.observe(track);
    return () => ro.disconnect();
  }, [source]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const id = requestAnimationFrame(() => track.setAttribute("data-ready", ""));
    return () => cancelAnimationFrame(id);
  }, []);

  // Mirror of the Routine split: the preview sits on the left, the story on the right.
  return (
    <div data-reveal-stagger className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
      <div className="lg:order-last lg:col-span-5">
        {intro}
        <div
          ref={trackRef}
          className="mt-8 segmented-track"
          role="tablist"
          aria-label="Import source preview"
        >
          {SOURCE_TABS.map((t) => (
            <button
              key={t.id}
              ref={(el) => {
                tabRefs.current[t.id] = el;
              }}
              type="button"
              role="tab"
              aria-selected={source === t.id}
              onClick={() => setSource(t.id)}
              className={cn(
                "segmented-thumb px-3.5",
                !measured && source === t.id && "segmented-thumb-active",
              )}
            >
              {t.label}
            </button>
          ))}
          <div ref={overlayRef} className="segmented-clip-overlay" aria-hidden="true">
            {SOURCE_TABS.map((t) => (
              <span key={t.id} className="segmented-clip-item px-3.5">
                {t.label}
              </span>
            ))}
          </div>
        </div>
        <SwapPlate
          active={source}
          className="mt-6"
          layers={SOURCE_TABS.map((t) => {
            const c = SOURCE_COPY[t.id];
            return {
              id: t.id,
              node: (
                <div className="space-y-3 text-[14px] leading-relaxed">
                  <p className="text-ink-2">
                    <strong className="font-medium text-ink-1">
                      {c.heading}.
                    </strong>{" "}
                    {c.body}
                  </p>
                  {c.points.map((pt) => (
                    <p key={pt.lead} className="text-ink-2">
                      <strong className="font-medium text-ink-1">
                        {pt.lead}
                      </strong>{" "}
                      {pt.rest}
                    </p>
                  ))}
                </div>
              ),
            };
          })}
        />
      </div>

      <div className="scene flex flex-col justify-center p-4 sm:p-8 lg:col-span-7 lg:min-h-[410px]">
        <DitherScene
          scene="sky"
          className="absolute inset-0 -z-10 h-full w-full"
        />
        <SwapPlate
          active={source}
          className="rounded-[12px] border border-border bg-surface shadow-xs"
          layers={[
            {
              id: "screenshot",
              node: (
                <div>
                  <div className="flex items-center justify-between border-b border-border bg-surface-subtle/50 px-4 py-2.5 text-xs">
                    <span className="font-mono text-[11px] text-ink-2">
                      leetcode.com/progress
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-brand-ink">
                      <Sparkles className="h-3 w-3" /> 3 matched
                    </span>
                  </div>
                  <div className="divide-y divide-border">
                    {SHEET_SAMPLE.map(([number, title, pattern, time]) => (
                      <div
                        key={number}
                        className="flex items-center justify-between gap-3 px-4 py-3 text-[13px]"
                      >
                        <div className="min-w-0 truncate">
                          <span className="tabular-nums text-ink-3">
                            #{number}
                          </span>
                          <span
                            className="mx-1.5 text-ink-3"
                            aria-hidden="true"
                          >
                            ·
                          </span>
                          <span className="font-medium text-ink-1">
                            {title}
                          </span>
                        </div>
                        <span className="shrink-0 text-xs tabular-nums text-ink-3">
                          {pattern} · {time}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ),
            },
            {
              id: "sheet",
              node: (
                <div className="overflow-x-auto">
                  <div className="flex items-center justify-between border-b border-border bg-surface-subtle/50 px-3 py-1.5 text-[11px] text-ink-3">
                    <span>dsa_tracker_export.xlsx</span>
                    <span>Auto-mapped</span>
                  </div>
                  <table className="w-full border-collapse text-left text-[12.5px]">
                    <thead className="border-b border-border bg-surface-subtle/70 text-[11px] font-medium text-ink-3">
                      <tr>
                        <th className="w-8 border-r border-border-subtle px-2.5 py-1.5 text-center" />
                        <th className="border-r border-border-subtle px-3 py-1.5">
                          A · Number
                        </th>
                        <th className="border-r border-border-subtle px-3 py-1.5">
                          B · Problem
                        </th>
                        <th className="border-r border-border-subtle px-3 py-1.5">
                          C · Topic
                        </th>
                        <th className="px-3 py-1.5 text-right">D · Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {SHEET_SAMPLE.map(
                        ([number, title, pattern, time], idx) => (
                          <tr key={number}>
                            <td className="border-r border-border-subtle bg-surface-subtle/40 px-2.5 py-2.5 text-center text-[11px] tabular-nums text-ink-3">
                              {idx + 1}
                            </td>
                            <td className="border-r border-border-subtle px-3 py-2.5 tabular-nums text-ink-2">
                              #{number}
                            </td>
                            <td className="max-w-[180px] truncate border-r border-border-subtle px-3 py-2.5 font-medium text-ink-1">
                              {title}
                            </td>
                            <td className="border-r border-border-subtle px-3 py-2.5 text-ink-2">
                              {pattern}
                            </td>
                            <td className="px-3 py-2.5 text-right tabular-nums text-ink-2">
                              {time}
                            </td>
                          </tr>
                        ),
                      )}
                    </tbody>
                  </table>
                </div>
              ),
            },
            {
              id: "csv",
              node: (
                <div>
                  <div className="flex items-center justify-between border-b border-border bg-surface-subtle/50 px-4 py-2 text-xs text-ink-3">
                    <span>clipboard.csv</span>
                    <span className="tabular-nums">4 lines</span>
                  </div>
                  <pre className="overflow-x-auto p-4 font-mono text-xs leading-6 text-ink-2">
                    <span className="font-medium text-ink-1">
                      number,title,topic,minutes
                    </span>
                    {
                      "\n146,LRU Cache,Design,42\n3,Longest Substring,Sliding Window,28\n200,Number of Islands,Graph,35"
                    }
                  </pre>
                </div>
              ),
            },
          ]}
        />
      </div>
    </div>
  );
}
