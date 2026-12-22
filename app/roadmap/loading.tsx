import { SheetSection } from "@/components/ui/sheet-section";

export default function Loading() {
  return (
    <div className="animate-pulse">
      <SheetSection innerClassName="space-y-4 sheet-head">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="h-7 w-48 rounded-sm bg-surface-subtle"></div>
            <div className="mt-2 h-4 w-96 max-w-full rounded-sm bg-surface-subtle"></div>
          </div>
          <div className="flex shrink-0 items-center gap-4 rounded-md border border-border bg-surface px-4 py-3">
            <div className="space-y-1">
              <div className="h-3 w-20 rounded-xs bg-surface-subtle"></div>
              <div className="h-4 w-12 rounded-xs bg-surface-subtle"></div>
            </div>
            <div className="space-y-1">
              <div className="ml-auto h-3 w-8 rounded-xs bg-surface-subtle"></div>
              <div className="h-1.5 w-24 rounded-full bg-surface-subtle"></div>
            </div>
          </div>
        </div>
        <div className="flex flex-col items-stretch justify-between gap-3 pt-2 text-xs sm:flex-row sm:items-center">
          <div className="h-[34px] w-full max-w-md rounded-sm border border-border bg-surface-subtle"></div>
          <div className="flex items-center gap-2">
            <div className="h-[34px] w-44 rounded-sm border border-border bg-surface-subtle"></div>
            <div className="h-[34px] w-24 rounded-sm border border-border bg-surface-subtle"></div>
          </div>
        </div>
      </SheetSection>
      <SheetSection innerClassName="py-6" last>
        <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i}>
              <div className="flex w-full items-center justify-between bg-surface-subtle/60 px-4 py-3.5">
                <div className="flex items-center gap-3">
                  <div className="h-4 w-4 rounded-xs bg-surface-subtle"></div>
                  <div className="h-5 w-5 rounded-xs border border-border bg-surface"></div>
                  <div className="h-4 w-40 rounded-xs bg-surface-subtle"></div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-4 w-20 rounded-xs bg-surface-subtle"></div>
                  <div className="hidden h-1.5 w-16 rounded-full bg-surface-subtle sm:block"></div>
                </div>
              </div>
              {i === 0 && (
                <div className="divide-y divide-border-subtle border-t border-border bg-surface">
                  {Array.from({ length: 4 }).map((_, j) => (
                    <div key={j} className="flex items-center justify-between px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-3 w-4 rounded-xs bg-surface-subtle"></div>
                        <div className="h-4 w-4 rounded-full border border-border"></div>
                        <div className="h-4 w-56 rounded-xs bg-surface-subtle"></div>
                      </div>
                      <div className="h-4 w-16 rounded-xs bg-surface-subtle"></div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </SheetSection>
    </div>
  );
}
