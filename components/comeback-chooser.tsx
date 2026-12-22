"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { startComeback } from "@/app/actions/comeback-actions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Choice = "GUIDED" | "STUCK" | "SELF";
type Backlog = "SPREAD" | "KEEP";

export interface ComebackChooserProps {
  gapDays: number;
  long: boolean;
  overdueCount: number;
  stuckCount: number;
  /** "welcome": shown on /today after a break. "rusty": started by the user any time. */
  variant: "welcome" | "rusty";
}

function OptionCard({
  selected,
  onSelect,
  title,
  tag,
  children,
}: {
  selected: boolean;
  onSelect: () => void;
  title: string;
  tag?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "pressable flex w-full flex-col items-start gap-1 rounded-md border px-4 py-3 text-left",
        selected
          ? "border-brand-border bg-brand-tint"
          : "border-border-strong bg-surface hover:border-brand-border hover:bg-surface-hover",
      )}
    >
      <span className="flex items-center gap-2 text-sm font-medium text-foreground">
        <span
          aria-hidden
          className={cn(
            "inline-block h-3 w-3 shrink-0 rounded-full border transition-[border-width,border-color] duration-press ease-out",
            selected ? "border-[4px] border-brand bg-surface" : "border-border-strong bg-surface",
          )}
        />
        {title}
        {tag && <span className="type-label text-brand-ink">{tag}</span>}
      </span>
      <span className="pl-5 text-xs leading-relaxed text-ink-2">{children}</span>
    </button>
  );
}

function heading(variant: ComebackChooserProps["variant"], gapDays: number, long: boolean) {
  if (variant === "rusty") {
    return {
      title: "Feeling rusty?",
      body: "Take a short revision session before the regular queue. Your queue runs lighter for the next three days.",
    };
  }
  if (long) {
    return {
      title: "Welcome back.",
      body: `It's been ${gapDays} days, which is a long break. Some revision first is worth it. How do you want to do it?`,
    };
  }
  return {
    title: "Welcome back.",
    body: `It's been ${gapDays} days. Ease in with a short revision session instead of jumping straight into the queue.`,
  };
}

export function ComebackChooser({ gapDays, long, overdueCount, stuckCount, variant }: ComebackChooserProps) {
  const router = useRouter();
  const [choice, setChoice] = useState<Choice>("GUIDED");
  const [backlog, setBacklog] = useState<Backlog>("SPREAD");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const offerStuck = long && stuckCount > 0;
  const copy = heading(variant, gapDays, long);

  const start = () => {
    setError(null);
    startTransition(async () => {
      try {
        const result = await startComeback({ choice, backlog: overdueCount > 0 ? backlog : "KEEP" });
        if (result.choice === "SELF" || result.sessionItems === 0) {
          router.push("/today");
          router.refresh();
        } else {
          router.push("/review/revision");
        }
      } catch {
        setError("Couldn't start that. Try again.");
      }
    });
  };

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-xs">
      <div className="border-b border-border-subtle bg-brand-tint/60 px-5 py-5">
        <h2 className="type-subtitle text-foreground">{copy.title}</h2>
        <p className="mt-1.5 max-w-prose text-sm leading-relaxed text-ink-2">{copy.body}</p>
      </div>

      <div className="space-y-5 p-5">
        <fieldset className="space-y-2" role="radiogroup" aria-label="How to revise">
          <legend className="type-label mb-2">How to revise</legend>
          <OptionCard selected={choice === "GUIDED"} onSelect={() => setChoice("GUIDED")} title="Guided revision" tag="Recommended">
            Warm up by re-solving one easy problem you know, then a quick recall sweep over what came due. About
            20 minutes. You can skip the warm-up.
          </OptionCard>
          {offerStuck && (
            <OptionCard selected={choice === "STUCK"} onSelect={() => setChoice("STUCK")} title="Problems I was stuck on">
              Warm up with one easy solve, then go back over the problems you struggled with before the break.
            </OptionCard>
          )}
          <OptionCard selected={choice === "SELF"} onSelect={() => setChoice("SELF")} title="I'll revise my own way">
            Skip the session. Revise however you like. Your queue starts light and builds back up over three days.
          </OptionCard>
        </fieldset>

        {overdueCount > 0 && (
          <fieldset className="space-y-2" role="radiogroup" aria-label="Pending problems">
            <legend className="type-label mb-2">
              {variant === "rusty" ? "Problems already due" : "Problems that came due while you were away"}
            </legend>
            <OptionCard
              selected={backlog === "SPREAD"}
              onSelect={() => setBacklog("SPREAD")}
              title="Spread them over the coming days"
              tag="Recommended"
            >
              They come back a few at a time. Only due dates move. Nothing is reset or marked as forgotten.
            </OptionCard>
            <OptionCard selected={backlog === "KEEP"} onSelect={() => setBacklog("KEEP")} title="Leave them as they are">
              They stay overdue and come back most overdue first, within your daily limits.
            </OptionCard>
          </fieldset>
        )}

        <div className="flex flex-col gap-3 border-t border-border-subtle pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="type-caption">
            For three days your daily queue runs at 40%, then 60%, then 80% of its usual size.
          </p>
          <Button variant="primary" size="sm" disabled={isPending} onClick={start} className="shrink-0">
            {isPending ? "Starting…" : choice === "SELF" ? "Go to my queue" : "Start revision"}
            {!isPending && <ArrowRight className="ml-1.5 h-3.5 w-3.5" />}
          </Button>
        </div>
        {error && <p className="text-xs text-danger">{error}</p>}
      </div>
    </div>
  );
}
