import * as React from "react";
import { cn } from "@/lib/utils";

type Band = "none" | "neutral" | "dense" | "stripe" | "accent" | "hero";

/**
 * Section container inside the architectural frame rails.
 * Keeps horizontal hairline separation disciplined without decorative noise.
 */
export function SheetSection({
  children,
  className,
  innerClassName,
  band = "none",
  last = false,
  flush = false,
  as: Tag = "section",
}: {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
  band?: Band;
  last?: boolean;
  /** Drop the gutter so children can run edge-to-edge (they own their own padding). */
  flush?: boolean;
  as?: "section" | "div" | "header" | "footer";
}) {
  return (
    <Tag
      className={cn(
        "sheet-section",
        band === "neutral" && "bg-surface-subtle/50",
        last && "sheet-section-last",
        className
      )}
    >
      <div className={cn("sheet-inner", flush && "sheet-inner-flush", innerClassName)}>{children}</div>
    </Tag>
  );
}
