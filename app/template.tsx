"use client";
import React, { useEffect, useState } from "react";

// Flips after the first client mount, so the initial (server-rendered) paint never animates;
// every later route change remounts this template and settles the new page in.
let hydrated = false;

export default function Template({ children }: { children: React.ReactNode }) {
  const [animate] = useState(() => hydrated);
  useEffect(() => {
    hydrated = true;
  }, []);
  return <div className={animate ? "page-enter" : undefined}>{children}</div>;
}
