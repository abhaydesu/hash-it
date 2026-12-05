/**
 * Coming back after a break.
 *
 * A week or more away turns the queue into a pile, and a pile is a reason not to start.
 * When the user returns, /today swaps the queue for a welcome-back prompt (no counts on
 * the first screen). They choose how to revise and what to do with the problems that
 * came due while they were away:
 *
 * - GUIDED: a warm-up, then a recall sweep over what came due. The warm-up is one easy
 *   problem they solved cleanly before, re-solved from scratch with no timer, to get their
 *   hands back on the keyboard. It is logged as a normal re-solve. Each sweep card is a
 *   gut answer (got it / fuzzy / blank) checked against their own notes.
 * - STUCK: offered after a long break. Same warm-up, then a sweep over problems they were
 *   stuck on before the break.
 * - SELF: no session. They revise their own way; only the backlog choice and ramp apply.
 *
 * Like the weekly recall check, a sweep answer only moves the due date. Stability and the
 * last-review date are never touched, so the next real review still sees the true gap.
 * The warm-up is a real solve, so it goes through the normal scheduler instead.
 *
 * Whatever they choose, the next three local days run at reduced daily caps (ramp-up).
 */
import { prisma } from "@/lib/prisma";
import { calculateRetrievability, intervalForStability, neverSolvedCold, type LaneAttempt, type ReviewCardData } from "@/lib/scheduler";
import { addDays, localDay, startOfLocalDay } from "@/lib/dates";
import { weeklyWindow } from "@/lib/review-windows";
import { getUserSettingsRow, DEFAULT_TIMEZONE } from "@/lib/user-settings";
import { normalizePatternList } from "@/lib/utils";
import type { BacklogChoice, ComebackChoice, ComebackPhase, SweepOutcome } from "@prisma/client";

export type { BacklogChoice, ComebackChoice, ComebackPhase, SweepOutcome };

/** Days without activity before /today offers the welcome-back prompt. */
export const RETURN_GAP_DAYS = 7;
/** From here the prompt says revision is needed and offers the stuck-problems session. */
export const LONG_GAP_DAYS = 30;
/** Share of the normal daily caps on ramp-up day 1, 2 and 3. Day 4 is back to normal. */
export const RAMP_FACTORS = [0.4, 0.6, 0.8] as const;
export const WARMUP_SIZE = 1;
export const SWEEP_SIZE = 12;
export const STUCK_SWEEP_SIZE = 10;
/** A "got it" schedules this share of the interval FSRS would give, never less than the floor. */
export const GOT_IT_INTERVAL_SHARE = 0.5;
export const GOT_IT_MIN_DAYS = 3;
const SPREAD_MIN_DAYS = 3;
const SPREAD_MAX_DAYS = 30;
const DAY_MS = 86_400_000;

// ── Pure logic ───────────────────────────────────────────────────────────────

/** Whole calendar days from day `a` to day `b` (YYYY-MM-DD). */
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY_MS);
}

/** Ramp-up factor for `today`, or null once the ramp is over (or before it began). */
export function rampFactor(startDay: string, today: string): number | null {
  const offset = daysBetween(startDay, today);
  return offset >= 0 && offset < RAMP_FACTORS.length ? RAMP_FACTORS[offset] : null;
}

/** Ramp position for display: day 1..3 of 3, or null. */
export function rampDay(startDay: string, today: string): number | null {
  const offset = daysBetween(startDay, today);
  return offset >= 0 && offset < RAMP_FACTORS.length ? offset + 1 : null;
}

/**
 * Scale the daily caps. Each lane keeps at least one slot if it had one, so a ramp day
 * never shows an empty lane that is normally open.
 */
export function rampCaps(caps: { resolve: number; recall: number }, factor: number | null) {
  if (factor == null) return caps;
  const scale = (n: number) => (n <= 0 ? 0 : Math.max(1, Math.round(n * factor)));
  return { resolve: scale(caps.resolve), recall: scale(caps.recall) };
}

