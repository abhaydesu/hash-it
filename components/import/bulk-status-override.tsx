"use client";

import React, { useMemo } from "react";
import { SolveStatus } from "@prisma/client";
import { Check, X, Minus, HelpCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DryRunRow } from "@/app/actions/import-actions";

export type OverrideMode = "CSV" | "ALL_COLD" | "ALL_HELP" | "PER_ROW";

const MODES: Array<{
  id: OverrideMode;
  label: string;
  hint: string;
  effect: string;
}> = [
  {
    id: "CSV",
    label: "Keep from CSV",
    hint: "Uses the Status column, if any.",
    effect: "Rows with a blank Status behave like cold — long intervals, late in the spread.",
  },
  {
    id: "ALL_COLD",
    label: "All Solved cold",
    hint: "Mark every row as unaided.",
    effect: "Starts on the long end of the curve. Rows land later in the 60-day spread.",
  },
  {
    id: "ALL_HELP",
    label: "All Used hint",
    hint: "Mark every row as needing a hint.",
    effect: "Starts on the shorter end of the curve. Rows surface sooner in the spread.",
  },
  {
    id: "PER_ROW",
    label: "Classify per row",
    hint: "Pick solved cold / used hint / saw solution on each.",
    effect: "Each row gets its own starting interval. Saw-solution rows land first, then hint, then cold.",
  },
];

export interface BulkStatusOverrideProps {
  rows: DryRunRow[];
  mode: OverrideMode;
  perRow: Record<number, SolveStatus>;
  onModeChange: (mode: OverrideMode) => void;
  onPerRowChange: (rowIndex: number, status: SolveStatus) => void;
}

