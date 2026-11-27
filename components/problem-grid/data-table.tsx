"use client";
import React from "react";

import { useState, useMemo, useRef } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  flexRender,
  SortingState,
} from "@tanstack/react-table";
import { Download, Search, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { openLogProblem } from "@/lib/log-problem";
import { buildColumns, ProblemGridRow } from "./columns";
import { filterNonOverlappingFields, formatCustomValue, type CustomFieldDef } from "@/lib/custom-fields";
import { cn } from "@/lib/utils";
import Papa from "papaparse";

interface DataTableProps {
  data: ProblemGridRow[];
  patternsList: string[];
  customFields?: CustomFieldDef[];
  showSource?: boolean;
}

const filterFieldClass =
  "h-[34px] w-full rounded-sm border border-border-strong bg-surface text-xs text-foreground shadow-xs transition-[border-color,box-shadow] focus-visible:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/25";
const filterSelectClass = `${filterFieldClass} py-2 pl-3 pr-8 leading-4`;

const PAGE_SIZE_OPTIONS = [25, 50, 100, 250] as const;
/** "All" is just a page size larger than any log. */
const ALL_ROWS = Number.MAX_SAFE_INTEGER;

export function DataTable({ data, patternsList, customFields: rawFields, showSource = false }: DataTableProps) {
  // Never show a custom field twice or alongside the built-in it duplicates.
  const customFields = useMemo(() => filterNonOverlappingFields(rawFields ?? []), [rawFields]);
  const columns = useMemo(() => buildColumns({ customFields, showSource }), [customFields, showSource]);
  const [sorting, setSorting] = useState<SortingState>([{ id: "firstSolvedAt", desc: true }]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [selectedView, setSelectedView] = useState<"ALL" | "REVISIT" | "LEECH" | "DUE" | "UNTAGGED">("ALL");
  const [difficultyFilter, setDifficultyFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [patternFilter, setPatternFilter] = useState<string>("ALL");
  const tableContainerRef = useRef<HTMLDivElement>(null);

  // Filter data according to active presets & filters
  const filteredData = useMemo(() => {
    const now = Date.now();
    return data.filter((item) => {
      // Preset Views
      if (selectedView === "REVISIT" && !item.revisit) return false;
      if (selectedView === "LEECH" && item.lapses < 3) return false;
      if (selectedView === "UNTAGGED" && item.patterns.length > 0) return false;
      if (selectedView === "DUE") {
        if (!item.due) return false;
        if (new Date(item.due).getTime() > now) return false;
      }

      // Column Filters
      if (difficultyFilter !== "ALL" && item.difficulty !== difficultyFilter) return false;
      if (statusFilter !== "ALL" && item.status !== statusFilter) return false;
      if (patternFilter !== "ALL" && !item.patterns.includes(patternFilter)) return false;

      // Global Search Filter
      if (globalFilter.trim()) {
        const q = globalFilter.toLowerCase();
        const numStr = item.number != null ? `#${item.number}` : "";
        const titleMatch = item.title.toLowerCase().includes(q);
        const ideaMatch = item.idea?.toLowerCase().includes(q);
        const mistakeMatch = item.mistake?.toLowerCase().includes(q);
        const patternMatch = item.patterns.some((p) => p.toLowerCase().includes(q));
        const extraMatch =
          item.sourceList?.toLowerCase().includes(q) ||
          customFields.some((f) => formatCustomValue(f, item.customValues?.[f.id]).toLowerCase().includes(q));
        if (!titleMatch && !numStr.includes(q) && !ideaMatch && !mistakeMatch && !patternMatch && !extraMatch) {
          return false;
        }
      }

      return true;
    });
  }, [data, customFields, selectedView, difficultyFilter, statusFilter, patternFilter, globalFilter]);

  const table = useReactTable({
    data: filteredData,
    columns,
    state: {
      sorting,
    },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: {
        pageSize: 50,
      },
    },
  });

  const jumpToTableTop = () => {
    requestAnimationFrame(() => {
      tableContainerRef.current?.scrollIntoView({ behavior: "instant", block: "nearest" });
    });
  };

  const handleExportCsv = () => {
    const sanitize = (val: string) => {
      if (val && /^[=+\-@]/.test(val)) {
        return "'" + val;
      }
      return val;
    };

    const csvRows = filteredData.map((row) => ({
      "Problem Name": sanitize(row.number != null ? `${row.number}. ${row.title}` : row.title),
      "Problem Link": sanitize(row.url),
      Topic: sanitize(row.topicTags.join(", ")),
      Pattern: sanitize(row.patterns.join(", ")),
      Idea: sanitize(row.idea || ""),
      "What I did wrong": sanitize(row.mistake || ""),
      Status: sanitize(
        row.status === "SOLVED_UNAIDED"
          ? "Solved cold"
          : row.status === "SOLVED_WITH_HELP"
          ? "Used hint"
          : "Saw solution"
      ),
      "Revisit?": sanitize(row.revisit ? "Yes" : "No"),
      Source: sanitize(row.sourceList || ""),
      ...Object.fromEntries(customFields.map((f) => [f.label, sanitize(formatCustomValue(f, row.customValues?.[f.id]))])),
    }));

    const csv = Papa.unparse(csvRows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `problems-export-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-1">
        <div className="segmented-track flex-wrap">
          {(
            [
              { id: "ALL", label: `All (${data.length})` },
              { id: "DUE", label: "Due today" },
              { id: "REVISIT", label: "Revisit flagged" },
              { id: "LEECH", label: "Stuck (≥3)" },
              { id: "UNTAGGED", label: "Untagged" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedView(tab.id)}
              className={cn("segmented-thumb", selectedView === tab.id && "segmented-thumb-active")}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="pressable btn-secondary flex h-[30px] items-center gap-1.5 whitespace-nowrap rounded-sm px-3 text-xs font-medium"
          >
            <Download className="h-3 w-3" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => openLogProblem()}
            className="pressable btn-primary flex h-[30px] items-center gap-1.5 whitespace-nowrap rounded-sm px-3 text-xs font-medium"
          >
            <Plus className="h-3 w-3" />
            <span>Log problem</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
        <div className="relative min-w-0">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-3" />
          <input
            type="text"
            placeholder="Search problems, ideas, mistakes…"
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            className={`${filterFieldClass} pl-8 pr-3 placeholder:text-ink-3`}
          />
        </div>

        <select
          aria-label="Filter by difficulty"
          value={difficultyFilter}
          onChange={(e) => setDifficultyFilter(e.target.value)}
          className={filterSelectClass}
        >
          <option value="ALL">All difficulties</option>
          <option value="EASY">Easy</option>
          <option value="MEDIUM">Medium</option>
          <option value="HARD">Hard</option>
        </select>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={filterSelectClass}
        >
          <option value="ALL">All statuses</option>
          <option value="SOLVED_UNAIDED">Solved cold</option>
          <option value="SOLVED_WITH_HELP">Used hint</option>
          <option value="ATTEMPTED_FAILED">Saw solution</option>
        </select>

        <select
          aria-label="Filter by pattern"
          value={patternFilter}
          onChange={(e) => setPatternFilter(e.target.value)}
          className={filterSelectClass}
        >
          <option value="ALL">All patterns ({patternsList.length})</option>
          {patternsList.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      <div
        ref={tableContainerRef}
        className="overflow-hidden rounded-lg border border-border bg-surface shadow-xs"
      >
        <div className="overflow-x-auto">
          <table style={{ minWidth: table.getTotalSize() }} className="w-full table-fixed border-collapse text-left text-xs">
            <colgroup>
              {table.getAllLeafColumns().map((column) => (
                <col key={column.id} style={{ width: column.getSize() }} />
              ))}
            </colgroup>
            <thead className="sticky top-0 z-10 border-b border-border bg-surface-subtle/90 text-[12px] font-medium tracking-normal text-ink-2 backdrop-blur-sm">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <th
                      key={header.id}
                      onClick={header.column.getToggleSortingHandler()}
                      className="group/th cursor-pointer select-none whitespace-nowrap border-r border-border-subtle px-3 py-2.5 font-semibold last:border-r-0 hover:text-foreground"
                    >
                      <div className="flex items-center gap-1">
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {header.column.getIsSorted() === "asc" && " ↑"}
                        {header.column.getIsSorted() === "desc" && " ↓"}
                      </div>
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            {table.getRowModel().rows.length > 0 && (
              <tbody className="divide-y divide-border-subtle">
                {table.getRowModel().rows.map((row) => (
                  <tr key={row.id} className="group/row transition-colors hover:bg-surface-hover">
                    {row.getVisibleCells().map((cell) => (
                      <td
                        key={cell.id}
                        className="border-r border-border-subtle px-3 py-2 align-middle last:border-r-0"
                      >
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            )}
          </table>
        </div>
        {table.getRowModel().rows.length === 0 && (
          <div className="border-t border-border bg-surface-subtle/40 px-4 py-10 text-center text-xs text-ink-2">
            No problems match the current filter.
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-ink-2">
        <div className="tabular-nums">
          Showing {table.getRowModel().rows.length} of {filteredData.length} records
        </div>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-1.5">
            <span className="whitespace-nowrap">Per page</span>
            <select
              value={table.getState().pagination.pageSize}
              onChange={(e) => {
                table.setPageSize(Number(e.target.value));
                jumpToTableTop();
              }}
              className="h-[30px] rounded-sm border border-border-strong bg-surface py-1.5 pl-2.5 pr-7 text-xs leading-4 tabular-nums text-foreground shadow-xs focus-visible:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/25"
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
              <option value={ALL_ROWS}>All</option>
            </select>
          </label>
          <button
            type="button"
            onClick={() => {
              table.previousPage();
              jumpToTableTop();
            }}
            disabled={!table.getCanPreviousPage()}
            className="pressable btn-secondary flex h-[30px] items-center gap-1 whitespace-nowrap rounded-sm px-2.5 text-xs font-medium disabled:opacity-45"
          >
            <ChevronLeft className="h-3 w-3" /> Prev
          </button>
          <span className="whitespace-nowrap tabular-nums">
            Page {table.getState().pagination.pageIndex + 1} of {Math.max(1, table.getPageCount())}
          </span>
          <button
            type="button"
            onClick={() => {
              table.nextPage();
              jumpToTableTop();
            }}
            disabled={!table.getCanNextPage()}
            className="pressable btn-secondary flex h-[30px] items-center gap-1 whitespace-nowrap rounded-sm px-2.5 text-xs font-medium disabled:opacity-45"
          >
            Next <ChevronRight className="h-3 w-3" />
          </button>
        </div>
      </div>
    </div>
  );
}
