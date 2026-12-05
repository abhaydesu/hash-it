"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { localDay } from "@/lib/dates";
import { getUserSettingsRow, DEFAULT_TIMEZONE } from "@/lib/user-settings";
import { recordReviewAttempt } from "@/app/actions/entry-actions";
import {
  daysBetween,
  getLastActivity,
  gotItInterval,
  loadComebackCards,
  outcomeDue,
  pickSweep,
  pickWarmup,
  spreadBacklog,
  SWEEP_SIZE,
} from "@/lib/comeback";

const DEFAULT_RECALL_CAP = 5;
const DEFAULT_RESOLVE_CAP = 2;

function revalidateComeback() {
  revalidatePath("/today");
  revalidatePath("/review/revision");
  revalidatePath("/review/weekly");
  revalidatePath("/problems");
  revalidatePath("/stats");
}

const StartSchema = z.object({
  choice: z.enum(["GUIDED", "STUCK", "SELF"]),
  backlog: z.enum(["SPREAD", "KEEP"]),
});

/**
 * Start a comeback: pick the session's cards, apply the backlog choice, and begin the
 * ramp-up today. If a session already started today and isn't finished, that one is
 * returned instead, so a double click or a second tab doesn't start another.
 */
export async function startComeback(input: z.infer<typeof StartSchema>) {
  const user = await getCurrentUser();
  const data = StartSchema.parse(input);
  const now = new Date();
  const settings = await getUserSettingsRow(user.id);
  const timezone = settings?.timezone ?? DEFAULT_TIMEZONE;
  const today = localDay(now, timezone);

  const open = await prisma.comebackSession.findFirst({
    where: { userId: user.id, startDay: today, completedAt: null, choice: { not: "SELF" } },
    select: { id: true, choice: true },
  });
  if (open) return { sessionId: open.id, choice: open.choice };

  const [lastActivity, cards] = await Promise.all([getLastActivity(user.id), loadComebackCards(user.id, now)]);
  const gapDays = lastActivity ? Math.max(0, daysBetween(localDay(lastActivity, timezone), today)) : 0;

  // Guided sweeps overdue problems, so its warm-up leaves them for the sweep where it can.
  const warmup =
    data.choice === "SELF" ? [] : pickWarmup(cards, { now, keepOverdue: data.choice === "GUIDED" ? SWEEP_SIZE : 0 });
  const sweep = data.choice === "SELF" ? [] : pickSweep(cards, data.choice, now, new Set(warmup.map((c) => c.entryId)));
  const inSession = new Set([...warmup, ...sweep].map((c) => c.entryId));

  const spread =
    data.backlog === "SPREAD"
      ? spreadBacklog(
          cards.filter((c) => c.due < now && !inSession.has(c.entryId)),
          {
            startDay: today,
            timezone,
            perDay: (settings?.dailyRecallCap ?? DEFAULT_RECALL_CAP) + (settings?.dailyResolveCap ?? DEFAULT_RESOLVE_CAP),
          },
        )
      : { days: 0, dues: [] };

  const items = [
    ...warmup.map((c) => ({ entryId: c.entryId, phase: "WARMUP" as const })),
    ...sweep.map((c) => ({ entryId: c.entryId, phase: "SWEEP" as const })),
  ];

  const session = await prisma.$transaction(async (tx) => {
    const created = await tx.comebackSession.create({
      data: {
        userId: user.id,
        startedAt: now,
        startDay: today,
        gapDays,
        choice: data.choice,
        backlog: data.backlog,
        spreadCount: spread.dues.length,
        // Nothing to work through: the session is just the ramp and the backlog choice.
        completedAt: items.length === 0 ? now : null,
        items: { create: items.map((item, position) => ({ ...item, position })) },
      },
      select: { id: true, choice: true },
    });
    // Due dates only: stability and lastReview stay, so FSRS still sees the real gap.
    for (const { entryId, due } of spread.dues) {
      await tx.reviewCard.update({ where: { entryId }, data: { due } });
    }
    return created;
  });

  revalidateComeback();
  return { sessionId: session.id, choice: session.choice, sessionItems: items.length, spreadDays: spread.days };
}

/** Mark the session done once nothing is left unanswered. */
async function completeIfDone(sessionId: string, userId: string, now: Date) {
  const remaining = await prisma.comebackItem.count({ where: { sessionId, outcome: null } });
  if (remaining === 0) {
    await prisma.comebackSession.updateMany({
      where: { id: sessionId, userId, completedAt: null },
      data: { completedAt: now },
    });
  }
  return remaining === 0;
}

