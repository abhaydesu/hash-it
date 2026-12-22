"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, Check, CircleCheck, ExternalLink, HelpCircle } from "lucide-react";
import { answerComebackItem, completeWarmup, finishComeback, skipWarmup } from "@/app/actions/comeback-actions";
import type { RevisionItem, RevisionSession, SweepOutcome } from "@/lib/comeback";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SheetSection } from "@/components/ui/sheet-section";
import { SpecGrid, SpecCell } from "@/components/ui/spec-sheet";
import { cn, formatDifficulty, safeHref } from "@/lib/utils";

const DAY_MS = 86_400_000;

const GUT: Array<{ value: "GOT_IT" | "FUZZY" | "BLANK"; label: string; hint: string }> = [
  { value: "GOT_IT", label: "Got it", hint: "Could code it" },
  { value: "FUZZY", label: "Fuzzy", hint: "Rough idea" },
  { value: "BLANK", label: "Blank", hint: "Nothing came back" },
];

function backIn(nextDue: string | null): string {
  if (!nextDue) return "";
  const days = Math.max(1, Math.round((Date.parse(nextDue) - Date.now()) / DAY_MS));
  return days <= 1 ? "Back tomorrow." : `Back in ${days} days.`;
}

function resultLine(outcome: SweepOutcome, nextDue: string | null) {
  if (outcome === "GOT_IT") return `Still there. ${backIn(nextDue)}`;
  if (outcome === "FUZZY") return `Partly there. Read your notes above. ${backIn(nextDue)}`;
  return `Read your notes above to refresh it. ${backIn(nextDue)}`;
}

function SweepCard({
  item,
  sessionId,
  onAnswered,
  onNext,
  isLast,
}: {
  item: RevisionItem;
  sessionId: string;
  onAnswered: (entryId: string, outcome: SweepOutcome, nextDue: string | null) => void;
  onNext: () => void;
  isLast: boolean;
}) {
  const [gut, setGut] = useState<SweepOutcome | null>(item.outcome);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const revealed = gut != null;

  const submit = (outcome: SweepOutcome) => {
    setError(null);
    startTransition(async () => {
      try {
        const res = await answerComebackItem({ sessionId, entryId: item.entryId, outcome });
        onAnswered(item.entryId, res.outcome as SweepOutcome, res.nextDue ? new Date(res.nextDue).toISOString() : null);
      } catch {
        setError("Couldn't save that answer. Try again.");
      }
    });
  };

  return (
    <article className="overflow-hidden rounded-lg border border-border bg-surface shadow-xs">
      <ProblemHeader item={item} />
      <div className="space-y-4 p-5">
        {!revealed ? (
          <div className="space-y-3">
            <p className="text-sm text-ink-2">Think through the approach and the trap. How much comes back?</p>
            <div className="grid grid-cols-3 gap-2 sm:flex">
              {GUT.map((g) => (
                <button
                  key={g.value}
                  type="button"
                  disabled={isPending}
                  onClick={() => {
                    setGut(g.value);
                    // A gut "got it" is checked against the notes first. Fuzzy and blank need no check.
                    if (g.value !== "GOT_IT") submit(g.value);
                  }}
                  className="pressable flex flex-col items-start rounded-sm border border-border-strong bg-surface px-3 py-2 text-left shadow-xs hover:border-brand-border hover:bg-surface-hover sm:min-w-32"
                >
                  <span className="text-xs font-medium text-foreground">{g.label}</span>
                  <span className="text-[11px] text-ink-2">{g.hint}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            <Notes item={item} />

            {item.outcome ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className={cn("flex items-center gap-1.5 text-xs", item.outcome === "GOT_IT" ? "text-positive" : "text-ink-2")}>
                  {item.outcome === "GOT_IT" && <Check className="h-3.5 w-3.5" />}
                  {resultLine(item.outcome, item.nextDue)}
                </p>
                <Button variant="primary" size="sm" onClick={onNext}>
                  {isLast ? "Finish" : "Next"} <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                </Button>
              </div>
            ) : gut === "GOT_IT" ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-ink-2">Check against your notes. Did it match?</span>
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm" disabled={isPending} onClick={() => submit("FUZZY")}>
                    Not quite
                  </Button>
                  <Button variant="primary" size="sm" disabled={isPending} onClick={() => submit("GOT_IT")}>
                    Matched
                  </Button>
                </div>
              </div>
            ) : isPending ? (
              <p className="text-xs text-ink-2">Saving…</p>
            ) : (
              error && (
                <Button variant="secondary" size="sm" onClick={() => gut && submit(gut)}>
                  Retry
                </Button>
              )
            )}
            {error && <p className="text-xs text-danger">{error}</p>}
          </>
        )}
      </div>
    </article>
  );
}

function ProblemHeader({ item }: { item: RevisionItem }) {
  const diff = formatDifficulty(item.difficulty);
  const href = safeHref(item.url);
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-border-subtle px-5 py-4">
      <Badge variant={diff.variant}>{diff.label}</Badge>
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-w-0 items-center gap-1 type-heading text-foreground transition-colors hover:text-brand-ink"
        >
          {item.number != null && <span className="tabular-nums text-ink-3">{item.number}.</span>}
          <span className="truncate">{item.title}</span>
          <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
        </a>
      ) : (
        <span className="type-heading text-foreground">{item.title}</span>
      )}
    </div>
  );
}

