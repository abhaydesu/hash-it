import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ProblemGridRow } from "@/components/problem-grid/columns";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

const entryActions = vi.hoisted(() => ({
  deleteEntry: vi.fn(),
  updateEntryInline: vi.fn(),
  updateEntryCustomValues: vi.fn(),
  bulkEditEntries: vi.fn(),
  bulkDeleteEntries: vi.fn(),
  bulkSetRevisit: vi.fn(),
  bulkSetCustomValue: vi.fn(),
}));
vi.mock("@/app/actions/entry-actions", () => entryActions);
vi.mock("@/app/actions/settings-actions", () => ({
  addCustomField: vi.fn(),
  updateCustomField: vi.fn(),
  deleteCustomField: vi.fn(),
  getLogFormConfig: vi.fn().mockResolvedValue({ customFields: [], sources: ["Blind 75"], firstIntervals: {} }),
}));

import { DataTable } from "@/components/problem-grid/data-table";

function row(id: string, title: string, overrides: Partial<ProblemGridRow> = {}): ProblemGridRow {
  return {
    id,
    problemId: `p-${id}`,
    number: null,
    title,
    slug: id,
    url: `https://leetcode.com/problems/${id}`,
    platform: "LEETCODE",
    difficulty: "MEDIUM",
    status: "SOLVED_UNAIDED",
    revisit: false,
    patterns: [],
    topicTags: [],
    firstSolvedAt: new Date().toISOString(),
    lapses: 0,
    reps: 1,
    ...overrides,
  };
}

const data = [
  row("e1", "Two Sum", { patterns: ["Hash Table"], difficulty: "EASY" }),
  row("e2", "Three Sum", { patterns: ["Two Pointers"], sourceList: "Blind 75" }),
  row("e3", "Trapping Rain Water", { difficulty: "HARD" }),
];

beforeEach(() => vi.clearAllMocks());

