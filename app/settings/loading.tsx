import React from "react";
import { SheetSection } from "@/components/ui/sheet-section";

export default function SettingsLoading() {
  return (
    <div className="animate-pulse">
      <SheetSection innerClassName="sheet-head">
        <div className="h-7 w-32 rounded-xs bg-surface-subtle"></div>
        <div className="mt-2 h-4 w-96 max-w-full rounded-xs bg-surface-subtle"></div>
      </SheetSection>

      <SheetSection innerClassName="space-y-6 py-6" band="neutral">
        <div className="space-y-5 rounded-lg border border-border bg-surface p-6 shadow-xs">
          <div className="h-6 w-48 rounded-xs border-b border-border bg-surface-subtle pb-2"></div>
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <div className="h-4 w-32 rounded-xs bg-surface-subtle"></div>
                <div className="h-[34px] w-full rounded-sm border border-border bg-surface-subtle"></div>
              </div>
            ))}
          </div>
        </div>
      </SheetSection>
    </div>
  );
}
