import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const actions = vi.hoisted(() => ({ linkProfile: vi.fn(), unlinkProfile: vi.fn(), refreshProfiles: vi.fn() }));
vi.mock("@/app/actions/profile-actions", () => actions);
vi.mock("@/app/actions/settings-actions", () => ({ saveStatsPreferences: vi.fn() }));

import { RatingChart } from "@/components/ui/rating-chart";
import { LinkedProfiles } from "@/components/linked-profiles";
import { StatsClient } from "@/components/stats-client";
import type { AllStats } from "@/lib/stats-engine";
import type { LinkedProfile } from "@/lib/linked-profiles";

const codeforces = (fetchedAt = new Date().toISOString()): LinkedProfile => ({
  site: "CODEFORCES",
  handle: "tourist",
  fetchedAt,
  stats: { solved: 3068, rating: 3500, maxRating: 4009, rank: "legendary grandmaster", history: [{ t: 1, rating: 1500 }, { t: 90_000, rating: 3500 }] },
});

const leetcode = (over: Partial<Extract<LinkedProfile, { site: "LEETCODE" }>["stats"]> = {}): LinkedProfile => ({
  site: "LEETCODE",
  handle: "lee215",
  fetchedAt: new Date().toISOString(),
  stats: {
    solved: { total: 723, easy: 129, medium: 436, hard: 158 },
    ranking: 94951,
    activeDays: 54,
    contest: { rating: 2204, topPercentage: 0.91, attended: 27 },
    history: [],
    ...over,
  },
});

beforeEach(() => {
  vi.clearAllMocks();
  actions.linkProfile.mockResolvedValue({});
  actions.unlinkProfile.mockResolvedValue(undefined);
  actions.refreshProfiles.mockResolvedValue({ failed: [] });
});

