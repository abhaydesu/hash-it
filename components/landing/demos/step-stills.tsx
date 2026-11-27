"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Check } from "lucide-react";
import { Badge, Field, Kbd, Segmented, Stage } from "@/components/stageshow/kit";
import "./look.css";
import "./step-stills.css";

// The three "how it works" cards: stills, one per moment, each the product
// pinned a gutter from the top and sides of its dithered scene and running
// off the bottom. Words only on what the step is about.

const W = 368;
const H = 300;

function useStageTheme() {
  const { resolvedTheme } = useTheme();
  return resolvedTheme === "dark" ? "dark" : "light";
}

/** Day 0: the log dialog, filled in, the outcome picked. */
function LogStill() {
  const theme = useStageTheme();
  return (
    <Stage width={W} height={H} theme={theme} fidelity="realistic" className="hi-look st">
      {() => (
        <div className="st-panel">
          <div className="st-panel-head">
            <span className="st-panel-title">Log a problem</span>
            <Kbd keys={["⌘", "K"]} />
          </div>
          <div className="st-panel-body">
            <div className="st-problem">
              <span className="st-num">#146</span>
              <span className="st-problem-title">LRU Cache</span>
              <Badge tone="warning" className="st-push">Medium</Badge>
            </div>
            <Field label="Key idea" value="Hash map + doubly linked list" />
            <div className="st-outcome">
              <span className="st-label">Outcome</span>
              <Segmented items={["Solved cold", "Used hint", "Saw solution"]} value={0} className="st-seg" />
            </div>
          </div>
        </div>
      )}
    </Stage>
  );
}

const LANES = [
  {
    lane: "Quick recall",
    hint: "say the approach · 90s each",
    rows: [
      { n: 3, title: "Longest Substring" },
      { n: 200, title: "Number of Islands" },
    ],
  },
  {
    lane: "Full re-solve",
    hint: "forgotten, so code it again",
    rows: [{ n: 146, title: "LRU Cache" }],
  },
];

/** Day 3: the day's queue, split into its two lanes. */
function RecallStill() {
  const theme = useStageTheme();
  return (
    <Stage width={W} height={H} theme={theme} fidelity="realistic" className="hi-look st">
      {() => (
        <div className="st-panel">
          <div className="st-panel-head">
            <span className="st-panel-title">Today</span>
            <span className="st-faint">3 due · ~14 min</span>
          </div>
          <div className="st-lanes">
            {LANES.map((l, i) => (
              <div key={l.lane} className="st-lane">
                <div className="st-lane-head">
                  <span className="st-lane-name" data-tone={i === 0 ? "accent" : undefined}>
                    {l.lane}
                  </span>
                  <span className="st-faint">{l.hint}</span>
                </div>
                {l.rows.map((r) => (
                  <div key={r.n} className="st-row">
                    <span className="st-num">#{r.n}</span>
                    <span className="st-row-title">{r.title}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </Stage>
  );
}

const HISTORY = [
  { day: "Day 0", outcome: "Solved cold", gap: 3 },
  { day: "Day 3", outcome: "Recalled", gap: 7 },
  { day: "Day 10", outcome: "Recalled", gap: 16 },
  { day: "Day 26", outcome: "Recalled", gap: 35 },
];
const MAX_GAP = 35;

/** Day 9 onward: one problem's history, each gap longer than the last. */
function GapsStill() {
  const theme = useStageTheme();
  return (
    <Stage width={W} height={H} theme={theme} fidelity="realistic" className="hi-look st">
      {() => (
        <div className="st-panel">
          <div className="st-panel-head">
            <span className="st-panel-title">
              <span className="st-num">#146</span>LRU Cache
            </span>
            <span className="st-faint">Review history</span>
          </div>
          <div className="st-history">
            {HISTORY.map((h, i) => {
              const last = i === HISTORY.length - 1;
              return (
                <div key={h.day} className="st-hist-row" data-last={last || undefined}>
                  <span className="st-day">{h.day}</span>
                  <span className="st-outcome-word">
                    <Check size={12} strokeWidth={2.5} />
                    {h.outcome}
                  </span>
                  <span className="st-gap">
                    <span className="st-gap-bar" style={{ width: `${(h.gap / MAX_GAP) * 100}%` }} />
                  </span>
                  <span className="st-gap-days">+{h.gap}d</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </Stage>
  );
}

const STILLS = { log: LogStill, recall: RecallStill, gaps: GapsStill } as const;

/** One step's still, rendered after mount (it measures its box and reads the theme). */
export function StepStill({ step }: { step: keyof typeof STILLS }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const Still = STILLS[step];
  return mounted ? <Still /> : null;
}
