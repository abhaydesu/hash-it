"use client";

import React, { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Check, Plus, Trash2 } from "lucide-react";
import { getCustomFields, saveCustomFields } from "@/app/actions/settings-actions";
import { Button } from "@/components/ui/button";
import { TYPE_LABELS } from "@/components/import/column-mapper";
import {
  CUSTOM_FIELD_TYPES,
  MAX_CUSTOM_FIELDS,
  MAX_SELECT_OPTIONS,
  fieldIdFromLabel,
  type CustomFieldDef,
  type CustomFieldType,
} from "@/lib/custom-fields";

const inputClass =
  "h-[34px] rounded-sm border border-border-strong bg-surface px-2.5 text-xs text-ink-1 shadow-xs transition-[border-color,box-shadow] focus-visible:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/25";

/** Settings section: the user's own columns (added via import or here). */
export function CustomFieldsManager({ initialFields }: { initialFields?: CustomFieldDef[] } = {}) {
  const [saved, setSaved] = useState<CustomFieldDef[] | null>(initialFields ?? null);
  const [fields, setFields] = useState<CustomFieldDef[]>(initialFields ?? []);
  const [newLabel, setNewLabel] = useState("");
  const [newType, setNewType] = useState<CustomFieldType>("text");
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Rendered by the settings page with its fields already loaded; only fetch when standalone.
    if (initialFields) return;
    getCustomFields()
      .then((defs) => {
        setSaved(defs);
        setFields(defs);
      })
      .catch((err) => setError(String(err)));
  }, [initialFields]);

  const savedIds = new Set(saved?.map((f) => f.id));
  const dirty = saved !== null && JSON.stringify(saved) !== JSON.stringify(fields);

  const update = (i: number, patch: Partial<CustomFieldDef>) =>
    setFields((prev) => prev.map((f, j) => (j === i ? { ...f, ...patch } : f)));
  const move = (i: number, d: -1 | 1) =>
    setFields((prev) => {
      const next = [...prev];
      [next[i], next[i + d]] = [next[i + d], next[i]];
      return next;
    });

  const add = () => {
    const label = newLabel.trim();
    if (!label) return;
    if (fields.some((f) => f.label.toLowerCase() === label.toLowerCase())) {
      setError(`A field named "${label}" already exists.`);
      return;
    }
    const id = fieldIdFromLabel(label, [...fields.map((f) => f.id), ...(saved ?? []).map((f) => f.id)]);
    setFields((prev) => [...prev, { id, label, type: newType, ...(newType === "select" ? { options: [] } : {}) }]);
    setNewLabel("");
    setError(null);
  };

  const save = async () => {
    setStatus("saving");
    setError(null);
    try {
      const cleaned = fields.map((f) => ({ ...f, label: f.label.trim() }));
      const result = await saveCustomFields(cleaned);
      setSaved(result);
      setFields(result);
      setStatus("saved");
      window.setTimeout(() => setStatus("idle"), 1600);
    } catch (err) {
      setError(String(err).replace(/^Error:\s*/, ""));
      setStatus("idle");
    }
  };

  if (saved === null && !error) {
    return <p className="type-caption">Loading fields…</p>;
  }

  return (
    <div className="space-y-4">
      {fields.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border bg-surface-subtle/40 px-4 py-6 text-center type-caption">
          No custom fields yet. Import a sheet with your own columns, or add one below.
        </p>
      ) : (
        <ul className="overflow-hidden divide-y divide-border rounded-lg border border-border bg-surface shadow-xs">
          {fields.map((f, i) => (
            <li key={f.id} className="flex flex-col gap-2.5 p-3.5 sm:flex-row sm:items-start">
              <input
                aria-label="Field name"
                value={f.label}
                maxLength={60}
                onChange={(e) => update(i, { label: e.target.value })}
                className={`${inputClass} min-w-0 flex-1`}
              />
              <span
                className="inline-flex h-[34px] w-20 shrink-0 items-center rounded-xs border border-border bg-surface-subtle px-2 type-label text-ink-2"
                title={savedIds.has(f.id) ? "Type is fixed once saved" : undefined}
              >
                {TYPE_LABELS[f.type]}
              </span>
              {f.type === "select" && (
                <textarea
                  rows={2}
                  aria-label={`${f.label} options`}
                  defaultValue={(f.options ?? []).join(", ")}
                  onBlur={(e) =>
                    update(i, {
                      options: [
                        ...new Set(
                          e.target.value
                            .split(",")
                            .map((o) => o.trim().slice(0, 40))
                            .filter(Boolean)
                        ),
                      ].slice(0, MAX_SELECT_OPTIONS),
                    })
                  }
                  placeholder="Options, comma separated"
                  className="min-w-0 flex-1 resize-y rounded-sm border border-border-strong bg-surface px-2.5 py-1.5 text-xs leading-relaxed text-ink-1 shadow-xs transition-[border-color,box-shadow] focus-visible:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/25"
                />
              )}
              <div className="flex h-[34px] shrink-0 items-center gap-1">
                <button
                  type="button"
                  aria-label={`Move ${f.label} up`}
                  disabled={i === 0}
                  onClick={() => move(i, -1)}
                  className="pressable rounded-xs p-1.5 text-ink-3 hover:bg-surface-hover hover:text-ink-1 disabled:opacity-30"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label={`Move ${f.label} down`}
                  disabled={i === fields.length - 1}
                  onClick={() => move(i, 1)}
                  className="pressable rounded-xs p-1.5 text-ink-3 hover:bg-surface-hover hover:text-ink-1 disabled:opacity-30"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${f.label}`}
                  onClick={() => setFields((prev) => prev.filter((_, j) => j !== i))}
                  className="pressable rounded-xs p-1.5 text-ink-3 hover:bg-danger-tint hover:text-danger"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {fields.length < MAX_CUSTOM_FIELDS && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            aria-label="New field name"
            value={newLabel}
            maxLength={60}
            onChange={(e) => setNewLabel(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add();
              }
            }}
            placeholder="New field, e.g. Company"
            className={`${inputClass} min-w-0 flex-1`}
          />
          <select
            aria-label="New field type"
            value={newType}
            onChange={(e) => setNewType(e.target.value as CustomFieldType)}
            className={`${inputClass} min-w-[140px] py-2 leading-4 pr-8`}
          >
            {CUSTOM_FIELD_TYPES.map((t) => (
              <option key={t} value={t}>
                {TYPE_LABELS[t]}
              </option>
            ))}
          </select>
          <Button type="button" variant="secondary" size="md" onClick={add} disabled={!newLabel.trim()}>
            <Plus className="h-3.5 w-3.5" /> Add
          </Button>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
        <p className="type-caption">
          Deleting a field hides it; values already saved on problems are kept.
        </p>
        <Button type="button" variant="primary" size="sm" onClick={save} disabled={!dirty || status === "saving"}>
          {status === "saved" ? (
            <>
              <Check className="icon-pop h-3.5 w-3.5" /> Saved
            </>
          ) : status === "saving" ? (
            "Saving…"
          ) : (
            "Save fields"
          )}
        </Button>
      </div>
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}
