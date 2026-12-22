"use client";

import React, { useState, type CSSProperties, type ReactNode } from "react";
import { CoverWords } from "./cover-words";
import { HeroFigure } from "./hero-figure";
import { Words } from "./motion";
import m from "./motion.module.css";
import s from "./landing.module.css";

// The headline's second line. hero-figure.tsx draws one shape per entry, in this order.
const TOPICS = ["in interviews.", "on sliding window.", "on linked lists.", "on backtracking.", "on Dijkstra.", "on binary search."];

export function HeroIntro({ children }: { children: ReactNode }) {
  const [topic, setTopic] = useState(0);
  return (
    <div className={s.intro}>
      <div>
        <h1>
          <span className="sr-only">Stop blanking in interviews on DSA problems you&apos;ve already solved.</span>
          <span aria-hidden="true"><Words onLoad>Stop blanking</Words></span>
          <br aria-hidden="true" />
          <CoverWords words={TOPICS} onChange={setTopic} />
        </h1>
        {children}
      </div>
      <div>
        <div className={m.rise} data-in="go" style={{ "--wait": "240ms" } as CSSProperties}><HeroFigure index={topic} /></div>
      </div>
    </div>
  );
}
