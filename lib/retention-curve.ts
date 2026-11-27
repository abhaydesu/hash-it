/**
 * Illustrative retention curve for marketing visuals (hero texture, forgetting-curve chart).
 * Uses the FSRS power forgetting curve R(t) = (1 + t / (9·S))^-1, with stability growing
 * after each review so each dip is shallower than the last. Not the scheduler itself.
 */

/** Days a review happens on (day 0 is the first solve). */
export const REVIEW_DAYS = [0, 3, 9, 24, 46] as const;

/** Retention reached just before each following review; the last value applies to the tail. */
const TROUGHS = [0.58, 0.66, 0.74, 0.8, 0.86];

const stabilities = REVIEW_DAYS.map((day, i) => {
  const next = REVIEW_DAYS[i + 1] ?? 60;
  const gap = next - day;
  return gap / (9 * (1 / TROUGHS[i] - 1));
});

/** Retention in [0, 1] on a given day with reviews on REVIEW_DAYS. */
export function retentionAt(day: number): number {
  let i = 0;
  while (i + 1 < REVIEW_DAYS.length && day >= REVIEW_DAYS[i + 1]) i++;
  const t = Math.max(0, day - REVIEW_DAYS[i]);
  return 1 / (1 + t / (9 * stabilities[i]));
}

/** Retention with no reviews after day 0 (the "single pass" comparison line). */
export function retentionWithoutReview(day: number): number {
  return 1 / (1 + day / (9 * 0.45));
}
