"use client";
import { useEffect } from "react";

const PENDING = "[data-reveal]:not([data-shown]),[data-reveal-stagger]:not([data-shown])";

/**
 * Marks `[data-reveal]` / `[data-reveal-stagger]` elements with `data-shown` as they scroll into view
 * (CSS in globals.css plays the animation). A MutationObserver picks up elements that mount later:
 * route changes, client-only sections like the bento. Does nothing unless the head script turned
 * reveals on, so reduced-motion and no-JS visitors just see the page.
 */
export function RevealObserver() {
  useEffect(() => {
    const root = document.documentElement;
    if (!root.classList.contains("reveal-on")) return;
    root.setAttribute("data-reveal-live", "");

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          // Also release anything already scrolled past (reload mid-page), so it isn't hidden on the way back up.
          if (entry.isIntersecting || entry.boundingClientRect.bottom < 0) {
            entry.target.setAttribute("data-shown", "");
            io.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -12% 0px" }
    );

    const scan = (node: ParentNode) => node.querySelectorAll(PENDING).forEach((el) => io.observe(el));
    scan(document);

    const mo = new MutationObserver((mutations) => {
      for (const m of mutations) {
        m.addedNodes.forEach((n) => {
          if (!(n instanceof Element)) return;
          if (n.matches(PENDING)) io.observe(n);
          scan(n);
        });
      }
    });
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, []);

  return null;
}
