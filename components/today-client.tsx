"use client";
import React from "react";

import Link from "next/link";
import { ArrowRight, CalendarRange, Clock3, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { RecallCardItem } from "@/components/recall-card-item";
import { ReviewCardItem } from "@/components/review-card-item";
import { SpecGrid, SpecCell } from "@/components/ui/spec-sheet";
import { SheetSection } from "@/components/ui/sheet-section";
import { ShortcutKeycaps } from "@/components/ui/keycap-hint";
import { WeeklyPlanItems } from "@/components/weekly-plan-items";
import type { getActivePlan } from "@/lib/weekly-review";
import type { MonthlyStatus, ReviewDay } from "@/lib/review-windows";
import { Countdown } from "@/components/ui/countdown";
import { ImportPromptBanner } from "@/components/import-prompt-banner";
import { ComebackChooser } from "@/components/comeback-chooser";
import type { ComebackState } from "@/lib/comeback";
import { cn } from "@/lib/utils";

type ReviewLane = "RECALL" | "RESOLVE";

interface QueueItem {
  entryId: string;
  problemId: string;
  title: string;
  number?: number | null;
  url: string;
  difficulty?: "EASY" | "MEDIUM" | "HARD" | null;
  platform: string;
  lapses: number;
  reps: number;
  family?: string | null;
  lane: ReviewLane;
  lastRating?: string | null;
  revisit?: boolean;
  mistake?: string | null;
  idea?: string | null;
  retryTomorrow?: boolean;
}

interface Snapshot {
  totalEntries: number;
  coldSolveRate: number;
  totalAttempts: number;
  leechCount: number;
}

export interface TodayData {
  queue: QueueItem[];
  resolveCount: number;
  recallCount: number;
  /** Weekly/monthly review day: the daily queue is held back. */
  reviewDay: ReviewDay;
  /** Queue reviews already logged today (local day). */
  doneToday: number;
  snapshot: Snapshot;
  overdueCount: number;
  /** Owner-only roadmap; other users get a plain empty-state hint. */
  showRoadmap?: boolean;
  /** New sign-ups who haven't imported or dismissed the import banner. */
  showImportPrompt?: boolean;
  /** Time-of-day greeting, computed on the server in the user's timezone. */
  greeting: string;
  weeklyPlan: Awaited<ReturnType<typeof getActivePlan>>;
  monthlyStatus: MonthlyStatus;
  lastMock: { solved: number; total: number } | null;
  /** Back after a break: the welcome prompt, today's unfinished revision session, or ramp-up. */
  comeback: ComebackState;
  /** A revision session stands in for this week's review. */
  weeklyCovered: boolean;
}

function MonthlyTile({ status, lastMock }: { status: MonthlyStatus; lastMock: TodayData["lastMock"] }) {
  const locked = status.state === "locked";
  return (
    <div className="flex min-w-0 flex-col justify-between bg-surface p-5">
      <div>
        <div className="flex items-center justify-between gap-2">
          <h2 className="type-heading text-foreground">Monthly mock</h2>
          {lastMock ? (
            <span className="type-caption tabular-nums">
              Last: {lastMock.solved}/{lastMock.total} cold
            </span>
          ) : (
            <Clock3 className="h-4 w-4 text-ink-3" />
          )}
        </div>
        <p className="mt-2 type-caption leading-relaxed">
          Five blind problems, timed. No labels, no hints. Opens on the last day of each month.
        </p>
      </div>
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-border-subtle pt-3 type-caption">
        <span className={cn(status.state === "open" && status.overdue && "font-medium text-warn")}>
          {status.state === "locked" ? (
            <>
              Opens <Countdown to={status.opensAt} showDate={false} />
            </>
          ) : status.state === "open" ? (
            status.overdue ? "Overdue" : "Due today"
          ) : (
            "Ready"
          )}
        </span>
        <Link href="/review/monthly" className="link-arrow font-medium text-brand-ink transition-opacity duration-press ease-out hover:underline active:opacity-75">
          {locked ? "View" : "Start mock"} <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
}

/** Today's view of the weekly review: the committed plan, or a nudge to do this week's review. */
function WeeklyTile({
  plan,
  extraDoneIds,
  onReviewed,
  covered = false,
}: {
  plan: TodayData["weeklyPlan"];
  extraDoneIds?: Set<string>;
  onReviewed?: (entryId: string) => void;
  /** This week's revision session stands in for the review. */
  covered?: boolean;
}) {
  const items = plan.items;
  const done =
    items?.filter((i) => i.done || (i.entryId != null && extraDoneIds?.has(i.entryId))).length ?? 0;
  return (
    <div className="flex min-w-0 flex-col justify-between bg-surface p-5">
      <div>
        <div className="flex items-center justify-between gap-2">
          <h2 className="type-heading text-foreground">
            {items ? (plan.upcoming ? "Next week's plan" : "This week's plan") : "Weekly review"}
          </h2>
          {items ? (
            <span className="type-caption tabular-nums">
              {done} / {items.length}
            </span>
          ) : (
            <CalendarRange className="h-4 w-4 text-ink-3" />
          )}
        </div>
        {items ? (
          <div className="mt-2.5 space-y-1.5">
            <WeeklyPlanItems
              items={items}
              compact
              extraDoneIds={extraDoneIds}
              onReviewed={onReviewed}
              renderProblem={(i, isDone) => (
                <span className={cn("min-w-0 flex-1 truncate", isDone ? "text-ink-3 line-through" : "text-foreground")}>
                  {i.number != null && <span className="tabular-nums text-ink-3">{i.number}. </span>}
                  {i.title}
                </span>
              )}
            />
          </div>
        ) : (
          <p className="mt-2 type-caption leading-relaxed">
            Look back, catch what&apos;s slipping, plan three problems. About ten minutes.
          </p>
        )}
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-border-subtle pt-3 type-caption">
        <span>
          {covered && plan.reviewOpen && !plan.reviewDone ? (
            "Covered by your revision session"
          ) : plan.reviewOpen && !plan.reviewDone ? (
            "Open now"
          ) : (
            <>
              {plan.reviewDone ? "Done · next" : "Opens"} <Countdown to={plan.nextReviewAt} showDate={false} />
            </>
          )}
        </span>
        <Link href="/review/weekly" className="link-arrow font-medium text-brand-ink transition-opacity duration-press ease-out hover:underline active:opacity-75">
          {plan.reviewOpen && !plan.reviewDone && !covered ? "Start review" : "Open review"} <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
}

const COLLAPSE_MS = 250;

/** Today's revision session isn't finished: the queue waits for it. */
function RevisionInProgress({ answered, total }: { answered: number; total: number }) {
  return (
    <div className="flex flex-col gap-4 rounded-lg border border-brand-border bg-brand-tint p-5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="type-heading text-foreground">Revision session in progress</p>
        <p className="mt-1 type-caption tabular-nums">
          {answered} of {total} done. Your queue opens when you finish, at a lighter size for the next few days.
        </p>
      </div>
      <Link
        href="/review/revision"
        className="pressable btn-primary inline-flex h-[32px] shrink-0 items-center gap-1.5 self-start rounded-sm px-3 text-xs font-medium sm:self-auto"
      >
        {answered > 0 ? "Continue" : "Start"} revision <ArrowRight className="h-3 w-3" />
      </Link>
    </div>
  );
}

/** Call-out for a day the weekly/monthly review replaces the daily queue. */
function ReviewDayBanner({ day, weeklyDone }: { day: ReviewDay; weeklyDone: boolean }) {
  const parts = [
    day.weekly && { key: "weekly", label: "Weekly review", href: "/review/weekly", done: weeklyDone },
    day.monthly && { key: "monthly", label: "Monthly mock", href: "/review/monthly", done: false },
  ].filter((p): p is { key: string; label: string; href: string; done: boolean } => !!p);
  return (
    <SheetSection innerClassName="py-4">
      <div className="flex flex-col gap-4 rounded-lg border border-brand-border bg-brand-tint p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="type-heading text-foreground">
            Review day: {parts.map((p) => p.label.toLowerCase()).join(" + ")}
          </p>
          <p className="mt-1 type-caption">
            Today&apos;s daily queue is skipped so the review doesn&apos;t pile on top. Nothing is lost; due dates carry over.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {parts.map((p) => (
            <Link
              key={p.key}
              href={p.href}
              className="pressable btn-primary inline-flex h-[32px] items-center gap-1.5 rounded-sm px-3 text-xs font-medium"
            >
              {p.done ? `${p.label} (done)` : `Start ${p.label.toLowerCase()}`} <ArrowRight className="h-3 w-3" />
            </Link>
          ))}
        </div>
      </div>
    </SheetSection>
  );
}

export function TodayClient({ data }: { data: TodayData }) {
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [leavingIds, setLeavingIds] = useState<Set<string>>(new Set());
  const [overdueDismissed, setOverdueDismissed] = useState(false);
  const [overdueLeaving, setOverdueLeaving] = useState(false);

  // Collapse the card first, then drop it once siblings have slid up.
  const handleCardComplete = (entryId: string) => {
    setLeavingIds((prev) => new Set([...prev, entryId]));
    window.setTimeout(() => {
      setCompletedIds((prev) => new Set([...prev, entryId]));
    }, COLLAPSE_MS);
  };

  const { queue, resolveCount, recallCount, doneToday, snapshot, overdueCount } = data;
  const finished = queue.length > 0 || doneToday > 0;
  // Logging a review revalidates /today, so the server drops that card while it's
  // still showing its result. Keep cards we've shown until their own onComplete
  // removes them; only new arrivals come from the server list.
  const shown = useRef<QueueItem[]>(queue);
  const shownIds = new Set(shown.current.map((item) => item.entryId));
  const activeQueue = [
    ...shown.current.map((item) => queue.find((q) => q.entryId === item.entryId) ?? item),
    ...queue.filter((item) => !shownIds.has(item.entryId)),
  ].filter((item) => !completedIds.has(item.entryId));
  useEffect(() => {
    shown.current = activeQueue;
  });
  const isReviewDay = data.reviewDay.weekly || data.reviewDay.monthly;
  const { comeback } = data;
  const returning = comeback.kind === "returning";
  const estimateMinutes = recallCount * 3 + resolveCount * 25;

  return (
    <div>
      <SheetSection innerClassName="flex flex-col gap-3 py-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="type-title text-foreground">{data.greeting}</h1>
          <p className="mt-1 type-caption">
            {returning ? "Good to see you again." : "Here's what to revisit today, most urgent first."}
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          {(comeback.kind === "none" || comeback.kind === "ramp") && (
            <Link
              href="/review/revision"
              className="pressable btn-ghost inline-flex h-[34px] items-center rounded-sm px-3 text-xs font-medium"
            >
              Feeling rusty?
            </Link>
          )}
          <Link
            href="/problems"
            className="pressable btn-secondary inline-flex h-[34px] items-center rounded-sm px-3.5 text-xs font-medium"
          >
            Review catalogue
          </Link>
        </div>
      </SheetSection>

      {returning && (
        <SheetSection innerClassName="py-6">
          <ComebackChooser
            variant="welcome"
            gapDays={comeback.gapDays}
            long={comeback.long}
            overdueCount={comeback.overdueCount}
            stuckCount={comeback.stuckCount}
          />
        </SheetSection>
      )}

      {!returning && (data.reviewDay.weekly || data.reviewDay.monthly) && (
        <ReviewDayBanner day={data.reviewDay} weeklyDone={data.weeklyPlan.reviewDone} />
      )}

      {data.showImportPrompt && <ImportPromptBanner />}

      {!returning && (
      <SheetSection innerClassName="py-6" band="neutral">
        <SpecGrid columns={4}>
          <SpecCell label="Problems logged" value={snapshot.totalEntries} />
          <SpecCell
            label="Re-solved without help"
            value={snapshot.totalAttempts > 0 ? `${Math.round(snapshot.coldSolveRate * 100)}%` : "–"}
          />
          <SpecCell label="Due today" value={queue.length} />
          <SpecCell label="Stuck problems" value={snapshot.leechCount} />
        </SpecGrid>
      </SheetSection>
      )}

      {!returning && comeback.kind !== "ramp" && overdueCount > 20 && !overdueDismissed && (
        <SheetSection innerClassName="py-3">
          <div className="collapsible" data-leaving={overdueLeaving || undefined}>
            <div className="flex items-start justify-between gap-3 rounded-lg border border-warn-border bg-warn-tint px-4 py-3 text-sm text-warn">
              <p>
                <span className="font-semibold tabular-nums">{overdueCount} cards overdue.</span> Up to three
                overdue full solves are offered as quick recall each day. A miss returns to the solve queue tomorrow.
              </p>
              <button
                type="button"
                onClick={() => {
                  setOverdueLeaving(true);
                  window.setTimeout(() => setOverdueDismissed(true), COLLAPSE_MS);
                }}
                className="pressable shrink-0 rounded-xs p-1 hover:bg-surface-subtle"
                aria-label="Dismiss"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </SheetSection>
      )}

      {!returning && (
      <SheetSection innerClassName="space-y-4 py-6">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
          <h2 className="type-heading text-foreground">
            Review queue
            {comeback.kind === "ramp" && (
              <span className="ml-2 type-label text-brand-ink tabular-nums">
                Easing back in · day {comeback.rampDay} of 3
              </span>
            )}
          </h2>
          {comeback.kind !== "session" && (
            <p className="type-caption tabular-nums">
              <span className="font-semibold text-foreground">{recallCount}</span> quick recall ·{" "}
              <span className="font-semibold text-foreground">{resolveCount}</span> full re-solve · ~
              {estimateMinutes} min
            </p>
          )}
        </div>

        {comeback.kind === "session" ? (
          <RevisionInProgress answered={comeback.answered} total={comeback.total} />
        ) : activeQueue.length === 0 ? (
          <div className="idea-preview rounded-lg border border-border bg-surface-subtle/60 px-6 py-10 text-center">
            <p className="text-sm font-medium text-foreground">
              {isReviewDay ? "No daily queue today." : finished ? "Done for today." : "Nothing due today."}
            </p>
            <p className="mt-1.5 type-caption">
              {isReviewDay
                ? "Do the review above instead; your daily cards resume tomorrow."
                : finished
                ? <>Log new problems with <ShortcutKeycaps className="align-middle" /> or review the catalogue.</>
                : <>Log new problems with <ShortcutKeycaps className="align-middle" />{data.showRoadmap ? ", or work through your roadmap." : "."}</>}
            </p>
          </div>
        ) : (
          <div className="stagger-in divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface shadow-xs">
            {activeQueue.map((item) => (
              <div
                key={item.entryId}
                className="collapsible"
                data-leaving={leavingIds.has(item.entryId) || undefined}
              >
                <div>
                  {item.lane === "RECALL" ? (
                    <RecallCardItem item={item} grouped onComplete={() => handleCardComplete(item.entryId)} />
                  ) : (
                    <ReviewCardItem item={item} grouped onComplete={() => handleCardComplete(item.entryId)} />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </SheetSection>
      )}

      <SheetSection innerClassName="py-6" band="none" last>
        <div className="grid grid-cols-1 divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface shadow-xs md:grid-cols-2 md:divide-x md:divide-y-0">
          <WeeklyTile
            plan={data.weeklyPlan}
            extraDoneIds={completedIds}
            onReviewed={handleCardComplete}
            covered={data.weeklyCovered}
          />

          <MonthlyTile status={data.monthlyStatus} lastMock={data.lastMock} />
        </div>
      </SheetSection>
    </div>
  );
}
