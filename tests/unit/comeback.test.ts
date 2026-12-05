import { describe, it, expect } from "vitest";
import {
  comebackState,
  coversWeeklyReview,
  daysBetween,
  outcomeDue,
  pickSweep,
  pickWarmup,
  rampCaps,
  rampFactor,
  spreadBacklog,
  type ComebackCard,
} from "@/lib/comeback";
import { localDay, startOfLocalDay, addDays } from "@/lib/dates";

const TZ = "Asia/Kolkata";
const DAY = 86_400_000;
const now = new Date("2026-11-25T06:00:00Z"); // Wednesday, local
const today = localDay(now, TZ);

const card = (id: string, over: Partial<ComebackCard> = {}): ComebackCard => ({
  entryId: id,
  difficulty: "EASY",
  due: new Date(now.getTime() - 5 * DAY),
  stability: 20,
  lapses: 0,
  revisit: false,
  retrievability: 0.7,
  lastRating: "GOOD",
  neverSolvedCold: false,
  ...over,
});

describe("ramp-up", () => {
  it("runs 40/60/80% for three days, then stops", () => {
    expect(rampFactor(today, today)).toBe(0.4);
    expect(rampFactor(today, addDays(today, 1))).toBe(0.6);
    expect(rampFactor(today, addDays(today, 2))).toBe(0.8);
    expect(rampFactor(today, addDays(today, 3))).toBeNull();
    expect(rampFactor(today, addDays(today, -1))).toBeNull();
  });

  it("keeps a slot in every lane that is normally open", () => {
    expect(rampCaps({ resolve: 2, recall: 5 }, 0.4)).toEqual({ resolve: 1, recall: 2 });
    expect(rampCaps({ resolve: 2, recall: 5 }, 0.8)).toEqual({ resolve: 2, recall: 4 });
    expect(rampCaps({ resolve: 0, recall: 5 }, 0.4)).toEqual({ resolve: 0, recall: 2 });
    expect(rampCaps({ resolve: 2, recall: 5 }, null)).toEqual({ resolve: 2, recall: 5 });
  });
});

describe("picking the session", () => {
  it("warms up on one clean, well-remembered problem", () => {
    const cards = [
      card("strong", { retrievability: 0.95 }),
      card("lapsed", { retrievability: 0.99, lapses: 1 }),
      card("hinted", { retrievability: 0.98, lastRating: "HARD" }),
      card("flagged", { retrievability: 0.97, revisit: true }),
      card("ok", { retrievability: 0.8 }),
      card("weak", { retrievability: 0.3 }),
    ];
    expect(pickWarmup(cards, { now }).map((c) => c.entryId)).toEqual(["strong"]);
    expect(pickWarmup(cards, { now, size: 2 }).map((c) => c.entryId)).toEqual(["strong", "ok"]);
  });

  it("picks the easiest problem for the warm-up solve", () => {
    const cards = [
      card("hard", { difficulty: "HARD", retrievability: 0.99 }),
      card("medium", { difficulty: "MEDIUM", retrievability: 0.95 }),
      card("easy", { difficulty: "EASY", retrievability: 0.7 }),
    ];
    expect(pickWarmup(cards, { now }).map((c) => c.entryId)).toEqual(["easy"]);
    expect(pickWarmup(cards.slice(0, 2), { now }).map((c) => c.entryId)).toEqual(["medium"]);
  });

  it("prefers warm-ups that aren't overdue", () => {
    const later = new Date(now.getTime() + 5 * DAY);
    const cards = [
      card("overdue-strong", { retrievability: 0.99 }),
      card("future-a", { due: later, retrievability: 0.8 }),
      card("future-b", { due: later, retrievability: 0.7 }),
    ];
    expect(pickWarmup(cards, { now, size: 2 }).map((c) => c.entryId)).toEqual(["future-a", "future-b"]);
  });

  it("leaves a small backlog to the guided sweep", () => {
    // Two problems, one overdue: the warm-up takes only the other one.
    const tiny = [card("overdue"), card("future", { due: new Date(now.getTime() + 5 * DAY) })];
    expect(pickWarmup(tiny, { now, keepOverdue: 12 }).map((c) => c.entryId)).toEqual(["future"]);
    // Everything overdue but more than the sweep holds: the spare ones can warm up.
    const big = Array.from({ length: 13 }, (_, i) => card(`o${i}`, { retrievability: 0.5 + i / 100 }));
    expect(pickWarmup(big, { now, keepOverdue: 12 }).map((c) => c.entryId)).toEqual(["o12"]);
    expect(pickWarmup(big.slice(0, 12), { now, keepOverdue: 12 })).toEqual([]);
  });

  it("guided sweep takes overdue cards, highest recall first, skipping the warm-up", () => {
    const cards = [
      card("a", { retrievability: 0.4 }),
      card("b", { retrievability: 0.9 }),
      card("future", { due: new Date(now.getTime() + DAY), retrievability: 0.95 }),
      card("warm", { retrievability: 0.99 }),
    ];
    expect(pickSweep(cards, "GUIDED", now, new Set(["warm"])).map((c) => c.entryId)).toEqual(["b", "a"]);
  });

  it("stuck sweep takes struggled problems whatever their due date, most lapses first", () => {
    const cards = [
      card("clean"),
      card("once", { lapses: 1, due: new Date(now.getTime() + 10 * DAY) }),
      card("leech", { lapses: 3 }),
      card("help", { neverSolvedCold: true }),
    ];
    expect(pickSweep(cards, "STUCK", now, new Set()).map((c) => c.entryId)).toEqual(["leech", "once", "help"]);
  });
});

