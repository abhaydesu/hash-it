import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { RevisionItem, RevisionSession } from "@/lib/comeback";

const router = { push: vi.fn(), refresh: vi.fn(), replace: vi.fn(), back: vi.fn(), prefetch: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => router, usePathname: () => "/review/revision" }));

const actions = vi.hoisted(() => ({
  startComeback: vi.fn(),
  completeWarmup: vi.fn(),
  skipWarmup: vi.fn(),
  answerComebackItem: vi.fn(),
  finishComeback: vi.fn(),
}));
vi.mock("@/app/actions/comeback-actions", () => actions);

import { ComebackChooser } from "@/components/comeback-chooser";
import { RevisionSessionClient } from "@/components/revision-session-client";

const DAY = 86_400_000;
const inDays = (n: number) => new Date(Date.now() + n * DAY + 60_000).toISOString();

function item(overrides: Partial<RevisionItem> & Pick<RevisionItem, "entryId" | "phase" | "title">): RevisionItem {
  return {
    outcome: null,
    nextDue: null,
    problemId: `p-${overrides.entryId}`,
    number: null,
    url: null,
    difficulty: "MEDIUM",
    patterns: ["Sliding Window"],
    idea: "Two pointers over the window",
    mistake: "Off-by-one on the right edge",
    ...overrides,
  } as RevisionItem;
}

