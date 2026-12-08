"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { AlertCircle, Check, Flame, HelpCircle, Search } from "lucide-react";
import {
  Badge,
  Button,
  Collapse,
  Count,
  Field,
  Kbd,
  Roll,
  Scroll,
  Stage,
  States,
  Swap,
  Toast,
  Window,
  type Act,
} from "@/components/stageshow/kit";
import { Logo } from "@/components/logo";
import "./look.css";
import "./today-hero.css";

// The landing hero: Today's queue in the real app, looping on its own.
// Two problems are due for a quick recall. The first is written from memory,
// checked against its day-0 note and rated Matched: back in 19 days. The page
// scrolls to the second, which only comes back Close: back in 6 days. Then the
// Today tab is clicked and the page reloads to a fresh queue (the loop's seam).
// On the wide layout the second recall is skipped: after the first, a new solve is logged: ⌘K opens the
// log dialog over Today, "76" finds Minimum Window Substring, it's marked
// Solved cold (its first review appears), the key idea is typed and ⌘↵ saves
// it; a toast confirms.

type Rating = "matched" | "close";

type Card = { focused: boolean; checked: boolean; rated: Rating | null };

type S = {
  a: Card;
  b: Card;
  /** What is typed in each card's field (top level, for act.type) */
  aTyped: string;
  bTyped: string;
  due: number;
  /** The page body fading out for a reload */
  swap: boolean;
  /** The ⌘K log dialog: closed, finding the problem, or filling in the solve */
  log: "closed" | "search" | "form";
  /** Which step the dialog shows; held through the close so it fades out as it was */
  pane: "search" | "form";
  query: string;
  solvedCold: boolean;
  idea: string;
  ideaFocused: boolean;
  logged: boolean;
};

const fresh: Card = { focused: false, checked: false, rated: null };

const closedLog = { log: "closed", pane: "search", query: "", solvedCold: false, idea: "", ideaFocused: false, logged: false } as const;

const initial: S = { a: fresh, b: fresh, aTyped: "", bTyped: "", due: 3, swap: false, ...closedLog };

type Problem = {
  key: "a" | "b";
  n: number;
  title: string;
  meta: string;
  answer: string;
  note: string;
  outcome: Rating;
};

const A: Problem = {
  key: "a",
  n: 3,
  title: "Longest Substring Without Repeating Characters",
  meta: "Sliding Window · Medium · last seen 9 days ago",
  answer: "Window + last index of each char",
  note: "L = max(L, seen[ch] + 1), then seen[ch] = R",
  outcome: "matched",
};

const B: Problem = {
  key: "b",
  n: 200,
  title: "Number of Islands",
  meta: "Graph · Medium · last seen 4 days ago",
  answer: "DFS each land cell, mark seen",
  note: "For each '1': count++, flood-fill it to '0' (DFS, 4 directions)",
  outcome: "close",
};

const POSTER: S = {
  a: { focused: false, checked: true, rated: "matched" },
  b: fresh,
  aTyped: A.answer,
  bTyped: "",
  due: 2,
  swap: false,
  ...closedLog,
};

const REST = { wide: { x: 880, y: 300 }, compact: { x: 240, y: 112 } };

const AFTER: Record<Rating, { badge: string; tone: "success" | "warning" }> = {
  matched: { badge: "Back in 19 days", tone: "success" },
  close: { badge: "Back in 6 days", tone: "warning" },
};

async function recall(a: Act<S>, p: Problem) {
  const k = p.key;
  const card = (patch: Partial<Card>) => (s: S) => ({ [k]: { ...s[k], ...patch } }) as Partial<S>;

  // Write the approach from memory
  await a.move({ at: `${k}-answer`, x: 0.35, y: 0.5 });
  await a.click();
  await a.set(card({ focused: true }));
  await a.wait(200);
  await a.type(k === "a" ? "aTyped" : "bTyped", p.answer);
  await a.wait(350);

  // Check it against the note saved on day 0
  await a.move({ at: `${k}-check`, x: 0.82, y: 0.62 });
  await a.wait(120);
  await a.click();
  await a.set(card({ focused: false, checked: true }));
  await a.wait(1250);

  // Rate it; the gap follows
  await a.move({ at: `${k}-${p.outcome}`, x: 0.8, y: 0.62 });
  await a.wait(150);
  await a.click();
  await a.set(card({ rated: p.outcome }));
  await a.wait(400);
  await a.set((s) => ({ due: s.due - 1 }));
}

