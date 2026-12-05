import { describe, it, expect } from "vitest";
import { runInTestTransaction } from "@/tests/helpers/test-db";
import { createTestEntry, createTestProblem, createTestUser, createTestUserSettings } from "@/tests/helpers/factories";
import { setTestUser } from "@/tests/helpers/auth-helper";
import { answerComebackItem, completeWarmup, finishComeback, skipWarmup, startComeback } from "@/app/actions/comeback-actions";
import { getComebackState } from "@/lib/comeback";
import { getDailyReviewQueue } from "@/lib/dashboard";

const DAY = 86_400_000;

/** A card last reviewed `lastDaysAgo` and due `overdueDays` ago, with one cold solve logged then. */
async function card(tx: any, userId: string, title: string, opts: { overdueDays: number; lastDaysAgo: number; stability?: number; lapses?: number }) {
  const now = Date.now();
  const problem = await createTestProblem({ title }, tx);
  const { entry } = await createTestEntry(userId, problem.id, { firstSolvedAt: new Date(now - opts.lastDaysAgo * DAY) }, tx);
  await tx.attempt.create({
    data: { entryId: entry.id, rating: "GOOD", at: new Date(now - opts.lastDaysAgo * DAY), source: "LOG" },
  });
  await tx.reviewCard.create({
    data: {
      entryId: entry.id,
      due: new Date(now - opts.overdueDays * DAY),
      stability: opts.stability ?? 20,
      difficulty: 5,
      elapsedDays: 0,
      scheduledDays: 10,
      reps: 2,
      lapses: opts.lapses ?? 0,
      state: "REVIEW",
      lastReview: new Date(now - opts.lastDaysAgo * DAY),
    },
  });
  return entry;
}

