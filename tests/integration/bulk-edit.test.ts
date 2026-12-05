import { describe, it, expect } from "vitest";
import { runInTestTransaction } from "@/tests/helpers/test-db";
import {
  createTestEntry,
  createTestPattern,
  createTestPatternProblem,
  createTestProblem,
  createTestUser,
  createTestUserSettings,
} from "@/tests/helpers/factories";
import { setTestUser } from "@/tests/helpers/auth-helper";
import { bulkDeleteEntries, bulkEditEntries, bulkSetCustomValue, bulkSetRevisit } from "@/app/actions/entry-actions";

describe("bulk edit on /problems", () => {
  it("adds and removes patterns across entries, keeping each entry's own list", async () => {
    await runInTestTransaction(async (tx) => {
      const user = await createTestUser({}, tx);
      setTestUser(user);
      const arrays = await createTestPattern({ name: `Arrays ${user.id}` }, tx);

      // One entry with its own list, one that shows the problem's catalog pattern
      const p1 = await createTestProblem({ title: "A" }, tx);
      const p2 = await createTestProblem({ title: "B" }, tx);
      await createTestPatternProblem(p2.id, arrays.id, "SHEET", tx);
      const { entry: own } = await createTestEntry(user.id, p1.id, { patternOverride: ["Greedy"] }, tx);
      const { entry: sheet } = await createTestEntry(user.id, p2.id, {}, tx);

      const added = await bulkEditEntries({ entryIds: [own.id, sheet.id], field: "patterns", mode: "add", values: ["Sliding Window"] });
      expect(added).toMatchObject({ changed: 2, unchanged: 0, skipped: 0, missing: 0 });

      const after = await tx.entry.findMany({ where: { id: { in: [own.id, sheet.id] } } });
      const byId = new Map<string, any>(after.map((e: any) => [e.id, e]));
      expect(byId.get(own.id).patternOverride).toEqual(["Greedy", "Sliding Window"]);
      // The catalog pattern is kept, not replaced
      expect(byId.get(sheet.id).patternOverride).toEqual([arrays.name, "Sliding Window"]);
      expect(byId.get(own.id).topic).toBe("Greedy");

      // Adding again changes nothing
      const again = await bulkEditEntries({ entryIds: [own.id, sheet.id], field: "patterns", mode: "add", values: ["sliding window"] });
      expect(again).toMatchObject({ changed: 0, unchanged: 2 });

      const removed = await bulkEditEntries({ entryIds: [own.id, sheet.id], field: "patterns", mode: "remove", values: ["Greedy"] });
      expect(removed).toMatchObject({ changed: 1, unchanged: 1 });
      expect((await tx.entry.findUnique({ where: { id: own.id } })).patternOverride).toEqual(["Sliding Window"]);
    });
  });

  it("adds and removes sources, and never touches another user's entries", async () => {
    await runInTestTransaction(async (tx) => {
      const user = await createTestUser({}, tx);
      const other = await createTestUser({}, tx);
      setTestUser(user);
      const p1 = await createTestProblem({ title: "C" }, tx);
      const p2 = await createTestProblem({ title: "D" }, tx);
      const { entry: mine } = await createTestEntry(user.id, p1.id, { sourceList: "Blind 75" }, tx);
      const { entry: theirs } = await createTestEntry(other.id, p2.id, {}, tx);

      const res = await bulkEditEntries({ entryIds: [mine.id, theirs.id], field: "sources", mode: "add", values: ["NeetCode 150"] });
      expect(res).toMatchObject({ changed: 1, missing: 1 });
      expect((await tx.entry.findUnique({ where: { id: mine.id } })).sourceList).toBe("Blind 75, NeetCode 150");
      expect((await tx.entry.findUnique({ where: { id: theirs.id } })).sourceList).toBeNull();

      await bulkEditEntries({ entryIds: [mine.id], field: "sources", mode: "remove", values: ["blind 75", "NeetCode 150"] });
      expect((await tx.entry.findUnique({ where: { id: mine.id } })).sourceList).toBeNull();
    });
  });

  it("bulk delete removes only the user's own entries", async () => {
    await runInTestTransaction(async (tx) => {
      const user = await createTestUser({}, tx);
      const other = await createTestUser({}, tx);
      setTestUser(user);
      const p1 = await createTestProblem({ title: "E" }, tx);
      const p2 = await createTestProblem({ title: "F" }, tx);
      const { entry: mine } = await createTestEntry(user.id, p1.id, {}, tx);
      const { entry: theirs } = await createTestEntry(other.id, p2.id, {}, tx);

      expect(await bulkDeleteEntries([mine.id, theirs.id])).toEqual({ deleted: 1 });
      expect(await tx.entry.findUnique({ where: { id: mine.id } })).toBeNull();
      expect(await tx.entry.findUnique({ where: { id: theirs.id } })).not.toBeNull();
    });
  });

  it("flagging for revisit pulls far-off due dates in, never pushes near ones out", async () => {
    await runInTestTransaction(async (tx) => {
      const user = await createTestUser({}, tx);
      setTestUser(user);
      const p1 = await createTestProblem({ title: "G" }, tx);
      const p2 = await createTestProblem({ title: "H" }, tx);
      const far = new Date(Date.now() + 60 * 86_400_000);
      const near = new Date(Date.now() + 86_400_000);
      const { entry: a } = await createTestEntry(user.id, p1.id, { createReviewCard: true, due: far }, tx);
      const { entry: b } = await createTestEntry(user.id, p2.id, { createReviewCard: true, due: near }, tx);

      expect(await bulkSetRevisit([a.id, b.id], true)).toEqual({ changed: 2 });
      const cardA = await tx.reviewCard.findUnique({ where: { entryId: a.id } });
      const cardB = await tx.reviewCard.findUnique({ where: { entryId: b.id } });
      expect(cardA.due.getTime()).toBeLessThan(far.getTime());
      expect(cardB.due.getTime()).toBe(near.getTime());

      expect(await bulkSetRevisit([a.id, b.id], false)).toEqual({ changed: 2 });
      expect((await tx.entry.findUnique({ where: { id: a.id } })).revisit).toBe(false);
    });
  });

  it("sets and clears a custom column, keeping other custom values", async () => {
    await runInTestTransaction(async (tx) => {
      const user = await createTestUser({}, tx);
      setTestUser(user);
      await createTestUserSettings(
        user.id,
        { customFields: [{ id: "company", label: "Company", type: "select", options: ["Google"] }, { id: "notes2", label: "Extra", type: "text" }] },
        tx
      );
      const p1 = await createTestProblem({ title: "I" }, tx);
      const { entry } = await createTestEntry(user.id, p1.id, { customValues: { notes2: "keep me" } }, tx);

      expect(await bulkSetCustomValue({ entryIds: [entry.id], fieldId: "company", value: "Meta" })).toMatchObject({ changed: 1 });
      expect((await tx.entry.findUnique({ where: { id: entry.id } })).customValues).toEqual({ notes2: "keep me", company: "Meta" });
      // A new select option is saved to the column
      const settings = await tx.userSettings.findUnique({ where: { userId: user.id } });
      expect(settings.customFields[0].options).toEqual(["Google", "Meta"]);

      expect(await bulkSetCustomValue({ entryIds: [entry.id], fieldId: "company", value: null })).toMatchObject({ changed: 1 });
      expect((await tx.entry.findUnique({ where: { id: entry.id } })).customValues).toEqual({ notes2: "keep me" });
    });
  });
});
