"use client";

import React, { useEffect, useRef, useState, type CSSProperties } from "react";
import { Words } from "./motion";
import s from "./landing.module.css";

const HOLD = 2700;
const COVER = 460;
const COVERED = 110;
const REVEAL = 520;

/**
 * The end of the headline, forgotten and recalled. A bar sweeps over the phrase in one move, straight to the
 * longer of the old and new lengths; the phrase changes underneath; then the bar closes onto the new phrase's
 * end, both edges at once. It keeps going while it's on screen; pointing at
 * it moves it on. Decorative: the heading carries its own plain text.
 */
export function CoverWords({ words, onChange }: { words: string[]; onChange?: (index: number) => void }) {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"open" | "covering" | "revealing">("open");
  const [widths, setWidths] = useState<number[] | null>(null);
  const [seen, setSeen] = useState(true);
  /** The first phrase arrives with the rest of the headline. After that, the bar brings them in. */
  const [arriving, setArriving] = useState(true);
  const root = useRef<HTMLSpanElement>(null);
  const ghosts = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    // Widths in em, so they hold at every heading size.
    const measure = () => {
      const el = ghosts.current;
      if (!el) return;
      const em = parseFloat(getComputedStyle(el).fontSize);
      setWidths(Array.from(el.children, (c) => (c as HTMLElement).getBoundingClientRect().width / em));
    };
    void document.fonts.ready.then(measure);
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    if (root.current) io.observe(root.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (phase === "open" && (!seen || !widths)) return;
    const next = {
      open: () => setPhase("covering"),
      covering: () => {
        const to = (index + 1) % words.length;
        setIndex(to);
        setArriving(false);
        onChange?.(to);
        setPhase("revealing");
      },
      revealing: () => setPhase("open"),
    }[phase];
    const t = setTimeout(next, { open: HOLD, covering: COVER + COVERED, revealing: REVEAL + 40 }[phase]);
    return () => clearTimeout(t);
  }, [phase, seen, widths, index, words.length, onChange]);

  // The bar is as long as the longer of the two phrases it stands between.
  const other = (index + (phase === "revealing" ? words.length - 1 : 1)) % words.length;
  const vars = widths && {
    width: `${widths[index]}em`,
    "--word": `${widths[index]}em`,
    "--bar": `${Math.max(widths[index], widths[other])}em`,
  };

  return (
    <span
      ref={root}
      className={s.words}
      data-phase={phase}
      style={(vars ?? undefined) as CSSProperties | undefined}
      onPointerEnter={() => {
        if (phase === "open" && widths && !matchMedia("(prefers-reduced-motion: reduce)").matches) setPhase("covering");
      }}
      aria-hidden="true"
    >
      <span>{arriving ? <Words onLoad from={2}>{words[index]}</Words> : words[index]}</span>
      <i />
      <span ref={ghosts} className={s.ghosts}>
        {words.map((w) => <span key={w}>{w}</span>)}
      </span>
    </span>
  );
}
