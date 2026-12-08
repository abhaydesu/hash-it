"use client";

/**
 * Glass Button: a tinted glass pill built in two layers, a rim that catches
 * light along its top edge and an inset face with its own gradient, with ink
 * drawn from the same tint.
 *
 * Original design by Shawn (@zzzzshawn):
 * https://x.com/zzzzshawn/status/2125877091048857914
 * This is a recreation of that primitive. All credit for the idea goes to him.
 *
 * Every colour is mixed from one `tint`, so a single prop re-themes the face,
 * rim, glow and label together, in light and dark.
 *
 * Vendored from ../interract (glass-button). Local changes: neutrals moved from
 * green-grey to our slate, default tint is our accent blue, and passing `href`
 * renders a Next <Link> instead of a <button>.
 */

import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

const GLASS_BUTTON_CSS = `
.glass-btn {
  --gb-ink: color-mix(in srgb, var(--gb-tint) 30%, #0f172a);
  --gb-r: 9px;
  position: relative;
  isolation: isolate;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4em;
  border-radius: var(--gb-r);
  font-weight: 500;
  letter-spacing: -0.005em;
  white-space: nowrap;
  color: var(--gb-ink);
  text-shadow: 0 1px 0 rgb(255 255 255 / 0.7);
  /* The rim: white along the top, deeper at the sides, lighter again at the bottom. */
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--gb-tint) 8%, white) 0%,
    color-mix(in srgb, var(--gb-tint) 30%, white) 32%,
    color-mix(in srgb, var(--gb-tint) 34%, white) 70%,
    color-mix(in srgb, var(--gb-tint) 16%, white) 100%
  );
  box-shadow:
    0 0 0 1px color-mix(in srgb, var(--gb-tint) 14%, #c3cad6),
    0 1px 1px rgb(15 23 42 / 0.06),
    0 3px 8px -2px rgb(15 23 42 / 0.16);
  overflow: hidden;
  transition:
    transform 150ms var(--ease-out),
    box-shadow 180ms var(--ease-out),
    filter 180ms var(--ease-out),
    width 240ms var(--ease-drawer);
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
/* The face, inset inside the rim with its own light-to-deep gradient. */
.glass-btn::before {
  content: "";
  position: absolute;
  inset: 2px;
  z-index: -1;
  border-radius: calc(var(--gb-r) - 2px);
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--gb-tint) 19%, white),
    color-mix(in srgb, var(--gb-tint) 35%, white)
  );
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.55);
  transition: box-shadow 150ms var(--ease-out);
  pointer-events: none;
}
@media (hover: hover) and (pointer: fine) {
  .glass-btn:hover:not(:disabled) {
    filter: saturate(1.12) brightness(1.02);
  }
  .glass-btn:hover:not(:disabled) .glass-btn-text > svg:last-child {
    transform: translateX(2.5px);
  }
}
.glass-btn:active:not(:disabled) {
  transform: scale(0.97);
  transition-duration: 90ms;
}
.glass-btn:active:not(:disabled)::before {
  box-shadow: inset 0 1px 2px rgb(15 23 42 / 0.14);
}
.glass-btn:focus-visible {
  outline: none;
  box-shadow:
    0 0 0 1px color-mix(in srgb, var(--gb-tint) 40%, #c3cad6),
    0 0 0 4px color-mix(in srgb, var(--gb-tint) 35%, transparent),
    0 3px 8px -2px rgb(15 23 42 / 0.16);
}
.glass-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
/* The label slides in with a soft blur when it changes, while the pill
   eases to its new width. */
.glass-btn-content {
  display: inline-flex;
  align-items: center;
  gap: 0.4em;
}
.glass-btn-text {
  display: inline-flex;
  align-items: center;
  gap: 0.4em;
}
.glass-btn[data-ready] .glass-btn-text {
  animation: glass-btn-swap 220ms var(--ease-out);
}
@keyframes glass-btn-swap {
  from { opacity: 0; filter: blur(2px); transform: translateY(3px); }
}
.glass-btn svg {
  flex-shrink: 0;
  width: 1.15em;
  height: 1.15em;
  transition: transform 160ms var(--ease-out);
}
/* Dark: the site inverts its primary CTA to a light surface on dark, so the
   glass stays light too. Only the outer ring and shadow change, so it reads
   against a dark canvas, plus a faint glow from the tint. */
.dark .glass-btn {
  box-shadow:
    0 0 0 1px rgb(255 255 255 / 0.14),
    0 1px 1px rgb(0 0 0 / 0.4),
    0 6px 18px -6px rgb(0 0 0 / 0.7),
    0 0 24px -8px color-mix(in srgb, var(--gb-tint) 55%, transparent);
}
.dark .glass-btn:focus-visible {
  box-shadow:
    0 0 0 1px rgb(255 255 255 / 0.2),
    0 0 0 4px color-mix(in srgb, var(--gb-tint) 45%, transparent);
}
@media (prefers-reduced-motion: reduce) {
  .glass-btn, .glass-btn::before, .glass-btn svg { transition: none; }
  .glass-btn[data-ready] .glass-btn-text { animation: none; }
  .glass-btn:active:not(:disabled),
  .glass-btn:hover:not(:disabled) .glass-btn-text > svg:last-child { transform: none; }
}
`;

