/**
 * Rough distribution of yearly contributions among *active* GitHub users
 * (contributions → "top X%"). These are estimates tuned from public analyses of
 * contribution graphs; they're meant to be fun, not authoritative.
 */
const TABLE: [contributions: number, topPercent: number][] = [
  [0, 100],
  [1, 92],
  [10, 75],
  [50, 52],
  [100, 40],
  [250, 24],
  [500, 13],
  [1000, 5.5],
  [2000, 2.2],
  [4000, 0.8],
  [8000, 0.2],
  [20000, 0.05],
];

/** Fun rank name shown on the bento card. */
export function powerLevel(top: number): string {
  if (top <= 0.5) return "Mythic";
  if (top <= 1) return "Legendary";
  if (top <= 5) return "Elite";
  if (top <= 15) return "Pro";
  if (top <= 35) return "Rising Star";
  if (top <= 60) return "Steady";
  return "Rookie";
}

export function estimatePercentile(contributions: number): { top: number; label: string } {
  const c = Math.max(0, contributions);
  let top = TABLE[TABLE.length - 1][1];
  for (let i = 1; i < TABLE.length; i++) {
    const [x0, y0] = TABLE[i - 1];
    const [x1, y1] = TABLE[i];
    if (c <= x1) {
      // interpolate on log(contributions + 1) for a smooth curve
      const t = (Math.log1p(c) - Math.log1p(x0)) / (Math.log1p(x1) - Math.log1p(x0));
      top = y0 + (y1 - y0) * t;
      break;
    }
  }
  top = top < 1 ? Math.round(top * 10) / 10 : Math.round(top);
  top = Math.max(top, 0.1);

  const label =
    top <= 1 ? "Elite" : top <= 5 ? "Top-tier" : top <= 15 ? "Power user" : top <= 35 ? "Above average" : top <= 60 ? "Solid" : "Warming up";
  return { top, label };
}
