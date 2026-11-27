import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?:
    | "primary"
    | "ink"
    | "secondary"
    | "ghost"
    | "outcome-good"
    | "outcome-hard"
    | "outcome-again"
    | "outcome-failed";
  size?: "sm" | "md" | "lg";
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "pressable inline-flex items-center justify-center gap-1.5 whitespace-nowrap font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:pointer-events-none disabled:opacity-40",
          {
            "h-[30px] rounded-sm px-3 text-xs": size === "sm",
            "h-[34px] rounded-sm px-3.5 text-[13px]": size === "md",
            "h-10 rounded-sm px-5 text-sm": size === "lg",
          },
          {
            "btn-primary": variant === "primary",
            "btn-ink": variant === "ink",
            "btn-secondary": variant === "secondary",
            "btn-ghost": variant === "ghost",
            "outcome-fill-good": variant === "outcome-good",
            "outcome-fill-hint": variant === "outcome-hard",
            "border border-danger-border bg-surface text-danger hover:bg-danger-tint": variant === "outcome-again",
            "outcome-fill-failed": variant === "outcome-failed",
          },
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button };
