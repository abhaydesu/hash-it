import React from "react";
import { SheetSection } from "@/components/ui/sheet-section";

export default function ImportLoading() {
  return (
    <div className="animate-pulse">
      <SheetSection innerClassName="sheet-head">
        <div className="h-7 w-28 rounded-xs bg-surface-subtle"></div>
        <div className="mt-2 h-4 w-96 max-w-full rounded-xs bg-surface-subtle"></div>
      </SheetSection>
      <SheetSection innerClassName="py-4">
        <div className="h-10 w-full rounded-lg border border-border bg-surface-subtle"></div>
      </SheetSection>
      <SheetSection innerClassName="py-6" last>
        <div className="h-48 w-full rounded-lg border border-border bg-surface shadow-xs"></div>
      </SheetSection>
    </div>
  );
}
