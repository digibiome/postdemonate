import { getFutureMatches } from '@datasert/cronjs-matcher';

export function getNextOccurrence(frequency: string, from = new Date()) {
  const next = getFutureMatches(frequency, {
    // Cron expressions are minute-granular. Start in the following minute so a
    // job running exactly on its boundary resolves the next occurrence.
    startAt: new Date(from.getTime() + 60_000).toISOString(),
    matchCount: 1,
  })[0];
  return new Date(next);
}
