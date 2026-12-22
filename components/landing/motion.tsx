"use client";

import React, { useEffect, useRef, useState, type CSSProperties } from "react";
import m from "./motion.module.css";

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Everything above this line counts as arrived, however fast the page got there. */
const ARRIVED: IntersectionObserverInit = { rootMargin: "1000000px 0px -12% 0px" };

/**
 * Plays each `[data-in]` element once, when it scrolls into view. The page is sent fully visible; only what is
 * still below the fold when this mounts is held back ("wait") and later played ("go"). Without JS, or with
 * reduced motion, nothing is ever hidden. The movements themselves are in motion.module.css.
 */
export function ScrollMotion() {
  useEffect(() => {
    if (still()) return;
    const waiting = Array.from(document.querySelectorAll<HTMLElement>("[data-in]")).filter((el) => el.getBoundingClientRect().top > innerHeight * 0.88);
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.setAttribute("data-in", "go");
        io.unobserve(e.target);
      }
    }, ARRIVED);
    for (const el of waiting) {
      el.setAttribute("data-in", "wait");
      io.observe(el);
    }
    return () => {
      io.disconnect();
      for (const el of waiting) el.setAttribute("data-in", "");
    };
  }, []);
  return null;
}

/**
 * A headline whose words rise out of the line they sit on, one after another. `onLoad` plays it with the first
 * paint instead of on arrival, for the hero; `from` continues the stagger of an earlier line.
 */
export function Words({ children, onLoad = false, from = 0 }: { children: string; onLoad?: boolean; from?: number }) {
  return (
    <span className={m.words} data-in={onLoad ? "go" : ""}>
      {children.split(" ").map((word, i) => (
        <React.Fragment key={i}>
          {i > 0 && " "}
          <span><span style={{ "--i": from + i } as CSSProperties}>{word}</span></span>
        </React.Fragment>
      ))}
    </span>
  );
}

/** A number that counts up to its value when it arrives. */
export function CountUp({ to, duration = 1100 }: { to: number; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [n, setN] = useState(to);

  useEffect(() => {
    const el = ref.current;
    if (!el || still() || el.getBoundingClientRect().top < innerHeight * 0.88) return;
    let frame = 0;
    setN(0);
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const from = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - from) / duration));
        setN(Math.round(to * (1 - Math.pow(1 - t, 3))));
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, ARRIVED);
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [to, duration]);

  return <span ref={ref} style={{ fontVariantNumeric: "tabular-nums" }}>{n}</span>;
}
