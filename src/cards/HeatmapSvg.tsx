/**
 * Contribution heatmap drawn as ONE inline SVG. In Satori, ~370 separate
 * rounded <div>s each become layout + raster work (seconds per card on
 * Vercel); a single SVG is rasterised in one pass. Works in the browser too.
 */
import { weekdayAt } from "@/lib/stats/calendar";

export function HeatmapSvg({
  year,
  levels,
  end,
  colors,
  futureColor,
  width,
  gap,
}: {
  year: number;
  levels: number[];
  /** last date with data (YYYY-MM-DD); later days are drawn as "future" */
  end: string;
  colors: readonly string[];
  futureColor: string;
  /** total drawing width in px; cell size is derived from it */
  width: number;
  gap: number;
}) {
  const offset = weekdayAt(year, 0);
  const weeks = Math.ceil((levels.length + offset) / 7);
  const cell = Math.max(2, Math.floor((width + gap) / weeks) - gap);
  const step = cell + gap;
  const radius = Math.max(1, Math.round(cell / 4));
  const [y, m, d] = end.split("-").map(Number);
  const endIdx = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(year, 0, 1)) / 86_400_000);
  const w = weeks * step - gap;
  const h = 7 * step - gap;

  const rects = [];
  for (let i = 0; i < levels.length; i++) {
    const pos = i + offset;
    rects.push(
      <rect
        key={i}
        x={Math.floor(pos / 7) * step}
        y={(pos % 7) * step}
        width={cell}
        height={cell}
        rx={radius}
        fill={i > endIdx ? futureColor : colors[levels[i]]}
      />,
    );
  }

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden>
      {rects}
    </svg>
  );
}
