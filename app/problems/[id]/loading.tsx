import { SheetSection } from "@/components/ui/sheet-section";
import { SpecGrid, SpecCell } from "@/components/ui/spec-sheet";

export default function Loading() {
  return (
    <div className="animate-pulse">
      <SheetSection innerClassName="py-6">
        <div className="mb-4 flex items-center gap-2">
          <div className="h-4 w-4 rounded-xs bg-surface-subtle"></div>
          <div className="h-4 w-24 rounded-xs bg-surface-subtle"></div>
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <div className="h-8 w-64 rounded-sm bg-surface-subtle"></div>
            <div className="mt-2 flex items-center gap-2">
              <div className="h-4 w-16 rounded-xs bg-surface-subtle"></div>
              <div className="h-4 w-16 rounded-xs bg-surface-subtle"></div>
            </div>
          </div>
          <div className="h-8 w-32 rounded-sm bg-surface-subtle"></div>
        </div>
      </SheetSection>

      <SheetSection innerClassName="py-6" band="neutral">
        <SpecGrid columns={4}>
          {Array.from({ length: 4 }).map((_, i) => (
            <SpecCell
              key={i}
              label={<div className="h-3 w-20 rounded-xs bg-surface-subtle" />}
              value={<div className="mt-1 h-6 w-16 rounded-xs bg-surface-subtle" />}
            />
          ))}
        </SpecGrid>
      </SheetSection>

      <SheetSection innerClassName="space-y-6 py-6" band="none" last>
        <div className="space-y-4">
          <div className="h-5 w-32 rounded-sm bg-surface-subtle"></div>
          <div className="h-24 w-full rounded-lg border border-border bg-surface-subtle"></div>
        </div>
      </SheetSection>
    </div>
  );
}
