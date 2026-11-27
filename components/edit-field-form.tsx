"use client";

import React, { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteCustomField, updateCustomField } from "@/app/actions/settings-actions";
import { TYPE_LABELS } from "@/components/import/column-mapper";
import { MAX_SELECT_OPTIONS, type CustomFieldDef } from "@/lib/custom-fields";
import { cn } from "@/lib/utils";

const controlClass = "h-[30px] shrink-0 whitespace-nowrap rounded-sm px-2.5 text-xs font-medium";
const inputClass =
  "h-[32px] w-full min-w-0 rounded-sm border border-border-strong bg-surface px-2.5 py-0 text-xs text-foreground shadow-xs placeholder:text-ink-3 focus-visible:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/25";
const labelClass = "block text-[11px] font-medium text-ink-2";

/** Rename / edit options / delete one custom column. Type is fixed (values are stored by type). */
export function EditFieldForm({
  field,
  onDone,
  onCancel,
}: {
  field: CustomFieldDef;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [label, setLabel] = useState(field.label);
  const [options, setOptions] = useState((field.options ?? []).join(", "));
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const run = (action: () => Promise<unknown>) =>
    startTransition(async () => {
      try {
        await action();
        onDone();
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    });

  const save = () => {
    const trimmed = label.trim();
    if (!trimmed) return;
    const parsed = options.split(",").map((o) => o.trim()).filter(Boolean);
    if (parsed.length > MAX_SELECT_OPTIONS) {
      setError(`At most ${MAX_SELECT_OPTIONS} options.`);
      return;
    }
    run(() => updateCustomField(field.id, { label: trimmed, ...(field.type === "select" ? { options: parsed } : {}) }));
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.target as HTMLElement).tagName !== "TEXTAREA") {
      e.preventDefault();
      e.stopPropagation();
      save();
    } else if (e.key === "Escape") {
      e.stopPropagation();
      onCancel();
    }
  };

  if (confirmDelete) {
    return (
      <div className="space-y-2.5 rounded-md border border-border-strong bg-surface p-3.5 shadow-sheet">
        <p className="text-xs text-foreground">
          Delete <span className="font-semibold">{field.label}</span>?
        </p>
        <p className="text-[11px] text-ink-2">
          The column disappears everywhere. Values stay saved and return if you add a column with the same name.
        </p>
        {error && <p className="text-[11px] text-danger">{error}</p>}
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setConfirmDelete(false)}
            className={cn(controlClass, "pressable btn-secondary")}
          >
            Keep
          </button>
          <button
            type="button"
            autoFocus
            disabled={isPending}
            onClick={() => run(() => deleteCustomField(field.id))}
            className={cn(controlClass, "pressable outcome-fill-failed disabled:opacity-50")}
          >
            {isPending ? "Deleting…" : "Delete column"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2.5 rounded-md border border-border-strong bg-surface p-3.5 shadow-sheet">
      <div className="space-y-1">
        <label htmlFor={`edit-${field.id}`} className={labelClass}>
          Name <span className="font-normal text-ink-3">· {TYPE_LABELS[field.type]}</span>
        </label>
        <input
          id={`edit-${field.id}`}
          autoFocus
          type="text"
          maxLength={60}
          value={label}
          onChange={(e) => {
            setLabel(e.target.value);
            setError(null);
          }}
          onKeyDown={onKeyDown}
          className={inputClass}
        />
      </div>

      {field.type === "select" && (
        <div className="space-y-1">
          <label htmlFor={`edit-${field.id}-opts`} className={labelClass}>
            Options <span className="font-normal text-ink-3">· comma-separated</span>
          </label>
          <textarea
            id={`edit-${field.id}-opts`}
            rows={2}
            value={options}
            onChange={(e) => {
              setOptions(e.target.value);
              setError(null);
            }}
            onKeyDown={onKeyDown}
            placeholder="Google, Meta, Amazon"
            className="w-full resize-y rounded-sm border border-border-strong bg-surface px-2.5 py-1.5 text-xs text-foreground shadow-xs placeholder:text-ink-3 focus-visible:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/25"
          />
        </div>
      )}

      {error && <p className="text-[11px] text-danger">{error}</p>}

      <div className="flex items-center justify-between gap-3 pt-0.5">
        <button
          type="button"
          onClick={() => setConfirmDelete(true)}
          className="flex items-center gap-1 text-[11px] text-ink-2 transition-colors hover:text-danger"
        >
          <Trash2 className="h-3 w-3" /> Delete
        </button>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onCancel}
            className={cn(controlClass, "pressable btn-secondary")}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={save}
            disabled={isPending || !label.trim()}
            className={cn(controlClass, "pressable btn-primary disabled:opacity-50")}
          >
            {isPending ? "Saving…" : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}
