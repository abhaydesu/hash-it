"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useTheme } from "next-themes";
import { AlertTriangle, Trophy } from "lucide-react";
import { Badge, Bar, Roll, Stage, Window, type Act } from "@/components/stageshow/kit";
import { DitherScene } from "@/components/dither-scene";
import "./look.css";
import "./feature-bento.css";

// The features bento (stageshow references/bento.md), hero and strip.
// The tile list, written before any tile was built:
//
//   Tile            Span   Kind                 The one thing                         Moves
//   Practice        2 × 1  Hero UI (dune scene) the cursor picks a pattern and its     loops: Monotonic Stack,
//                                               easy/medium/hard problems roll in      Binary Search, back to Sliding Window
//   FSRS            1 × 1  Statement (tide)     "Scheduled by FSRS." in large type     still
//   Stuck problems  1 × 1  Component            the Stats card: 3+ lapses, in red      still
//   Custom fields   1 × 1  Collection (lilac)   field chips bleeding off both sides    still
//   Contest         1 × 1  Close-up component   the navbar's contest chip + tooltip    still
//
// One window in the grid (the hero's). Neighbors differ in kind across and
// down. No string repeats between tiles, or from the hero and step cards above.
// Each picture is its own Stage, sized to its slot at 1:1 and cropped by the tile.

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

function Tile({
  area,
  lead,
  children,
  picture,
  ground,
}: {
  area: string;
  lead: ReactNode;
  children?: ReactNode;
  picture?: ReactNode;
  ground?: ReactNode;
}) {
  return (
    <section className={`fb-tile fb-tile--${area}`}>
      {ground}
      <p className="fb-copy">
        <b>{lead}</b> {children}
      </p>
      {picture}
    </section>
  );
}

/* ── Practice (hero) ─────────────────────────────────────────────────────────── */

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

