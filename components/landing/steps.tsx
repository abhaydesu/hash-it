import React from "react";
import { Check } from "lucide-react";
import s from "./landing.module.css";

const NOTE = "Hash map + doubly linked list";

const STEPS = [
  { title: "Log it", copy: "Save the idea that cracked it.", line: <><span className={s.note}>{NOTE}</span><Check /></> },
  // The headline's cover again: your own note, hidden until you've tried.
  { title: "Recall it", copy: "Days later, say it from memory.", line: <span className={s.covered}>{NOTE}<i /></span> },
  // The real gaps between reviews, in days, to scale.
  { title: "See it less", copy: "Every time you remember, the gap grows.", line: <span className={s.gaps}>{[3, 7, 16, 35].map((d) => <i key={d} style={{ flexGrow: d }} />)}</span> },
];

/** One card, three moments. Only its second line changes. On arrival they play in order: the note is written, covered, then spaced out. */
export function Steps() {
  return (
    <ol className={s.steps} data-in="">
      {STEPS.map(({ title, copy, line }) => (
        <li key={title}>
          <div className={`${s.card} ${s.ui}`} aria-hidden="true"><b>LRU Cache</b><p>{line}</p></div>
          <h3>{title}</h3>
          <p>{copy}</p>
        </li>
      ))}
    </ol>
  );
}