describe("LinkedProfiles", () => {
  it("adds a username, and says why when it can't", async () => {
    const user = userEvent.setup();
    render(<LinkedProfiles profiles={[]} />);
    const field = screen.getByLabelText(/Your LeetCode username/);
    actions.linkProfile.mockResolvedValueOnce({ error: 'No LeetCode account called "nobody".' });
    await user.type(field, "nobody{Enter}");
    expect(await screen.findByRole("alert")).toHaveTextContent("No LeetCode account");
    expect(actions.linkProfile).toHaveBeenCalledWith("LEETCODE", "nobody");
    await user.type(field, "x");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows whose numbers they are, linked to that profile", () => {
    render(<LinkedProfiles profiles={[codeforces()]} />);
    expect(screen.getByRole("link", { name: "@tourist" })).toHaveAttribute("href", "https://codeforces.com/profile/tourist");
    expect(screen.getByText("3,068")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /from 1500 to 3500/ })).toBeInTheDocument();
    expect(actions.refreshProfiles).not.toHaveBeenCalled();
  });

  it("reads old numbers again on arrival, once", async () => {
    const old = codeforces("2020-01-01T00:00:00Z");
    const { rerender } = render(<LinkedProfiles profiles={[old]} />);
    rerender(<LinkedProfiles profiles={[{ ...old }]} />);
    await waitFor(() => expect(actions.refreshProfiles).toHaveBeenCalledTimes(1));
  });

  it("says so when a refresh gets no answer", async () => {
    actions.refreshProfiles.mockResolvedValue({ failed: ["Codeforces"] });
    render(<LinkedProfiles profiles={[codeforces()]} />);
    await userEvent.click(screen.getByRole("button", { name: "Refresh" }));
    expect(await screen.findByText(/Codeforces didn't answer/)).toBeInTheDocument();
    expect(actions.refreshProfiles).toHaveBeenCalledWith("CODEFORCES");
  });

  it("changes and removes a username", async () => {
    const user = userEvent.setup();
    render(<LinkedProfiles profiles={[codeforces()]} />);
    await user.click(screen.getByRole("button", { name: "Change username" }));
    await user.type(screen.getByLabelText("New username"), "Um_nik{Enter}");
    await waitFor(() => expect(actions.linkProfile).toHaveBeenCalledWith("CODEFORCES", "Um_nik"));
    await user.click(screen.getByRole("button", { name: "Remove" }));
    expect(actions.unlinkProfile).toHaveBeenCalledWith("CODEFORCES");
  });

  it("shows the LeetCode numbers, linked to that profile", () => {
    render(<LinkedProfiles profiles={[leetcode()]} />);
    expect(screen.getByRole("link", { name: "@lee215" })).toHaveAttribute("href", "https://leetcode.com/u/lee215/");
    for (const [label, count] of [["Easy", "129"], ["Medium", "436"], ["Hard", "158"]])
      expect(screen.getByText(label).closest("li")).toHaveTextContent(count);
    expect(screen.getByText("Contest rating").parentElement).toHaveTextContent("2,204 · top 0.91%");
    expect(screen.getByText("Global rank").parentElement).toHaveTextContent("94,951");
    expect(screen.getByText("Active days, past year").parentElement).toHaveTextContent("54");
    // Codeforces isn't added, so its column still asks.
    expect(screen.getByLabelText(/Your Codeforces username/)).toBeInTheDocument();
  });

  it("copes with someone who has never done a contest", () => {
    render(
      <LinkedProfiles
        profiles={[
          leetcode({ contest: null, ranking: null, activeDays: null }),
          { site: "CODEFORCES", handle: "new", fetchedAt: new Date().toISOString(), stats: { solved: 0, rating: null, maxRating: null, rank: null, history: [] } },
        ]}
      />,
    );
    expect(screen.getByText("No contests yet")).toBeInTheDocument();
    expect(screen.getByText("Unrated")).toBeInTheDocument();
    for (const gone of ["Contests", "Global rank", "Highest rating", "Rank"]) expect(screen.queryByText(gone)).toBeNull();
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("starts over when a change is abandoned", async () => {
    const user = userEvent.setup();
    render(<LinkedProfiles profiles={[codeforces()]} />);
    const open = () => user.click(screen.getByRole("button", { name: "Change username" }));
    await open();
    await user.type(screen.getByLabelText("New username"), "half{Escape}");
    expect(screen.queryByLabelText("New username")).toBeNull();
    await open();
    expect(screen.getByLabelText("New username")).toHaveValue("");
    await user.type(screen.getByLabelText("New username"), "half");
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await open();
    expect(screen.getByLabelText("New username")).toHaveValue("");
    expect(actions.linkProfile).not.toHaveBeenCalled();
  });

  it("says so when saving, removing or refreshing breaks", async () => {
    const user = userEvent.setup();
    for (const action of Object.values(actions)) action.mockRejectedValue(new Error("offline"));
    render(<LinkedProfiles profiles={[codeforces()]} />);
    await user.click(screen.getByRole("button", { name: "Remove" }));
    expect(await screen.findByText(/Couldn't remove it/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Refresh" }));
    expect(await screen.findByText(/Codeforces didn't answer/)).toBeInTheDocument();
    await user.type(screen.getByLabelText(/Your LeetCode username/), "lee215{Enter}");
    expect(await screen.findByText(/Couldn't save that/)).toBeInTheDocument();
  });

  it("stays quiet when the refresh on arrival breaks", async () => {
    actions.refreshProfiles.mockRejectedValue(new Error("offline"));
    render(<LinkedProfiles profiles={[codeforces("2020-01-01T00:00:00Z")]} />);
    await waitFor(() => expect(actions.refreshProfiles).toHaveBeenCalled());
    expect(await screen.findByText(/^Updated /)).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("RatingChart", () => {
  const day = (iso: string) => Date.parse(iso) / 1000;
  const history = [
    { t: day("2026-01-01"), rating: 1500 },
    { t: day("2026-02-01"), rating: 1622 },
    { t: day("2026-12-01"), rating: 1580 },
  ];

  it("reads the nearest contest under the pointer, then goes back to the dates", () => {
    render(<RatingChart history={history} label="Rating" />);
    const plot = screen.getByRole("img").parentElement!;
    vi.spyOn(plot, "getBoundingClientRect").mockReturnValue({ left: 100, width: 200 } as DOMRect);
    // jsdom's PointerEvent drops clientX, so send a mouse event under the pointer's name.
    fireEvent(plot, new MouseEvent("pointermove", { bubbles: true, clientX: 125 }));
    expect(screen.getByText("Feb 1, 2026")).toBeInTheDocument();
    expect(screen.getByText("1,622")).toBeInTheDocument();
    fireEvent(plot, new MouseEvent("pointerout", { bubbles: true, relatedTarget: document.body }));
    expect(screen.queryByText("1,622")).toBeNull();
    expect(screen.getByText("Jan 1, 2026")).toBeInTheDocument();
    expect(screen.getByText("Dec 1, 2026")).toBeInTheDocument();
  });

  it("draws nothing from a single contest, and survives a flat rating", () => {
    const { container, rerender } = render(<RatingChart history={history.slice(0, 1)} label="Rating" />);
    expect(container).toBeEmptyDOMElement();
    rerender(<RatingChart history={[{ t: 1, rating: 1500 }, { t: 1, rating: 1500 }]} label="Rating" />);
    expect(container.querySelector("polyline")!.getAttribute("points")).not.toMatch(/NaN|Infinity/);
  });
});

describe("on the Stats page", () => {
  it.each([["before anything is logged", 0], ["next to the user's own stats", 3]])("shows %s", (_, totalEntries) => {
    const allStats: AllStats = {
      headline: {
        totalEntries,
        coldSolveRate: 0,
        totalAttempts: 0,
        coldSolveAttempts: 0,
        totalCards: 0,
        totalLapses: 0,
        lapseRate: 0,
        medianMinutes: { EASY: 0, MEDIUM: 0, HARD: 0 },
        neverSolvedWithoutHelp: 0,
        learnedFromSolutionNeverResolved: 0,
      },
      streak: { current: 0, longest: 0, activeDays: 0, todayDone: false },
      activityMap: {},
      sections: [],
    };
    render(<StatsClient allStats={allStats} preferences={{ visibleSections: [], hiddenSections: [] }} profiles={[codeforces()]} />);
    expect(screen.getByRole("link", { name: "@tourist" })).toBeInTheDocument();
    expect(screen.getByLabelText(/Your LeetCode username/)).toBeInTheDocument();
  });
});
