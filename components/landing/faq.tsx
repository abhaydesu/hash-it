"use client";

import React, { useId, useState } from "react";
import { Plus } from "lucide-react";
import s from "./landing.module.css";
import m from "./motion.module.css";

/** Full-width questions, closed until asked. One answer is open at a time. */
export function Faq({ items }: { items: Array<{ q: string; a: string }> }) {
  const [open, setOpen] = useState<number | null>(null);
  const id = useId();
  return (
    <div className={`${s.faq} ${m.list}`} data-in="">
      {items.map(({ q, a }, i) => (
        <div key={q} data-open={open === i || undefined}>
          <button id={`${id}q${i}`} type="button" aria-expanded={open === i} aria-controls={`${id}a${i}`} onClick={() => setOpen(open === i ? null : i)}>
            {q}
            <Plus aria-hidden="true" />
          </button>
          <div id={`${id}a${i}`} role="region" aria-labelledby={`${id}q${i}`} className={s.answer}>
            <div><p>{a}</p></div>
          </div>
        </div>
      ))}
    </div>
  );
}
