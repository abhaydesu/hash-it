"use client";
import React from "react";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, AlertCircle, HelpCircle, Clock, Check } from "lucide-react";
import { recordReviewAttempt } from "@/app/actions/entry-actions";
import { cn, formatDifficulty, safeHref } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAlertDialog } from "@/components/ui/alert-dialog";

interface ReviewQueueItem {
  entryId: string;
  problemId: string;
  title: string;
  number?: number | null;
  url: string;
  difficulty?: "EASY" | "MEDIUM" | "HARD" | null;
  platform: string;
  lapses: number;
  reps: number;
  mistake?: string | null;
  idea?: string | null;
  family?: string | null;
}

interface ReviewCardItemProps {
  item: ReviewQueueItem;
  grouped?: boolean;
  onComplete: () => void;
}

export function ReviewCardItem({ item, grouped = false, onComplete }: ReviewCardItemProps) {
  const [minutes, setMinutes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [minutesMissing, setMinutesMissing] = useState(false);
  const [shakeCount, setShakeCount] = useState(0);
  const minutesRef = useRef<HTMLInputElement>(null);

  // Runs after commit so React's className update can't strip the class mid-shake;
  // the reflow restarts the animation on repeat attempts.
  useEffect(() => {
    const input = minutesRef.current;
    if (!shakeCount || !input) return;
    input.classList.remove("shake");
    void input.offsetWidth;
    input.classList.add("shake");
    input.focus();
  }, [shakeCount]);

  const [result, setResult] = useState<{
    rating: string;
    nextDue: Date;
    family?: string | null;
    difficulty?: string | null;
  } | null>(null);
  const { showAlert, alertDialog } = useAlertDialog();

  const difficultyLabel =
    item.difficulty === "EASY"
      ? "Easy"
      : item.difficulty === "HARD"
        ? "Hard"
        : item.difficulty === "MEDIUM"
          ? "Medium"
          : null;

  const handleOutcome = async (status: "SOLVED_UNAIDED" | "SOLVED_WITH_HELP" | "ATTEMPTED_FAILED") => {
    const trimmedMinutes = minutes.trim();
    const parsedMinutes = trimmedMinutes === "" ? null : Number.parseInt(trimmedMinutes, 10);
    if (status !== "ATTEMPTED_FAILED" && parsedMinutes === null) {
      // Point at the field instead of interrupting with a dialog.
      setMinutesMissing(true);
      setShakeCount((n) => n + 1);
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await recordReviewAttempt({
        entryId: item.entryId,
        status,
        minutes: parsedMinutes,
        usedHint: status === "SOLVED_WITH_HELP",
        fromQueue: true,
      });
      setResult({
        rating: res.rating,
        nextDue: new Date(res.nextDue),
        family: item.family,
        difficulty: difficultyLabel,
      });
      setTimeout(() => onComplete(), 2500);
    } catch (err) {
      console.error("Failed to record attempt", err);
      showAlert("Failed to record review. See console.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (result) {
    const daysUntil = Math.round((result.nextDue.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    const diff = formatDifficulty(item.difficulty);
    return (
      <article className={cn("idea-preview bg-surface p-5", !grouped && "rounded-lg border border-border shadow-xs")}>
        <div className="flex items-center gap-2 type-heading text-foreground">
          <Check className="icon-pop h-4 w-4 shrink-0 text-positive" />
          {item.title}
        </div>
        <p className="mt-2 type-caption">
          Next review in{" "}
          <span className="font-semibold text-foreground tabular-nums">
            {daysUntil} day{daysUntil !== 1 ? "s" : ""}
          </span>
          {result.family ? `. Pattern family: ${result.family}` : ""}
          {result.difficulty ? `. Difficulty: ${result.difficulty}` : ""}.
        </p>
        {result.difficulty && (
          <div className="mt-2.5">
            <Badge variant={diff.variant}>{diff.label}</Badge>
          </div>
        )}
        {alertDialog}
      </article>
    );
  }

  const href = safeHref(item.url) || `/problems/${item.entryId}`;
  const diff = formatDifficulty(item.difficulty);
  const platformName =
    item.platform === "LEETCODE"
      ? "LeetCode"
      : item.platform === "GFG"
        ? "GeeksforGeeks"
        : item.platform;

  return (
    <article className={cn("bg-surface", !grouped && "overflow-hidden rounded-lg border border-border shadow-xs")}>
      <div className="flex items-start justify-between gap-3 border-b border-border-subtle px-5 py-3.5">
        <div className="min-w-0">
          <div className="type-label mb-1 flex flex-wrap items-center gap-2 tabular-nums">
            {item.number != null && <span>#{item.number}</span>}
            <span>{platformName}</span>
            {item.lapses >= 3 && (
              <Badge variant="overdue" className="gap-1">
                <AlertTriangle className="h-3 w-3" /> Stuck
              </Badge>
            )}
          </div>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="type-heading text-foreground transition-colors duration-press ease-out hover:text-brand-ink"
          >
            {item.title}
          </a>
        </div>
        {item.difficulty && <Badge variant={diff.variant}>{diff.label}</Badge>}
      </div>

      <div className="space-y-4 p-5">
        {item.lapses >= 3 && item.mistake && (
          <div className="rounded-md border border-warn-border bg-warn-tint px-3.5 py-2.5">
            <div className="type-label mb-1 flex items-center gap-1.5 text-warn">
              <AlertCircle className="h-3.5 w-3.5" /> Previous mistake
            </div>
            <div className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-foreground">
              {item.mistake}
            </div>
          </div>
        )}

        <p className="type-caption">
          Solve this problem on {platformName}, then record
          your outcome.
        </p>

        <div>
          <div className="flex items-center gap-2.5">
            <Clock className="h-4 w-4 shrink-0 text-ink-3" />
            <input
              ref={minutesRef}
              type="number"
              min="0"
              placeholder="Minutes taken"
              value={minutes}
              onChange={(e) => {
                setMinutes(e.target.value);
                if (e.target.value.trim()) setMinutesMissing(false);
              }}
              onAnimationEnd={(e) => e.currentTarget.classList.remove("shake")}
              aria-invalid={minutesMissing || undefined}
              className={cn(
                "h-[34px] w-full max-w-xs rounded-sm border bg-surface px-3 text-sm tabular-nums text-foreground shadow-xs placeholder:text-ink-3 transition-[border-color,box-shadow] duration-press ease-out focus-visible:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/25",
                minutesMissing ? "border-danger" : "border-border-strong"
              )}
              disabled={isSubmitting}
            />
          </div>
          {minutesMissing && (
            <p className="idea-preview mt-1.5 pl-6 text-xs text-danger">
              Enter minutes spent to mark as solved.
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <Button
            type="button"
            variant="outcome-good"
            size="md"
            disabled={isSubmitting}
            onClick={() => handleOutcome("SOLVED_UNAIDED")}
            className="w-full justify-center"
          >
            <Check className="h-3.5 w-3.5" /> Solved cold
          </Button>
          <Button
            type="button"
            variant="outcome-hard"
            size="md"
            disabled={isSubmitting}
            onClick={() => handleOutcome("SOLVED_WITH_HELP")}
            className="w-full justify-center"
          >
            <HelpCircle className="h-3.5 w-3.5" /> Used hint
          </Button>
          <Button
            type="button"
            variant="outcome-failed"
            size="md"
            disabled={isSubmitting}
            onClick={() => handleOutcome("ATTEMPTED_FAILED")}
            className="w-full justify-center"
          >
            <AlertCircle className="h-3.5 w-3.5" /> Saw solution
          </Button>
        </div>
      </div>
      {alertDialog}
    </article>
  );
}
