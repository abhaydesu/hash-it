"use client";
import React from "react";

import { useRef, useState, useTransition } from "react";
import { RefreshCw, CheckCircle2 } from "lucide-react";
import { cn, safeHref } from "@/lib/utils";
import { fetchPracticeSet } from "@/app/actions/practice-actions";

import { SheetSection } from "@/components/ui/sheet-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { PracticePattern, PracticeProblem } from "@/lib/practice";
import { lastTileSpan, packPatternGrid } from "@/lib/practice-grid";

interface ProblemSet {
  easy: PracticeProblem | null;
  medium: PracticeProblem | null;
  hard: PracticeProblem | null;
}

function ProblemCard({
  problem,
}: {
  problem: PracticeProblem;
}) {
  const [logged] = useState(problem.isLogged);
  const href = safeHref(problem.url);

  const handleLog = () => {
    window.dispatchEvent(
      new CustomEvent("open-command-bar", {
        detail: {
          problem: {
            id: problem.id,
            title: problem.title,
            difficulty: problem.difficulty,
            url: problem.url,
            patterns: [],
            topicTags: [],
          },
        },
      })
    );
  };

  return (
    <div className="flex min-w-0 flex-col justify-between rounded-lg border border-border bg-surface shadow-xs overflow-hidden">
      <div className="space-y-3 p-5">
        <div className="flex items-center justify-between gap-2">
          <Badge
            variant={
              problem.difficulty === "EASY"
                ? "easy"
                : problem.difficulty === "MEDIUM"
                  ? "medium"
                  : "hard"
            }
          >
            {problem.difficulty === "EASY"
              ? "Easy"
              : problem.difficulty === "MEDIUM"
                ? "Medium"
                : "Hard"}
          </Badge>
          {problem.number != null && (
            <span className="type-caption tabular-nums">#{problem.number}</span>
          )}
        </div>

        <div className="text-[14px] font-semibold tracking-tight text-foreground">{problem.title}</div>
      </div>
      <div className="flex gap-2 border-t border-border-subtle bg-surface-subtle/50 p-3">
        {href && (
          <Button
            variant="ink"
            size="sm"
            className="flex-1 justify-center gap-1.5"
            onClick={() => window.open(href, "_blank", "noopener,noreferrer")}
          >
            Solve
          </Button>
        )}
        {logged ? (
          <div className="flex h-[30px] flex-1 items-center justify-center gap-1.5 rounded-sm border border-positive-border bg-positive-tint text-xs font-medium text-positive">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Logged</span>
          </div>
        ) : (
          <Button
            variant="secondary"
            size="sm"
            onClick={handleLog}
            className="flex-1 justify-center"
          >
            Log problem
          </Button>
        )}
      </div>
    </div>
  );
}

// Static class maps so Tailwind can see every span it needs.
const BASE_SPAN = ["", "col-span-1", "col-span-2"];
const SM_SPAN = ["", "sm:col-span-1", "sm:col-span-2", "sm:col-span-3"];
const MD_SPAN = ["", "md:col-span-1", "md:col-span-2", "md:col-span-3", "md:col-span-4"];
const LG_SPAN = ["", "lg:col-span-1", "lg:col-span-2", "lg:col-span-3", "lg:col-span-4", "lg:col-span-5"];

export function PracticeClient({ patterns }: { patterns: PracticePattern[] }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [problemSet, setProblemSet] = useState<ProblemSet | null>(null);
  const [isPending, startTransition] = useTransition();
  const loadSeqRef = useRef(0);

  const selectedPattern = patterns.find((p) => p.id === selectedId);
  const tiles = packPatternGrid(patterns);

  const loadProblems = (patternId: string) => {
    const seq = ++loadSeqRef.current;
    setSelectedId(patternId);
    setProblemSet(null);
    startTransition(async () => {
      const set = await fetchPracticeSet(patternId);
      if (seq === loadSeqRef.current) setProblemSet(set);
    });
  };

  const shuffle = () => {
    if (!selectedId) return;
    const seq = ++loadSeqRef.current;
    const targetId = selectedId;
    startTransition(async () => {
      const set = await fetchPracticeSet(targetId);
      if (seq === loadSeqRef.current) setProblemSet(set);
    });
  };

  const problems = problemSet
    ? ([problemSet.easy, problemSet.medium, problemSet.hard].filter(Boolean) as PracticeProblem[])
    : [];

  return (
    <div>
      <SheetSection innerClassName="sheet-head">
        <h1 className="type-title text-foreground">Practice</h1>
        <p className="mt-1 type-caption">
          Pick a pattern to get an easy, a medium and a hard problem you haven&apos;t solved yet.
        </p>
      </SheetSection>

      <SheetSection innerClassName="py-6" band="none">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border shadow-xs sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {tiles.map(({ pattern, lgSpan }, i) => {
            const isSelected = selectedId === pattern.id;
            const isLast = i === tiles.length - 1;
            return (
              <button
                key={pattern.id}
                type="button"
                onClick={() => loadProblems(pattern.id)}
                className={cn(
                  "flex min-w-0 flex-col justify-between bg-surface p-3.5 text-left transition-[transform,background-color,box-shadow] duration-press ease-out hover:bg-surface-hover active:scale-[0.985] motion-reduce:active:scale-100",
                  isSelected && "bg-brand-tint ring-1 ring-inset ring-brand-border",
                  isLast && [
                    BASE_SPAN[lastTileSpan(tiles.length, 2)],
                    SM_SPAN[lastTileSpan(tiles.length, 3)],
                    MD_SPAN[lastTileSpan(tiles.length, 4)],
                  ],
                  LG_SPAN[lgSpan]
                )}
              >
                <div className="min-w-0">
                  <div className={cn("mb-1 type-label truncate", isSelected ? "text-brand-ink" : "text-ink-3")}>
                    {pattern.family}
                  </div>
                  <div className="type-heading leading-snug text-foreground">{pattern.name}</div>
                </div>
                <div className="mt-2.5 type-caption tabular-nums">
                  {pattern.problemCount} problems
                </div>
              </button>
            );
          })}
        </div>
      </SheetSection>

      {selectedPattern && (
        <SheetSection innerClassName="space-y-5 py-6" last>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="type-heading text-foreground">{selectedPattern.name}</h2>
              <p className="mt-0.5 type-caption">
                {problems.length > 0
                  ? "Solve on LeetCode, then log your attempt."
                  : isPending
                    ? "Loading problems…"
                    : "No problems found for this pattern."}
              </p>
            </div>
            {problems.length > 0 && (
              <Button
                variant="secondary"
                size="sm"
                onClick={shuffle}
                disabled={isPending}
              >
                <RefreshCw className={cn("h-3.5 w-3.5", isPending && "animate-spin")} />
                Shuffle
              </Button>
            )}
          </div>

          {isPending && problems.length === 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-36 animate-pulse rounded-lg border border-border bg-surface-subtle" />
              ))}
            </div>
          ) : problems.length > 0 ? (
            <div
              key={selectedId ?? undefined}
              className={cn("stagger-in grid grid-cols-1 gap-4 transition-opacity duration-press ease-out sm:grid-cols-3", isPending && "pointer-events-none opacity-60")}
            >
              {problems.map((p) => (
                <ProblemCard key={p.id} problem={p} />
              ))}
            </div>
          ) : null}
        </SheetSection>
      )}
    </div>
  );
}