const NEW = { n: 76, title: "Minimum Window Substring", idea: "Grow R until valid, shrink L, keep the min" };

/** Log a fresh solve from the command bar: find it, mark it, note it, save. */
async function logNew(a: Act<S>) {
  a.mark("log");
  await a.wait(500);
  await a.key("cmd+k");
  await a.set({ log: "search" });
  await a.wait(380);
  await a.type("query", String(NEW.n), { interval: 120 });
  await a.wait(450);

  await a.move({ at: "log-hit", x: 0.45, y: 0.5 });
  await a.wait(120);
  await a.click();
  await a.set({ log: "form", pane: "form" });
  await a.wait(500);

  await a.move({ at: "log-cold", x: 0.5, y: 0.6 });
  await a.wait(120);
  await a.click();
  await a.set({ solvedCold: true });
  await a.wait(650);

  await a.move({ at: "log-idea", x: 0.3, y: 0.5 });
  await a.click();
  await a.set({ ideaFocused: true });
  await a.wait(150);
  await a.type("idea", NEW.idea);
  await a.wait(450);

  await a.key("cmd+enter");
  await a.set({ log: "closed", ideaFocused: false, logged: true });
  void a.move("rest");
  await a.wait(2200);
  await a.set({ logged: false });
  await a.wait(500);
}

/** The reload lands at the top of the page. The body is hidden at this
 * moment, so this is set directly rather than scrolled with the pointer. */
function resetScroll() {
  const el = document.querySelector<HTMLElement>('.th .ss-scroll[data-target="page"]');
  if (!el) return;
  el.scrollTop = 0;
  el.removeAttribute("data-scrolled");
}

async function script(a: Act<S>) {
  await a.wait(700);

  await recall(a, A);
  await a.move("rest");

  if (a.layout === "wide") {
    // Wide: one recall, then a fresh solve logged from ⌘K
    await a.wait(700);
    await logNew(a);
  } else {
    // Compact has no room for the dialog, so it recalls the second card instead
    await a.wait(500);
    await a.scroll("page", "b-card", { offset: 12 });
    await a.wait(300);
    await recall(a, B);
    await a.move("rest");
    await a.wait(1600);
  }

  // Reload Today: the page swaps to a fresh queue (the seam)
  if (a.layout === "wide") {
    await a.move({ at: "today-tab", x: 0.8, y: 0.65 });
    await a.wait(120);
    await a.click();
  }
  await a.set({ swap: true });
  await a.wait(a.layout === "compact" ? 180 : 130);
  await a.snap({ a: fresh, b: fresh, aTyped: "", bTyped: "", due: 3, ...closedLog });
  resetScroll();
  await a.set({ swap: false });
  await a.move("rest");
  await a.wait(400);
}

/** One problem due for a quick recall: write it, check it, rate it. */
function RecallCard({ p, c, typed, compact, swap }: { p: Problem; c: Card; typed: string; compact: boolean; swap: boolean }) {
  const k = p.key;
  const after = c.rated ? AFTER[c.rated] : null;
  return (
    <div className="th-card" data-target={`${k}-card`}>
      <div className="th-card-head">
        <div className="th-card-who">
          <div className="th-card-title">
            <span className="th-num">#{p.n}</span>
            {p.title}
          </div>
          <div className="th-meta">{p.meta}</div>
        </div>
        <Badge tone={after?.tone ?? "accent"} className="th-lane">
          <Roll key={swap ? "reset" : "live"} variant="fade" align={compact ? "start" : "end"}>
            {after?.badge ?? "Quick recall"}
          </Roll>
        </Badge>
      </div>

      <div className="th-card-body">
        <Field
          label="Write the approach from memory"
          value={typed}
          placeholder="Key idea, structure, edge cases…"
          focused={c.focused}
          box={{ "data-target": `${k}-answer`, "data-cursor": "ibeam" }}
        />

        <Collapse open={c.checked}>
          <div className="th-note">
            <span className="th-note-label">Your note from day 0</span>
            <code className="th-note-code">{p.note}</code>
          </div>
        </Collapse>

        <States
          value={c.checked ? "rate" : "check"}
          align="start"
          className="th-footer"
          states={{
            check: (
              <Button variant="primary" data-target={`${k}-check`}>
                Check against notes
              </Button>
            ),
            rate: (
              <div className="th-rate" data-chosen={c.rated ?? undefined}>
                <Button
                  icon={<Check size={14} strokeWidth={2.25} />}
                  data-target={`${k}-matched`}
                  data-option="matched"
                >
                  Matched
                </Button>
                <Button data-target={`${k}-close`} data-option="close">
                  Close
                </Button>
                <Button data-option="blank">Blank</Button>
              </div>
            ),
          }}
        />
      </div>
    </div>
  );
}

