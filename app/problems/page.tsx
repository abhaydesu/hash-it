import React, { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getUserSettingsRow } from "@/lib/user-settings";
import { DataTable } from "@/components/problem-grid/data-table";
import { ProblemGridRow } from "@/components/problem-grid/columns";
import { SheetSection } from "@/components/ui/sheet-section";
import { PageSkeleton } from "@/components/ui/loader";
import { normalizePatternList } from "@/lib/utils";
import { isUserSource, readCustomFieldDefs, type CustomValues } from "@/lib/custom-fields";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Problems" };

export default function ProblemsPage() {
  return (
    <div>
      <SheetSection innerClassName="sheet-head">
        <h1 className="type-title text-foreground">Problems</h1>
        <p className="mt-1 type-caption">
          All the problems you&apos;ve logged so far. Click a core idea or mistake to read it in full and edit it.
        </p>
      </SheetSection>
      <Suspense
        fallback={
          <SheetSection innerClassName="pb-10 pt-5" band="none" last>
            <div className="animate-pulse space-y-4">
              <div className="flex gap-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="h-8 w-24 rounded-sm bg-surface-subtle"></div>
                ))}
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                <div className="h-[34px] rounded-sm bg-surface-subtle"></div>
                <div className="h-[34px] rounded-sm bg-surface-subtle"></div>
                <div className="h-[34px] rounded-sm bg-surface-subtle"></div>
                <div className="h-[34px] rounded-sm bg-surface-subtle"></div>
              </div>
              <div className="w-full overflow-hidden rounded-lg border border-border bg-surface">
                <div className="h-10 border-b border-border bg-surface-subtle"></div>
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="h-11 border-b border-border-subtle bg-surface last:border-b-0"></div>
                ))}
              </div>
            </div>
          </SheetSection>
        }
      >
        <ProblemsTable />
      </Suspense>
    </div>
  );
}

async function ProblemsTable() {
  const user = await getCurrentUser();

  const [entries, allPatterns, settings] = await Promise.all([
    prisma.entry.findMany({
      where: { userId: user.id },
      select: {
        id: true,
        customUrl: true,
        customPattern: true,
        patternOverride: true,
        status: true,
        revisit: true,
        minutes: true,
        idea: true,
        mistake: true,
        topic: true,
        firstSolvedAt: true,
        sourceList: true,
        customValues: true,
        problem: {
          select: {
            id: true,
            number: true,
            title: true,
            slug: true,
            url: true,
            platform: true,
            difficulty: true,
            topicTags: true,
            patterns: {
              select: {
                pattern: { select: { name: true, family: true } },
              },
            },
          },
        },
        reviewCard: {
          select: { due: true, lapses: true, reps: true },
        },
      },
      orderBy: [{ firstSolvedAt: "desc" }],
    }),
    prisma.pattern.findMany({
      orderBy: [{ sortOrder: "asc" }],
      select: { name: true },
    }),
    getUserSettingsRow(user.id),
  ]);

  const customFields = readCustomFieldDefs(settings?.customFields);

  const rows: ProblemGridRow[] = entries.map((entry) => {
    const p = entry.problem;
    const card = entry.reviewCard;
    const sheetPatterns = p.patterns.map((pp) => pp.pattern.name);
    const rawPatterns =
      entry.patternOverride.length > 0
        ? entry.patternOverride
        : entry.customPattern
          ? [entry.customPattern]
          : sheetPatterns;
    const effectivePatterns = normalizePatternList(rawPatterns);
    const primaryFamily = p.patterns.length > 0 ? p.patterns[0].pattern.family : null;

    return {
      id: entry.id,
      problemId: p.id,
      number: p.number,
      title: p.title,
      slug: p.slug,
      url: entry.customUrl || p.url,
      platform: p.platform,
      difficulty: p.difficulty,
      status: entry.status,
      revisit: entry.revisit,
      minutes: entry.minutes,
      idea: entry.idea,
      mistake: entry.mistake,
      patterns: effectivePatterns,
      family: primaryFamily,
      topicTags: entry.topic ? [entry.topic, ...p.topicTags] : p.topicTags,
      firstSolvedAt: entry.firstSolvedAt.toISOString(),
      due: card ? card.due.toISOString() : null,
      lapses: card?.lapses ?? 0,
      reps: card?.reps ?? 0,
      sourceList: entry.sourceList,
      customValues: (entry.customValues as CustomValues | null) ?? {},
    };
  });

  return (
    <SheetSection innerClassName="pb-10 pt-5" band="none" last>
      <DataTable
        data={rows}
        patternsList={allPatterns.map((p) => p.name)}
        customFields={customFields}
        showSource={rows.some((r) => isUserSource(r.sourceList))}
      />
    </SheetSection>
  );
}
