"use client";
import React from "react";

import { Plus } from "lucide-react";
import { openLogProblem } from "@/lib/log-problem";

export function TodayPageActions({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <button
        type="button"
        onClick={() => openLogProblem()}
        className="pressable btn-secondary flex w-full items-center justify-between rounded-sm px-3 py-2.5 text-left text-xs font-medium sm:text-sm"
      >
        <span>Log a new problem</span>
        <Plus className="h-4 w-4" />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => openLogProblem()}
      className="pressable btn-primary inline-flex h-[32px] items-center justify-center gap-1.5 rounded-sm px-3 text-xs font-medium"
    >
      <Plus className="h-3.5 w-3.5" />
      <span>Add problem</span>
    </button>
  );
}
