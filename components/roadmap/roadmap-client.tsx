"use client";
import React from 'react';

import { useState, useTransition, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  ExternalLink,
  CheckCircle2,
  Circle,
  BookOpen,
  ChevronRight,
  Search,
  ListCollapse,
  Link2,
} from "lucide-react";
import { SiLeetcode, SiGeeksforgeeks } from "react-icons/si";
import { cn, safeHref } from "@/lib/utils";
import { toggleRoadmapItemSolve } from "@/app/actions/entry-actions";
import { SheetSection } from "@/components/ui/sheet-section";

export interface RoadmapItemData {
  id: string;
  title: string;
  order: number;
  primaryUrl?: string | null;
  additionalUrls: string[];
  canonicalProblemId?: string | null;
  canonicalProblemNumber?: number | null;
  difficulty?: string | null;
  isSolved: boolean;
  entryId?: string | null;
  solveStatus?: string | null;
}

export interface RoadmapPatternData {
  id: string;
  name: string;
  order: number;
  items: RoadmapItemData[];
}

/**
 * Normalizes roadmap section names from raw CSV/DB names
 * e.g. "1. Pattern: Two Pointers" -> "Two Pointers"
 * e.g. "PATTERN: PREFIX SUM" -> "Prefix Sum"
 * e.g. "Pattern: Kadane pattern" -> "Kadane's Algorithm"
 * e.g. "HEAP PATTERN" -> "Heaps & Priority Queues"
 */
export function formatPatternName(raw: string): string {
  if (!raw) return "";
  let name = raw.trim();

  // Strip leading number prefix (e.g. "1. ", "10. ", "4: ")
  name = name.replace(/^\d+[\.\:\)]\s*/, "");

  // Strip leading "Pattern:" or "PATTERN:" with optional colon/dash
  name = name.replace(/^pattern\s*[:\-]?\s*/i, "");

  // Strip trailing "Pattern" or "PATTERN"
  name = name.replace(/\s+pattern$/i, "");

  // Specific canonical overrides for cleaner reading (sentence case)
  const lower = name.toLowerCase().trim();
  const overrides: Record<string, string> = {
    "two pointers": "Two pointers",
    "fast & slow pointers": "Fast & slow pointers",
    "sliding window": "Sliding window",
    "kadane": "Kadane's algorithm",
    "kadane pattern": "Kadane's algorithm",
    "prefix sum": "Prefix sum",
    "merge intervals": "Merge intervals",
    "in-place reversal of a linkedlist": "In-place reversal of a linked list",
    "stack": "Stack",
    "reverse a string": "Monotonic stack & string reversal",
    "hash maps": "Hash maps & sets",
    "binary search": "Binary search",
    "heap": "Heaps & priority queues",
    "recursion and backtracking": "Recursion & backtracking",
    "tree": "Trees & binary search trees",
    "graphs": "Graphs",
    "dp (dynamic programming)": "Dynamic programming",
    "dynamic programming": "Dynamic programming",
    "greedy": "Greedy algorithms",
  };

  if (overrides[lower]) {
    return overrides[lower];
  }

  // If ALL CAPS, convert to sentence case
  if (name === name.toUpperCase() && name.length > 3) {
    const lowered = name.toLowerCase();
    name = lowered.charAt(0).toUpperCase() + lowered.slice(1);
  }

  return name;
}

/**
 * Identifies the platform (LeetCode / GFG) a problem link points to, from its hostname.
 */
function getLinkPlatform(url: string): "LEETCODE" | "GFG" | null {
  try {
    const host = new URL(url).hostname.toLowerCase();
    if (host.includes("leetcode.com")) return "LEETCODE";
    if (host.includes("geeksforgeeks.org")) return "GFG";
  } catch {
    // ignore malformed URLs
  }
  return null;
}

/**
 * Renders the target platform's actual brand logo for a problem link.
 */
function PlatformMark({ platform }: { platform: "LEETCODE" | "GFG" }) {
  if (platform === "LEETCODE") {
    return <SiLeetcode className="h-3 w-3 shrink-0" style={{ color: "#FFA116" }} />;
  }
  return <SiGeeksforgeeks className="h-3 w-3 shrink-0" style={{ color: "#2F8D46" }} />;
}

interface RoadmapLink {
  href: string;
  platform: "LEETCODE" | "GFG" | null;
  label: string;
}

/**
 * Trigger + small popover for picking between multiple links on a roadmap item.
 */