export interface ComebackCard {
  entryId: string;
  difficulty: "EASY" | "MEDIUM" | "HARD" | null;
  due: Date;
  stability: number;
  lapses: number;
  revisit: boolean;
  retrievability: number;
  /** Latest attempt rating, any source. */
  lastRating: string | null;
  neverSolvedCold: boolean;
}

const DIFFICULTY_RANK: Record<string, number> = { EASY: 0, MEDIUM: 1, HARD: 3 };
const difficultyRank = (c: ComebackCard) => (c.difficulty ? DIFFICULTY_RANK[c.difficulty] : 2);

/**
 * The warm-up re-solve: the easiest problem they most likely still have. Never lapsed,
 * last went well. Easy first, then highest recall now.
 *
 * Warm-ups come from problems that aren't overdue where possible. An overdue problem is
 * only used when the sweep would still get `keepOverdue` overdue problems without it, so
 * a small library doesn't spend its whole backlog on the warm-up.
 */
export function pickWarmup(
  cards: ComebackCard[],
  opts: { now: Date; keepOverdue?: number; size?: number },
): ComebackCard[] {
  const size = opts.size ?? WARMUP_SIZE;
  const isOverdue = (c: ComebackCard) => c.due < opts.now;
  let spareOverdue = Math.max(0, cards.filter(isOverdue).length - (opts.keepOverdue ?? 0));
  const eligible = cards
    .filter((c) => c.lapses === 0 && !c.revisit && !c.neverSolvedCold && (c.lastRating === "GOOD" || c.lastRating === "EASY"))
    .sort(
      (a, b) =>
        difficultyRank(a) - difficultyRank(b) ||
        Number(isOverdue(a)) - Number(isOverdue(b)) ||
        b.retrievability - a.retrievability ||
        b.stability - a.stability,
    );
  const picked: ComebackCard[] = [];
  for (const c of eligible) {
    if (picked.length >= size) break;
    if (isOverdue(c)) {
      if (spareOverdue <= 0) continue;
      spareOverdue--;
    }
    picked.push(c);
  }
  return picked;
}

/**
 * Recall-sweep picks.
 *
 * GUIDED sweeps what is overdue, highest predicted recall first. Those are the cards a
 * one-minute check can still save before they are forgotten. The ones already mostly
 * gone lose little more by waiting a few days, and the backlog spread brings them back
 * (the same reasoning as Anki's backlog sort-order simulations).
 *
 * STUCK sweeps problems they struggled with: lapsed, flagged, or never solved cold.
 * Most lapses first, then lowest recall. Due date doesn't matter here.
 */
export function pickSweep(
  cards: ComebackCard[],
  choice: "GUIDED" | "STUCK",
  now: Date,
  exclude: Set<string>,
): ComebackCard[] {
  const pool = cards.filter((c) => !exclude.has(c.entryId));
  if (choice === "STUCK") {
    return pool
      .filter((c) => c.lapses > 0 || c.revisit || c.neverSolvedCold)
      .sort((a, b) => b.lapses - a.lapses || a.retrievability - b.retrievability)
      .slice(0, STUCK_SWEEP_SIZE);
  }
  return pool
    .filter((c) => c.due < now)
    .sort((a, b) => b.retrievability - a.retrievability)
    .slice(0, SWEEP_SIZE);
}

/** Problems the long-break prompt can offer as "the ones you were stuck on". */
export function countStuck(cards: ComebackCard[]): number {
  return cards.filter((c) => c.lapses > 0 || c.revisit || c.neverSolvedCold).length;
}

/**
 * New due dates for overdue cards outside the session. They go over the next D days,
 * starting today. D is sized to the normal daily capacity, clamped to 3..30 days.
 * Highest predicted recall goes first, for the same reason the sweep takes it first.
 */
