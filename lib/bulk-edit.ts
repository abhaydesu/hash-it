/**
 * Bulk edits on /problems: add or remove patterns or sources on many entries at once.
 *
 * Pure helpers, so the server action and the tests share one definition of what an
 * edit does to a single entry. Matching ignores case and punctuation, the way the
 * pattern picker does, so "sliding window" and "Sliding Window" are the same tag.
 */
import { patternMatchKey } from "@/lib/pattern-match";
import { normalizePatternList } from "@/lib/utils";

export type BulkField = "patterns" | "sources";
export type BulkMode = "add" | "remove";

/** The same caps the single-entry editors enforce. */
export const MAX_PATTERNS = 10;
export const MAX_SOURCE_LENGTH = 200;
export const MAX_BULK_ENTRIES = 2000;

export type EditResult<T> =
  | { kind: "changed"; next: T }
  | { kind: "unchanged" }
  /** The edit would break a cap (too many patterns, source list too long), so the entry is left alone. */
  | { kind: "skipped" };

const keyOf = (s: string) => patternMatchKey(s) || s.trim().toLowerCase();

/** The entry's patterns as shown in the grid: its own list, else the legacy single value, else the problem's. */
export function effectivePatterns(entry: {
  patternOverride: string[];
  customPattern: string | null;
  sheetPatterns: string[];
}): string[] {
  const raw =
    entry.patternOverride.length > 0
      ? entry.patternOverride
      : entry.customPattern
        ? [entry.customPattern]
        : entry.sheetPatterns;
  return normalizePatternList(raw);
}

export function editPatterns(current: string[], mode: BulkMode, values: string[]): EditResult<string[]> {
  const tags = normalizePatternList(values);
  if (tags.length === 0) return { kind: "unchanged" };

  if (mode === "add") {
    const have = new Set(current.map(keyOf));
    const added = tags.filter((t) => !have.has(keyOf(t)));
    if (added.length === 0) return { kind: "unchanged" };
    const next = [...current, ...added];
    if (next.length > MAX_PATTERNS) return { kind: "skipped" };
    return { kind: "changed", next };
  }

  const drop = new Set(tags.map(keyOf));
  const next = current.filter((p) => !drop.has(keyOf(p)));
  return next.length === current.length ? { kind: "unchanged" } : { kind: "changed", next };
}

export const splitSources = (s: string | null | undefined): string[] =>
  (s ?? "")
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);

export function editSources(current: string | null, mode: BulkMode, values: string[]): EditResult<string | null> {
  const tags = values.map((v) => v.trim().replace(/\s+/g, " ")).filter(Boolean);
  if (tags.length === 0) return { kind: "unchanged" };
  const have = splitSources(current);

  if (mode === "add") {
    const seen = new Set(have.map((s) => s.toLowerCase()));
    const added: string[] = [];
    for (const t of tags) {
      if (seen.has(t.toLowerCase())) continue;
      seen.add(t.toLowerCase());
      added.push(t);
    }
    if (added.length === 0) return { kind: "unchanged" };
    const next = [...have, ...added].join(", ");
    if (next.length > MAX_SOURCE_LENGTH) return { kind: "skipped" };
    return { kind: "changed", next };
  }

  const drop = new Set(tags.map((t) => t.toLowerCase()));
  const kept = have.filter((s) => !drop.has(s.toLowerCase()));
  if (kept.length === have.length) return { kind: "unchanged" };
  return { kind: "changed", next: kept.length ? kept.join(", ") : null };
}