describe("spreading the backlog", () => {
  it("spreads from today over enough days for the normal capacity", () => {
    const overdue = Array.from({ length: 70 }, (_, i) => card(`c${i}`, { retrievability: i / 100 }));
    const { days, dues } = spreadBacklog(overdue, { startDay: today, timezone: TZ, perDay: 7 });
    expect(days).toBe(10);
    expect(Math.min(...dues.map((d) => d.due.getTime()))).toBe(startOfLocalDay(today, TZ).getTime());
    expect(Math.max(...dues.map((d) => d.due.getTime()))).toBe(startOfLocalDay(addDays(today, 9), TZ).getTime());
    // About one day's capacity lands today.
    expect(dues.filter((d) => d.due.getTime() === startOfLocalDay(today, TZ).getTime()).length).toBe(7);
    // Highest predicted recall goes first.
    expect(dues[0].entryId).toBe("c69");
  });

  it("uses at least 3 and at most 30 days", () => {
    expect(spreadBacklog([card("x")], { startDay: today, timezone: TZ, perDay: 7 }).days).toBe(3);
    const many = Array.from({ length: 500 }, (_, i) => card(`m${i}`));
    expect(spreadBacklog(many, { startDay: today, timezone: TZ, perDay: 7 }).days).toBe(30);
    expect(spreadBacklog([], { startDay: today, timezone: TZ, perDay: 7 })).toEqual({ days: 0, dues: [] });
  });
});

describe("sweep answers", () => {
  const opts = { now, today, timezone: TZ, intervalDays: 30 };
  const overdue = { due: new Date(now.getTime() - 9 * DAY), stability: 20 };
  const dayStart = (n: number) => startOfLocalDay(addDays(today, n), TZ).getTime();

  it("got it: half the FSRS interval, at least 3 days, never earlier than already due", () => {
    expect(outcomeDue("GOT_IT", overdue, opts).getTime()).toBe(dayStart(15));
    expect(outcomeDue("GOT_IT", overdue, { ...opts, intervalDays: 2 }).getTime()).toBe(dayStart(3));
    const later = { due: new Date(dayStart(40)), stability: 20 };
    expect(outcomeDue("GOT_IT", later, opts).getTime()).toBe(dayStart(40));
  });

  it("fuzzy and blank bring it back in 2 days / tomorrow, never pushing a nearer date out", () => {
    expect(outcomeDue("FUZZY", overdue, opts).getTime()).toBe(dayStart(2));
    expect(outcomeDue("BLANK", overdue, opts).getTime()).toBe(dayStart(1));
    const far = { due: new Date(dayStart(20)), stability: 20 };
    expect(outcomeDue("BLANK", far, opts).getTime()).toBe(dayStart(1));
    const near = { due: new Date(now.getTime() + 3600_000), stability: 20 };
    expect(outcomeDue("FUZZY", near, opts).getTime()).toBe(near.due.getTime());
  });
});

describe("comeback state", () => {
  const base = { now, timezone: TZ, latest: null, overdueCount: 10, stuckCount: 0 };

  it("prompts after 7+ days away with something due", () => {
    const s = comebackState({ ...base, lastActivity: new Date(now.getTime() - 8 * DAY) });
    expect(s).toMatchObject({ kind: "returning", gapDays: 8, long: false });
    expect(comebackState({ ...base, lastActivity: new Date(now.getTime() - 40 * DAY) })).toMatchObject({ long: true });
  });

  it("stays quiet for short gaps, new users, or nothing due", () => {
    expect(comebackState({ ...base, lastActivity: new Date(now.getTime() - 6 * DAY) }).kind).toBe("none");
    expect(comebackState({ ...base, lastActivity: null }).kind).toBe("none");
    expect(comebackState({ ...base, overdueCount: 0, lastActivity: new Date(now.getTime() - 20 * DAY) }).kind).toBe("none");
  });

  it("holds the queue for an unfinished session on its first day, then ramps", () => {
    const latest = { id: "s", startDay: today, choice: "GUIDED" as const, completedAt: null, spreadCount: 4, total: 14, answered: 2 };
    expect(comebackState({ ...base, lastActivity: now, latest })).toMatchObject({ kind: "session", answered: 2, total: 14 });
    expect(comebackState({ ...base, lastActivity: now, latest: { ...latest, completedAt: now } })).toMatchObject({ kind: "ramp", rampDay: 1 });
    expect(comebackState({ ...base, lastActivity: now, latest: { ...latest, choice: "SELF" } })).toMatchObject({ kind: "ramp" });
    const tomorrow = new Date(now.getTime() + DAY);
    expect(comebackState({ ...base, now: tomorrow, lastActivity: now, latest })).toMatchObject({ kind: "ramp", rampDay: 2 });
    expect(comebackState({ ...base, now: new Date(now.getTime() + 3 * DAY), lastActivity: now, latest }).kind).toBe("none");
  });

  it("covers the weekly review only when started in the same open window", () => {
    const sunday = new Date("2026-11-29T06:00:00Z");
    const monday = new Date("2026-11-30T06:00:00Z");
    expect(coversWeeklyReview(sunday, sunday, TZ)).toBe(true);
    expect(coversWeeklyReview(sunday, monday, TZ)).toBe(true);
    expect(coversWeeklyReview(now, sunday, TZ)).toBe(false); // started Wednesday
    expect(coversWeeklyReview(null, sunday, TZ)).toBe(false);
  });

  it("counts calendar days", () => {
    expect(daysBetween("2026-11-01", "2026-11-08")).toBe(7);
  });
});
