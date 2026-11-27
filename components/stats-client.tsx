"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ExternalLink, SlidersHorizontal } from "lucide-react";
import { cn, formatDifficulty, safeHref } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { SpecGrid, SpecCell } from "@/components/ui/spec-sheet";
import { SheetSection } from "@/components/ui/sheet-section";
import { Heatmap } from "@/components/ui/heatmap";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { StreakBadge } from "@/components/streak-badge";
import { StatsConfigurator } from "@/components/stats-configurator";
import { resolveSectionLayout, type StatsPreferences } from "@/lib/stats-preferences";
import { LEECH_LAPSES } from "@/lib/scheduler";
import type { AllStats, HeadlineStats, StatsSection, StreakStats } from "@/lib/stats-engine";

type SectionOf<K extends StatsSection["kind"]> = Extract<StatsSection, { kind: K }>;

const DIFFICULTY_BAR: Record<string, string> = { EASY: "bg-positive", MEDIUM: "bg-warn", HARD: "bg-danger" };

const GLOSSARY = [
  ["Re-solved without help", "Share of full re-solves from your queue rated Good or Easy. Recall checks are not counted."],
  ["Practice streak", "Consecutive days with at least one review. Stays alive until you miss a full day."],
  ["Times forgotten", "Average lapses per carded problem — how often a problem you knew slipped away."],
  ["Typical solve time", "Median recorded minutes for each difficulty, ignoring entries without a time."],
  ["Stuck problems", `Problems whose review card has ${LEECH_LAPSES} or more lapses.`],
] as const;

/* ── Fixed blocks ── */

function Headline({ headline: h, streak }: { headline: HeadlineStats; streak: StreakStats }) {
  const minutes = (n: number) => (n > 0 ? Math.round(n) : "–");
  return (
    <SpecGrid columns={5}>
      <StreakBadge streak={streak} className="col-span-2 lg:col-span-1" />
      <SpecCell
        label="Re-solved without help"
        value={h.totalAttempts > 0 ? <span className="text-positive">{(h.coldSolveRate * 100).toFixed(0)}%</span> : "–"}
        subvalue={`${h.coldSolveAttempts} of ${h.totalAttempts} re-solves`}
      />
      <SpecCell label="Problems practised" value={h.totalEntries} subvalue={`${h.totalCards} in review rotation`} />
      <SpecCell
        label="Times forgotten"
        value={h.lapseRate.toFixed(2)}
        subvalue={`${h.totalLapses} lapses, per problem`}
      />
      <SpecCell
        label="Typical solve time"
        value={
          <span className="flex items-baseline gap-1.5 tabular-nums">
            <span className="text-positive">{minutes(h.medianMinutes.EASY)}</span>
            <span className="font-normal text-ink-3">/</span>
            <span className="text-warn">{minutes(h.medianMinutes.MEDIUM)}</span>
            <span className="font-normal text-ink-3">/</span>
            <span className="text-danger">{minutes(h.medianMinutes.HARD)}</span>
          </span>
        }
        subvalue="Minutes · easy / med / hard"
      />
    </SpecGrid>
  );
}

function Activity({ activityMap }: { activityMap: Record<string, number> }) {
  const [selectedYear, setSelectedYear] = useState("last365");

  const years = useMemo(() => {
    const set = new Set(Object.keys(activityMap).map((d) => d.slice(0, 4)));
    set.add(String(new Date().getFullYear()));
    return [...set].sort().reverse();
  }, [activityMap]);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="type-heading text-ink-1">Practice activity</h2>
          <span className="type-caption">Reviews logged per day</span>
        </div>
        <Select
          value={selectedYear}
          onChange={(e) => setSelectedYear(e.target.value)}
          className="h-[30px] w-[148px] py-1.5 leading-4 text-xs"
          aria-label="Heatmap range"
        >
          <option value="last365">Last 365 days</option>
          {years.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </Select>
      </div>
      <div className="overflow-x-auto rounded-lg border border-border bg-surface p-4 shadow-xs sm:p-6">
        <Heatmap data={activityMap} selectedYear={selectedYear} className="w-full" />
      </div>
    </>
  );
}

/* ── Configurable section renderers ── */

function SectionHeading({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h2 className="type-heading text-ink-1">{children}</h2>
      {aside && <span className="tabular-nums type-caption">{aside}</span>}
    </div>
  );
}

function Bar({ fraction, className }: { fraction: number; className?: string }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
      <div
        className={cn(
          "h-full origin-left rounded-full transition-transform duration-modal ease-in-out-strong",
          className ?? "bg-brand/80"
        )}
        style={{ transform: `scaleX(${fraction})` }}
      />
    </div>
  );
}