/* Layered so a width utility (w-full, w-40) on the button still wins. */
const GLASS_BUTTON_WIDTH_CSS = `@layer components { .glass-btn { width: var(--gb-w, auto); } }`;

const SIZES = {
  sm: "h-7 px-2.5 text-xs",
  md: "h-8 px-3 text-[13px]",
  lg: "h-9 px-3.5 text-sm",
  xl: "h-10 px-5 text-sm",
} as const;

export interface GlassButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Glass colour. Face, rim, glow and label are all mixed from it. @default "#2667ff" (accent) */
  tint?: string;
  /** Icon shown before the label. Sized to the text. */
  icon?: React.ReactNode;
  /** @default "md" */
  size?: keyof typeof SIZES;
  className?: string;
  /** Render as a Next <Link> to this href instead of a <button>. */
  href?: string;
}

export const GlassButton = React.forwardRef<HTMLButtonElement, GlassButtonProps>(
  function GlassButton(
    { tint = "#2667ff", icon, size = "md", className, style, children, type = "button", href, ...props },
    ref
  ) {
    const btnRef = React.useRef<HTMLElement | null>(null);
    const contentRef = React.useRef<HTMLSpanElement>(null);
    const setRef = React.useCallback(
      (el: HTMLElement | null) => {
        btnRef.current = el;
        const btn = el as HTMLButtonElement | null;
        if (typeof ref === "function") ref(btn);
        else if (ref) ref.current = btn;
      },
      [ref]
    );

    // Size the pill to its content explicitly, so a label change animates the
    // width instead of snapping it.
    React.useLayoutEffect(() => {
      const btn = btnRef.current, content = contentRef.current;
      if (!btn || !content) return;
      const fit = () => {
        const cs = getComputedStyle(btn);
        const pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
        btn.style.setProperty("--gb-w", `${Math.ceil(content.offsetWidth + pad)}px`);
      };
      fit();
      const ro = new ResizeObserver(fit);
      ro.observe(content);
      // Only animate changes after the first paint.
      const id = requestAnimationFrame(() => btn.setAttribute("data-ready", ""));
      return () => {
        ro.disconnect();
        cancelAnimationFrame(id);
      };
    }, [size]);

    // Re-key the text so a new label plays the swap animation.
    const textKey = typeof children === "string" || typeof children === "number" ? String(children) : undefined;

    const classes = cn("glass-btn", SIZES[size], className);
    const styleVars = { "--gb-tint": tint, ...style } as React.CSSProperties;
    const content = (
      <span ref={contentRef} className="glass-btn-content">
        {icon ? <span aria-hidden className="inline-flex">{icon}</span> : null}
        <span key={textKey} className="glass-btn-text">
          {children}
        </span>
      </span>
    );

    return (
      <>
        <style href="interract-glass-button" precedence="default">
          {GLASS_BUTTON_CSS}
        </style>
        <style href="interract-glass-button-width" precedence="default">
          {GLASS_BUTTON_WIDTH_CSS}
        </style>
        {href ? (
          <Link
            ref={setRef as React.Ref<HTMLAnchorElement>}
            href={href}
            className={classes}
            style={styleVars}
            {...(props as React.AnchorHTMLAttributes<HTMLAnchorElement>)}
          >
            {content}
          </Link>
        ) : (
          <button ref={setRef} type={type} className={classes} style={styleVars} {...props}>
            {content}
          </button>
        )}
      </>
    );
  }
);
