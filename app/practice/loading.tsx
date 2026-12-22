import { SheetSection } from "@/components/ui/sheet-section";

export default function Loading() {
  return (
    <div className="animate-pulse">
      <SheetSection innerClassName="sheet-head">
        <div className="h-7 w-28 rounded-sm bg-surface-subtle" />
        <div className="mt-2 h-4 w-72 rounded-sm bg-surface-subtle" />
      </SheetSection>
      <SheetSection innerClassName="py-6" last>
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="h-24 bg-surface p-3.5">
              <div className="h-3 w-16 rounded-xs bg-surface-subtle" />
              <div className="mt-2 h-4 w-24 rounded-xs bg-surface-subtle" />
            </div>
          ))}
        </div>
      </SheetSection>
    </div>
  );
}