function LinkPicker({ links }: { links: RoadmapLink[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="pressable inline-flex h-5 w-5 items-center justify-center rounded-xs text-ink-3 transition-colors hover:bg-surface-subtle hover:text-brand-ink"
        aria-haspopup="menu"
        aria-expanded={open}
        title="Links"
      >
        <Link2 className="h-3 w-3" />
      </button>

      {open && (
        <div
          className="ui-popover absolute right-0 top-full z-50 mt-1 w-40 rounded-md border border-border-strong bg-surface p-1 text-xs shadow-sheet"
          role="menu"
        >
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="flex items-center gap-1.5 rounded-xs px-2 py-1.5 text-ink-2 hover:bg-surface-subtle hover:text-foreground"
              role="menuitem"
            >
              {link.platform ? (
                <PlatformMark platform={link.platform} />
              ) : (
                <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
              )}
              <span className="truncate">{link.label}</span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Extracts difficulty suffix from problem title if present
 * e.g. "Pair with Target Sum (easy)" -> title: "Pair with Target Sum", difficulty: "EASY"
 * e.g. "MInimum Size Substring (HARD)" -> title: "Minimum Size Substring", difficulty: "HARD"
 */
export function parseRoadmapItemTitle(rawTitle: string): {
  title: string;
  difficulty?: "EASY" | "MEDIUM" | "HARD";
} {
  let title = rawTitle.trim();
  let difficulty: "EASY" | "MEDIUM" | "HARD" | undefined;

  const diffMatch = title.match(/\((easy|medium|hard|med)\)\s*$/i);
  if (diffMatch) {
    const d = diffMatch[1].toLowerCase();
    if (d === "easy") difficulty = "EASY";
    else if (d === "medium" || d === "med") difficulty = "MEDIUM";
    else if (d === "hard") difficulty = "HARD";
    title = title.replace(/\((easy|medium|hard|med)\)\s*$/i, "").trim();
  }

  // Clean up title capitalization if all caps (sentence case)
  if (title === title.toUpperCase() && title.length > 3 && !title.startsWith("KOKO")) {
    const lowered = title.toLowerCase();
    title = lowered.charAt(0).toUpperCase() + lowered.slice(1);
  }

  return { title, difficulty };
}

export function RoadmapClient({ initialPatterns }: { initialPatterns: RoadmapPatternData[] }) {
  const router = useRouter();
  const [patterns, setPatterns] = useState<RoadmapPatternData[]>(initialPatterns);
  const [collapsedSectionIds, setCollapsedSectionIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [filterSolved, setFilterSolved] = useState<"ALL" | "UNSOLVED" | "SOLVED">("ALL");
  const [, startTransition] = useTransition();

  // Toggle Collapse on a single section
  const toggleSection = (id: string) => {
    setCollapsedSectionIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Expand All / Collapse All
  const expandAll = () => setCollapsedSectionIds(new Set());
  const collapseAll = () =>
    setCollapsedSectionIds(new Set(patterns.map((p) => p.id)));

  // Toggle Solve Checkbox with Optimistic UI Update
  const handleToggleSolve = (
    patternId: string,
    item: RoadmapItemData
  ) => {
    const newSolvedState = !item.isSolved;

    // Optimistic state update
    setPatterns((prev) =>
      prev.map((section) => {
        if (section.id !== patternId) return section;
        return {
          ...section,
          items: section.items.map((i) => {
            if (i.id !== item.id) return i;
            return {
              ...i,
              isSolved: newSolvedState,
              solveStatus: newSolvedState ? "SOLVED_UNAIDED" : null,
            };
          }),
        };
      })
    );

    // Server Action
    startTransition(async () => {
      try {
        const res = await toggleRoadmapItemSolve({
          canonicalProblemId: item.canonicalProblemId,
          itemTitle: item.title,
          itemPrimaryUrl: item.primaryUrl,
          currentlySolved: item.isSolved,
          entryId: item.entryId,
        });

        if (res.entryId) {
          // Update entryId in state if newly created
          setPatterns((prev) =>
            prev.map((section) => ({
              ...section,
              items: section.items.map((i) =>
                i.id === item.id ? { ...i, entryId: res.entryId } : i
              ),
            }))
          );
        }
      } catch (err) {
        console.error("Failed to toggle roadmap item solve status:", err);
        // Revert on error
        setPatterns((prev) =>
          prev.map((section) => {
            if (section.id !== patternId) return section;
            return {
              ...section,
              items: section.items.map((i) =>
                i.id === item.id ? { ...i, isSolved: item.isSolved, entryId: item.entryId } : i
              ),
            };
          })
        );
      }
    });
  };

  // Calculate Overall Progress
  const totalItems = patterns.reduce((acc, p) => acc + p.items.length, 0);
  const totalCompleted = patterns.reduce(
    (acc, p) => acc + p.items.filter((item) => item.isSolved).length,
    0
  );
  const completionPercentage = totalItems > 0 ? Math.round((totalCompleted / totalItems) * 100) : 0;

  // Filtered patterns for display
  const filteredPatterns = patterns
    .map((section) => {
      const displayName = formatPatternName(section.name);
      const filteredItems = section.items.filter((item) => {
        // Search filter
        if (searchQuery) {
          const query = searchQuery.toLowerCase();
          const matchesTitle = item.title.toLowerCase().includes(query);
          const matchesPattern =
            section.name.toLowerCase().includes(query) ||
            displayName.toLowerCase().includes(query);
          if (!matchesTitle && !matchesPattern) return false;
        }

        // Status filter
        if (filterSolved === "SOLVED" && !item.isSolved) return false;
        if (filterSolved === "UNSOLVED" && item.isSolved) return false;

        return true;
      });

      return {
        ...section,
        displayName,
        items: filteredItems,
      };
    })
    .filter((section) => section.items.length > 0 || !searchQuery);

  return (
    <div>
      <SheetSection innerClassName="space-y-6 py-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-baseline">
          <div>
            <div className="flex items-center gap-2 type-label text-ink-3">
              <BookOpen className="h-3.5 w-3.5 text-foreground" />
              <span>Curriculum</span>
            </div>
            <h1 className="mt-1 type-title text-foreground">Roadmap</h1>
            <p className="mt-1 type-caption">
              The full curriculum. Expand a pattern, solve its problems, track progress.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-4 rounded-md border border-border bg-surface px-4 py-3 shadow-xs">
            <div>
              <div className="type-label">Overall progress</div>
              <div className="mt-0.5 text-sm font-semibold tabular-nums text-foreground">
                {totalCompleted}{" "}
                <span className="font-normal text-ink-2">/ {totalItems}</span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs font-semibold tabular-nums text-foreground">
                {completionPercentage}%
              </div>
              <div className="mt-1.5 h-1.5 w-24 overflow-hidden rounded-full bg-surface-subtle">
                <div
                  className="h-full origin-left rounded-full bg-brand transition-transform duration-modal ease-in-out-strong"
                  style={{ transform: `scaleX(${completionPercentage / 100})` }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-stretch justify-between gap-3 pt-1 text-xs sm:flex-row sm:items-center">
          <div className="relative w-full max-w-md flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-3" />
            <input
              type="text"
              placeholder="Search questions or patterns..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-[34px] w-full rounded-sm border border-border-strong bg-surface pl-8 pr-3 text-xs text-foreground shadow-xs placeholder:text-ink-3 focus-visible:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/25"
            />
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <div className="segmented-track">
              <button
                type="button"
                onClick={() => setFilterSolved("ALL")}
                className={cn(
                  "segmented-thumb tabular-nums",
                  filterSolved === "ALL" && "segmented-thumb-active"
                )}
              >
                All ({totalItems})
              </button>
              <button
                type="button"
                onClick={() => setFilterSolved("UNSOLVED")}
                className={cn(
                  "segmented-thumb tabular-nums",
                  filterSolved === "UNSOLVED" && "segmented-thumb-active"
                )}
              >
                Unsolved ({totalItems - totalCompleted})
              </button>
              <button
                type="button"
                onClick={() => setFilterSolved("SOLVED")}
                className={cn(
                  "segmented-thumb tabular-nums",
                  filterSolved === "SOLVED" && "segmented-thumb-active"
                )}
              >
                Solved ({totalCompleted})
              </button>
            </div>

            <button
              type="button"
              onClick={collapsedSectionIds.size === 0 ? collapseAll : expandAll}
              className="pressable btn-secondary flex h-[34px] items-center gap-1.5 whitespace-nowrap rounded-sm px-3 text-xs font-medium"
            >
              <ListCollapse className="h-3.5 w-3.5" />
              <span>{collapsedSectionIds.size === 0 ? "Collapse all" : "Expand all"}</span>
            </button>
          </div>
        </div>
      </SheetSection>

      <SheetSection innerClassName="py-6" last>
        <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface shadow-xs">
          {filteredPatterns.map((section) => {
            const isCollapsed = collapsedSectionIds.has(section.id);
            const sectionTotal = section.items.length;
            const sectionSolved = section.items.filter((i) => i.isSolved).length;
            const sectionPercentage =
              sectionTotal > 0 ? Math.round((sectionSolved / sectionTotal) * 100) : 0;
            const displayName = section.displayName || formatPatternName(section.name);

            return (
              <div key={section.id}>
                <button
                  type="button"
                  onClick={() => toggleSection(section.id)}
                  className="flex w-full items-center justify-between bg-surface-subtle/60 px-4 py-3 text-left transition-colors hover:bg-surface-hover"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="shrink-0 text-ink-3">
                      <ChevronRight
                        className={cn(
                          "h-4 w-4 transition-transform duration-popover ease-out",
                          !isCollapsed && "rotate-90"
                        )}
                      />
                    </div>
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-xs border border-border bg-surface text-[11px] font-medium tabular-nums text-foreground">
                      {section.order}
                    </span>
                    <h2 className="truncate type-heading text-foreground">{displayName}</h2>
                  </div>

                  <div className="ml-4 flex shrink-0 items-center gap-3">
                    <div className="text-xs tabular-nums text-ink-2">
                      <span className="font-semibold text-foreground">{sectionSolved}</span> /{" "}
                      {sectionTotal} solved
                    </div>
                    <div className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-surface-subtle sm:block">
                      <div
                        className="h-full origin-left rounded-full bg-foreground transition-transform duration-modal ease-in-out-strong"
                        style={{ transform: `scaleX(${sectionPercentage / 100})` }}
                      />
                    </div>
                  </div>
                </button>

                {!isCollapsed && (
                  <div className="divide-y divide-border-subtle border-t border-border">
                    {section.items.map((item, idx) => {
                      const parsed = parseRoadmapItemTitle(item.title);
                      const difficulty = item.difficulty ?? parsed.difficulty;

                      const links: RoadmapLink[] = [
                        item.primaryUrl && safeHref(item.primaryUrl)
                          ? { href: safeHref(item.primaryUrl)!, platform: getLinkPlatform(item.primaryUrl), label: "Link 1" }
                          : null,
                        ...item.additionalUrls.map((url, uIdx) => {
                          const href = safeHref(url);
                          return href ? { href, platform: getLinkPlatform(url), label: `Link ${uIdx + 2}` } : null;
                        }),
                      ].filter((l): l is RoadmapLink => l !== null);

                      return (
                        <div
                          key={item.id}
                          className={cn(
                            "flex flex-nowrap items-center gap-2 px-4 py-2.5 text-xs transition-colors hover:bg-surface-hover",
                            item.isSolved && "bg-surface-subtle/40"
                          )}
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-2.5">
                            <span className="w-5 shrink-0 text-right text-[11px] tabular-nums text-ink-3">
                              {idx + 1}.
                            </span>

                            <button
                              type="button"
                              onClick={() => handleToggleSolve(section.id, item)}
                              className="shrink-0 text-ink-3 transition-colors hover:text-foreground focus:outline-none"
                              aria-label={item.isSolved ? "Mark as unsolved" : "Mark as solved"}
                            >
                              {item.isSolved ? (
                                <CheckCircle2 className="h-4 w-4 text-positive" />
                              ) : (
                                <Circle className="h-4 w-4 text-ink-3/70 hover:text-foreground" />
                              )}
                            </button>

                            <span
                              onClick={() =>
                                item.isSolved && item.entryId
                                  ? router.push(`/problems/${item.entryId}`)
                                  : handleToggleSolve(section.id, item)
                              }
                              className={cn(
                                "min-w-0 max-w-[42vw] flex-1 cursor-pointer select-none truncate font-medium sm:max-w-none",
                                item.isSolved
                                  ? "text-ink-3 line-through hover:text-brand-ink"
                                  : "text-foreground hover:text-brand-ink"
                              )}
                            >
                              {parsed.title}
                            </span>
                          </div>

                          <span className="w-10 shrink-0 text-right text-[11px] tabular-nums text-ink-3">
                            {item.canonicalProblemNumber ? `#${item.canonicalProblemNumber}` : ""}
                          </span>

                          <div className="flex w-4 shrink-0 items-center justify-center">
                            {links.length === 1 ? (
                              <a
                                href={links[0].href}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={
                                  links[0].platform === "LEETCODE"
                                    ? "LeetCode"
                                    : links[0].platform === "GFG"
                                      ? "GeeksforGeeks"
                                      : "Link"
                                }
                                className="inline-flex items-center text-ink-2 transition-colors hover:text-brand-ink"
                              >
                                {links[0].platform ? (
                                  <PlatformMark platform={links[0].platform} />
                                ) : (
                                  <ExternalLink className="h-3 w-3 opacity-60" />
                                )}
                              </a>
                            ) : links.length > 1 ? (
                              <LinkPicker links={links} />
                            ) : null}
                          </div>

                          <span className="w-12 shrink-0 text-center">
                            {difficulty && (
                              <span
                                className={cn(
                                  "inline-block w-12 rounded-xs border px-1.5 py-0.5 text-center text-[10px] font-medium",
                                  difficulty === "EASY" && "border-positive-border bg-positive-tint text-positive",
                                  difficulty === "MEDIUM" && "border-warn-border bg-warn-tint text-warn",
                                  difficulty === "HARD" && "border-danger-border bg-danger-tint text-danger"
                                )}
                              >
                                {difficulty === "EASY"
                                  ? "Easy"
                                  : difficulty === "MEDIUM"
                                    ? "Med"
                                    : "Hard"}
                              </span>
                            )}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </SheetSection>
    </div>
  );
}
