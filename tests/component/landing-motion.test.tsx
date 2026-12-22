import React from "react";
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ScrollMotion, Words } from "@/components/landing/motion";

let arrive: (el: Element) => void;

function setup({ reduced, top }: { reduced: boolean; top: number }) {
  vi.stubGlobal("matchMedia", () => ({ matches: reduced }));
  vi.stubGlobal("IntersectionObserver", class {
    constructor(cb: (entries: unknown[]) => void) {
      arrive = (target) => cb([{ target, isIntersecting: true }]);
    }
    observe() {}
    unobserve() {}
    disconnect() {}
  });
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({ top } as DOMRect);
  render(<><h2><Words>Solve it once</Words></h2><ScrollMotion /></>);
  return document.querySelector("[data-in]")!;
}

describe("landing scroll motion", () => {
  beforeEach(() => vi.stubGlobal("innerHeight", 800));
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("holds back what is below the fold, then plays it on arrival", () => {
    const el = setup({ reduced: false, top: 2000 });
    expect(el).toHaveAttribute("data-in", "wait");
    act(() => arrive(el));
    expect(el).toHaveAttribute("data-in", "go");
  });

  it("never hides what is already on screen", () => {
    expect(setup({ reduced: false, top: 100 })).toHaveAttribute("data-in", "");
  });

  it("never hides anything with reduced motion", () => {
    expect(setup({ reduced: true, top: 2000 })).toHaveAttribute("data-in", "");
  });

  it("keeps a split headline readable as one phrase", () => {
    setup({ reduced: false, top: 100 });
    expect(screen.getByRole("heading", { name: "Solve it once" })).toBeInTheDocument();
  });
});
