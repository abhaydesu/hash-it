/** Public LeetCode and Codeforces profiles shown on /stats. Client-safe: shapes and username parsing only. */
import { z } from "zod";

export type ProfileSite = "LEETCODE" | "CODEFORCES";

export const SITES: Record<ProfileSite, { name: string; profileUrl: (handle: string) => string }> = {
  LEETCODE: { name: "LeetCode", profileUrl: (h) => `https://leetcode.com/u/${encodeURIComponent(h)}/` },
  CODEFORCES: { name: "Codeforces", profileUrl: (h) => `https://codeforces.com/profile/${encodeURIComponent(h)}` },
};

/** One rated contest: when (epoch seconds), and the rating after it. */
const RatingPoint = z.object({ t: z.number(), rating: z.number() });
export type RatingPoint = z.infer<typeof RatingPoint>;

const LeetCodeStatsSchema = z.object({
  solved: z.object({ total: z.number(), easy: z.number(), medium: z.number(), hard: z.number() }),
  ranking: z.number().nullable(),
  activeDays: z.number().nullable(),
  /** Null until the first rated contest. */
  contest: z.object({ rating: z.number(), topPercentage: z.number().nullable(), attended: z.number() }).nullable(),
  history: z.array(RatingPoint),
});
export type LeetCodeStats = z.infer<typeof LeetCodeStatsSchema>;

const CodeforcesStatsSchema = z.object({
  solved: z.number(),
  rating: z.number().nullable(),
  maxRating: z.number().nullable(),
  rank: z.string().nullable(),
  history: z.array(RatingPoint),
});
export type CodeforcesStats = z.infer<typeof CodeforcesStatsSchema>;

export type LinkedProfile = { handle: string; fetchedAt: string } & (
  | { site: "LEETCODE"; stats: LeetCodeStats }
  | { site: "CODEFORCES"; stats: CodeforcesStats }
);

/** A stored row as the page uses it, or null if its data predates the current shape. */
export function readLinkedProfile(row: { site: ProfileSite; handle: string; data: unknown; fetchedAt: Date }): LinkedProfile | null {
  const base = { handle: row.handle, fetchedAt: row.fetchedAt.toISOString() };
  if (row.site === "LEETCODE") {
    const parsed = LeetCodeStatsSchema.safeParse(row.data);
    return parsed.success ? { ...base, site: "LEETCODE", stats: parsed.data } : null;
  }
  const parsed = CodeforcesStatsSchema.safeParse(row.data);
  return parsed.success ? { ...base, site: "CODEFORCES", stats: parsed.data } : null;
}

const STALE_MS = 12 * 60 * 60 * 1000;
export const isStale = (fetchedAt: string | Date, now = Date.now()) => now - new Date(fetchedAt).getTime() > STALE_MS;

const HOSTS: Record<ProfileSite, string> = { LEETCODE: "leetcode.com", CODEFORCES: "codeforces.com" };

/** Accepts "name", "@name" or a pasted profile link. Null when it can't be a username on that site. */
export function parseHandle(site: ProfileSite, input: string): string | null {
  let handle = input.trim();
  if (/^https?:\/\//i.test(handle) || handle.includes("/")) {
    let url: URL;
    try {
      url = new URL(/^https?:\/\//i.test(handle) ? handle : `https://${handle}`);
    } catch {
      return null;
    }
    if (url.hostname.replace(/^(www|m|mirror)\./, "") !== HOSTS[site]) return null;
    const parts = url.pathname.split("/").filter(Boolean);
    const prefix = site === "LEETCODE" ? "u" : "profile";
    // LeetCode's older links are /name/, without the /u/.
    handle = (parts[0] === prefix ? parts[1] : site === "LEETCODE" && parts.length === 1 ? parts[0] : "") ?? "";
  }
  handle = handle.replace(/^@/, "");
  return /^[A-Za-z0-9_.-]{1,40}$/.test(handle) ? handle : null;
}