export function BulkStatusOverride({
  rows,
  mode,
  perRow,
  onModeChange,
  onPerRowChange,
}: BulkStatusOverrideProps) {
  const perRowSummary = useMemo(() => {
    if (mode !== "PER_ROW") return null;
    let cold = 0;
    let help = 0;
    let failed = 0;
    for (const row of rows) {
      const s = perRow[row.rowIndex] ?? row.parsedStatus;
      if (s === SolveStatus.SOLVED_UNAIDED) cold++;
      else if (s === SolveStatus.SOLVED_WITH_HELP) help++;
      else failed++;
    }
    return { cold, help, failed, total: rows.length };
  }, [mode, rows, perRow]);

  return (
    <div className="space-y-4">
      <div>
        <span className="block font-semibold text-ink-1">Status assignment</span>
        <span className="type-caption">
          Decide how each imported row is marked before it enters the review schedule.
        </span>
      </div>

      <div className="rounded-md border border-border bg-surface-subtle/60 p-3.5 text-[11px] leading-relaxed text-ink-2">
        <span className="mb-0.5 block font-medium text-ink-1">
          How this shapes your queue
        </span>
        Every import is spread over the next ~60 days so the queue doesn&apos;t flood. Within that
        spread, <span className="font-mono text-ink-1">saw-solution</span> rows come up first,{" "}
        <span className="font-mono text-ink-1">used-hint</span> next, and <span className="font-mono text-ink-1">cold</span>{" "}
        rows sit at the back with the longest starting interval. Your choice below is the seed rating
        the scheduler uses for the first review.
      </div>

      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-4">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => onModeChange(m.id)}
            className={cn(
              "flex flex-col items-start gap-1.5 rounded-lg border p-3.5 text-left text-xs shadow-xs transition-[border-color,background-color]",
              mode === m.id
                ? "border-brand-border bg-brand-tint/60 text-ink-1"
                : "border-border bg-surface text-ink-2 hover:bg-surface-hover hover:text-ink-1"
            )}
            aria-pressed={mode === m.id}
          >
            <span className="font-semibold text-ink-1">{m.label}</span>
            <span className="type-caption">{m.hint}</span>
            <span
              className={cn(
                "mt-1 border-t border-border pt-1.5 text-[11px] leading-snug",
                mode === m.id ? "text-ink-1/90" : "text-ink-2"
              )}
            >
              {m.effect}
            </span>
          </button>
        ))}
      </div>

      {mode === "PER_ROW" && (
        <div className="space-y-3">
          {perRowSummary && (
            <div className="flex flex-wrap items-center gap-3 rounded-md border border-border bg-surface-subtle/60 px-3.5 py-2 text-[11px] tabular-nums text-ink-2">
              <span>
                Classified: <span className="font-semibold text-ink-1">{perRowSummary.total}</span>
              </span>
              <span className="text-positive">Solved cold {perRowSummary.cold}</span>
              <span className="text-warn">Used hint {perRowSummary.help}</span>
              <span className="text-danger">Saw solution {perRowSummary.failed}</span>
            </div>
          )}

          <div className="max-h-[420px] overflow-y-auto rounded-lg border border-border bg-surface shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 z-10 border-b border-border bg-surface-subtle/80 backdrop-blur-sm type-label text-ink-2">
                <tr>
                  <th className="whitespace-nowrap px-3.5 py-2.5">#</th>
                  <th className="whitespace-nowrap px-3.5 py-2.5">Problem</th>
                  <th className="whitespace-nowrap px-3.5 py-2.5 text-right">Mark as</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((row) => {
                  const current = perRow[row.rowIndex] ?? row.parsedStatus;
                  return (
                    <tr key={row.rowIndex} className="transition-colors hover:bg-surface-hover/50">
                      <td className="px-3.5 py-2 tabular-nums text-ink-3">{row.rowIndex}</td>
                      <td
                        className="max-w-[320px] truncate px-3.5 py-2 font-medium text-ink-1"
                        title={row.matchedTitle || row.rawName}
                      >
                        {row.matchedNumber != null && (
                          <span className="mr-1 tabular-nums text-ink-3">#{row.matchedNumber}</span>
                        )}
                        {row.matchedTitle || row.rawName}
                      </td>
                      <td className="px-3.5 py-2">
                        <div className="flex items-center justify-end gap-1 whitespace-nowrap">
                          <StatusButton
                            active={current === SolveStatus.SOLVED_UNAIDED}
                            onClick={() => onPerRowChange(row.rowIndex, SolveStatus.SOLVED_UNAIDED)}
                            label="Solved cold"
                            tone="good"
                            icon={<Check className="h-3 w-3" />}
                          />
                          <StatusButton
                            active={current === SolveStatus.SOLVED_WITH_HELP}
                            onClick={() => onPerRowChange(row.rowIndex, SolveStatus.SOLVED_WITH_HELP)}
                            label="Used hint"
                            tone="warn"
                            icon={<HelpCircle className="h-3 w-3" />}
                          />
                          <StatusButton
                            active={current === SolveStatus.ATTEMPTED_FAILED}
                            onClick={() => onPerRowChange(row.rowIndex, SolveStatus.ATTEMPTED_FAILED)}
                            label="Saw solution"
                            tone="bad"
                            icon={<X className="h-3 w-3" />}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-3.5 py-6 text-center text-ink-3">
                      <Minus className="mx-auto mb-1 h-4 w-4" />
                      No rows to classify.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function StatusButton({
  active,
  onClick,
  label,
  tone,
  icon,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  tone: "good" | "warn" | "bad";
  icon: React.ReactNode;
}) {
  const toneClass =
    tone === "good"
      ? "border-positive-border bg-positive-tint text-positive"
      : tone === "warn"
        ? "border-warn-border bg-warn-tint text-warn"
        : "border-danger-border bg-danger-tint text-danger";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "pressable inline-flex items-center gap-1 whitespace-nowrap rounded-xs border px-2 py-1 text-[11px] font-medium transition-colors",
        active
          ? toneClass
          : "border-border bg-surface text-ink-2 hover:bg-surface-hover hover:text-ink-1"
      )}
    >
      {icon}
      {label}
    </button>
  );
}

/** Apply the chosen override mode to a copy of the rows before commit. */
export function applyStatusOverride(
  rows: DryRunRow[],
  mode: OverrideMode,
  perRow: Record<number, SolveStatus>
): DryRunRow[] {
  if (mode === "CSV") return rows;
  return rows.map((row) => {
    if (mode === "ALL_COLD") {
      return { ...row, parsedStatus: SolveStatus.SOLVED_UNAIDED };
    }
    if (mode === "ALL_HELP") {
      return { ...row, parsedStatus: SolveStatus.SOLVED_WITH_HELP };
    }
    const chosen = perRow[row.rowIndex];
    if (chosen) return { ...row, parsedStatus: chosen };
    return row;
  });
}
