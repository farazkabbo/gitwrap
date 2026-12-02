import type { Streak } from "../types";

const DAY_MS = 86_400_000;

export function daysInYear(year: number): number {
  return (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / DAY_MS;
}

export function dayIndex(year: number, date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(year, 0, 1)) / DAY_MS);
}

export function dateAt(year: number, index: number): string {
  return new Date(Date.UTC(year, 0, 1 + index)).toISOString().slice(0, 10);
}

export function weekdayAt(year: number, index: number): number {
  return new Date(Date.UTC(year, 0, 1 + index)).getUTCDay();
}

/** Expands sparse API days into a dense Jan 1 → Dec 31 array. */
export function denseCounts(year: number, days: { date: string; count: number }[]): number[] {
  const counts = new Array<number>(daysInYear(year)).fill(0);
  for (const d of days) {
    const i = dayIndex(year, d.date);
    if (i >= 0 && i < counts.length) counts[i] = d.count;
  }
  return counts;
}

/** GitHub-style 0..4 intensity using quartiles of the non-zero days. */
export function intensityLevels(counts: number[]): number[] {
  const nonZero = counts.filter((c) => c > 0).sort((a, b) => a - b);
  if (!nonZero.length) return counts.map(() => 0);
  const q = (p: number) => nonZero[Math.min(nonZero.length - 1, Math.floor(p * nonZero.length))];
  const [q1, q2, q3] = [q(0.25), q(0.5), q(0.75)];
  return counts.map((c) => (c <= 0 ? 0 : c <= q1 ? 1 : c <= q2 ? 2 : c <= q3 ? 3 : 4));
}

export function longestStreak(year: number, counts: number[], endIdx: number): Streak {
  let best = { length: 0, startIdx: -1 };
  let run = 0;
  for (let i = 0; i <= endIdx; i++) {
    run = counts[i] > 0 ? run + 1 : 0;
    if (run > best.length) best = { length: run, startIdx: i - run + 1 };
  }
  if (!best.length) return { length: 0, start: null, end: null };
  return {
    length: best.length,
    start: dateAt(year, best.startIdx),
    end: dateAt(year, best.startIdx + best.length - 1),
  };
}

/**
 * Streak running up to the last day with data. For the current year, a zero today
 * doesn't break the streak yet (the day isn't over).
 */
export function currentStreak(year: number, counts: number[], endIdx: number, isCurrentYear: boolean): Streak {
  let i = endIdx;
  if (isCurrentYear && i > 0 && counts[i] === 0) i--;
  const last = i;
  while (i >= 0 && counts[i] > 0) i--;
  const length = last - i;
  if (!length) return { length: 0, start: null, end: null };
  return { length, start: dateAt(year, i + 1), end: dateAt(year, last) };
}
