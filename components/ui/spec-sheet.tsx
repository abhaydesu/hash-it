import * as React from "react";
import { cn } from "@/lib/utils";

/** One fact: label above, value below. Uses tabular numerals. */
export function SpecCell({
  label,
  value,
  subvalue,
  className,
  children,
}: {
  label: React.ReactNode;
  value?: React.ReactNode;
  subvalue?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col justify-between bg-surface px-4 py-3.5 sm:px-5 sm:py-4", className)}>
      <div className="type-label">{label}</div>
      <div className="type-figure mt-1.5">
        {value ?? children}
      </div>
      {subvalue != null && subvalue !== false && (
        <div className="mt-1 text-xs text-ink-2">{subvalue}</div>
      )}
    </div>
  );
}

/** Continuous bordered grid of SpecCells — gap-px draws crisp 1px hairline dividers between cells. */
export function SpecGrid({
  children,
  columns = 4,
  flush = false,
  className,
}: {
  children: React.ReactNode;
  columns?: 2 | 3 | 4 | 5;
  /** Rule the cells straight onto the page, edge to edge, instead of boxing them. Use inside a flush section. */
  flush?: boolean;
  className?: string;
}) {
  const colClass = {
    2: "grid-cols-1 sm:grid-cols-2",
    3: "grid-cols-1 sm:grid-cols-3",
    4: "grid-cols-2 lg:grid-cols-4",
    5: "grid-cols-2 lg:grid-cols-5",
  }[columns];

  return (
    <div
      className={cn(
        "spec-grid grid gap-px bg-border",
        flush ? "spec-flush [&>*]:bg-canvas" : "overflow-hidden rounded-lg border border-border shadow-xs",
        colClass,
        className
      )}
    >
      {children}
    </div>
  );
}

/** Technical-drawing caption. */
export function FigureCaption({
  fig,
  title,
  className,
}: {
  fig: string | number;
  title: string;
  className?: string;
}) {
  return (
    <p className={cn("mt-2.5 text-center type-caption", className)}>
      <span className="font-semibold text-brand-ink">Fig. {fig}.</span>{" "}
      <span>{title}</span>
    </p>
  );
}
