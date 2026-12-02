export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
export const MONTHS_SHORT = MONTHS.map((m) => m.slice(0, 3));
export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const WEEKDAYS_SHORT = WEEKDAYS.map((d) => d.slice(0, 3));

const nf = new Intl.NumberFormat("en-US");
const compactNf = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

export function formatNumber(n: number): string {
  return nf.format(Math.round(n));
}

export function formatCompact(n: number): string {
  return n < 10_000 ? formatNumber(n) : compactNf.format(n);
}

export function formatHour(h: number): string {
  const suffix = h < 12 ? "AM" : "PM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour} ${suffix}`;
}

export function formatPercent(share: number, digits = 0): string {
  return `${(share * 100).toFixed(digits)}%`;
}

export function formatTopPercent(top: number): string {
  if (top >= 100) return "100%";
  return top < 1 ? `${top.toFixed(1)}%` : `${Math.round(top)}%`;
}

/** "2026-03-04" → "Mar 4" */
export function formatShortDate(date: string | null): string {
  if (!date) return "—";
  const [, m, d] = date.split("-").map(Number);
  return `${MONTHS_SHORT[m - 1]} ${d}`;
}

export function plural(n: number, word: string, pluralWord = `${word}s`): string {
  return `${formatNumber(n)} ${n === 1 ? word : pluralWord}`;
}

/** Sized avatar URL (GitHub avatars accept `s`). */
export function avatarAt(url: string, size: number): string {
  try {
    const u = new URL(url);
    u.searchParams.set("s", String(size));
    return u.toString();
  } catch {
    return url;
  }
}