describe("coming back after a break", () => {
  it("prompts, runs a guided session, spreads the rest, and ramps the caps", async () => {
    await runInTestTransaction(async (tx) => {
      const user = await createTestUser({}, tx);
      setTestUser(user);
      await createTestUserSettings(user.id, { timezone: "UTC" }, tx);
      const entries = [];
      for (let i = 0; i < 16; i++) {
        entries.push(await card(tx, user.id, `P${i}`, { overdueDays: 2 + i, lastDaysAgo: 12 + i, stability: 10 + i }));
      }

      const before = await getComebackState(user.id, new Date());
      expect(before).toMatchObject({ kind: "returning", gapDays: 12, long: false, overdueCount: 16 });

      const started = await startComeback({ choice: "GUIDED", backlog: "SPREAD" });
      expect(started.sessionItems).toBe(13); // 1 warm-up solve + 12 sweep
      const session = await tx.comebackSession.findUniqueOrThrow({ where: { id: started.sessionId }, include: { items: true } });
      expect(session.spreadCount).toBe(3);
      const inSession = new Set(session.items.map((i: any) => i.entryId));

      const cards = await tx.reviewCard.findMany({ where: { entryId: { in: entries.map((e) => e.id) } } });
      const now = new Date();
      const startOfToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
      for (const c of cards) {
        if (inSession.has(c.entryId)) expect(c.due < now).toBe(true); // still due for the session
        else expect(c.due >= startOfToday).toBe(true); // spread out from today
      }
      const stabilities = new Map(cards.map((c: any) => [c.entryId, c.stability]));

      // Same day: the queue waits for the session; a second start returns the same one.
      expect((await getComebackState(user.id, new Date())).kind).toBe("session");
      expect((await startComeback({ choice: "GUIDED", backlog: "SPREAD" })).sessionId).toBe(started.sessionId);

      const [warm, first, second, third] = session.items.sort((a: any, b: any) => a.position - b.position);
      expect(warm.phase).toBe("WARMUP");

      // The warm-up is a real re-solve: it advances the card and counts as a queue re-solve.
      const warmed = await completeWarmup({ sessionId: session.id, entryId: warm.entryId, status: "SOLVED_UNAIDED" });
      expect(warmed.outcome).toBe("GOT_IT");
      const warmCard = await tx.reviewCard.findUniqueOrThrow({ where: { entryId: warm.entryId } });
      expect(warmCard.reps).toBe(3);
      const warmAttempt = await tx.attempt.findFirstOrThrow({ where: { entryId: warm.entryId }, orderBy: { at: "desc" } });
      expect(warmAttempt).toMatchObject({ lane: "RESOLVE", source: "REVIEW", rating: "GOOD" });
      // Sweep answers can't be used on the warm-up.
      await expect(answerComebackItem({ sessionId: session.id, entryId: warm.entryId, outcome: "BLANK" })).rejects.toThrow();

      // Sweep answers move due dates only.
      const got = await answerComebackItem({ sessionId: session.id, entryId: first.entryId, outcome: "GOT_IT" });
      expect(got.nextDue!.getTime()).toBeGreaterThan(Date.now() + 2 * DAY);
      const blank = await answerComebackItem({ sessionId: session.id, entryId: second.entryId, outcome: "BLANK" });
      expect(blank.nextDue!.getTime()).toBeLessThanOrEqual(Date.now() + DAY);
      // The first answer stands.
      const again = await answerComebackItem({ sessionId: session.id, entryId: first.entryId, outcome: "BLANK" });
      expect(again.outcome).toBe("GOT_IT");
      await answerComebackItem({ sessionId: session.id, entryId: third.entryId, outcome: "FUZZY" });
      await finishComeback({ sessionId: session.id });

      const after = await tx.reviewCard.findMany({ where: { entryId: { in: [first, second, third].map((i: any) => i.entryId) } } });
      for (const c of after) expect(c.stability).toBe(stabilities.get(c.entryId));
      expect((await tx.comebackSession.findUniqueOrThrow({ where: { id: session.id } })).completedAt).not.toBeNull();

      // Ramp day 1: 40% of 2 resolve / 5 recall.
      const state = await getComebackState(user.id, new Date());
      expect(state).toMatchObject({ kind: "ramp", rampDay: 1 });
      const queue = await getDailyReviewQueue(user.id, new Date());
      expect(queue.rampDay).toBe(1);
    }, { timeout: 110_000 });
  }, 120_000);

  it("lets the user revise their own way and keep the backlog as is", async () => {
    await runInTestTransaction(async (tx) => {
      const user = await createTestUser({}, tx);
      setTestUser(user);
      await createTestUserSettings(user.id, { timezone: "UTC", dailyRecallCap: 5, dailyResolveCap: 2 }, tx);
      for (let i = 0; i < 4; i++) await card(tx, user.id, `S${i}`, { overdueDays: 3 + i, lastDaysAgo: 40 + i });

      expect(await getComebackState(user.id, new Date())).toMatchObject({ kind: "returning", long: true });
      const started = await startComeback({ choice: "SELF", backlog: "KEEP" });
      expect(started.sessionItems).toBe(0);
      const overdue = await tx.reviewCard.count({ where: { entry: { userId: user.id }, due: { lt: new Date() } } });
      expect(overdue).toBe(4);

      const { queue, rampDay } = await getDailyReviewQueue(user.id, new Date());
      expect(rampDay).toBe(1);
      expect(queue.filter((i) => i.lane === "RECALL").length).toBe(2); // 40% of 5
    });
  });

  it("offers stuck problems after a long break", async () => {
    await runInTestTransaction(async (tx) => {
      const user = await createTestUser({}, tx);
      setTestUser(user);
      await createTestUserSettings(user.id, { timezone: "UTC" }, tx);
      await card(tx, user.id, "Clean", { overdueDays: 5, lastDaysAgo: 45 });
      const stuck = await card(tx, user.id, "Stuck", { overdueDays: -10, lastDaysAgo: 45, lapses: 2 });

      expect(await getComebackState(user.id, new Date())).toMatchObject({ kind: "returning", long: true, stuckCount: 1 });
      const started = await startComeback({ choice: "STUCK", backlog: "KEEP" });
      const items = await tx.comebackItem.findMany({ where: { sessionId: started.sessionId } });
      expect(items.find((i: any) => i.phase === "SWEEP")?.entryId).toBe(stuck.id);

      // Skipping the warm-up drops it from the session and leaves its card alone.
      const warm = items.find((i: any) => i.phase === "WARMUP");
      expect(warm).toBeTruthy();
      const before = await tx.reviewCard.findUniqueOrThrow({ where: { entryId: warm.entryId } });
      await skipWarmup({ sessionId: started.sessionId, entryId: warm.entryId });
      expect(await tx.comebackItem.count({ where: { sessionId: started.sessionId } })).toBe(1);
      const after = await tx.reviewCard.findUniqueOrThrow({ where: { entryId: warm.entryId } });
      expect(after.due.getTime()).toBe(before.due.getTime());
    });
  });
});
