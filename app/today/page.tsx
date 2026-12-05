import React, { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import { canSeeRoadmap } from "@/lib/roadmap-access";
import { getGreeting } from "@/lib/greeting";
import { prisma } from "@/lib/prisma";
import { getDailyReviewQueue, getHeadlineStats } from "@/lib/dashboard";
import { getUserTimezone } from "@/lib/user-settings";
import { TodayClient } from "@/components/today-client";
import { getActivePlan } from "@/lib/weekly-review";
import { getMonthlyMockState } from "@/lib/monthly-mock";
import { reviewDay } from "@/lib/review-windows";
import { coversWeeklyReview, getComebackState } from "@/lib/comeback";
import { SpecGrid, SpecCell } from "@/components/ui/spec-sheet";
import { SheetSection } from "@/components/ui/sheet-section";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Today" };

const NEW_USER_ENTRY_LIMIT = 5;

export default function TodayPage() {
  return (
    <Suspense fallback={<TodaySkeleton />}>
      <TodayData />
    </Suspense>
  );
}

async function TodayData() {
  const user = await getCurrentUser();
  const now = new Date();

  const [queueResult, snapshot, weeklyPlan, monthly, account, timezone, comebackFull] = await Promise.all([
    getDailyReviewQueue(user.id, now),
    getHeadlineStats(user.id),
    getActivePlan(user.id, now),
    getMonthlyMockState(user.id, now),
    prisma.user.findUnique({
      where: { id: user.id },
      select: { importPromptDismissedAt: true, _count: { select: { importBatches: true } } },
    }),
    getUserTimezone(user.id),
    getComebackState(user.id, now),
  ]);
  const { latestStartedAt, ...comeback } = comebackFull;
  // A revision session (or the prompt for one) stands in for this week's review.
  const weeklyCovered = comeback.kind === "returning" || coversWeeklyReview(latestStartedAt, now, timezone);
  // On a weekly/monthly review day the daily queue is held back; the review is the day's work.
  const rawReviewDay = reviewDay(now, timezone, monthly.status);
  const heldBack = { ...rawReviewDay, weekly: rawReviewDay.weekly && !weeklyCovered };
  const isReviewDay = heldBack.weekly || heldBack.monthly;
  // Back from a break: the welcome-back prompt, or today's unfinished session, replaces the queue.
  const queueWaits = isReviewDay || comeback.kind === "returning" || comeback.kind === "session";
  const overdueCount = queueWaits || comeback.kind === "ramp" ? 0 : queueResult.overdueCount;
  // Only nudge people who look new: haven't answered the banner, haven't imported, and have a near-empty log.
  const showImportPrompt =
    !account?.importPromptDismissedAt &&
    (account?._count.importBatches ?? 0) === 0 &&
    snapshot.totalEntries < NEW_USER_ENTRY_LIMIT;
  const lastMock = monthly.history[0];

  return (
    <TodayClient
      data={{
        queue: queueWaits ? [] : queueResult.queue,
        resolveCount: queueWaits ? 0 : queueResult.resolveCount,
        recallCount: queueWaits ? 0 : queueResult.recallCount,
        comeback,
        weeklyCovered,
        reviewDay: heldBack,
        doneToday: queueResult.doneToday,
        overdueCount,
        showRoadmap: canSeeRoadmap(user.email),
        showImportPrompt,
        greeting: getGreeting({ now, timezone, name: user.name }),
        snapshot,
        weeklyPlan,
        monthlyStatus: monthly.status,
        lastMock: lastMock ? { solved: lastMock.solved, total: lastMock.solved + lastMock.hinted + lastMock.failed } : null,
      }}
    />
  );
}

function TodaySkeleton() {
  return (
    <div className="animate-pulse">
      <SheetSection innerClassName="flex flex-col gap-3 py-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="h-7 w-32 rounded-sm bg-surface-subtle"></div>
          <div className="mt-2 h-4 w-64 rounded-sm bg-surface-subtle"></div>
        </div>
        <div className="h-[34px] w-32 rounded-sm bg-surface-subtle"></div>
      </SheetSection>

      <SheetSection innerClassName="py-6" band="neutral">
        <SpecGrid columns={4}>
          {Array.from({ length: 4 }).map((_, i) => (
            <SpecCell
              key={i}
              label={<div className="h-3 w-20 rounded-xs bg-surface-subtle" />}
              value={<div className="mt-1 h-6 w-12 rounded-xs bg-surface-subtle" />}
            />
          ))}
        </SpecGrid>
      </SheetSection>

      <SheetSection innerClassName="py-6">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div className="h-5 w-28 rounded-sm bg-surface-subtle"></div>
          <div className="h-4 w-48 rounded-sm bg-surface-subtle"></div>
        </div>
        <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="space-y-3 p-5">
              <div className="h-4 w-48 rounded-sm bg-surface-subtle"></div>
              <div className="h-9 w-64 rounded-sm bg-surface-subtle"></div>
            </div>
          ))}
        </div>
      </SheetSection>
    </div>
  );
}
