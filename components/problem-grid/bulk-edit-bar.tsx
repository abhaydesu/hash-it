"use client";

import React, { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2, X } from "lucide-react";
import { TagCombobox } from "@/components/ui/tag-combobox";
import {
  bulkEditEntries,
  bulkSetCustomValue,
  bulkSetRevisit,
} from "@/app/actions/entry-actions";
import { getLogFormConfig } from "@/app/actions/settings-actions";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Reveal } from "@/components/ui/reveal";
import { CustomFieldInputs, type CustomDraft } from "@/components/custom-field-inputs";
import { canonicalPattern, suggestPatterns } from "@/lib/pattern-match";
import { normalizePatternList, cn } from "@/lib/utils";
import { splitSources, type BulkField, type BulkMode } from "@/lib/bulk-edit";
import type { CustomFieldDef } from "@/lib/custom-fields";
import { usePatternOptions } from "./cell-editors";
import type { ProblemGridRow } from "./columns";

const NOUN: Record<BulkField, { one: string; placeholder: string }> = {
  patterns: { one: "pattern", placeholder: "Sliding Window, Two Pointers…" },
  sources: { one: "source", placeholder: "Blind 75, NeetCode 150, a contest…" },
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function tagSummary(field: BulkField, mode: BulkMode, values: string[], r: { changed: number; unchanged: number; skipped: number }) {
  const what = values.join(", ");
  const verb = mode === "add" ? `Added ${what} to` : `Removed ${what} from`;
  const parts = [r.changed > 0 ? `${verb} ${plural(r.changed, "problem")}.` : "Nothing to change."];
  if (r.unchanged > 0) {
    parts.push(mode === "add" ? `${r.unchanged} already had it.` : `${r.unchanged} didn't have it.`);
  }
  if (r.skipped > 0) {
    parts.push(
      field === "patterns"
        ? mode === "add"
          ? `${r.skipped} skipped: 10 patterns is the limit.`
          : `${r.skipped} skipped: that's the problem's own pattern, so it can't be removed.`
        : `${r.skipped} skipped: the source list would pass 200 characters.`
    );
  }
  return parts.join(" ");
}

let sourceCache: string[] | null = null;

/** The column Edit changes: the two tag columns, the revisit flag, or one of the user's own columns. */
type Target = BulkField | "revisit" | `custom:${string}`;

/**
 * The bar over /problems while rows are selected. Edit changes one column on all of them
 * (Patterns, Source, Revisit, or any custom column); Delete removes them.
 */
export function BulkEditBar({
  open = true,
  selected,
  matchingCount,
  customFields = [],
  onSelectAllMatching,
  onClear,
  onDelete,
}: {
  /** False while the bar slides away; it closes its panel and message then. */
  open?: boolean;
  selected: ProblemGridRow[];
  matchingCount: number;
  customFields?: CustomFieldDef[];
  onSelectAllMatching: () => void;
  onClear: () => void;
  /** The table removes the rows at once and shows its own progress while the server catches up. */
  onDelete: (ids: string[]) => void;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [target, setTarget] = useState<Target>("patterns");
  // "a" is the first action (Add / Flag / Set), "b" the second (Remove / Unflag / Clear).
  const [mode, setMode] = useState<"a" | "b">("a");
  const [values, setValues] = useState<string[]>([]);
  const [draft, setDraft] = useState<CustomDraft>({});
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const [isPending, startTransition] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const tagField: BulkField | null = target === "patterns" || target === "sources" ? target : null;
  const customDef = target.startsWith("custom:") ? customFields.find((f) => `custom:${f.id}` === target) : undefined;
  const known = usePatternOptions(editing && target === "patterns");
  const [sources, setSources] = useState<string[]>(sourceCache ?? []);

  useEffect(() => {
    if (!editing || target !== "sources" || sourceCache) return;
    let cancelled = false;
    getLogFormConfig()
      .then((cfg) => {
        sourceCache = cfg.sources;
        if (!cancelled) setSources(cfg.sources);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [editing, target]);

  useEffect(() => {
    if (open) return;
    setEditing(false);
    setMessage(null);
  }, [open]);

  // If the column being edited is deleted elsewhere, fall back to Patterns.
  useEffect(() => {
    if (target.startsWith("custom:") && !customDef) setTarget("patterns");
  }, [target, customDef]);

  const targets: { id: Target; label: string }[] = [
    { id: "patterns", label: "Patterns" },
    { id: "sources", label: "Source" },
    { id: "revisit", label: "Revisit" },
    ...customFields.map((f) => ({ id: `custom:${f.id}` as Target, label: f.label })),
  ];

  const modeLabels: [string, string] = tagField
    ? ["Add", "Remove"]
    : target === "revisit"
      ? ["Flag", "Unflag"]
      : ["Set", "Clear"];

  // Removing offers only what the selected rows actually have
  const present =
    target === "patterns"
      ? normalizePatternList(selected.flatMap((r) => r.patterns))
      : [...new Set(selected.flatMap((r) => splitSources(r.sourceList)))];

  const reset = () => {
    setMode("a");
    setValues([]);
    setDraft({});
  };

  const pick = (next: Target) => {
    setTarget(next);
    reset();
    setMessage(null);
  };

  // A yes/no column has nothing to type: Set means Yes.
  const customValue = customDef ? (customDef.type === "boolean" ? true : (draft[customDef.id] ?? null)) : null;
  const canApply =
    !isPending &&
    (tagField ? values.length > 0 : customDef ? mode === "b" || (customValue !== null && customValue !== "") : true);

  const run = (action: () => Promise<string>) => {
    setMessage(null);
    startTransition(async () => {
      try {
        setMessage({ text: await action() });
        reset();
        router.refresh();
      } catch {
        setMessage({ text: "Couldn't save those changes. Try again.", error: true });
      }
    });
  };

  const apply = () => {
    if (!canApply) return;
    const ids = selected.map((r) => r.id);
    if (tagField) {
      const snapshot = { field: tagField, mode: (mode === "a" ? "add" : "remove") as BulkMode, values };
      run(async () => {
        const res = await bulkEditEntries({ entryIds: ids, ...snapshot });
        if (snapshot.field === "sources") sourceCache = null;
        return tagSummary(snapshot.field, snapshot.mode, snapshot.values, res);
      });
    } else if (target === "revisit") {
      const flag = mode === "a";
      run(async () => {
        const { changed } = await bulkSetRevisit(ids, flag);
        const rest = ids.length - changed;
        const head = changed > 0 ? `${flag ? "Flagged" : "Unflagged"} ${plural(changed, "problem")}.` : "Nothing to change.";
        return rest > 0 ? `${head} ${rest} ${flag ? "already flagged" : "weren't flagged"}.` : head;
      });
    } else if (customDef) {
      const value = mode === "a" ? customValue : null;
      const label = customDef.label;
      run(async () => {
        const { changed, unchanged } = await bulkSetCustomValue({ entryIds: ids, fieldId: customDef.id, value });
        const head =
          changed > 0
            ? `${value === null ? "Cleared" : "Set"} ${label} on ${plural(changed, "problem")}.`
            : "Nothing to change.";
        return unchanged > 0 ? `${head} ${unchanged} ${value === null ? "were already empty" : "already had it"}.` : head;
      });
    }
  };

  const iconButton =
    "pressable flex h-[28px] w-[28px] items-center justify-center rounded-sm border border-border-strong bg-surface text-ink-2 shadow-xs hover:bg-surface-hover hover:text-foreground disabled:opacity-50";

  const applyLabel = tagField
    ? `${mode === "a" ? "Add to" : "Remove from"} ${plural(selected.length, "problem")}`
    : target === "revisit"
      ? `${mode === "a" ? "Flag" : "Unflag"} ${plural(selected.length, "problem")}`
      : `${mode === "a" ? "Set on" : "Clear on"} ${plural(selected.length, "problem")}`;

  return (
    <div role="region" aria-label="Bulk edit" className="rounded-lg border border-brand-border bg-brand-tint/40 text-xs">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2">
        <span className="font-medium tabular-nums text-foreground">{selected.length} selected</span>
        {selected.length < matchingCount && (
          <button type="button" onClick={onSelectAllMatching} className="font-medium text-brand-ink hover:underline">
            Select all {matchingCount} matching
          </button>
        )}
        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Edit"
            title="Edit a column on the selected problems"
            aria-expanded={editing}
            onClick={() => {
              setEditing((e) => !e);
              reset();
              setMessage(null);
            }}
            className={cn(iconButton, editing && "border-brand-border bg-brand-tint text-foreground hover:bg-brand-tint")}
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label="Delete"
            title="Delete the selected problems"
            onClick={() => setConfirmDelete(true)}
            className={cn(iconButton, "hover:border-danger-border hover:bg-danger-tint hover:text-danger")}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear selection"
            title="Clear selection"
            className="pressable flex h-[28px] w-[28px] items-center justify-center rounded-sm text-ink-2 hover:bg-surface-hover hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <Reveal open={editing}>
        <div
          className={cn(
            "flex flex-wrap items-center gap-2 border-t border-brand-border/60 bg-surface px-3 py-2",
            // The white panel would poke past the bar's rounded corners without this.
            !message && "rounded-b-[calc(var(--radius-lg)-1px)]"
          )}
        >
          <select
            aria-label="Column"
            value={target}
            onChange={(e) => pick(e.target.value as Target)}
            className="h-[34px] max-w-[11rem] shrink-0 rounded-sm border border-border-strong bg-surface py-1.5 pl-2.5 pr-7 text-xs font-medium leading-4 text-foreground shadow-xs focus-visible:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/25"
          >
            {targets.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>

          <div className="segmented-track shrink-0" role="radiogroup" aria-label="Action">
            {(["a", "b"] as const).map((m, i) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={mode === m}
                onClick={() => {
                  setMode(m);
                  setValues([]);
                }}
                className={cn("segmented-thumb", mode === m && "segmented-thumb-active")}
              >
                {modeLabels[i]}
              </button>
            ))}
          </div>

          <div key={`${target}-${mode}`} className="bulk-swap min-w-[12rem] flex-1">
            {tagField && (
              <TagCombobox
                id={`bulk-${tagField}`}
                label={`${mode === "a" ? "Add" : "Remove"} ${NOUN[tagField].one}`}
                hideLabel
                noun={NOUN[tagField].one}
                tags={values}
                onTagsChange={setValues}
                showOnFocus
                maxLength={120}
                placeholder={
                  mode === "b" && present.length === 0 ? `None of these have a ${NOUN[tagField].one}` : NOUN[tagField].placeholder
                }
                {...(mode === "b"
                  ? { options: present }
                  : tagField === "patterns"
                    ? {
                        getSuggestions: (q: string, current: string[]) => suggestPatterns(q, known, current),
                        normalize: (raw: string) => normalizePatternList([raw]).map((part) => canonicalPattern(part, known)),
                      }
                    : { options: sources, allowCreate: true })}
              />
            )}

            {target === "revisit" && (
              <p className="text-ink-2">
                {mode === "a" ? "Brings them up for review sooner. Due dates only move earlier." : "Due dates stay as they are."}
              </p>
            )}

            {customDef &&
              (mode === "b" ? (
                <p className="text-ink-2">Empties {customDef.label} on these problems.</p>
              ) : customDef.type === "boolean" ? (
                <p className="text-ink-2">Sets {customDef.label} to Yes.</p>
              ) : (
                <CustomFieldInputs fields={[customDef]} values={draft} onChange={setDraft} hideLabels className="sm:grid-cols-1" />
              ))}
          </div>

          <button
            type="button"
            disabled={!canApply}
            onClick={apply}
            className="pressable btn-primary h-[34px] shrink-0 rounded-sm px-3 text-xs font-medium disabled:opacity-50"
          >
            {isPending ? "Saving…" : applyLabel}
          </button>
        </div>
      </Reveal>

      <ConfirmDialog
        isOpen={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`Delete ${plural(selected.length, "problem")}?`}
        description="Their notes and review history go too. This can't be undone."
        confirmText="Delete"
        tone="danger"
        onConfirm={() => onDelete(selected.map((r) => r.id))}
      />

      <Reveal open={message !== null}>
        <div
          role="status"
          className={cn(
            "border-t border-brand-border/60 px-3 py-2",
            message?.error ? "text-danger" : "text-ink-2"
          )}
        >
          {message?.text}
        </div>
      </Reveal>
    </div>
  );
}
