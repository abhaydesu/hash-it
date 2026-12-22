import { SheetSection } from "@/components/ui/sheet-section";
import { SpecGrid, SpecCell } from "@/components/ui/spec-sheet";

export default function Loading() {
  return (
    <div className="animate-pulse">
      <SheetSection innerClassName="sheet-head">
        <div className="h-7 w-48 rounded-sm bg-surface-subtle"></div>
        <div className="mt-2 h-4 w-80 max-w-full rounded-sm bg-surface-subtle"></div>
      </SheetSection>

      <SheetSection innerClassName="space-y-4 py-6" band="neutral">
        <div className="h-5 w-32 rounded-sm bg-surface-subtle"></div>
        <SpecGrid columns={4}>
          {Array.from({ length: 4 }).map((_, i) => (
            <SpecCell
              key={i}
              label={<div className="h-3 w-24 rounded-xs bg-surface-subtle" />}
              value={<div className="mt-1 h-6 w-12 rounded-xs bg-surface-subtle" />}
            />
          ))}
        </SpecGrid>
      </SheetSection>

      <SheetSection innerClassName="space-y-4 py-6" last>
        <div className="h-5 w-40 rounded-sm bg-surface-subtle"></div>
        <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-3 p-5">
              <div className="h-4 w-2/3 rounded-sm bg-surface-subtle"></div>
              <div className="flex gap-2">
                {Array.from({ length: 3 }).map((_, j) => (
                  <div key={j} className="h-9 w-24 rounded-sm bg-surface-subtle"></div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </SheetSection>
    </div>
  );
}