function Practice() {
  const theme = useStageTheme();
  const [slot, width] = useSlotWidth();
  const compact = width > 0 && width < 600;
  const layout = compact ? "compact" : "wide";
  const rest = { x: width - 70, y: compact ? 174 : 144 };
  return (
    <Tile
      area="hero"
      lead="Practice by pattern."
      ground={<DitherScene scene="dune" className="fb-ground" />}
      picture={
        <div ref={slot} className="fb-picture fb-picture--hero">
          {width > 0 && (
            <Stage<PracticeS>
              width={width}
              height={compact ? 318 : 388}
              initial={{ picked: "sliding" }}
              poster={{ picked: "stack" }}
              script={practiceScript}
              fidelity="realistic"
              theme={theme}
              cursor={{ at: rest, style: "real" }}
              className="hi-look fb-stage"
            >
              {(s) => (
                <>
                  <Window url="hash-it.abhaydesu.me/practice" urlShape="pill" className="fb-window" data-layout={layout}>
                    <div className="fb-practice" style={{ width: width - 24 }}>
                      <div className="fb-patterns" data-layout={layout}>
                        {ORDER[layout].map((id) => {
                          const p = PATTERNS[id];
                          return (
                            <div
                              key={id}
                              className="fb-pattern"
                              data-on={s.picked === id || undefined}
                              data-target={`pick-${id}`}
                            >
                              <span className="fb-family">{p.family}</span>
                              <span className="fb-pattern-name">{p.name}</span>
                              <span className="fb-count">{p.count} problems</span>
                            </div>
                          );
                        })}
                      </div>
                      <div className="fb-picked">
                        <Roll variant="fade" className="fb-picked-name">
                          {PATTERNS[s.picked].name}
                        </Roll>
                      </div>
                      <div className="fb-problems">
                        {PROBLEMS[s.picked].map((p, i) => (
                          <div key={p.diff} className="fb-problem">
                            <Badge tone={DIFF_TONE[p.diff]} className="fb-diff">
                              {p.diff}
                            </Badge>
                            <span className="fb-problem-title">
                              <Roll variant="fade" delay={i * 70} className="fb-num">{`#${p.n}`}</Roll>
                              <Roll variant="fade" delay={i * 70}>{p.title}</Roll>
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </Window>
                  <span data-target="practice-rest" style={{ position: "absolute", left: rest.x, top: rest.y }} />
                </>
              )}
            </Stage>
          )}
        </div>
      }
    >
      Pick one and get an easy, a medium and a hard problem you haven&apos;t solved yet.
    </Tile>
  );
}

/* ── FSRS (statement) ────────────────────────────────────────────────────────── */

function Fsrs() {
  return (
    <section className="fb-tile fb-tile--fsrs">
      <DitherScene scene="tide" className="fb-ground" />
      <p className="fb-statement">Scheduled by FSRS.</p>
      <p className="fb-statement-sub">
        The open-source spaced-repetition algorithm Anki uses, fitted to how you answer.
      </p>
    </section>
  );
}

/* ── Stuck problems (component) ──────────────────────────────────────────────── */

const STUCK = [
  { lapses: 4, diff: "Hard" as const, n: 42, title: "Trapping Rain Water" },
  { lapses: 3, diff: "Hard" as const, n: 124, title: "Binary Tree Maximum Path Sum" },
];

function Stuck() {
  const theme = useStageTheme();
  const [slot, width] = useSlotWidth();
  return (
    <Tile
      area="stuck"
      lead="Catch what won't stick."
      picture={
        <div ref={slot} className="fb-picture fb-picture--full">
          {width > 0 && (
            <Stage width={width} height={240} theme={theme} fidelity="realistic" className="hi-look fb-stage">
              {() => (
                <div className="fb-stuck">
                  <div className="fb-stuck-head">
                    <span className="fb-stuck-title">
                      <AlertTriangle size={14} strokeWidth={2.25} />
                      Stuck problems
                    </span>
                    <span className="fb-stuck-count">3 problems</span>
                  </div>
                  {STUCK.slice(0, 2).map((p) => (
                    <div key={p.n} className="fb-stuck-row">
                      <div className="fb-stuck-badges">
                        <Badge tone="danger">{p.lapses} lapses</Badge>
                        <Badge tone={DIFF_TONE[p.diff]}>{p.diff}</Badge>
                      </div>
                      <span className="fb-stuck-name">
                        <span className="fb-num">#{p.n}</span>
                        {p.title}
                      </span>
                    </div>
                  ))}
                  {/* The row the crop takes is filler */}
                  <div className="fb-stuck-row" aria-hidden="true">
                    <div className="fb-stuck-badges">
                      <Bar w={58} h={20} r={10} tone={2} />
                      <Bar w={44} h={20} r={10} tone={2} />
                    </div>
                    <Bar w={120} h={8} tone={2} />
                  </div>
                </div>
              )}
            </Stage>
          )}
        </div>
      }
    >
      Anything you forget three times gets flagged on your stats page.
    </Tile>
  );
}

/* ── Custom fields (collection) ──────────────────────────────────────────────── */

const FIELD_ROWS: Array<Array<[string, string]>> = [
  [
    ["Company", "Google"],
    ["Source", "Striver A2Z"],
    ["Language", "C++"],
    ["List", "Blind 75"],
  ],
  [
    ["Asked in", "Amazon onsite"],
    ["Felt", "Harder than tagged"],
    ["Revisit", "Before Meta"],
  ],
  [
    ["Approach", "Bitmask DP"],
    ["Time", "O(n log n)"],
    ["Sheet", "NeetCode 150"],
    ["Round", "Phone screen"],
  ],
  [
    ["Pattern", "Union-Find"],
    ["Mistake", "Off-by-one"],
    ["Platform", "Codeforces"],
  ],
  [
    ["Tag", "Revisit weekly"],
    ["Hint used", "Edge cases"],
    ["Contest", "Rated, top 30%"],
    ["Notes", "Draw it first"],
  ],
];

function Fields() {
  return (
    <Tile
      area="fields"
      lead="Your own fields."
      ground={<DitherScene scene="lilac" className="fb-ground" />}
      picture={
        <div className="fb-fields" aria-hidden="true">
          {FIELD_ROWS.map((row, i) => (
            <div key={i} className="fb-field-row" data-row={i}>
              {row.map(([k, v]) => (
                <span key={k} className="fb-field">
                  <span className="fb-field-key">{k}</span>
                  <span className="fb-field-value">{v}</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      }
    >
      Company, source, language: whatever you track, on every problem.
    </Tile>
  );
}

/* ── Contest (close-up) ──────────────────────────────────────────────────────── */

function Contest() {
  const theme = useStageTheme();
  const [slot, width] = useSlotWidth();
  return (
    <Tile
      area="contest"
      lead="Contest day, flagged."
      picture={
        <div ref={slot} className="fb-picture fb-picture--full">
          {width > 0 && (
            <Stage width={width} height={240} theme={theme} fidelity="realistic" className="hi-look fb-stage">
              {() => (
                <div className="fb-navbar">
                  <div className="fb-nav-filler">
                    <Bar w={52} h={10} tone={2} />
                    <Bar w={68} h={10} tone={2} />
                  </div>
                  <span className="fb-chip">
                    <Trophy size={20} strokeWidth={2} />
                    2d 4h
                  </span>
                  <Bar w={44} h={44} r={11} tone={2} />
                  <Bar w={44} h={44} r={22} tone={3} />
                  <span className="fb-tip" role="tooltip">
                    Weekly Contest 428 · Sun 8:00&nbsp;AM
                  </span>
                </div>
              )}
            </Stage>
          )}
        </div>
      }
    >
      The next LeetCode contest counts down in the top bar.
    </Tile>
  );
}

/* ── The grid ────────────────────────────────────────────────────────────────── */

export function FeatureBento() {
  // Every picture measures its slot and reads the theme, so the grid renders after mount
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return (
    <div className="fb">
      <div data-reveal-stagger="scale" className="fb-grid">
        {mounted && (
          <>
            <Practice />
            <Fsrs />
            <Stuck />
            <Fields />
            <Contest />
          </>
        )}
      </div>
    </div>
  );
}
