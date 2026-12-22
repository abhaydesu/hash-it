"use client";

import React, { useEffect, useState } from "react";
import { scheduledContests } from "@/lib/contests";
import s from "./landing.module.css";
import m from "./motion.module.css";

const when = new Intl.DateTimeFormat(undefined, { weekday: "long", hour: "numeric", minute: "2-digit" });

/** The real next LeetCode contest, counting down. Times render after mount, in the visitor's own timezone. */
export function NextContest() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const next = now === null ? null : scheduledContests(new Date(now)).find((c) => c.startTime > now);
  const left = next && now !== null ? Math.floor((next.startTime - now) / 1000) : null;
  const units: Array<[string, number | null]> = [
    ["days", left === null ? null : Math.floor(left / 86_400)],
    ["hours", left === null ? null : Math.floor(left / 3600) % 24],
    ["min", left === null ? null : Math.floor(left / 60) % 60],
    ["sec", left === null ? null : left % 60],
  ];
  return (
    <div className={`${s.contest} ${m.list}`} data-in="" aria-hidden="true">
      <p><b>{next?.title ?? "Next contest"}</b><span>{next ? when.format(next.startTime) : ""}</span></p>
      <div>
        {units.map(([unit, n]) => (
          <span key={unit}><b>{n === null ? "00" : String(n).padStart(2, "0")}</b>{unit}</span>
        ))}
      </div>
    </div>
  );
}