const HITS = [
  { n: 76, title: "Minimum Window Substring", pattern: "Sliding Window", diff: "Hard", tone: "danger" as const },
  { n: 763, title: "Partition Labels", pattern: "Greedy", diff: "Medium", tone: "warning" as const },
  { n: 767, title: "Reorganize String", pattern: "Heap", diff: "Medium", tone: "warning" as const },
];

/** The ⌘K log dialog, as the app draws it: find the problem, then the solve. */
function LogDialog({ s }: { s: S }) {
  const open = s.log !== "closed";
  return (
    <>
      <div className="th-scrim" data-open={open || undefined} />
      <div className="th-log" data-open={open || undefined} role="dialog" aria-label="Log a problem">
        <Swap id={s.pane} duration={380} className="th-log-swap">
        {s.pane === "search" ? (
          <div className="th-log-search">
            <Field
              value={s.query}
              placeholder="Type problem number, title, or paste URL…"
              focused={s.log === "search"}
              leading={<Search size={15} strokeWidth={2} className="th-log-icon" />}
              trailing={<Kbd plain keys={["Esc"]} />}
            />
            <Collapse open={s.query.length > 0}>
              <div className="th-hits">
                {HITS.map((h, i) => (
                  <div
                    key={h.n}
                    className="th-hit"
                    data-active={i === 0 || undefined}
                    data-target={i === 0 ? "log-hit" : undefined}
                    data-cursor={i === 0 ? "pointer" : undefined}
                  >
                    <span className="th-hit-num">#{h.n}</span>
                    <span className="th-hit-title">{h.title}</span>
                    <span className="th-hit-pattern">{h.pattern}</span>
                    <Badge tone={h.tone}>{h.diff}</Badge>
                  </div>
                ))}
              </div>
            </Collapse>
          </div>
        ) : (
          <div className="th-log-form">
            <div className="th-log-head">
              <div className="th-card-who">
                <div className="th-card-title">
                  <span className="th-num">#{NEW.n}</span>
                  {NEW.title}
                </div>
                <div className="th-meta">Sliding Window · Strings</div>
              </div>
              <Badge tone="danger">Hard</Badge>
            </div>

            <div className="th-log-body">
              <div className="th-log-group">
                <span className="th-log-label">How did it go?</span>
                <div className="th-outcomes" data-chosen={s.solvedCold ? "cold" : undefined}>
                  <Button icon={<Check size={14} strokeWidth={2.25} />} data-target="log-cold" data-option="cold">
                    Solved cold
                  </Button>
                  <Button icon={<HelpCircle size={14} strokeWidth={2} />}>Used hint</Button>
                  <Button icon={<AlertCircle size={14} strokeWidth={2} />}>Saw solution</Button>
                </div>
                <Collapse open={s.solvedCold}>
                  <div className="th-log-due">
                    First review in <b>3 days</b> · quick recall check
                  </div>
                </Collapse>
              </div>

              <Field
                label="Key idea"
                value={s.idea}
                placeholder="Sort by start, keep a min-heap of end times…"
                focused={s.ideaFocused}
                box={{ "data-target": "log-idea", "data-cursor": "ibeam" }}
              />
            </div>

            <div className="th-log-foot">
              <span className="th-log-hint">
                <Kbd keys={["⌘", "↵"]} />
                to save
              </span>
              <div className="th-log-actions">
                <Button variant="ghost">Cancel</Button>
                <Button variant="primary" data-target="log-save">
                  Log problem
                </Button>
              </div>
            </div>
          </div>
        )}
        </Swap>
      </div>

      <Toast show={s.logged} icon={<Check size={14} strokeWidth={2.5} />} className="th-toast">
        Logged <b>{NEW.title}</b> · first review in 3 days
      </Toast>
    </>
  );
}

