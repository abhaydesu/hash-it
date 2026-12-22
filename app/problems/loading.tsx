import { SheetSection } from "@/components/ui/sheet-section";

export default function Loading() {
  return (
    <div className="animate-pulse">
      <SheetSection innerClassName="sheet-head">
        <div className="h-7 w-32 rounded-sm bg-surface-subtle"></div>
        <div className="mt-2 h-4 w-96 max-w-full rounded-sm bg-surface-subtle"></div>
      </SheetSection>
      <SheetSection innerClassName="pb-10 pt-5" band="none" last>
        <div className="space-y-4">
          <div className="flex gap-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-8 w-24 rounded-sm bg-surface-subtle"></div>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <div className="h-[34px] rounded-sm bg-surface-subtle"></div>
            <div className="h-[34px] rounded-sm bg-surface-subtle"></div>
            <div className="h-[34px] rounded-sm bg-surface-subtle"></div>
            <div className="h-[34px] rounded-sm bg-surface-subtle"></div>
          </div>
          <div className="w-full overflow-hidden rounded-lg border border-border bg-surface">
            <div className="h-10 border-b border-border bg-surface-subtle"></div>
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-11 border-b border-border-subtle bg-surface last:border-b-0"></div>
            ))}
          </div>
        </div>
      </SheetSection>
    </div>
  );
}