describe("DataTable bulk edit", () => {
  it("shows the bar only while rows are selected", async () => {
    render(<DataTable data={data} patternsList={[]} />);
    expect(screen.queryByRole("region", { name: "Bulk edit" })).toBeNull();

    await userEvent.click(screen.getByRole("checkbox", { name: "Select Two Sum" }));
    const bar = screen.getByRole("region", { name: "Bulk edit" });
    expect(within(bar).getByText("1 selected")).toBeInTheDocument();

    await userEvent.click(within(bar).getByRole("button", { name: "Clear selection" }));
    expect(screen.queryByRole("region", { name: "Bulk edit" })).toBeNull();
  });

  it("selects the page from the header, and everything matching the filter", async () => {
    render(<DataTable data={data} patternsList={[]} />);
    await userEvent.click(screen.getByRole("checkbox", { name: "Select all on this page" }));
    expect(screen.getByText("3 selected")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Deselect all on this page" })).toBeChecked();

    await userEvent.click(screen.getByRole("checkbox", { name: "Deselect all on this page" }));
    expect(screen.queryByRole("region", { name: "Bulk edit" })).toBeNull();

    // One row selected, then widened to every row matching the current filter
    await userEvent.click(screen.getByRole("checkbox", { name: "Select Two Sum" }));
    expect(screen.getByRole("button", { name: "Select all 3 matching" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Select all 3 matching" }));
    expect(screen.getByText("3 selected")).toBeInTheDocument();
  });

  it("adds a pattern to the selected rows", async () => {
    entryActions.bulkEditEntries.mockResolvedValue({ changed: 2, unchanged: 0, skipped: 0, missing: 0 });
    render(<DataTable data={data} patternsList={[]} />);
    await userEvent.click(screen.getByRole("checkbox", { name: "Select Two Sum" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Select Three Sum" }));

    const bar = screen.getByRole("region", { name: "Bulk edit" });
    await userEvent.click(within(bar).getByRole("button", { name: "Edit" }));
    await userEvent.selectOptions(within(bar).getByRole("combobox", { name: "Column" }), "Patterns");
    const input = within(bar).getByRole("combobox", { name: "Add pattern" });
    await userEvent.type(input, "Sliding Window{Enter}");
    await userEvent.click(within(bar).getByRole("button", { name: "Add to 2 problems" }));

    expect(entryActions.bulkEditEntries).toHaveBeenCalledWith({
      entryIds: ["e1", "e2"],
      field: "patterns",
      mode: "add",
      values: ["Sliding Window"],
    });
    expect(await within(bar).findByRole("status")).toHaveTextContent("Added Sliding Window to 2 problems.");
    expect(refresh).toHaveBeenCalled();
  });

  it("removes a source, reporting rows that didn't have it", async () => {
    entryActions.bulkEditEntries.mockResolvedValue({ changed: 1, unchanged: 1, skipped: 0, missing: 0 });
    render(<DataTable data={data} patternsList={[]} showSource />);
    await userEvent.click(screen.getByRole("checkbox", { name: "Select Two Sum" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Select Three Sum" }));

    const bar = screen.getByRole("region", { name: "Bulk edit" });
    await userEvent.click(within(bar).getByRole("button", { name: "Edit" }));
    await userEvent.selectOptions(within(bar).getByRole("combobox", { name: "Column" }), "Source");
    await userEvent.click(within(bar).getByRole("radio", { name: "Remove" }));
    await userEvent.type(within(bar).getByRole("combobox", { name: "Remove source" }), "Blind 75{Enter}");
    await userEvent.click(within(bar).getByRole("button", { name: "Remove from 2 problems" }));

    expect(entryActions.bulkEditEntries).toHaveBeenCalledWith({
      entryIds: ["e1", "e2"],
      field: "sources",
      mode: "remove",
      values: ["Blind 75"],
    });
    await waitFor(() =>
      expect(within(bar).getByRole("status")).toHaveTextContent("Removed Blind 75 from 1 problem. 1 didn't have it.")
    );
  });

  it("says so when saving fails", async () => {
    entryActions.bulkEditEntries.mockRejectedValue(new Error("offline"));
    render(<DataTable data={data} patternsList={[]} />);
    await userEvent.click(screen.getByRole("checkbox", { name: "Select Two Sum" }));
    const bar = screen.getByRole("region", { name: "Bulk edit" });
    await userEvent.click(within(bar).getByRole("button", { name: "Edit" }));
    await userEvent.selectOptions(within(bar).getByRole("combobox", { name: "Column" }), "Source");
    await userEvent.type(within(bar).getByRole("combobox", { name: "Add source" }), "Grind 169{Enter}");
    await userEvent.click(within(bar).getByRole("button", { name: "Add to 1 problem" }));

    expect(await within(bar).findByRole("status")).toHaveTextContent("Couldn't save those changes. Try again.");
  });

  it("deletes the selected rows after confirming", async () => {
    entryActions.bulkDeleteEntries.mockResolvedValue({ deleted: 2 });
    render(<DataTable data={data} patternsList={[]} />);
    await userEvent.click(screen.getByRole("checkbox", { name: "Select Two Sum" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Select Trapping Rain Water" }));
    await userEvent.click(within(screen.getByRole("region", { name: "Bulk edit" })).getByRole("button", { name: "Delete" }));

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("Delete 2 problems?");
    expect(entryActions.bulkDeleteEntries).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete" }));

    expect(entryActions.bulkDeleteEntries).toHaveBeenCalledWith(["e1", "e3"]);
    await waitFor(() => expect(screen.queryByRole("region", { name: "Bulk edit" })).toBeNull());
    expect(refresh).toHaveBeenCalled();
  });

  it("hides deleted rows at once and shows progress until the server finishes", async () => {
    let finish!: (v: { deleted: number }) => void;
    entryActions.bulkDeleteEntries.mockReturnValue(new Promise((r) => (finish = r)));
    render(<DataTable data={data} patternsList={[]} />);
    await userEvent.click(screen.getByRole("checkbox", { name: "Select Two Sum" }));
    await userEvent.click(within(screen.getByRole("region", { name: "Bulk edit" })).getByRole("button", { name: "Delete" }));
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Delete" }));

    expect(screen.queryByText("Two Sum")).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("Deleting 1 problem…");
    finish({ deleted: 1 });
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Deleted 1 problem."));
  });

  it("puts rows back if the delete fails", async () => {
    entryActions.bulkDeleteEntries.mockRejectedValue(new Error("offline"));
    render(<DataTable data={data} patternsList={[]} />);
    await userEvent.click(screen.getByRole("checkbox", { name: "Select Two Sum" }));
    await userEvent.click(within(screen.getByRole("region", { name: "Bulk edit" })).getByRole("button", { name: "Delete" }));
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Delete" }));

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Couldn't delete those problems"));
    expect(screen.getByText("Two Sum")).toBeInTheDocument();
  });

  it("no longer puts a delete button in every row", () => {
    render(<DataTable data={data} patternsList={[]} />);
    expect(screen.queryByRole("button", { name: /delete/i })).toBeNull();
  });

  it("only shows the column choices after Edit is pressed", async () => {
    render(<DataTable data={data} patternsList={[]} />);
    await userEvent.click(screen.getByRole("checkbox", { name: "Select Two Sum" }));
    const bar = screen.getByRole("region", { name: "Bulk edit" });
    expect(within(bar).queryByRole("combobox", { name: "Column" })).toBeNull();
    await userEvent.click(within(bar).getByRole("button", { name: "Edit" }));
    expect(within(bar).getByRole("combobox", { name: "Column" })).toHaveValue("patterns");
    await userEvent.click(within(bar).getByRole("button", { name: "Edit" }));
    expect(within(bar).queryByRole("combobox", { name: "Column" })).toBeNull();
  });

  it("flags the selected rows for revisit", async () => {
    entryActions.bulkSetRevisit.mockResolvedValue({ changed: 1 });
    render(<DataTable data={data} patternsList={[]} />);
    await userEvent.click(screen.getByRole("checkbox", { name: "Select Two Sum" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Select Three Sum" }));
    const bar = screen.getByRole("region", { name: "Bulk edit" });
    await userEvent.click(within(bar).getByRole("button", { name: "Edit" }));
    await userEvent.selectOptions(within(bar).getByRole("combobox", { name: "Column" }), "Revisit");
    await userEvent.click(within(bar).getByRole("button", { name: "Flag 2 problems" }));

    expect(entryActions.bulkSetRevisit).toHaveBeenCalledWith(["e1", "e2"], true);
    expect(await within(bar).findByRole("status")).toHaveTextContent("Flagged 1 problem. 1 already flagged.");
  });

  it("sets and clears a custom column", async () => {
    entryActions.bulkSetCustomValue.mockResolvedValue({ changed: 2, unchanged: 0, missing: 0 });
    const fields = [{ id: "company", label: "Company", type: "select" as const, options: ["Google"] }];
    render(<DataTable data={data} patternsList={[]} customFields={fields} />);
    await userEvent.click(screen.getByRole("checkbox", { name: "Select Two Sum" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Select Three Sum" }));
    const bar = screen.getByRole("region", { name: "Bulk edit" });
    await userEvent.click(within(bar).getByRole("button", { name: "Edit" }));
    await userEvent.selectOptions(within(bar).getByRole("combobox", { name: "Column" }), "Company");

    expect(within(bar).getByRole("button", { name: "Set on 2 problems" })).toBeDisabled();
    await userEvent.type(within(bar).getByLabelText("Company"), "Google");
    await userEvent.click(within(bar).getByRole("button", { name: "Set on 2 problems" }));
    expect(entryActions.bulkSetCustomValue).toHaveBeenCalledWith({ entryIds: ["e1", "e2"], fieldId: "company", value: "Google" });
    expect(await within(bar).findByRole("status")).toHaveTextContent("Set Company on 2 problems.");

    await userEvent.click(within(bar).getByRole("radio", { name: "Clear" }));
    await userEvent.click(within(bar).getByRole("button", { name: "Clear on 2 problems" }));
    await waitFor(() =>
      expect(entryActions.bulkSetCustomValue).toHaveBeenLastCalledWith({ entryIds: ["e1", "e2"], fieldId: "company", value: null })
    );
  });
});
