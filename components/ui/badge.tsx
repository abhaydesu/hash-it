import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?:
    | "default"
    | "outline"
    | "pattern"
    | "flag"
    | "easy"
    | "medium"
    | "hard"
    | "status-unaided"
    | "status-help"
    | "status-failed"
    | "overdue"
    | "recall";
}

/**
 * Quiet semantic badges. Difficulty uses restrained tint + translucent hairline.
 */
function Badge({ className, variant = "default", ...props }: BadgeProps) {
  const styles: Record<NonNullable<BadgeProps["variant"]>, string> = {
    default: "border border-border bg-surface-subtle text-ink-2",
    outline: "border border-border bg-surface text-ink-2",
    pattern: "border border-border bg-surface-subtle text-ink-2",
    flag: "border border-border-strong bg-surface text-foreground",
    easy: "border border-positive-border bg-positive-tint text-easy",
    medium: "border border-warn-border bg-warn-tint text-medium",
    hard: "border border-danger-border bg-danger-tint text-hard",
    "status-unaided": "border border-positive-border bg-positive-tint text-positive",
    "status-help": "border border-brand-border bg-brand-tint text-brand-ink",
    "status-failed": "border border-danger-border bg-danger-tint text-danger",
    overdue: "border border-warn-border bg-warn-tint text-warning",
    recall: "border border-brand-border bg-brand-tint text-recall",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-xs px-2 py-0.5 text-[11px] font-medium tracking-tight",
        styles[variant],
        className
      )}
      {...props}
    />
  );
}

export { Badge };
