import { afterEach, describe, expect, it, vi } from "vitest";
import { isStale, parseHandle, readLinkedProfile } from "@/lib/linked-profiles";
import { fetchProfile } from "@/lib/linked-profiles-fetch";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

describe("parseHandle", () => {
  it.each([
    ["LEETCODE", " lee215 ", "lee215"],
    ["LEETCODE", "@lee215", "lee215"],
    ["LEETCODE", "https://leetcode.com/u/lee215/", "lee215"],
    ["LEETCODE", "leetcode.com/lee215", "lee215"],
    ["CODEFORCES", "https://codeforces.com/profile/tourist?x=1", "tourist"],
    ["CODEFORCES", "www.codeforces.com/profile/Um_nik", "Um_nik"],
  ] as const)("%s: %s → %s", (site, input, handle) => expect(parseHandle(site, input)).toBe(handle));

  it.each([
    ["LEETCODE", ""],
    ["LEETCODE", "two words"],
    ["LEETCODE", "https://codeforces.com/profile/tourist"],
    ["LEETCODE", "https://leetcode.com/problems/two-sum/"],
    ["LEETCODE", "https://leetcode.com/u/"],
    ["CODEFORCES", "https://codeforces.com/contest/1"],
    ["CODEFORCES", "a;b"], // Codeforces reads ";" as a list of users
    ["CODEFORCES", "https://"],
  ] as const)("%s rejects %j", (site, input) => expect(parseHandle(site, input)).toBeNull());
});

it("calls numbers stale after half a day", () => {
  const now = Date.parse("2026-12-23T12:00:00Z");
  expect(isStale("2026-12-23T01:00:00Z", now)).toBe(false);
  expect(isStale("2026-12-22T23:00:00Z", now)).toBe(true);
});

it("skips a stored row whose data no longer fits", () => {
  expect(readLinkedProfile({ site: "CODEFORCES", handle: "x", data: { old: 1 }, fetchedAt: new Date() })).toBeNull();
});

it("reads stored rows of both sites", () => {
  const fetchedAt = new Date("2026-12-23T00:00:00Z");
  const cf = { solved: 1, rating: null, maxRating: null, rank: null, history: [] };
  const lc = { solved: { total: 1, easy: 1, medium: 0, hard: 0 }, ranking: null, activeDays: null, contest: null, history: [] };
  const at = "2026-12-23T00:00:00.000Z";
  expect(readLinkedProfile({ site: "CODEFORCES", handle: "a", data: cf, fetchedAt })).toEqual({ site: "CODEFORCES", handle: "a", stats: cf, fetchedAt: at });
  expect(readLinkedProfile({ site: "LEETCODE", handle: "b", data: lc, fetchedAt })).toEqual({ site: "LEETCODE", handle: "b", stats: lc, fetchedAt: at });
  expect(readLinkedProfile({ site: "LEETCODE", handle: "b", data: cf, fetchedAt })).toBeNull();
});

