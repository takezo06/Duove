// How much a letter can hold, and how many fit on the device. No imports, so scripts/letterLimits.check.ts can run it.

// About 20,000 words. The love-letters function enforces the same number (MAX_MESSAGE).
export const MAX_LETTER = 120_000;
const WARN_AT = 1_000;
// Browsers give a site 2.5 to 5 million characters of localStorage. Going over drops the whole saved copy.
export const SAVED_BUDGET = 2_000_000;

// Counts what gets sent: the function trims the ends before it measures
export function letterRoom(body: string) {
  const left = MAX_LETTER - body.trim().length;
  const n = Math.abs(left);
  const characters = `${n.toLocaleString()} ${n === 1 ? 'character' : 'characters'}`;
  return {
    over: left < 0,
    // null until the end is close, so an ordinary letter has no counter
    note: left < 0 ? `${characters} over the limit` : left <= WARN_AT ? `${characters} left` : null,
  };
}

// The newest letters that fit the budget. `letters` is newest first.
export function newestThatFit<T>(letters: T[], budget = SAVED_BUDGET): T[] {
  let used = 0;
  const end = letters.findIndex((l) => (used += JSON.stringify(l).length) > budget);
  return end === -1 ? letters : letters.slice(0, end);
}
