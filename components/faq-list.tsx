"use client";

import React, { useState, useId } from "react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export function FaqList({ items }: { items: Array<{ q: string; a: string }> }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const baseId = useId();

  return (
    <div className="divide-y divide-border border-y border-border">
      {items.map((item, idx) => {
        const isOpen = openIndex === idx;
        const panelId = `${baseId}-faq-panel-${idx}`;
        const buttonId = `${baseId}-faq-button-${idx}`;

        return (
          <div key={item.q}>
            <button
              id={buttonId}
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              aria-expanded={isOpen}
              aria-controls={panelId}
              className="flex w-full items-center justify-between gap-4 py-5 text-left text-[15px] font-medium tracking-[-0.01em] text-ink-1 transition-colors duration-press ease-out hover:text-brand-ink"
            >
              <span>{item.q}</span>
              <span
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-ink-3 transition-colors duration-modal ease-in-out-strong",
                  isOpen && "bg-brand-tint text-brand-ink"
                )}
                aria-hidden="true"
              >
                <Plus
                  className={cn(
                    "h-3.5 w-3.5 transition-transform duration-modal ease-in-out-strong",
                    isOpen && "rotate-45"
                  )}
                />
              </span>
            </button>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              className={cn(
                "grid transition-all duration-modal ease-in-out-strong",
                isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
              )}
            >
              <div className="overflow-hidden">
                <p className="pb-5 pr-12 text-[14px] leading-[1.65] text-ink-2">{item.a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
