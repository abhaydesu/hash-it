"use client";

import React, { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const OPEN_MS = 220;
const CLOSE_MS = 160;

/**
 * Opens and closes its content by animating height (grid rows 0fr ↔ 1fr) and opacity,
 * so whatever sits below slides instead of jumping. Children stay mounted while closed.
 * Clipping is on only while moving or closed, so dropdowns inside can overflow once open.
 */
export function Reveal({
  open,
  children,
  className,
}: {
  open: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  const [settled, setSettled] = useState(open);
  useEffect(() => {
    if (!open) {
      setSettled(false);
      return;
    }
    const t = setTimeout(() => setSettled(true), OPEN_MS);
    return () => clearTimeout(t);
  }, [open]);

  return (
    <div
      className={cn(
        "grid transition-[grid-template-rows,opacity] ease-out motion-reduce:transition-opacity motion-reduce:duration-150",
        className
      )}
      style={{
        gridTemplateRows: open ? "1fr" : "0fr",
        opacity: open ? 1 : 0,
        transitionDuration: `${open ? OPEN_MS : CLOSE_MS}ms`,
      }}
      inert={!open}
      aria-hidden={!open || undefined}
    >
      <div className={cn("min-h-0", !(open && settled) && "overflow-hidden")}>{children}</div>
    </div>
  );
}
