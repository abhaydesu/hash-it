import { SpecGrid, SpecCell } from "@/components/ui/spec-sheet";
import { SheetSection } from "@/components/ui/sheet-section";

export default function Loading() {
  return (
    <div className="animate-pulse">
      <SheetSection innerClassName="flex flex-col gap-3 py-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="h-7 w-32 rounded-sm bg-surface-subtle"></div>
          <div className="mt-2 h-4 w-64 rounded-sm bg-surface-subtle"></div>
        </div>
        <div className="h-[34px] w-32 rounded-sm bg-surface-subtle"></div>
      </SheetSection>

      <SheetSection innerClassName="py-6" band="neutral">
        <SpecGrid columns={4}>
          {Array.from({ length: 4 }).map((_, i) => (
            <SpecCell
              key={i}
              label={<div className="h-3 w-20 rounded-xs bg-surface-subtle" />}
              value={<div className="mt-1 h-6 w-12 rounded-xs bg-surface-subtle" />}
            />
          ))}
        </SpecGrid>
      </SheetSection>

      <SheetSection innerClassName="py-6">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div className="h-5 w-28 rounded-sm bg-surface-subtle"></div>
          <div className="h-4 w-48 rounded-sm bg-surface-subtle"></div>
        </div>
        <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="space-y-3 p-5">
              <div className="h-4 w-48 rounded-sm bg-surface-subtle"></div>
              <div className="h-9 w-64 rounded-sm bg-surface-subtle"></div>
            </div>
          ))}
        </div>
      </SheetSection>
    </div>
  );
}