describe("fetchProfile", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("reads a LeetCode profile, leaving out contests the user skipped", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json({
      data: {
        matchedUser: {
          username: "Lee215",
          profile: { ranking: 42 },
          submitStatsGlobal: { acSubmissionNum: [
            { difficulty: "All", count: 60 }, { difficulty: "Easy", count: 30 }, { difficulty: "Medium", count: 20 }, { difficulty: "Hard", count: 10 },
          ] },
          userCalendar: { totalActiveDays: 99 },
        },
        userContestRanking: { rating: 1833.6, topPercentage: 7.5, attendedContestsCount: 1 },
        userContestRankingHistory: [
          { attended: false, rating: 1500, contest: { startTime: 1 } },
          { attended: true, rating: 1833.6, contest: { startTime: 2 } },
        ],
      },
    })));
    expect(await fetchProfile("LEETCODE", "lee215")).toEqual({
      ok: true,
      handle: "Lee215",
      stats: {
        solved: { total: 60, easy: 30, medium: 20, hard: 10 },
        ranking: 42,
        activeDays: 99,
        contest: { rating: 1834, topPercentage: 7.5, attended: 1 },
        history: [{ t: 2, rating: 1834 }],
      },
    });
  });

  it("tells a missing LeetCode user from a failing site", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn(async () => json({ errors: [{ message: "That user does not exist." }], data: { matchedUser: null } })));
    expect(await fetchProfile("LEETCODE", "nobody")).toEqual({ ok: false, reason: "not_found" });
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<html>", { status: 403 })));
    expect(await fetchProfile("LEETCODE", "nobody")).toEqual({ ok: false, reason: "unavailable" });
  });

  const codeforcesReplies = (path: string) => {
    if (path.includes("user.info")) return json({ status: "OK", result: [{ handle: "tourist", rating: 3500, maxRating: 4009, rank: "legendary grandmaster" }] });
    if (path.includes("user.rating")) return json({ status: "OK", result: [{ ratingUpdateTimeSeconds: 5, newRating: 3500 }] });
    const problem = (contestId: number, index: string, verdict: string) => ({ verdict, problem: { contestId, index } });
    return json({ status: "OK", result: [problem(1, "A", "OK"), problem(1, "A", "OK"), problem(1, "B", "OK"), problem(2, "A", "WRONG_ANSWER")] });
  };

  it("counts each accepted Codeforces problem once", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) => codeforcesReplies(url)));
    expect(await fetchProfile("CODEFORCES", "Tourist")).toEqual({
      ok: true,
      handle: "tourist",
      stats: { solved: 2, rating: 3500, maxRating: 4009, rank: "legendary grandmaster", history: [{ t: 5, rating: 3500 }] },
    });
  });

  it("waits and tries once more when Codeforces says we called too often", async () => {
    vi.useFakeTimers();
    let limited = true;
    const fetchMock = vi.fn(async (url: string) => {
      if (limited) {
        limited = false;
        return json({ status: "FAILED", comment: "Call limit exceeded" }, 503);
      }
      return codeforcesReplies(url);
    });
    vi.stubGlobal("fetch", fetchMock);
    const result = fetchProfile("CODEFORCES", "tourist");
    await vi.advanceTimersByTimeAsync(2_100);
    expect(await result).toMatchObject({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("reports an unknown Codeforces handle", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json({ status: "FAILED", comment: "handles: User with handle nobody not found" }, 400)));
    expect(await fetchProfile("CODEFORCES", "nobody")).toEqual({ ok: false, reason: "not_found" });
  });

  it("reads brand-new accounts with no contests or rating", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json({ data: { matchedUser: { username: "new", submitStatsGlobal: { acSubmissionNum: [] } }, userContestRanking: null, userContestRankingHistory: null } })));
    expect(await fetchProfile("LEETCODE", "new")).toMatchObject({ ok: true, stats: { solved: { total: 0 }, ranking: null, activeDays: null, contest: null, history: [] } });
    vi.stubGlobal("fetch", vi.fn(async (url: string) => json({ status: "OK", result: url.includes("user.info") ? [{ handle: "new" }] : [] })));
    expect(await fetchProfile("CODEFORCES", "new")).toMatchObject({ ok: true, stats: { solved: 0, rating: null, maxRating: null, rank: null, history: [] } });
  });

  it("gives up after one retry, and on a timeout or a page that isn't JSON", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.useFakeTimers();
    const limited = vi.fn(async () => json({ status: "FAILED", comment: "Call limit exceeded" }, 503));
    vi.stubGlobal("fetch", limited);
    const result = fetchProfile("CODEFORCES", "tourist");
    await vi.advanceTimersByTimeAsync(2_100);
    expect(await result).toEqual({ ok: false, reason: "unavailable" });
    expect(limited).toHaveBeenCalledTimes(2);

    for (const reply of [async () => new Response("<html>", { status: 502 }), async () => { throw new DOMException("timed out", "TimeoutError"); }]) {
      vi.stubGlobal("fetch", vi.fn(reply));
      expect(await fetchProfile("CODEFORCES", "tourist")).toEqual({ ok: false, reason: "unavailable" });
    }
  });
});