export function spreadBacklog(
  overdue: ComebackCard[],
  opts: { startDay: string; timezone: string; perDay: number },
): { days: number; dues: Array<{ entryId: string; due: Date }> } {
  if (overdue.length === 0) return { days: 0, dues: [] };
  const perDay = Math.max(1, opts.perDay);
  const days = Math.min(SPREAD_MAX_DAYS, Math.max(SPREAD_MIN_DAYS, Math.ceil(overdue.length / perDay)));
  const ordered = [...overdue].sort((a, b) => b.retrievability - a.retrievability);
  const dues = ordered.map((card, i) => ({
    entryId: card.entryId,
    due: startOfLocalDay(addDays(opts.startDay, Math.floor((i * days) / ordered.length)), opts.timezone),
  }));
  return { days, dues };
}

/**
 * Due date after a sweep answer. Only the due date changes.
 * - GOT_IT: half the interval FSRS would give at the card's current stability, at least
 *   3 days. A tap and a glance at notes is weaker evidence than a written recall or a
 *   re-solve, so it doesn't earn the full interval. A date that's already later stays.
 * - FUZZY: back in two days, inside the ramp.
 * - BLANK: back tomorrow.
 * FUZZY and BLANK only ever pull a date in. An overdue card moves to the new day.
 */
export function outcomeDue(
  outcome: SweepOutcome,
  card: { due: Date; stability: number },
  opts: { now: Date; today: string; timezone: string; intervalDays: number },
): Date {
  const dayStart = (n: number) => startOfLocalDay(addDays(opts.today, n), opts.timezone);
  if (outcome === "GOT_IT") {
    const days = Math.max(GOT_IT_MIN_DAYS, Math.round(opts.intervalDays * GOT_IT_INTERVAL_SHARE));
    const pushed = dayStart(days);
    return card.due > pushed ? card.due : pushed;
  }
  const target = dayStart(outcome === "FUZZY" ? 2 : 1);
  if (card.due < opts.now) return target;
  return card.due < target ? card.due : target;
}

// ── Data ─────────────────────────────────────────────────────────────────────

/**
 * Latest thing the user did, or null if nothing yet. Imports count by the time they
 * were made, not the historical solve dates they carry.
 */
export async function getLastActivity(userId: string): Promise<Date | null> {
  // Plain aggregates, run in parallel. Raw SQL would skip the schema Prisma is pointed at.
  const [attempt, check, mock, batch, session, answer] = await Promise.all([
    prisma.attempt.aggregate({ where: { entry: { userId }, source: { not: "IMPORT" } }, _max: { at: true } }),
    prisma.weeklyCheck.aggregate({ where: { userId }, _max: { at: true } }),
    prisma.monthlyMock.aggregate({ where: { userId }, _max: { completedAt: true } }),
    prisma.importBatch.aggregate({ where: { userId }, _max: { createdAt: true } }),
    prisma.comebackSession.aggregate({ where: { userId }, _max: { startedAt: true } }),
    prisma.comebackItem.aggregate({ where: { session: { userId } }, _max: { answeredAt: true } }),
  ]);
  const times = [
    attempt._max.at,
    check._max.at,
    mock._max.completedAt,
    batch._max.createdAt,
    session._max.startedAt,
    answer._max.answeredAt,
  ].filter((d): d is Date => d != null);
  return times.length > 0 ? new Date(Math.max(...times.map((d) => d.getTime()))) : null;
}

export function latestComeback(userId: string) {
  return prisma.comebackSession.findFirst({
    where: { userId },
    orderBy: { startedAt: "desc" },
    select: {
      id: true,
      startDay: true,
      startedAt: true,
      choice: true,
      backlog: true,
      completedAt: true,
      spreadCount: true,
      gapDays: true,
      _count: { select: { items: true } },
      items: { where: { outcome: { not: null } }, select: { entryId: true } },
    },
  });
}

export type LatestComeback = NonNullable<Awaited<ReturnType<typeof latestComeback>>>;

