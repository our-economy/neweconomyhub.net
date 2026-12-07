import type { PostingCheck, PostingCheckResult } from "@/lib/content-types";

// The bar for "posts about the movement", applied to one measured platform.
// A person or organization meets it if any of their measured platforms
// does. See docs/DECISIONS.md (2026-12-07) for why these numbers.

/** At least this share of their recent posts is about the movement... */
export const MIN_ON_TOPIC_SHARE = 0.2;
/** ...averaging at least one such post a month over the sample... */
export const MIN_ON_TOPIC_PER_MONTH = 1;
/** ...and they've posted within this many days of the check. */
export const MAX_DAYS_SINCE_LAST_POST = 90;

const DAY = 86_400_000;

export function meetsBar(result: PostingCheckResult, checkedAt: string): boolean {
  if (result.sampled === 0) return false;
  const checked = Date.parse(checkedAt);
  // Count the months from the oldest post to the check, not to the newest
  // post, so someone who stopped posting doesn't keep a high rate.
  const months = Math.max(1, (checked - Date.parse(result.from)) / DAY / 30);
  return (
    result.onTopic / result.sampled >= MIN_ON_TOPIC_SHARE &&
    result.onTopic / months >= MIN_ON_TOPIC_PER_MONTH &&
    (checked - Date.parse(result.to)) / DAY <= MAX_DAYS_SINCE_LAST_POST
  );
}

export function isQuiet(result: PostingCheckResult, checkedAt: string): boolean {
  return (Date.parse(checkedAt) - Date.parse(result.to)) / DAY > MAX_DAYS_SINCE_LAST_POST;
}

export function postsAboutTheMovement(record: {
  deceased?: boolean;
  postingCheck?: PostingCheck;
}): boolean {
  const check = record.postingCheck;
  return (
    !record.deceased &&
    check !== undefined &&
    check.results.some((r) => meetsBar(r, check.checkedAt))
  );
}
