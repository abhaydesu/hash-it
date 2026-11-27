"use client";

import React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export type WizardPhase = "brief" | "compose" | "load" | "map" | "review" | "assign" | "confirm";

const STEPS: Array<{ id: WizardPhase; label: string }> = [
  { id: "brief", label: "Overview" },
  { id: "compose", label: "Get the CSV" },
  { id: "load", label: "Upload" },
  { id: "map", label: "Columns" },
  { id: "review", label: "Review" },
  { id: "assign", label: "Status" },
  { id: "confirm", label: "Commit" },
];

const ORDER: Record<WizardPhase, number> = STEPS.reduce(
  (acc, s, i) => ({ ...acc, [s.id]: i }),
  {} as Record<WizardPhase, number>
);

export function WizardStepper({
  current,
  onJump,
  furthestReached,
}: {
  current: WizardPhase;
  onJump?: (phase: WizardPhase) => void;
  furthestReached: WizardPhase;
}) {
  const currentIdx = ORDER[current];
  const maxIdx = ORDER[furthestReached];

  return (
    <ol className="grid grid-cols-7 gap-0 overflow-hidden rounded-lg border border-border bg-surface shadow-xs">
      {STEPS.map((step, idx) => {
        const isCurrent = idx === currentIdx;
        const isCompleted = idx < currentIdx;
        const isReachable = idx <= maxIdx;

        return (
          <li key={step.id} className={cn(idx > 0 && "border-l border-border")}>
            <button
              type="button"
              disabled={!isReachable || !onJump}
              onClick={() => isReachable && onJump?.(step.id)}
              className={cn(
                "group flex w-full flex-col items-center gap-1 px-2 py-2.5 text-left transition-colors sm:items-start sm:px-3",
                isCurrent && "bg-brand-tint/70",
                !isCurrent && isReachable && "hover:bg-surface-hover",
                !isReachable && "cursor-not-allowed opacity-50"
              )}
              aria-current={isCurrent ? "step" : undefined}
            >
              <div className="flex items-center gap-1.5">
                <span
                  className={cn(
                    "flex h-4 w-4 items-center justify-center rounded-xs border text-[10px] font-medium tabular-nums",
                    isCurrent && "border-brand bg-brand text-white",
                    isCompleted && "border-positive-border bg-positive-tint text-positive",
                    !isCurrent && !isCompleted && "border-border-strong bg-surface-subtle text-ink-3"
                  )}
                >
                  {isCompleted ? <Check className="icon-pop h-2.5 w-2.5" /> : idx + 1}
                </span>
                <span
                  className={cn(
                    "type-label hidden sm:inline",
                    isCurrent ? "text-ink-1" : "text-ink-2"
                  )}
                >
                  {step.label}
                </span>
              </div>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export const wizardOrder = ORDER;
