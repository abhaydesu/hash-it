import { SpecGrid, SpecCell } from "@/components/ui/spec-sheet";
import { SheetSection } from "@/components/ui/sheet-section";

export default function Loading() {
  return (
    <div className="animate-pulse">
      <SheetSection innerClassName="py-6">
        <div className="h-7 w-64 rounded-xs bg-surface-subtle"></div>
        <div className="mt-2 h-4 w-96 max-w-full rounded-xs bg-surface-subtle"></div>
      </SheetSection>

      <SheetSection innerClassName="py-6" band="neutral">
        <SpecGrid columns={5}>
          {Array.from({ length: 5 }).map((_, i) => (
            <SpecCell
              key={i}
              className={i === 0 ? "col-span-2 lg:col-span-1" : undefined}
              label={<div className="h-3 w-28 rounded-xs bg-surface-subtle" />}
              value={<div className="mt-1 h-6 w-16 rounded-xs bg-surface-subtle" />}
              subvalue={<div className="mt-1 h-3 w-36 rounded-xs bg-surface-subtle" />}
            />
          ))}
        </SpecGrid>
      </SheetSection>

      <SheetSection innerClassName="space-y-4 py-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="h-5 w-36 rounded-xs bg-surface-subtle"></div>
            <div className="mt-1 h-3 w-48 rounded-xs bg-surface-subtle"></div>
          </div>
          <div className="h-[30px] w-36 rounded-sm bg-surface-subtle"></div>
        </div>
        <div className="h-36 w-full rounded-lg border border-border bg-surface shadow-xs"></div>
      </SheetSection>
    </div>
  );
}
