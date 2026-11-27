import { SheetSection } from "@/components/ui/sheet-section";

export default function Loading() {
  return (
    <div className="animate-pulse">
      <SheetSection innerClassName="mx-auto max-w-2xl space-y-5 py-8" last>
        <div className="space-y-5">
          <div className="flex items-center gap-2">
            <div className="h-4 w-4 rounded-xs bg-surface-subtle"></div>
            <div className="h-4 w-36 rounded-xs bg-surface-subtle"></div>
          </div>

          <div className="h-8 w-96 max-w-full rounded-sm bg-surface-subtle"></div>

          <div className="space-y-2">
            <div className="h-4 w-full rounded-sm bg-surface-subtle"></div>
            <div className="h-4 w-5/6 rounded-sm bg-surface-subtle"></div>
          </div>

          <div className="h-4 w-4/5 rounded-sm bg-surface-subtle"></div>

          <div className="space-y-2.5 rounded-lg border border-border bg-surface-subtle/60 p-4">
            <div className="h-4 w-32 rounded-xs bg-surface-subtle"></div>
            <div className="space-y-2 pt-1">
              <div className="h-3 w-3/4 rounded-xs bg-surface-subtle"></div>
              <div className="h-3 w-5/6 rounded-xs bg-surface-subtle"></div>
              <div className="h-3 w-2/3 rounded-xs bg-surface-subtle"></div>
              <div className="h-3 w-4/5 rounded-xs bg-surface-subtle"></div>
            </div>
          </div>

          <div className="pt-2">
            <div className="h-9 w-36 rounded-sm bg-surface-subtle"></div>
          </div>
        </div>
      </SheetSection>
    </div>
  );
}