export type ComebackState =
  /** Back after a break: /today shows the welcome-back prompt instead of the queue. */
  | { kind: "returning"; gapDays: number; long: boolean; overdueCount: number; stuckCount: number }
  /** A revision session started today and isn't finished: the queue waits for it. */
  | { kind: "session"; sessionId: string; answered: number; total: number; rampDay: number }
  /** Ramp-up days after a return, at reduced caps. */
  | { kind: "ramp"; rampDay: number; spreadCount: number; sessionId: string }
  | { kind: "none" };

/** Pure: which comeback state /today is in. */
export function comebackState(input: {
  now: Date;
  timezone: string;
  lastActivity: Date | null;
  latest: Pick<LatestComeback, "id" | "startDay" | "choice" | "completedAt" | "spreadCount"> & { total: number; answered: number } | null;
  overdueCount: number;
  stuckCount: number;
}): ComebackState {
  const today = localDay(input.now, input.timezone);
  const latest = input.latest;
  if (latest) {
    const day = rampDay(latest.startDay, today);
    if (day != null) {
      if (day === 1 && latest.choice !== "SELF" && !latest.completedAt && latest.total > 0) {
        return { kind: "session", sessionId: latest.id, answered: latest.answered, total: latest.total, rampDay: day };
      }
      return { kind: "ramp", rampDay: day, spreadCount: latest.spreadCount, sessionId: latest.id };
    }
  }
  if (input.lastActivity && input.overdueCount > 0) {
    const gapDays = daysBetween(localDay(input.lastActivity, input.timezone), today);
    if (gapDays >= RETURN_GAP_DAYS) {
      return { kind: "returning", gapDays, long: gapDays >= LONG_GAP_DAYS, overdueCount: input.overdueCount, stuckCount: input.stuckCount };
    }
  }
  return { kind: "none" };
}

/** True when a revision session started inside this week's review window, so it stands in for the weekly review. */
export function coversWeeklyReview(sessionStartedAt: Date | null | undefined, now: Date, timezone: string): boolean {
  if (!sessionStartedAt) return false;
  const current = weeklyWindow(now, timezone);
  if (!current.open) return false;
  const started = weeklyWindow(sessionStartedAt, timezone);
  return started.open && started.planWeek === current.planWeek;
}

/** Every card the user has, in the shape the pickers need. */
export async function loadComebackCards(userId: string, now: Date): Promise<ComebackCard[]> {
  const entries = await prisma.entry.findMany({
    where: { userId, reviewCard: { isNot: null } },
    select: {
      id: true,
      revisit: true,
      firstSolvedAt: true,
      reviewCard: true,
      problem: { select: { difficulty: true } },
      attempts: { orderBy: { at: "desc" }, select: { rating: true, lane: true, at: true } },
    },
  });
  return entries.map((e) => {
    const card = e.reviewCard!;
    // Older rows can lack a last-review date; the first solve is the next best anchor.
    const forR = { ...card, lastReview: card.lastReview ?? e.firstSolvedAt } as unknown as ReviewCardData;
    return {
      entryId: e.id,
      difficulty: e.problem.difficulty,
      due: card.due,
      stability: card.stability,
      lapses: card.lapses,
      revisit: e.revisit,
      retrievability: calculateRetrievability(forR, now),
      lastRating: e.attempts[0]?.rating ?? null,
      neverSolvedCold: neverSolvedCold(e.attempts as LaneAttempt[]),
    };
  });
}