const WarmupSchema = z.object({
  sessionId: z.string().min(1).max(64),
  entryId: z.string().min(1).max(64),
  status: z.enum(["SOLVED_UNAIDED", "SOLVED_WITH_HELP", "ATTEMPTED_FAILED"]),
});

const WARMUP_OUTCOME = { SOLVED_UNAIDED: "GOT_IT", SOLVED_WITH_HELP: "FUZZY", ATTEMPTED_FAILED: "BLANK" } as const;

/**
 * Record the warm-up re-solve. It's a real solve, so it goes through the normal review
 * path: FSRS advances the card, and it counts toward today's re-solves and the cold-solve
 * rate. No minutes are asked for, so a cold solve rates Good (never Easy, never less).
 */
export async function completeWarmup(input: z.infer<typeof WarmupSchema>) {
  const user = await getCurrentUser();
  const data = WarmupSchema.parse(input);
  const item = await prisma.comebackItem.findFirst({
    where: { sessionId: data.sessionId, entryId: data.entryId, phase: "WARMUP", session: { userId: user.id } },
    select: { outcome: true, entry: { select: { reviewCard: { select: { due: true } } } } },
  });
  if (!item) throw new Error("That problem isn't this session's warm-up.");
  if (item.outcome) return { outcome: item.outcome, nextDue: item.entry.reviewCard?.due ?? null, finished: false };

  const res = await recordReviewAttempt({ entryId: data.entryId, status: data.status, fromQueue: true });
  const now = new Date();
  const outcome = WARMUP_OUTCOME[data.status];
  await prisma.comebackItem.update({
    where: { sessionId_entryId: { sessionId: data.sessionId, entryId: data.entryId } },
    data: { outcome, answeredAt: now },
  });
  const finished = await completeIfDone(data.sessionId, user.id, now);
  revalidateComeback();
  return { outcome, nextDue: res.nextDue, finished };
}

/** Skip the warm-up: it leaves the session and its card is untouched. */
export async function skipWarmup(input: { sessionId: string; entryId: string }) {
  const user = await getCurrentUser();
  const data = z.object({ sessionId: z.string().min(1).max(64), entryId: z.string().min(1).max(64) }).parse(input);
  await prisma.comebackItem.deleteMany({
    where: { sessionId: data.sessionId, entryId: data.entryId, phase: "WARMUP", outcome: null, session: { userId: user.id } },
  });
  await completeIfDone(data.sessionId, user.id, new Date());
  revalidateComeback();
}

const AnswerSchema = z.object({
  sessionId: z.string().min(1).max(64),
  entryId: z.string().min(1).max(64),
  outcome: z.enum(["GOT_IT", "FUZZY", "BLANK"]),
});

/** Record one sweep answer and move that card's due date. The first answer stands. */
export async function answerComebackItem(input: z.infer<typeof AnswerSchema>) {
  const user = await getCurrentUser();
  const data = AnswerSchema.parse(input);
  const now = new Date();
  const settings = await getUserSettingsRow(user.id);
  const timezone = settings?.timezone ?? DEFAULT_TIMEZONE;

  const item = await prisma.comebackItem.findFirst({
    where: { sessionId: data.sessionId, entryId: data.entryId, phase: "SWEEP", session: { userId: user.id } },
    select: {
      outcome: true,
      entry: { select: { reviewCard: { select: { due: true, stability: true } } } },
    },
  });
  if (!item) throw new Error("That problem isn't in this revision session.");
  const card = item.entry.reviewCard;
  if (item.outcome || !card) return { outcome: item.outcome ?? data.outcome, nextDue: card?.due ?? null };

  const due = outcomeDue(data.outcome, card, {
    now,
    today: localDay(now, timezone),
    timezone,
    intervalDays: gotItInterval(card.stability, settings),
  });

  await prisma.$transaction([
    prisma.comebackItem.update({
      where: { sessionId_entryId: { sessionId: data.sessionId, entryId: data.entryId } },
      data: { outcome: data.outcome, answeredAt: now },
    }),
    prisma.reviewCard.update({ where: { entryId: data.entryId }, data: { due } }),
  ]);
  const finished = await completeIfDone(data.sessionId, user.id, now);
  revalidateComeback();
  return { outcome: data.outcome, nextDue: due, finished };
}

/** End the session early. Unanswered cards keep their due dates and show up in the queue. */
export async function finishComeback(input: { sessionId: string }) {
  const user = await getCurrentUser();
  const { sessionId } = z.object({ sessionId: z.string().min(1).max(64) }).parse(input);
  await prisma.comebackSession.updateMany({
    where: { id: sessionId, userId: user.id, completedAt: null },
    data: { completedAt: new Date() },
  });
  revalidateComeback();
}
