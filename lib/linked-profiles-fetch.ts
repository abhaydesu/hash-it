/** Reads a public profile from its site, by username. Server only. */
import type { CodeforcesStats, LeetCodeStats, ProfileSite } from "@/lib/linked-profiles";

export type FetchResult =
  | { ok: true; handle: string; stats: LeetCodeStats | CodeforcesStats }
  | { ok: false; reason: "not_found" | "unavailable" };

const TIMEOUT_MS = 10_000;
const NOT_FOUND = { ok: false, reason: "not_found" } as const;
const UNAVAILABLE = { ok: false, reason: "unavailable" } as const;

export async function fetchProfile(site: ProfileSite, handle: string): Promise<FetchResult> {
  try {
    return await (site === "LEETCODE" ? fetchLeetCode(handle) : fetchCodeforces(handle));
  } catch (err) {
    console.error(`[linked-profiles] ${site}`, err);
    return UNAVAILABLE;
  }
}

const LEETCODE_QUERY = `query profile($username: String!) {
  matchedUser(username: $username) {
    username
    profile { ranking }
    submitStatsGlobal { acSubmissionNum { difficulty count } }
    userCalendar { totalActiveDays }
  }
  userContestRanking(username: $username) { rating topPercentage attendedContestsCount }
  userContestRankingHistory(username: $username) { attended rating contest { startTime } }
}`;

interface LeetCodeResponse {
  errors?: Array<{ message?: string }>;
  data?: {
    matchedUser?: {
      username: string;
      profile?: { ranking?: number | null } | null;
      submitStatsGlobal: { acSubmissionNum: Array<{ difficulty: string; count: number }> };
      userCalendar?: { totalActiveDays?: number | null } | null;
    } | null;
    userContestRanking?: { rating: number; topPercentage?: number | null; attendedContestsCount: number } | null;
    userContestRankingHistory?: Array<{ attended: boolean; rating: number; contest: { startTime: number } }> | null;
  } | null;
}

async function fetchLeetCode(username: string): Promise<FetchResult> {
  const res = await fetch("https://leetcode.com/graphql", {
    method: "POST",
    headers: { "Content-Type": "application/json", Referer: "https://leetcode.com" },
    body: JSON.stringify({ query: LEETCODE_QUERY, variables: { username } }),
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`LeetCode responded ${res.status}`);
  const { data, errors } = (await res.json()) as LeetCodeResponse;
  const user = data?.matchedUser;
  if (!user) {
    if (errors?.some((e) => /does not exist/i.test(e.message ?? ""))) return NOT_FOUND;
    throw new Error(`LeetCode returned no profile: ${errors?.[0]?.message ?? "no message"}`);
  }
  const solved = (difficulty: string) =>
    user.submitStatsGlobal.acSubmissionNum.find((d) => d.difficulty === difficulty)?.count ?? 0;
  const contest = data?.userContestRanking;
  return {
    ok: true,
    handle: user.username,
    stats: {
      solved: { total: solved("All"), easy: solved("Easy"), medium: solved("Medium"), hard: solved("Hard") },
      ranking: user.profile?.ranking ?? null,
      activeDays: user.userCalendar?.totalActiveDays ?? null,
      contest: contest
        ? { rating: Math.round(contest.rating), topPercentage: contest.topPercentage ?? null, attended: contest.attendedContestsCount }
        : null,
      history: (data?.userContestRankingHistory ?? [])
        .filter((c) => c.attended)
        .map((c) => ({ t: c.contest.startTime, rating: Math.round(c.rating) })),
    },
  };
}

interface CodeforcesUser { handle: string; rating?: number; maxRating?: number; rank?: string }
interface CodeforcesRating { ratingUpdateTimeSeconds: number; newRating: number }
interface CodeforcesSubmission { verdict?: string; problem: { contestId?: number; problemsetName?: string; index: string } }

/** Codeforces asks for at most one call every two seconds; when it says we went over, wait that long and try once more. */
async function codeforces<T>(path: string, retry = true): Promise<T | "not_found"> {
  const res = await fetch(`https://codeforces.com/api/${path}`, { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
  // Errors come back as JSON too, with a 4xx or 5xx status.
  const body = (await res.json()) as { status: string; result?: T; comment?: string };
  if (body.status === "OK" && body.result !== undefined) return body.result;
  if (/not found/i.test(body.comment ?? "")) return "not_found";
  if (retry && /limit exceeded/i.test(body.comment ?? "")) {
    await new Promise((resolve) => setTimeout(resolve, 2_100));
    return codeforces<T>(path, false);
  }
  throw new Error(`Codeforces responded ${res.status}: ${body.comment ?? "no comment"}`);
}

async function fetchCodeforces(name: string): Promise<FetchResult> {
  const users = await codeforces<CodeforcesUser[]>(`user.info?handles=${encodeURIComponent(name)}`);
  if (users === "not_found" || users.length === 0) return NOT_FOUND;
  const user = users[0];
  const handle = encodeURIComponent(user.handle);
  const ratings = await codeforces<CodeforcesRating[]>(`user.rating?handle=${handle}`);
  const submissions = await codeforces<CodeforcesSubmission[]>(`user.status?handle=${handle}`);
  if (ratings === "not_found" || submissions === "not_found") return UNAVAILABLE;
  // There's no solved count in the API, so count distinct accepted problems.
  const solved = new Set(
    submissions
      .filter((s) => s.verdict === "OK")
      .map((s) => `${s.problem.contestId ?? s.problem.problemsetName ?? ""}/${s.problem.index}`),
  );
  return {
    ok: true,
    handle: user.handle,
    stats: {
      solved: solved.size,
      rating: user.rating ?? null,
      maxRating: user.maxRating ?? null,
      rank: user.rank ?? null,
      history: ratings.map((r) => ({ t: r.ratingUpdateTimeSeconds, rating: r.newRating })),
    },
  };
}