/** What /today needs to decide its comeback state, in one parallel round. */
export async function getComebackState(userId: string, now: Date): Promise<ComebackState & { latestStartedAt: Date | null }> {
  const settings = await getUserSettingsRow(userId);
  const timezone = settings?.timezone ?? DEFAULT_TIMEZONE;
  const [lastActivity, latest, overdueCount] = await Promise.all([
    getLastActivity(userId),
    latestComeback(userId),
    prisma.reviewCard.count({ where: { entry: { userId }, due: { lt: now } } }),
  ]);
  const state = comebackState({
    now,
    timezone,
    lastActivity,
    latest: latest ? { ...latest, total: latest._count.items, answered: latest.items.length } : null,
    overdueCount,
    stuckCount: 0,
  });
  const latestStartedAt = latest?.startedAt ?? null;
  // Only the long-break prompt offers the stuck-problems session, so only it needs the count.
  if (state.kind === "returning" && state.long) {
    return { ...state, stuckCount: await countStuckFor(userId, now), latestStartedAt };
  }
  return { ...state, latestStartedAt };
}

export async function countStuckFor(userId: string, now: Date): Promise<number> {
  return countStuck(await loadComebackCards(userId, now));
}

/** The /review/revision page: the session started today, or the chooser. */
export async function getRevisionPage(userId: string, now: Date = new Date()) {
  const settings = await getUserSettingsRow(userId);
  const timezone = settings?.timezone ?? DEFAULT_TIMEZONE;
  const today = localDay(now, timezone);

  const latest = await prisma.comebackSession.findFirst({
    where: { userId, startDay: today, choice: { not: "SELF" } },
    orderBy: { startedAt: "desc" },
    include: {
      items: {
        orderBy: { position: "asc" },
        include: {
          entry: {
            select: {
              idea: true,
              mistake: true,
              customUrl: true,
              customPattern: true,
              patternOverride: true,
              reviewCard: { select: { due: true } },
              problem: {
                select: {
                  id: true, title: true, number: true, url: true, difficulty: true,
                  patterns: { select: { pattern: { select: { name: true } } } },
                },
              },
            },
          },
        },
      },
    },
  });

  if (latest) {
    return {
      kind: "session" as const,
      session: {
        id: latest.id,
        choice: latest.choice,
        backlog: latest.backlog,
        spreadCount: latest.spreadCount,
        gapDays: latest.gapDays,
        completed: latest.completedAt != null,
        items: latest.items.map((item) => {
          const e = item.entry;
          const sheet = e.problem.patterns.map((pp) => pp.pattern.name);
          const raw = e.patternOverride.length > 0 ? e.patternOverride : e.customPattern ? [e.customPattern] : sheet;
          return {
            entryId: item.entryId,
            phase: item.phase,
            outcome: item.outcome,
            nextDue: item.outcome ? (e.reviewCard?.due.toISOString() ?? null) : null,
            problemId: e.problem.id,
            title: e.problem.title,
            number: e.problem.number,
            url: e.customUrl || e.problem.url,
            difficulty: e.problem.difficulty,
            patterns: normalizePatternList(raw),
            idea: e.idea,
            mistake: e.mistake,
          };
        }),
      },
    };
  }

  const [lastActivity, cards] = await Promise.all([getLastActivity(userId), loadComebackCards(userId, now)]);
  const gapDays = lastActivity ? Math.max(0, daysBetween(localDay(lastActivity, timezone), today)) : 0;
  return {
    kind: "chooser" as const,
    gapDays,
    long: gapDays >= LONG_GAP_DAYS,
    overdueCount: cards.filter((c) => c.due < now).length,
    stuckCount: countStuck(cards),
    hasWarmup: pickWarmup(cards, { now, keepOverdue: SWEEP_SIZE }).length > 0,
  };
}

export type RevisionPageData = Awaited<ReturnType<typeof getRevisionPage>>;
export type RevisionSession = Extract<RevisionPageData, { kind: "session" }>["session"];
export type RevisionItem = RevisionSession["items"][number];

/** Days FSRS would give the card now: the base for a "got it". */
export function gotItInterval(stability: number, settings: { desiredRetention?: number | null; fsrsParams?: number[] | null } | null) {
  return intervalForStability(stability, settings?.desiredRetention ?? 0.8, settings?.fsrsParams ?? []);
}
