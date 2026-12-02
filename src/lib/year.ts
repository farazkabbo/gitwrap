export const FIRST_YEAR = 2008;

export function currentYear(now = new Date()): number {
  return now.getUTCFullYear();
}

/** In early January people still want last year's recap. */
export function defaultYear(now = new Date()): number {
  const y = currentYear(now);
  return now.getUTCMonth() === 0 && now.getUTCDate() <= 15 ? y - 1 : y;
}

export function parseYear(input: unknown, now = new Date()): number {
  const raw = Array.isArray(input) ? input[0] : input;
  const n = typeof raw === "string" ? Number.parseInt(raw, 10) : NaN;
  if (Number.isInteger(n) && n >= FIRST_YEAR && n <= currentYear(now)) return n;
  return defaultYear(now);
}

export function yearRange(year: number, now = new Date()): { from: string; to: string } {
  const from = new Date(Date.UTC(year, 0, 1, 0, 0, 0));
  const endOfYear = new Date(Date.UTC(year, 11, 31, 23, 59, 59));
  const to = endOfYear.getTime() > now.getTime() ? now : endOfYear;
  return { from: from.toISOString(), to: to.toISOString() };
}

export function availableYears(now = new Date()): number[] {
  const out: number[] = [];
  for (let y = currentYear(now); y >= FIRST_YEAR; y--) out.push(y);
  return out;
}

const USERNAME_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/;

export function isValidUsername(name: string): boolean {
  return USERNAME_RE.test(name);
}
