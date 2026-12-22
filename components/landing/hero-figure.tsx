"use client";

import React, { useEffect, useState } from "react";
import s from "./landing.module.css";

const W = 440;
const H = 340;

type Node = { x: number; y: number; w: number; h: number; v?: string | number };
/** `on` is where the algorithm is; `soft` is what it's still considering or has already seen. */
type Frame = { on?: number[]; soft?: number[] };
type Shape = { kind: "tile" | "bar" | "node"; nodes: Node[]; edges?: Array<[number, number]>; frames: Frame[] };

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const at = (x: number, y: number, v?: string | number, d = 46): Node => ({ x: x - d / 2, y: y - d / 2, w: d, h: d, v });
const bars = (heights: number[], values: number[]): Node[] => heights.map((h, i) => ({ x: 8 + i * 48, y: H - 8 - h, w: 40, h, v: values[i] }));

/** What you had in your head, going blank square by square until only the middle one is left. */
const FORGET = [2, 6, 0, 7, 5, 1, 8, 3];

/** Nine blocks: one shape per headline topic, in the same order. */
const SHAPES: Shape[] = [
  {
    kind: "tile",
    nodes: range(0, 8).map((i) => at(272 + ((i % 3) - 1) * 114, 170 + (Math.floor(i / 3) - 1) * 114, undefined, 100)),
    frames: range(0, FORGET.length).map((n) => ({ on: [4], soft: FORGET.slice(n) })),
  },
  // Sliding window: the largest sum of three.
  { kind: "bar", nodes: bars([2, 1, 5, 1, 3, 2, 6, 4, 8].map((v) => 30 + v * 34), [2, 1, 5, 1, 3, 2, 6, 4, 8]), frames: range(0, 6).map((i) => ({ on: range(i, i + 2) })) },
  // Linked list with a cycle: slow and fast pointers, until they meet.
  {
    kind: "node",
    nodes: [at(34, 170, 1), at(110, 170, 2), ...range(0, 6).map((i) => { const a = Math.PI + (i / 7) * Math.PI * 2; return at(304 + Math.cos(a) * 112, 170 + Math.sin(a) * 112, i + 3); })],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 2]],
    frames: [[0, 0], [1, 2], [2, 4], [3, 6], [4, 8], [5, 3], [6, 5], [7, 7]].map(([slow, fast]) => ({ on: [slow], soft: [fast] })),
  },
  // Backtracking: try a branch, step back, try the next.
  {
    kind: "node",
    nodes: [at(220, 34), at(84, 164, "a"), at(220, 164, "b"), at(356, 164, "c"), at(44, 298, "ab"), at(124, 298, "ac"), at(220, 298, "bc"), at(316, 298, "ca"), at(396, 298, "cb")],
    edges: [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5], [2, 6], [3, 7], [3, 8]],
    frames: [{ on: [0, 1, 4] }, { on: [0, 1, 5], soft: [4] }, { on: [0, 2, 6], soft: [1, 4, 5] }, { on: [0, 3, 7], soft: [1, 2, 4, 5, 6] }, { on: [0, 3, 8], soft: [1, 2, 4, 5, 6, 7] }],
  },
  // Dijkstra: settle the nearest node each time, then read off the shortest path. Values are distances.
  {
    kind: "node",
    nodes: [at(36, 170, 0), at(128, 64, 4), at(128, 262, 2), at(214, 176, 5), at(246, 44, 8), at(248, 298, 8), at(316, 204, 9), at(346, 84, 10), at(404, 176, 12)],
    edges: [[0, 1], [0, 2], [2, 3], [1, 4], [3, 4], [2, 5], [3, 6], [5, 6], [4, 7], [6, 8], [7, 8]],
    frames: [...[[0], [0, 2], [0, 1, 2], [0, 1, 2, 3], [0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5, 6], range(0, 7)].map((soft) => ({ soft })), { on: [0, 2, 3, 6, 8], soft: [1, 4, 5, 7] }],
  },
  // Binary search for 12: half the range goes each time.
  { kind: "bar", nodes: bars(range(0, 8).map((i) => 44 + i * 33), [1, 3, 4, 6, 8, 9, 11, 12, 14]), frames: [{ on: [4], soft: range(0, 8) }, { on: [6], soft: range(5, 8) }, { on: [7], soft: [8] }] },
];

const pct = (n: number, of: number) => `${((n / of) * 100).toFixed(2)}%`;

/** Beside the headline: the same nine blocks rearrange into whatever it's asking about, and work the problem. */
export function HeroFigure({ index }: { index: number }) {
  const { kind, nodes, edges = [], frames } = SHAPES[index];
  const [step, setStep] = useState({ index: 0, frame: 0 });
  const { on = [], soft = [] } = frames[step.index === index ? step.frame : 0];

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const last = SHAPES[index].frames.length - 1;
    const every = index === 0 ? 150 : Math.min(520, 1900 / last);
    const timers = range(1, last).map((frame) => setTimeout(() => setStep({ index, frame }), 850 + (frame - 1) * every));
    return () => timers.forEach(clearTimeout);
  }, [index]);

  return (
    <div className={s.figure} data-kind={kind} aria-hidden="true">
      <svg key={index} viewBox={`0 0 ${W} ${H}`}>
        {edges.map(([a, b]) => (
          <line
            key={`${a}-${b}`}
            x1={nodes[a].x + nodes[a].w / 2} y1={nodes[a].y + nodes[a].h / 2}
            x2={nodes[b].x + nodes[b].w / 2} y2={nodes[b].y + nodes[b].h / 2}
            pathLength={1}
            data-on={(on.includes(a) && on.includes(b)) || undefined}
          />
        ))}
      </svg>
      {nodes.map((n, i) => (
        <span
          key={i}
          data-state={on.includes(i) ? "on" : soft.includes(i) ? "soft" : undefined}
          style={{ left: pct(n.x, W), top: pct(n.y, H), width: pct(n.w, W), height: pct(n.h, H), "--i": i } as React.CSSProperties}
        >
          {n.v}
        </span>
      ))}
    </div>
  );
}