function session(items: RevisionItem[], overrides: Partial<RevisionSession> = {}): RevisionSession {
  return {
    id: "s1",
    choice: "GUIDED",
    backlog: "SPREAD",
    spreadCount: 0,
    gapDays: 12,
    completed: false,
    items,
    ...overrides,
  } as RevisionSession;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("ComebackChooser", () => {
  const props = { gapDays: 12, long: false, overdueCount: 20, stuckCount: 4, variant: "welcome" as const };

  it("welcomes the user back without offering stuck problems after a short break", () => {
    render(<ComebackChooser {...props} />);
    expect(screen.getByText("Welcome back.")).toBeInTheDocument();
    expect(screen.getByText(/It's been 12 days\./)).toBeInTheDocument();
    expect(screen.queryByRole("radio", { name: /Problems I was stuck on/ })).toBeNull();
    expect(screen.getByRole("radio", { name: /Guided revision/ })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: /Spread them/ })).toHaveAttribute("aria-checked", "true");
  });

  it("offers stuck problems after a long break, but only when there are some", () => {
    const { unmount } = render(<ComebackChooser {...props} gapDays={45} long />);
    expect(screen.getByText(/which is a long break/)).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Problems I was stuck on/ })).toBeInTheDocument();
    unmount();

    render(<ComebackChooser {...props} gapDays={45} long stuckCount={0} />);
    expect(screen.queryByRole("radio", { name: /Problems I was stuck on/ })).toBeNull();
  });

  it("hides the backlog question when nothing is overdue, and sends KEEP", async () => {
    actions.startComeback.mockResolvedValue({ choice: "GUIDED", sessionItems: 3 });
    render(<ComebackChooser {...props} overdueCount={0} />);
    expect(screen.queryByRole("radiogroup", { name: "Pending problems" })).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: /Start revision/ }));
    expect(actions.startComeback).toHaveBeenCalledWith({ choice: "GUIDED", backlog: "KEEP" });
  });

  it("starts a guided session with the chosen backlog and opens it", async () => {
    actions.startComeback.mockResolvedValue({ choice: "GUIDED", sessionItems: 13 });
    render(<ComebackChooser {...props} />);
    await userEvent.click(screen.getByRole("radio", { name: /Leave them as they are/ }));
    await userEvent.click(screen.getByRole("button", { name: /Start revision/ }));

    expect(actions.startComeback).toHaveBeenCalledWith({ choice: "GUIDED", backlog: "KEEP" });
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/review/revision"));
  });

  it("sends the user to their queue when they revise their own way", async () => {
    actions.startComeback.mockResolvedValue({ choice: "SELF", sessionItems: 0 });
    render(<ComebackChooser {...props} />);
    await userEvent.click(screen.getByRole("radio", { name: /I'll revise my own way/ }));
    const go = screen.getByRole("button", { name: /Go to my queue/ });
    await userEvent.click(go);

    expect(actions.startComeback).toHaveBeenCalledWith({ choice: "SELF", backlog: "SPREAD" });
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/today"));
    expect(router.refresh).toHaveBeenCalled();
  });

  it("goes to the queue when a guided session comes back empty", async () => {
    actions.startComeback.mockResolvedValue({ choice: "GUIDED", sessionItems: 0 });
    render(<ComebackChooser {...props} />);
    await userEvent.click(screen.getByRole("button", { name: /Start revision/ }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/today"));
  });

  it("shows an error and stays put when starting fails", async () => {
    actions.startComeback.mockRejectedValue(new Error("boom"));
    render(<ComebackChooser {...props} />);
    await userEvent.click(screen.getByRole("button", { name: /Start revision/ }));
    expect(await screen.findByText("Couldn't start that. Try again.")).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("uses the rusty copy when started from /today", () => {
    render(<ComebackChooser {...props} variant="rusty" />);
    expect(screen.getByText("Feeling rusty?")).toBeInTheDocument();
    expect(screen.getByText("Problems already due")).toBeInTheDocument();
  });
});

describe("RevisionSessionClient", () => {
  const warmup = item({ entryId: "w1", phase: "WARMUP", title: "Two Sum", difficulty: "EASY" });
  const sweepA = item({ entryId: "a1", phase: "SWEEP", title: "Longest Substring" });
  const sweepB = item({ entryId: "b1", phase: "SWEEP", title: "Number of Islands", idea: "Flood fill each island" });

  it("starts on the warm-up and logs a cold solve", async () => {
    actions.completeWarmup.mockResolvedValue({ outcome: "GOT_IT", nextDue: inDays(9) });
    render(<RevisionSessionClient session={session([warmup, sweepA, sweepB])} />);

    expect(screen.getByRole("heading", { name: "Warm-up" })).toBeInTheDocument();
    expect(screen.queryByText(/ done$/)).toBeNull();
    expect(screen.getByRole("progressbar", { name: "Session progress" })).toHaveAttribute("aria-valuenow", "0");
    await userEvent.click(screen.getByRole("button", { name: /Solved cold/ }));

    expect(actions.completeWarmup).toHaveBeenCalledWith({ sessionId: "s1", entryId: "w1", status: "SOLVED_UNAIDED" });
    expect(await screen.findByText(/Solved cold\. Your hands still know it\. Back in 9 days\./)).toBeInTheDocument();
    // A clean solve needs no notes
    expect(screen.queryByText("Two pointers over the window")).toBeNull();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "1");

    await userEvent.click(screen.getByRole("button", { name: /On to the sweep/ }));
    expect(screen.getByRole("heading", { name: /Recall sweep/ })).toHaveTextContent("1 of 2");
    expect(screen.getByText("Longest Substring")).toBeInTheDocument();
  });

  it("shows the notes after a warm-up that needed help", async () => {
    actions.completeWarmup.mockResolvedValue({ outcome: "FUZZY", nextDue: inDays(2) });
    render(<RevisionSessionClient session={session([warmup, sweepA])} />);
    await userEvent.click(screen.getByRole("button", { name: /Used a hint/ }));

    expect(await screen.findByText(/Solved with a hint/)).toBeInTheDocument();
    expect(screen.getByText("Two pointers over the window")).toBeInTheDocument();
  });

  it("skips the warm-up straight to the sweep", async () => {
    actions.skipWarmup.mockResolvedValue(undefined);
    render(<RevisionSessionClient session={session([warmup, sweepA, sweepB])} />);
    await userEvent.click(screen.getByRole("button", { name: "Skip warm-up" }));

    expect(actions.skipWarmup).toHaveBeenCalledWith({ sessionId: "s1", entryId: "w1" });
    expect(await screen.findByText("Longest Substring")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Recall sweep/ })).toHaveTextContent("1 of 2");
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuemax", "2");
    expect(router.refresh).toHaveBeenCalled();
  });

  it("checks a gut 'got it' against the notes before saving it", async () => {
    actions.answerComebackItem.mockResolvedValue({ outcome: "GOT_IT", nextDue: inDays(6) });
    render(<RevisionSessionClient session={session([sweepA, sweepB])} />);

    await userEvent.click(screen.getByRole("button", { name: /Got it/ }));
    // Nothing saved yet: the notes are shown for the check
    expect(actions.answerComebackItem).not.toHaveBeenCalled();
    expect(screen.getByText("Two pointers over the window")).toBeInTheDocument();
    expect(screen.getByText("Check against your notes. Did it match?")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Matched" }));
    expect(actions.answerComebackItem).toHaveBeenCalledWith({ sessionId: "s1", entryId: "a1", outcome: "GOT_IT" });
    expect(await screen.findByText(/Still there\. Back in 6 days\./)).toBeInTheDocument();
  });

  it("downgrades a gut 'got it' that didn't match to fuzzy", async () => {
    actions.answerComebackItem.mockResolvedValue({ outcome: "FUZZY", nextDue: inDays(2) });
    render(<RevisionSessionClient session={session([sweepA])} />);
    await userEvent.click(screen.getByRole("button", { name: /Got it/ }));
    await userEvent.click(screen.getByRole("button", { name: "Not quite" }));

    expect(actions.answerComebackItem).toHaveBeenCalledWith({ sessionId: "s1", entryId: "a1", outcome: "FUZZY" });
    expect(await screen.findByText(/Partly there\. Read your notes above\. Back in 2 days\./)).toBeInTheDocument();
  });

  it("saves fuzzy and blank straight away, and blank comes back tomorrow", async () => {
    actions.answerComebackItem.mockResolvedValue({ outcome: "BLANK", nextDue: inDays(1) });
    render(<RevisionSessionClient session={session([sweepA, sweepB])} />);
    await userEvent.click(screen.getByRole("button", { name: /Blank/ }));

    expect(actions.answerComebackItem).toHaveBeenCalledWith({ sessionId: "s1", entryId: "a1", outcome: "BLANK" });
    expect(await screen.findByText(/Read your notes above to refresh it\. Back tomorrow\./)).toBeInTheDocument();
  });

  it("offers a retry when saving an answer fails", async () => {
    actions.answerComebackItem
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce({ outcome: "FUZZY", nextDue: inDays(2) });
    render(<RevisionSessionClient session={session([sweepA])} />);
    await userEvent.click(screen.getByRole("button", { name: /Fuzzy/ }));

    expect(await screen.findByText("Couldn't save that answer. Try again.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText(/Partly there/)).toBeInTheDocument();
    expect(actions.answerComebackItem).toHaveBeenCalledTimes(2);
  });

  it("finishes with a summary of the session", async () => {
    actions.answerComebackItem.mockResolvedValue({ outcome: "GOT_IT", nextDue: inDays(5) });
    const doneWarmup = { ...warmup, outcome: "GOT_IT" as const, nextDue: inDays(9) };
    const doneA = { ...sweepA, outcome: "FUZZY" as const, nextDue: inDays(2) };
    render(<RevisionSessionClient session={session([doneWarmup, doneA, sweepB], { spreadCount: 18 })} />);

    // Resumes at the first unanswered card
    expect(screen.getByText("Number of Islands")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Recall sweep/ })).toHaveTextContent("2 of 2");

    await userEvent.click(screen.getByRole("button", { name: /Got it/ }));
    await userEvent.click(screen.getByRole("button", { name: "Matched" }));
    await userEvent.click(await screen.findByRole("button", { name: /Finish/ }));

    expect(screen.getByText("You're back in.")).toBeInTheDocument();
    expect(screen.getByText(/Warm-up:/)).toHaveTextContent("Warm-up: Two Sum, solved cold.");
    expect(screen.getByText(/due problems are spread/)).toHaveTextContent("The other 18 due problems");
    expect(screen.getByRole("link", { name: /Go to today/ })).toHaveAttribute("href", "/today");
    expect(router.refresh).toHaveBeenCalled();
  });

  it("can end early, leaving the rest in the queue", async () => {
    actions.finishComeback.mockResolvedValue(undefined);
    render(<RevisionSessionClient session={session([sweepA, sweepB])} />);
    await userEvent.click(screen.getByRole("button", { name: /End session here/ }));

    expect(actions.finishComeback).toHaveBeenCalledWith({ sessionId: "s1" });
    expect(await screen.findByText("You're back in.")).toBeInTheDocument();
    expect(screen.getByText("Your queue is set up to ease you back in.")).toBeInTheDocument();
  });

  it("labels a stuck-problems session", () => {
    render(<RevisionSessionClient session={session([sweepA], { choice: "STUCK" })} />);
    expect(screen.getByRole("heading", { name: /Stuck problems/ })).toBeInTheDocument();
    expect(screen.getByText(/the problems you were stuck on/)).toBeInTheDocument();
  });
});
