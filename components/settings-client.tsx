"use client";
import React from 'react';

import { useState } from "react";
import Link from "next/link";
import { Save, Sparkles, CheckCircle2, AlertCircle, Cpu, Columns3, FileUp } from "lucide-react";
import { CustomFieldsManager } from "@/components/custom-fields-manager";
import { updateUserSettings, optimizeFSRSParams } from "@/app/actions/settings-actions";
import type { getUserSettings } from "@/app/actions/settings-actions";
import { SheetSection } from "@/components/ui/sheet-section";
import { Button } from "@/components/ui/button";
import type { CustomFieldDef } from "@/lib/custom-fields";

export type InitialSettings = Pick<
  Awaited<ReturnType<typeof getUserSettings>>,
  "dailyResolveCap" | "dailyRecallCap" | "minDailyResolve" | "desiredRetention" | "timezone" | "easyBaseline" | "mediumBaseline" | "hardBaseline" | "fsrsParams" | "attemptCount" | "firstIntervalCold" | "firstIntervalHint" | "firstIntervalSolution" | "firstIntervalFlagged"
>;

/** Settings form. Data arrives with the server render, so there's no client-side load step. */
export function SettingsClient({
  initial,
  initialCustomFields,
}: {
  initial: InitialSettings;
  initialCustomFields?: CustomFieldDef[];
}) {
  const [saving, setSaving] = useState(false);
  const [optimizing, setOptimizing] = useState(false);

  const [dailyResolveCap, setDailyResolveCap] = useState(initial.dailyResolveCap);
  const [dailyRecallCap, setDailyRecallCap] = useState(initial.dailyRecallCap);
  const [minDailyResolve, setMinDailyResolve] = useState(initial.minDailyResolve);
  const [desiredRetention, setDesiredRetention] = useState(initial.desiredRetention);
  const [timezone, setTimezone] = useState(initial.timezone);
  const [easyBaseline, setEasyBaseline] = useState(initial.easyBaseline);
  const [mediumBaseline, setMediumBaseline] = useState(initial.mediumBaseline);
  const [hardBaseline, setHardBaseline] = useState(initial.hardBaseline);
  const [firstIntervalCold, setFirstIntervalCold] = useState(initial.firstIntervalCold);
  const [firstIntervalHint, setFirstIntervalHint] = useState(initial.firstIntervalHint);
  const [firstIntervalSolution, setFirstIntervalSolution] = useState(initial.firstIntervalSolution);
  const [firstIntervalFlagged, setFirstIntervalFlagged] = useState(initial.firstIntervalFlagged);
  const [fsrsParams, setFsrsParams] = useState<number[]>(initial.fsrsParams || []);
  const attemptCount = initial.attemptCount || 0;

  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await updateUserSettings({
        dailyResolveCap,
        dailyRecallCap,
        minDailyResolve,
        desiredRetention,
        timezone,
        easyBaseline,
        mediumBaseline,
        hardBaseline,
        firstIntervalCold,
        firstIntervalHint,
        firstIntervalSolution,
        firstIntervalFlagged,
      });
      setMessage({ type: "success", text: "Settings saved successfully." });
    } catch (err) {
      setMessage({ type: "error", text: String(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleOptimize = async () => {
    setOptimizing(true);
    setMessage(null);
    try {
      const res = await optimizeFSRSParams();
      setFsrsParams(res.fsrsParams);
      setMessage({
        type: "success",
        text: "FSRS weights optimized and applied to scheduler!",
      });
    } catch (err) {
      setMessage({ type: "error", text: (err as Error).message });
    } finally {
      setOptimizing(false);
    }
  };

  const inputClass =
    "h-[34px] w-full rounded-sm border border-border-strong bg-surface px-3 text-sm tabular-nums text-ink-1 shadow-xs transition-[border-color,box-shadow] focus-visible:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/25";

  const labelClass = "block text-xs font-medium text-ink-2";

  return (
    <div>
      <SheetSection innerClassName="sheet-head">
        <h1 className="type-title text-ink-1">Settings</h1>
        <p className="mt-1 type-caption">
          Choose how many reviews you get each day and how soon problems come back.
        </p>
      </SheetSection>

      <SheetSection innerClassName="space-y-6 py-6" band="neutral">
        {message && (
          <div
            className={`flex items-center gap-2 rounded-lg border px-4 py-3 text-xs font-medium shadow-xs ${
              message.type === "success"
                ? "border-positive-border bg-positive-tint text-positive"
                : "border-danger-border bg-danger-tint text-danger"
            }`}
          >
            {message.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-6">
          <div className="space-y-5 rounded-lg border border-border bg-surface p-6 shadow-xs">
            <h2 className="type-heading border-b border-border pb-3 text-ink-1">
              FSRS schedule parameters
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className={labelClass}>Full re-solves per day</label>
                <input
                  type="number"
                  min="1"
                  max="50"
                  value={dailyResolveCap}
                  onChange={(e) => setDailyResolveCap(parseInt(e.target.value, 10) || 2)}
                  className={inputClass}
                />
                <p className="type-caption">How many problems a day to re-solve from scratch. Each one costs the better part of half an hour.</p>
              </div>

              <div className="space-y-1.5">
                <label className={labelClass}>Minimum re-solves per day</label>
                <input
                  type="number"
                  min="0"
                  max="50"
                  value={minDailyResolve}
                  onChange={(e) => setMinDailyResolve(Math.max(0, parseInt(e.target.value, 10) || 0))}
                  className={inputClass}
                />
                <p className="type-caption">
                  If fewer problems need a re-solve on their own, the queue adds due problems you never solved without help, up to this many. Set 0 to turn it off.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className={labelClass}>Recall checks per day</label>
                <input
                  type="number"
                  min="1"
                  max="50"
                  value={dailyRecallCap}
                  onChange={(e) => setDailyRecallCap(parseInt(e.target.value, 10) || 5)}
                  className={inputClass}
                />
                <p className="type-caption">How many quick approach checks a day. These take two or three minutes each, so this can be generous.</p>
              </div>

              <div className="space-y-1.5">
                <label className={labelClass}>Desired retention target (0.7 – 0.95)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.7"
                  max="0.95"
                  value={desiredRetention}
                  onChange={(e) => setDesiredRetention(parseFloat(e.target.value) || 0.8)}
                  className={inputClass}
                />
                <p className="type-caption">
                  Lower retention means longer gaps and fewer reviews per day, at the cost of
                  forgetting a little more — appropriate when each review costs minutes rather than
                  seconds.
                </p>
              </div>
            </div>

            <div className="space-y-3 border-t border-border-subtle pt-4">
              <p className="type-caption">
                How long a newly logged problem waits before its first review, set by how the solve went — longer
                waits mean fewer reviews competing with new problems, and changing these does not move problems
                already logged.
              </p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {(
                  [
                    ["Solved cold", firstIntervalCold, setFirstIntervalCold],
                    ["Used hint", firstIntervalHint, setFirstIntervalHint],
                    ["Saw solution", firstIntervalSolution, setFirstIntervalSolution],
                    ["Flagged", firstIntervalFlagged, setFirstIntervalFlagged],
                  ] as const
                ).map(([label, value, setValue]) => (
                  <div key={label} className="space-y-1.5">
                    <label className={labelClass}>{label}</label>
                    <input
                      type="number"
                      min="1"
                      max="365"
                      value={value}
                      onChange={(e) => setValue(parseInt(e.target.value, 10) || 1)}
                      className={inputClass}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 border-t border-border-subtle pt-4">
              <label className={labelClass}>User timezone</label>
              <input
                type="text"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className={`${inputClass} font-sans sm:w-1/2`}
              />
            </div>
          </div>

          <div className="space-y-5 rounded-lg border border-border bg-surface p-6 shadow-xs">
            <h2 className="type-heading border-b border-border pb-3 text-ink-1">
              Rating derivation baselines (minutes)
            </h2>
            <p className="type-caption">
              Used to derive ratings (Easy / Good / Hard / Again) from time taken to solve cold.
            </p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-positive">Easy baseline (m)</label>
                <input
                  type="number"
                  min="1"
                  value={easyBaseline}
                  onChange={(e) => setEasyBaseline(parseInt(e.target.value, 10) || 15)}
                  className={`${inputClass} border-positive-border focus-visible:border-positive focus-visible:ring-positive/25`}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-warn">Medium baseline (m)</label>
                <input
                  type="number"
                  min="1"
                  value={mediumBaseline}
                  onChange={(e) => setMediumBaseline(parseInt(e.target.value, 10) || 30)}
                  className={`${inputClass} border-warn-border focus-visible:border-warn focus-visible:ring-warn/25`}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-danger">Hard baseline (m)</label>
                <input
                  type="number"
                  min="1"
                  value={hardBaseline}
                  onChange={(e) => setHardBaseline(parseInt(e.target.value, 10) || 45)}
                  className={`${inputClass} border-danger-border focus-visible:border-danger focus-visible:ring-danger/25`}
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" variant="primary" disabled={saving}>
              <Save className="h-3.5 w-3.5" />
              {saving ? "Saving…" : "Save settings"}
            </Button>
          </div>
        </form>
      </SheetSection>

      <SheetSection innerClassName="space-y-4 py-6">
        <div id="import" className="scroll-mt-32 space-y-1 border-b border-border pb-3">
          <h2 className="flex items-center gap-2 type-heading text-ink-1">
            <FileUp className="h-4 w-4 text-ink-2" /> Import problems
          </h2>
          <p className="type-caption">
            Add problems you&apos;ve already solved, from a LeetCode screenshot or your own spreadsheet.
            Due dates are spread out so your queue doesn&apos;t flood.
          </p>
        </div>
        <Link
          href="/import"
          className="pressable btn-secondary inline-flex h-[34px] items-center rounded-sm px-3.5 text-[13px] font-medium"
        >
          Start an import
        </Link>
      </SheetSection>

      <SheetSection innerClassName="space-y-4 py-6">
        <div id="custom-fields" className="scroll-mt-32 space-y-1 border-b border-border pb-3">
          <h2 className="flex items-center gap-2 type-heading text-ink-1">
            <Columns3 className="h-4 w-4 text-ink-2" /> Your fields
          </h2>
          <p className="type-caption">
            Columns you track beyond ours. They show up when you log a problem and on each problem page.
            Scheduling never reads them.
          </p>
        </div>
        <CustomFieldsManager initialFields={initialCustomFields} />
      </SheetSection>

      <SheetSection innerClassName="space-y-4 py-6" last>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <h2 className="flex items-center gap-2 type-heading text-ink-1">
            <Cpu className="h-4 w-4 text-ink-2" /> FSRS parameter optimizer
          </h2>
          <span className="rounded-xs border border-border bg-surface-subtle px-2 py-0.5 text-[11px] tabular-nums text-ink-2">
            {attemptCount} / 1000 reviews
          </span>
        </div>

        <p className="type-caption">
          Once you log 1,000+ review attempts, you can fit FSRS parameters directly to your personal
          memory decay curve.
        </p>

        {fsrsParams.length > 0 ? (
          <div className="space-y-1 rounded-md border border-border bg-surface-subtle/60 p-3">
            <span className="type-label text-ink-1">
              Custom FSRS parameters active ({fsrsParams.length} weights)
            </span>
            <div className="truncate font-mono text-[10px] tabular-nums text-ink-2">
              [{fsrsParams.map((n) => n.toFixed(3)).join(", ")}]
            </div>
          </div>
        ) : (
          <div className="type-caption">Default FSRS-6 parameters in use.</div>
        )}

        <div className="pt-1">
          <Button
            variant="secondary"
            onClick={handleOptimize}
            disabled={optimizing || attemptCount < 1000}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {optimizing ? "Optimizing…" : "Optimize FSRS parameters"}
          </Button>
          {attemptCount < 1000 && (
            <p className="mt-2 type-caption text-ink-2">
              Requires 1,000+ logged review attempts to unlock optimization.
            </p>
          )}
        </div>
      </SheetSection>
    </div>
  );
}
