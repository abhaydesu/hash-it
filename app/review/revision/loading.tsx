import { SheetSection } from "@/components/ui/sheet-section";

export default function Loading() {
  return (
    <div className="animate-pulse">
      <SheetSection innerClassName="sheet-head">
        <div className="h-7 w-48 rounded-sm bg-surface-subtle"></div>
        <div className="mt-2 h-4 w-80 max-w-full rounded-sm bg-surface-subtle"></div>
      </SheetSection>
      <SheetSection innerClassName="space-y-4 py-6" last>
        <div className="h-5 w-40 rounded-sm bg-surface-subtle"></div>
        <div className="space-y-3 rounded-lg border border-border bg-surface p-5">
          <div className="h-4 w-2/3 rounded-sm bg-surface-subtle"></div>
          <div className="h-9 w-72 max-w-full rounded-sm bg-surface-subtle"></div>
        </div>
      </SheetSection>
    </div>
  );
}