const QUEUE = [
  { n: 146, title: "LRU Cache", meta: "Design · Medium", lane: "Full re-solve", tone: "neutral" as const },
  { n: 56, title: "Merge Intervals", meta: "Intervals · Medium", lane: "Due tomorrow", tone: "neutral" as const },
  { n: 15, title: "3Sum", meta: "Two Pointers · Medium", lane: "Due in 3 days", tone: "neutral" as const },
];

/** The page under the nav: header, the two recall cards, the rest of the queue. */
function Page({ s, compact }: { s: S; compact: boolean }) {
  return (
    <div className="th-main" data-swap={s.swap || undefined}>
      {!compact && (
        <div className="th-head">
          <div>
            <div className="th-title">Today</div>
            <div className="th-sub">
              <Count value={s.due} className="th-count" /> due · picked because they&apos;re about to slip
            </div>
          </div>
          <Button>Log problem</Button>
        </div>
      )}
      <RecallCard p={A} c={s.a} typed={s.aTyped} compact={compact} swap={s.swap} />
      <RecallCard p={B} c={s.b} typed={s.bTyped} compact={compact} swap={s.swap} />
      <div className="th-list">
        {QUEUE.map((q) => (
          <div key={q.n} className="th-row">
            <div className="th-card-who">
              <div className="th-row-title">
                <span className="th-num">#{q.n}</span>
                {q.title}
              </div>
              <div className="th-meta">{q.meta}</div>
            </div>
            <Badge tone={q.tone}>{q.lane}</Badge>
          </div>
        ))}
      </div>
      <div className="th-tail" aria-hidden="true" />
    </div>
  );
}

export function TodayHero() {
  const { resolvedTheme } = useTheme();
  return (
    <Stage
      width={960}
      height={500}
      fill
      compact={{ below: 640, width: 320, height: 440 }}
      initial={initial}
      poster={POSTER}
      script={script}
      fidelity="realistic"
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      cursor={{ at: REST, style: "real" }}
      keys="bottom-left"
      className="hi-look th"
    >
      {(s, _rect, layout) => (
        <>
          {layout === "compact" ? (
            <Scroll name="page" bar="none" className="th-compact">
              <Page s={s} compact />
            </Scroll>
          ) : (
            <Window url="hash-it.abhaydesu.me/today" urlShape="pill" className="th-window">
              <div className="th-app">
                <div className="th-nav">
                  <span className="th-brand">
                    <Logo className="th-logo" aria-hidden="true" />
                    Hash-It
                  </span>
                  <div className="th-tabs">
                    <span className="th-tab" data-on data-target="today-tab">
                      Today
                    </span>
                    <span className="th-tab">Problems</span>
                    <span className="th-tab">Practice</span>
                    <span className="th-tab">Stats</span>
                  </div>
                  <span className="th-streak">
                    <Flame size={14} strokeWidth={2} />
                    12
                  </span>
                </div>
                <Scroll name="page" className="th-scroll">
                  <Page s={s} compact={false} />
                </Scroll>
                <LogDialog s={s} />
              </div>
            </Window>
          )}
          <span data-target="rest" style={{ position: "absolute", left: REST[layout].x, top: REST[layout].y }} />
        </>
      )}
    </Stage>
  );
}

/** The hero as placed on the page. The stage measures its container and reads
 * the theme, so it renders after mount; the placeholder holds its box. */
export function TodayHeroOnPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted ? <TodayHero /> : <div className="h-[440px] w-full lg:aspect-[960/500] lg:h-auto" />;
}
