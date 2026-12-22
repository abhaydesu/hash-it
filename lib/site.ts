/** Public identity of the site, shared by metadata, structured data, sitemap and llms.txt. */

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://hash-it.abhaydesu.me").replace(/\/$/, "");

export const SITE_NAME = "Hash-It";

export const SITE_TITLE = "Hash-It: LeetCode & DSA Tracker with Spaced Repetition";

export const SITE_DESCRIPTION =
  "LeetCode and DSA tracker: log every problem you solve, then re-solve it right before you forget with spaced repetition. Import your LeetCode history or DSA sheet.";

export const SITE_KEYWORDS = [
  "LeetCode tracker",
  "LeetCode progress tracker",
  "DSA tracker",
  "DSA progress tracker",
  "DSA practice tracker",
  "DSA log",
  "DSA logging",
  "DSA revision",
  "DSA sheet tracker",
  "data structures and algorithms tracker",
  "track LeetCode problems",
  "LeetCode spaced repetition",
  "spaced repetition for coding interviews",
  "LeetCode revision",
  "LeetCode review schedule",
  "remember LeetCode solutions",
  "FSRS",
  "coding interview prep",
  "NeetCode 150 tracker",
  "Blind 75 tracker",
  "Grind 75 tracker",
];

export const AUTHOR = { name: "Abhay", handle: "abhaydesu", url: "https://abhaydesu.me" } as const;

export const GUIDE_PATH = "/guides/dsa-spaced-repetition";
/** Earlier URL of the guide; permanently redirected to GUIDE_PATH (next.config.ts). */
export const LEGACY_GUIDE_PATH = "/guides/leetcode-spaced-repetition";

/** Pages that are public and meant to be indexed (everything else sits behind sign-in). */
export const INDEXABLE_PATHS = ["/", GUIDE_PATH] as const;

/** Landing-page FAQ: six questions, two sentences each. Mirrored in the page's FAQPage structured data. */
export const LANDING_FAQ: Array<{ q: string; a: string }> = [
  {
    q: "What is Hash-It, in plain terms?",
    a: "A revision schedule for DSA. Log a problem after you solve it, and Hash-It tells you when to solve it again, before you've forgotten how it works.",
  },
  {
    q: "Do I solve problems on Hash-It?",
    a: "No. Keep solving on LeetCode, GeeksforGeeks or wherever you already practice. Everything in your queue links back to the original.",
  },
  {
    q: "Why not just use a spreadsheet?",
    a: "A spreadsheet shows what you've solved. It won't tell you that the graph problem from three weeks ago is about to slip.",
  },
  {
    q: "How much time does it take?",
    a: "15 to 20 minutes a day. Most of it is quick recall, with at most two full re-solves unless you change the limit.",
  },
  {
    q: "What if I skip a few days?",
    a: "Nothing breaks. Missed problems wait in your queue, and the daily limit keeps them from all landing at once.",
  },
  {
    q: "How does it know when I'm about to forget?",
    a: "It uses FSRS, the scheduling algorithm Anki offers. Solve a problem cold and the gap grows. Need a hint and it comes back sooner.",
  },
];

/** Public pages that get marketing chrome (no app sub-nav, footer shown). Client-safe. */
export function isMarketingPath(pathname: string): boolean {
  return pathname === "/" || pathname === "/auth/signin" || pathname.startsWith("/guides");
}

/** Pages that end with the site footer. */
export function showsFooter(pathname: string): boolean {
  return pathname === "/" || pathname.startsWith("/guides");
}
