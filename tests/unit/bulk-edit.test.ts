import { describe, it, expect } from "vitest";
import { editPatterns, editSources, effectivePatterns, MAX_PATTERNS } from "@/lib/bulk-edit";

describe("effectivePatterns", () => {
  it("prefers the entry's own list, then the legacy value, then the problem's", () => {
    expect(effectivePatterns({ patternOverride: ["DP"], customPattern: "Greedy", sheetPatterns: ["Array"] })).toEqual(["DP"]);
    expect(effectivePatterns({ patternOverride: [], customPattern: "Greedy", sheetPatterns: ["Array"] })).toEqual(["Greedy"]);
    expect(effectivePatterns({ patternOverride: [], customPattern: null, sheetPatterns: ["Array"] })).toEqual(["Array"]);
  });
});

describe("editPatterns", () => {
  it("appends new patterns and ignores ones already there, whatever the case", () => {
    expect(editPatterns(["Sliding Window"], "add", ["sliding window", "Two Pointers"])).toEqual({
      kind: "changed",
      next: ["Sliding Window", "Two Pointers"],
    });
    expect(editPatterns(["Sliding Window"], "add", ["SLIDING-WINDOW"])).toEqual({ kind: "unchanged" });
  });

  it("skips an entry that would go past the pattern limit", () => {
    const full = Array.from({ length: MAX_PATTERNS }, (_, i) => `P${i}`);
    expect(editPatterns(full, "add", ["One More"])).toEqual({ kind: "skipped" });
  });

  it("removes matching patterns and reports entries that didn't have them", () => {
    expect(editPatterns(["DP", "Greedy"], "remove", ["dp"])).toEqual({ kind: "changed", next: ["Greedy"] });
    expect(editPatterns(["Greedy"], "remove", ["DP"])).toEqual({ kind: "unchanged" });
  });

  it("does nothing for empty input", () => {
    expect(editPatterns(["DP"], "add", ["  "])).toEqual({ kind: "unchanged" });
  });
});

describe("editSources", () => {
  it("adds to the comma list without duplicates", () => {
    expect(editSources(null, "add", ["Blind 75"])).toEqual({ kind: "changed", next: "Blind 75" });
    expect(editSources("Blind 75", "add", ["blind 75", "NeetCode 150"])).toEqual({
      kind: "changed",
      next: "Blind 75, NeetCode 150",
    });
    expect(editSources("Blind 75", "add", ["BLIND 75"])).toEqual({ kind: "unchanged" });
  });

  it("skips an entry whose list would pass 200 characters", () => {
    expect(editSources("x".repeat(195), "add", ["Blind 75"])).toEqual({ kind: "skipped" });
  });

  it("removes a source and clears the field when none are left", () => {
    expect(editSources("Blind 75, NeetCode 150", "remove", ["blind 75"])).toEqual({ kind: "changed", next: "NeetCode 150" });
    expect(editSources("Blind 75", "remove", ["Blind 75"])).toEqual({ kind: "changed", next: null });
    expect(editSources("Blind 75", "remove", ["Grind 169"])).toEqual({ kind: "unchanged" });
  });
});