function Notes({ item }: { item: RevisionItem }) {
  return (
    <div className="idea-preview space-y-2 border-l-2 border-border-strong pl-3.5 text-xs">
      {item.patterns.length > 0 && <div className="type-label text-ink-3">{item.patterns.join(" · ")}</div>}
      <div>
        <span className="type-label text-ink-3">Idea</span>
        <p className="mt-0.5 whitespace-pre-wrap text-foreground">{item.idea || "No idea note."}</p>
      </div>
      <div>
        <span className="type-label text-ink-3">Trap</span>
        <p className="mt-0.5 whitespace-pre-wrap font-mono text-foreground">{item.mistake || "No mistake note."}</p>
      </div>
    </div>
  );
}

const WARMUP_RESULT: Record<SweepOutcome, string> = {
  GOT_IT: "Solved cold. Your hands still know it.",
  FUZZY: "Solved with a hint. Worth a look at your notes above.",
  BLANK: "That's what warm-ups are for. Your notes are above.",
};

/** The warm-up: one easy problem, re-solved from scratch, no timer. Logged as a normal re-solve. */
function WarmupCard({
  item,
  sessionId,
  onAnswered,
  onSkipped,
  onNext,
  isLast,
}: {
  item: RevisionItem;
  sessionId: string;
  onAnswered: (entryId: string, outcome: SweepOutcome, nextDue: string | null) => void;
  onSkipped: (entryId: string) => void;
  onNext: () => void;
  isLast: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const record = (status: "SOLVED_UNAIDED" | "SOLVED_WITH_HELP" | "ATTEMPTED_FAILED") => {
    setError(null);
    startTransition(async () => {
      try {
        const res = await completeWarmup({ sessionId, entryId: item.entryId, status });
        onAnswered(item.entryId, res.outcome as SweepOutcome, res.nextDue ? new Date(res.nextDue).toISOString() : null);
      } catch {
        setError("Couldn't save that. Try again.");
      }
    });
  };

  const skip = () =>
    startTransition(async () => {
      try {
        await skipWarmup({ sessionId, entryId: item.entryId });
        onSkipped(item.entryId);
      } catch {
        setError("Couldn't skip. Try again.");
      }
    });

  return (
    <article className="overflow-hidden rounded-lg border border-border bg-surface shadow-xs">
      <ProblemHeader item={item} />
      <div className="space-y-4 p-5">
        {!item.outcome ? (
          <>
            <p className="text-sm text-ink-2">
              Open it and write the solution from scratch. There&apos;s no timer, so take as long as you need. Then
              say how it went.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button variant="outcome-good" size="sm" disabled={isPending} onClick={() => record("SOLVED_UNAIDED")}>
                <Check className="mr-1.5 h-3.5 w-3.5" /> Solved cold
              </Button>
              <Button variant="outcome-hard" size="sm" disabled={isPending} onClick={() => record("SOLVED_WITH_HELP")}>
                <HelpCircle className="mr-1.5 h-3.5 w-3.5" /> Used a hint
              </Button>
              <Button variant="outcome-again" size="sm" disabled={isPending} onClick={() => record("ATTEMPTED_FAILED")}>
                <AlertCircle className="mr-1.5 h-3.5 w-3.5" /> Saw the solution
              </Button>
            </div>
            <div className="flex justify-between gap-3 border-t border-border-subtle pt-3">
              <span className="type-caption">Not in the mood to code? Go straight to the recall sweep.</span>
              <button
                type="button"
                disabled={isPending}
                onClick={skip}
                className="type-caption shrink-0 font-medium text-brand-ink underline-offset-2 hover:underline"
              >
                Skip warm-up
              </button>
            </div>
          </>
        ) : (
          <>
            {item.outcome !== "GOT_IT" && <Notes item={item} />}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className={cn("flex items-center gap-1.5 text-xs", item.outcome === "GOT_IT" ? "text-positive" : "text-ink-2")}>
                {item.outcome === "GOT_IT" && <Check className="h-3.5 w-3.5" />}
                {WARMUP_RESULT[item.outcome]} {backIn(item.nextDue)}
              </p>
              <Button variant="primary" size="sm" onClick={onNext}>
                {isLast ? "Finish" : "On to the sweep"} <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Button>
            </div>
          </>
        )}
        {error && <p className="text-xs text-danger">{error}</p>}
      </div>
    </article>
  );
}

const WARMUP_SUMMARY: Record<SweepOutcome, string> = {
  GOT_IT: "solved cold",
  FUZZY: "solved with a hint",
  BLANK: "saw the solution",
};

function Summary({ session }: { session: RevisionSession }) {
  const answered = session.items.filter((i) => i.outcome && i.phase === "SWEEP");
  const count = (o: SweepOutcome) => answered.filter((i) => i.outcome === o).length;
  const warmup = session.items.find((i) => i.phase === "WARMUP" && i.outcome);
  return (
    <div className="space-y-5">
      <div className="flex items-start gap-2.5 rounded-lg border border-positive-border bg-positive-tint px-4 py-3 text-sm text-foreground">
        <CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-positive" />
        <span>
          <span className="font-medium">You&apos;re back in.</span>{" "}
          {answered.length > 0 || warmup
            ? "Whatever stuck is pushed out. Whatever slipped comes back over the next two days, inside a lighter queue."
            : "Your queue is set up to ease you back in."}
        </span>
      </div>

      {answered.length > 0 && (
        <SpecGrid columns={3}>
          <SpecCell label="Still there" value={count("GOT_IT")} />
          <SpecCell label="Fuzzy" value={count("FUZZY")} />
          <SpecCell label="Blank" value={count("BLANK")} />
        </SpecGrid>
      )}

      <ul className="space-y-1.5 text-sm text-ink-2">
        {warmup?.outcome && (
          <li>
            Warm-up: <span className="font-medium text-foreground">{warmup.title}</span>,{" "}
            {WARMUP_SUMMARY[warmup.outcome]}. It counts as today&apos;s re-solve.
          </li>
        )}
        {session.spreadCount > 0 && (
          <li>
            The other <span className="font-medium tabular-nums text-foreground">{session.spreadCount}</span> due
            problems are spread over the coming days, starting today. Only their due dates moved.
          </li>
        )}
        <li>Today&apos;s queue is 40% of its usual size, tomorrow&apos;s 60%, the day after 80%. Then it&apos;s back to normal.</li>
      </ul>

      <Link
        href="/today"
        className="pressable btn-primary inline-flex h-[34px] items-center gap-1.5 rounded-sm px-3.5 text-xs font-medium"
      >
        Go to today <ArrowRight className="h-3 w-3" />
      </Link>
    </div>
  );
}

export function RevisionSessionClient({ session: initial }: { session: RevisionSession }) {
  const router = useRouter();
  const [session, setSession] = useState(initial);
  const firstOpen = session.items.findIndex((i) => !i.outcome);
  const [index, setIndex] = useState(firstOpen === -1 ? session.items.length : firstOpen);
  const [ending, startEnding] = useTransition();
  const done = session.completed || index >= session.items.length;

  const warmups = session.items.filter((i) => i.phase === "WARMUP");
  const sweeps = session.items.filter((i) => i.phase === "SWEEP");
  const current = done ? null : session.items[index];
  const inPhase = current?.phase === "WARMUP" ? warmups : sweeps;
  const phaseIndex = current ? inPhase.findIndex((i) => i.entryId === current.entryId) : 0;
  const answered = session.items.filter((i) => i.outcome).length;

  const onAnswered = (entryId: string, outcome: SweepOutcome, nextDue: string | null) =>
    setSession((prev) => ({
      ...prev,
      items: prev.items.map((i) => (i.entryId === entryId ? { ...i, outcome, nextDue } : i)),
    }));

  const onSkipped = (entryId: string) => {
    setSession((prev) => {
      const items = prev.items.filter((i) => i.entryId !== entryId);
      return { ...prev, items, completed: prev.completed || items.length === 0 || items.every((i) => i.outcome) };
    });
    router.refresh();
  };

  const onNext = () => {
    const next = index + 1;
    setIndex(next);
    if (next >= session.items.length) {
      setSession((prev) => ({ ...prev, completed: true }));
      router.refresh();
    }
  };

  const endEarly = () =>
    startEnding(async () => {
      await finishComeback({ sessionId: session.id });
      setSession((prev) => ({ ...prev, completed: true }));
      router.refresh();
    });

  return (
    <div>
      <SheetSection innerClassName="sheet-head">
        <h1 className="type-title text-foreground">Revision session</h1>
        <p className="mt-1 type-caption">
          {session.choice === "STUCK"
            ? "One easy solve to warm up, then a quick recall pass over the problems you were stuck on."
            : "One easy solve to warm up, then a quick recall sweep over what came due."}
        </p>
      </SheetSection>

      <SheetSection innerClassName="space-y-4 py-6" last>
        {done ? (
          <Summary session={session} />
        ) : (
          current && (
            <>
              {/* One count on screen: the position within this part. The bar below carries the
                  overall progress, warm-up included, so the two never read as different totals. */}
              <h2 className="type-heading text-foreground">
                {current.phase === "WARMUP" ? "Warm-up" : session.choice === "STUCK" ? "Stuck problems" : "Recall sweep"}
                {current.phase === "SWEEP" && (
                  <span className="ml-2 type-caption tabular-nums">
                    {phaseIndex + 1} of {inPhase.length}
                  </span>
                )}
              </h2>
              <div
                className="h-1 overflow-hidden rounded-full bg-surface-subtle"
                role="progressbar"
                aria-label="Session progress"
                aria-valuemin={0}
                aria-valuemax={session.items.length}
                aria-valuenow={answered}
              >
                <div
                  className="h-full origin-left bg-brand transition-transform duration-modal ease-out motion-reduce:transition-none"
                  style={{ transform: `scaleX(${session.items.length > 0 ? answered / session.items.length : 0})` }}
                />
              </div>
              {current.phase === "WARMUP" ? (
                <p className="type-caption">One easy problem you&apos;ve solved cleanly before, to get your hands moving again.</p>
              ) : (
                current.entryId === sweeps[0]?.entryId && (
                  <p className="type-caption">Now the quick part: titles only, recall the idea, check your notes.</p>
                )
              )}
              {current.phase === "WARMUP" ? (
                <WarmupCard
                  key={current.entryId}
                  item={current}
                  sessionId={session.id}
                  onAnswered={onAnswered}
                  onSkipped={onSkipped}
                  onNext={onNext}
                  isLast={index === session.items.length - 1}
                />
              ) : (
              <SweepCard
                key={current.entryId}
                item={current}
                sessionId={session.id}
                onAnswered={onAnswered}
                onNext={onNext}
                isLast={index === session.items.length - 1}
              />
              )}
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={ending}
                  onClick={endEarly}
                  className="type-caption underline-offset-2 hover:text-foreground hover:underline"
                >
                  {ending ? "Ending…" : "End session here. Unanswered ones stay in your queue."}
                </button>
              </div>
            </>
          )
        )}
      </SheetSection>
    </div>
  );
}
