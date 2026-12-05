"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";

interface ConfirmDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  /** "danger" gives the confirm button the destructive style. */
  tone?: "default" | "danger";
}

export function ConfirmDialog({
  isOpen,
  onOpenChange,
  title,
  description,
  confirmText = "Confirm",
  cancelText = "Cancel",
  onConfirm,
  tone = "default",
}: ConfirmDialogProps) {
  // Trap escape key
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onOpenChange(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onOpenChange]);

  // Prevent scroll when open
  React.useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  // We must render this in a portal because parent components like navbars
  // with backdrop-filter or transform can create new containing blocks that
  // break fixed positioning.
  if (typeof document === "undefined") return null;

  return createPortal(
        <div 
          className="ui-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[2px] dark:bg-black/60"
          onClick={(e) => {
            if (e.target === e.currentTarget) onOpenChange(false);
          }}
        >
          <div 
            className="ui-modal w-full max-w-sm rounded-lg border border-border-strong bg-surface p-5 shadow-sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dialog-title"
            aria-describedby="dialog-description"
          >
            <h2 id="dialog-title" className="text-base font-semibold tracking-tight text-foreground">
              {title}
            </h2>
            <p id="dialog-description" className="mt-2 text-sm text-ink-2">
              {description}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
                {cancelText}
              </Button>
              <Button variant={tone === "danger" ? "outcome-failed" : "primary"} size="sm" onClick={() => {
                onConfirm();
                onOpenChange(false);
              }}>
                {confirmText}
              </Button>
            </div>
          </div>
        </div>,
        document.body
  );
}
