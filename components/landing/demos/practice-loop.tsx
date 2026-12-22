"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { Badge, Roll, Stage, type Act } from "@/components/stageshow/kit";
import "./look.css";
import "./practice-loop.css";

// The features grid's one moving cell: a cursor picks a pattern and its easy, medium and hard problems
// roll in. Loops through Monotonic Stack, Binary Search and back to Sliding Window.

function useStageTheme() {
  const { resolvedTheme } = useTheme();
  return resolvedTheme === "dark" ? "dark" : "light";
}

/** The tile owns the crop: an inner Stage takes the slot's own width, so it
 * never scales its type or slices a window short of the tile edge. */
function useSlotWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const measure = () => setWidth(Math.round(node.getBoundingClientRect().width));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(node);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

type Pattern = { id: string; family: string; name: string; count: number };

const PATTERNS: Record<string, Pattern> = {
  two: { id: "two", family: "Arrays", name: "Two Pointers", count: 24 },
  sliding: { id: "sliding", family: "Arrays", name: "Sliding Window", count: 18 },
  search: { id: "search", family: "Search", name: "Binary Search", count: 21 },
  graph: { id: "graph", family: "Graphs", name: "DFS & BFS", count: 26 },
  stack: { id: "stack", family: "Stack", name: "Monotonic Stack", count: 12 },
  trees: { id: "trees", family: "Trees", name: "Binary Trees", count: 29 },
  dp: { id: "dp", family: "Dynamic programming", name: "1-D DP", count: 30 },
  heap: { id: "heap", family: "Heap", name: "Top K", count: 14 },
};

type Picked = "sliding" | "stack" | "search";

// The wide grid shows two rows of four; the narrow one two rows of two, with
// both the starting pattern and the one picked in view
const ORDER = {
  wide: ["two", "sliding", "search", "graph", "stack", "trees", "dp", "heap"],
  compact: ["sliding", "search", "stack", "two"],
};

const PROBLEMS: Record<Picked, Array<{ diff: "Easy" | "Medium" | "Hard"; n: number; title: string }>> = {
  sliding: [
    { diff: "Easy", n: 643, title: "Maximum Average Subarray I" },
    { diff: "Medium", n: 567, title: "Permutation in String" },
    { diff: "Hard", n: 239, title: "Sliding Window Maximum" },
  ],
  stack: [
    { diff: "Easy", n: 496, title: "Next Greater Element I" },
    { diff: "Medium", n: 739, title: "Daily Temperatures" },
    { diff: "Hard", n: 84, title: "Largest Rectangle in Histogram" },
  ],
  search: [
    { diff: "Easy", n: 704, title: "Binary Search" },
    { diff: "Medium", n: 33, title: "Search in Rotated Sorted Array" },
    { diff: "Hard", n: 4, title: "Median of Two Sorted Arrays" },
  ],
};

const DIFF_TONE = { Easy: "success", Medium: "warning", Hard: "danger" } as const;

type PracticeS = { picked: Picked };

// A loop of picks: each change has its click, and the last pick returns to
// the opening pattern, so the seam is just one more choice
async function pick(a: Act<PracticeS>, id: Picked) {
  await a.move({ at: `pick-${id}`, x: 0.78, y: 0.7 });
  await a.wait(150);
  await a.click();
  await a.set({ picked: id });
  await a.wait(350);
  await a.move("practice-rest");
  await a.wait(1900);
}

async function practiceScript(a: Act<PracticeS>) {
  await a.wait(600);
  await pick(a, "stack");
  await pick(a, "search");
  await pick(a, "sliding");
}

/** Pinned to the bottom of its cell and run off the right edge; the cell owns the crop. */
export function PracticeLoop() {
  const theme = useStageTheme();
  const [slot, width] = useSlotWidth();
  const compact = width > 0 && width < 560;
  const layout = compact ? "compact" : "wide";
  const rest = { x: width - 60, y: compact ? 118 : 116 };
  return (
    <div ref={slot} className="pl" data-layout={layout} aria-hidden="true">
      {width > 0 && (
        <Stage<PracticeS>
          width={width}
          height={294}
          initial={{ picked: "sliding" }}
          poster={{ picked: "stack" }}
          script={practiceScript}
          fidelity="realistic"
          theme={theme}
          cursor={{ at: rest, style: "real" }}
          className="hi-look"
        >
          {(s) => (
            <>
              <div className="pl-panel">
                <div className="pl-patterns" data-layout={layout}>
                  {ORDER[layout].map((id) => {
                    const p = PATTERNS[id];
                    return (
                      <div
                        key={id}
                        className="pl-pattern"
                        data-on={s.picked === id || undefined}
                        data-target={`pick-${id}`}
                      >
                        <span className="pl-family">{p.family}</span>
                        <span className="pl-pattern-name">{p.name}</span>
                        <span className="pl-count">{p.count} problems</span>
                      </div>
                    );
                  })}
                </div>
                <div className="pl-picked">
                  <Roll variant="fade" className="pl-picked-name">
                    {PATTERNS[s.picked].name}
                  </Roll>
                </div>
                <div className="pl-problems">
                  {PROBLEMS[s.picked].map((p, i) => (
                    <div key={p.diff} className="pl-problem">
                      <Badge tone={DIFF_TONE[p.diff]} className="pl-diff">
                        {p.diff}
                      </Badge>
                      <span className="pl-problem-title">
                        <Roll variant="fade" delay={i * 70} className="pl-num">{`#${p.n}`}</Roll>
                        <Roll variant="fade" delay={i * 70}>{p.title}</Roll>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <span data-target="practice-rest" style={{ position: "absolute", left: rest.x, top: rest.y }} />
            </>
          )}
        </Stage>
      )}
    </div>
  );
}