function Distribution({ section }: { section: SectionOf<"distribution"> }) {
  const { counts, total, isDifficulty } = section.data;
  const rows = Object.entries(counts);
  // Difficulty keeps its natural Easy→Hard order; everything else ranks by count.
  if (!isDifficulty) rows.sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-4">
      <SectionHeading aside={`${total} total`}>{section.label}</SectionHeading>
      <div className="space-y-3">
        {rows.map(([key, count]) => {
          const fraction = total > 0 ? count / total : 0;
          const diff = isDifficulty ? formatDifficulty(key) : null;
          return (
            <div key={key} className="space-y-1.5">
              <div className="flex items-center justify-between gap-3 text-xs">
                {diff ? (
                  <Badge variant={diff.variant}>{diff.label}</Badge>
                ) : (
                  <span className="truncate font-medium text-ink-1">{key}</span>
                )}
                <span className="shrink-0 tabular-nums type-caption">
                  {count} · {Math.round(fraction * 100)}%
                </span>
              </div>
              <Bar fraction={fraction} className={isDifficulty ? DIFFICULTY_BAR[key] : undefined} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function NumberSummary({ section }: { section: SectionOf<"number_summary"> }) {
  const { min, max, median, mean, count } = section.data;
  const fmt = (n: number) => (Number.isInteger(n) ? n : n.toFixed(1));
  return (
    <div className="space-y-4">
      <SectionHeading aside={`${count} values`}>{section.label}</SectionHeading>
      <SpecGrid columns={2}>
        <SpecCell label="Median" value={fmt(median)} />
        <SpecCell label="Average" value={fmt(mean)} />
        <SpecCell label="Min" value={fmt(min)} />
        <SpecCell label="Max" value={fmt(max)} />
      </SpecGrid>
    </div>
  );
}

function BooleanRatio({ section }: { section: SectionOf<"boolean_ratio"> }) {
  const { trueCount, falseCount, total } = section.data;
  const fraction = total > 0 ? trueCount / total : 0;
  return (
    <div className="space-y-4">
      <SectionHeading aside={`${Math.round(fraction * 100)}% yes`}>{section.label}</SectionHeading>
      <div className="space-y-1.5">
        <Bar fraction={fraction} className="bg-brand" />
        <div className="flex items-center justify-between text-xs tabular-nums type-caption">
          <span>Yes · {trueCount}</span>
          <span>No · {falseCount}</span>
        </div>
      </div>
    </div>
  );
}

function KeywordCloud({ section }: { section: SectionOf<"keyword_cloud"> }) {
  const { keywords } = section.data;
  const top = keywords[0]?.count ?? 1;
  return (
    <div className="space-y-4">
      <SectionHeading>{section.label}</SectionHeading>
      <div className="flex flex-wrap gap-1.5">
        {keywords.map((kw) => (
          <span
            key={kw.word}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xs border px-2 py-0.5 text-xs",
              kw.count / top > 0.5
                ? "border-border-strong bg-surface-subtle text-ink-1"
                : "border-border bg-surface text-ink-2",
            )}
          >
            <span className="font-medium">{kw.word}</span>
            <span className="tabular-nums text-ink-3">{kw.count}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function LeechList({ section }: { section: SectionOf<"leech_list"> }) {
  const { leechEntries } = section.data;

  if (leechEntries.length === 0) {
    return (
      <div className="space-y-4">
        <SectionHeading>{section.label}</SectionHeading>
        <p className="type-caption">Nothing has been forgotten {LEECH_LAPSES}+ times. Nice.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="flex items-center gap-2 type-heading text-danger">
          <AlertTriangle className="h-4 w-4" /> {section.label}
        </h2>
        <span className="tabular-nums type-caption text-danger">
          {leechEntries.length} {leechEntries.length === 1 ? "problem" : "problems"}
        </span>
      </div>

      <div className="overflow-hidden divide-y divide-border rounded-lg border border-border bg-surface shadow-xs">
        {leechEntries.map((leech) => {
          const diff = formatDifficulty(leech.difficulty);
          const href = safeHref(leech.url);
          return (
            <div key={leech.entryId} className="space-y-2.5 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                  <Badge variant="status-failed">{leech.lapses} lapses</Badge>
                  <Badge variant={diff.variant}>{diff.label}</Badge>
                  {href ? (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 font-medium text-ink-1 transition-colors hover:text-brand-ink"
                    >
                      {leech.title} <ExternalLink className="h-3 w-3 opacity-60" />
                    </a>
                  ) : (
                    <span className="font-medium text-ink-1">{leech.title}</span>
                  )}
                </div>
                <Link
                  href={`/problems/${leech.entryId}`}
                  className="btn-secondary inline-flex h-[30px] items-center rounded-sm px-2.5 text-xs font-medium"
                >
                  View detail
                </Link>
              </div>

              {leech.mistake && (
                <div className="rounded-sm border-l-2 border-danger bg-danger-tint/60 p-2.5 text-xs text-ink-1">
                  <span className="mb-1 block type-label text-danger">Mistake note</span>
                  <div className="whitespace-pre-wrap font-mono leading-relaxed">{leech.mistake}</div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function renderSection(section: StatsSection) {
  switch (section.kind) {
    case "distribution":
      return <Distribution section={section} />;
    case "number_summary":
      return <NumberSummary section={section} />;
    case "boolean_ratio":
      return <BooleanRatio section={section} />;
    case "keyword_cloud":
      return <KeywordCloud section={section} />;
    case "leech_list":
      return <LeechList section={section} />;
  }
}

/** A populated leech list needs the full width; everything else can share a row. */
const isWide = (s: StatsSection) => s.kind === "leech_list" && s.data.leechEntries.length > 0;

/** Group visible sections into rows: wide sections alone, compact ones in pairs. */
function toRows(sections: StatsSection[]): StatsSection[][] {
  const rows: StatsSection[][] = [];
  let pending: StatsSection | null = null;
  for (const s of sections) {
    if (isWide(s)) {
      if (pending) rows.push([pending]);
      pending = null;
      rows.push([s]);
    } else if (pending) {
      rows.push([pending, s]);
      pending = null;
    } else {
      pending = s;
    }
  }
  if (pending) rows.push([pending]);
  return rows;
}

/* ── Page ── */

export function StatsClient({ allStats, preferences }: { allStats: AllStats; preferences: StatsPreferences }) {
  const [showConfig, setShowConfig] = useState(false);
  const { headline, streak, activityMap, sections } = allStats;

  const rows = useMemo(() => {
    const byId = new Map(sections.map((s) => [s.sectionId, s]));
    const visible = resolveSectionLayout([...byId.keys()], preferences)
      .filter((r) => r.visible)
      .map((r) => byId.get(r.id)!);
    return toRows(visible);
  }, [sections, preferences]);

  const isEmpty = headline.totalEntries === 0;

  return (
    <div>
      <SheetSection innerClassName="flex items-start justify-between gap-4 py-6">
        <div>
          <h1 className="type-title text-ink-1">Stats</h1>
          <p className="mt-1 type-caption">A summary of the problems you&apos;ve logged and how you&apos;ve done so far.</p>
        </div>
        {!isEmpty && (
          <Button
            variant={showConfig ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setShowConfig((v) => !v)}
            aria-expanded={showConfig}
            className="shrink-0 gap-1.5"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Customize</span>
          </Button>
        )}
      </SheetSection>

      {showConfig && (
        <StatsConfigurator
          sections={sections.map((s) => ({ id: s.sectionId, label: s.label }))}
          preferences={preferences}
          onClose={() => setShowConfig(false)}
        />
      )}

      <SheetSection innerClassName="py-6" band="neutral">
        <div className="space-y-4">
          <Headline headline={headline} streak={streak} />
          <SpecGrid columns={2}>
            <SpecCell
              label="Never solved without help"
              value={headline.neverSolvedWithoutHelp}
              subvalue="Entries with no cold-solve attempt on record."
            />
            <SpecCell
              label="Learned from a solution, never re-solved"
              value={headline.learnedFromSolutionNeverResolved}
              subvalue="Of those, passed a recall check; a first real solve is queued."
            />
          </SpecGrid>
        </div>
      </SheetSection>

      <SheetSection innerClassName="space-y-4 py-6" last={isEmpty}>
        <Activity activityMap={activityMap} />
        {isEmpty && (
          <p className="type-caption">
            No problems logged yet.{" "}
            <Link href="/import" className="font-medium text-brand-ink underline underline-offset-2 hover:text-brand">
              Import your history
            </Link>{" "}
            to see your stats fill in.
          </p>
        )}
      </SheetSection>

      {!isEmpty && (
        <>
          {rows.map((row) => (
            <SheetSection key={row.map((s) => s.sectionId).join("--")} innerClassName="py-6">
              <div className={cn("grid grid-cols-1 gap-6", row.length === 2 && "md:grid-cols-2")}>
                {row.map((s) => (
                  <div
                    key={s.sectionId}
                    className={cn(
                      "min-w-0",
                      s.kind !== "leech_list" &&
                        "rounded-lg border border-border bg-surface p-5 shadow-xs"
                    )}
                  >
                    {renderSection(s)}
                  </div>
                ))}
              </div>
            </SheetSection>
          ))}

          <SheetSection innerClassName="py-6" last>
            <details className="group overflow-hidden rounded-lg border border-border bg-surface text-xs shadow-xs">
              <summary className="cursor-pointer list-none px-4 py-3.5 type-heading text-ink-1 transition-colors hover:bg-surface-hover/50 marker:hidden">
                <span className="mr-2 inline-block text-ink-3 transition-transform group-open:rotate-90">›</span>
                What these mean
              </summary>
              <dl className="divide-y divide-border border-t border-border">
                {GLOSSARY.map(([term, definition]) => (
                  <div key={term} className="grid gap-1 p-3.5 sm:grid-cols-[190px_minmax(0,1fr)] sm:gap-4 sm:px-4">
                    <dt className="font-medium text-ink-1">{term}</dt>
                    <dd className="text-ink-2">{definition}</dd>
                  </div>
                ))}
              </dl>
            </details>
          </SheetSection>
        </>
      )}
    </div>
  );
}
