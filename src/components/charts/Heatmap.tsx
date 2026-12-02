"use client";

import { dateAt, weekdayAt } from "@/lib/stats/calendar";
import { formatShortDate } from "@/lib/format";
import type { WrappedStats } from "@/lib/types";

// Intensity is a mix of the slide accent, so the grid matches whatever slide it sits on.
const LEVEL_BG = [12, 34, 56, 78, 100].map((p) => `color-mix(in srgb, var(--accent) ${p}%, transparent)`);

interface Cell {
  i: number;
  level: number;
  count: number;
  future: boolean;
}

/**
 * Full-year contribution heatmap, split into two halves so it stays legible
 * on a phone-width story. Cells pop in week by week.
 */
export function Heatmap({ stats }: { stats: WrappedStats }) {
  const { year, calendar } = stats;
  const offset = weekdayAt(year, 0);
  const endDate = calendar.end;
  const weeks: (Cell | null)[][] = [];
  const total = calendar.counts.length;
  for (let w = 0; w * 7 - offset < total; w++) {
    const col: (Cell | null)[] = [];
    for (let d = 0; d < 7; d++) {
      const i = w * 7 + d - offset;
      col.push(
        i < 0 || i >= total ? null : { i, level: calendar.levels[i], count: calendar.counts[i], future: dateAt(year, i) > endDate },
      );
    }
    weeks.push(col);
  }
  const mid = Math.ceil(weeks.length / 2);
  const halves = [
    { label: "Jan – Jun", weeks: weeks.slice(0, mid), start: 0 },
    { label: "Jul – Dec", weeks: weeks.slice(mid), start: mid },
  ];

  return (
    <div className="flex w-full flex-col gap-4" role="img" aria-label={`Contribution heatmap for ${year}`}>
      {halves.map((h) => (
        <div key={h.label}>
          <div className="mb-1.5 font-mono text-[11px] font-bold tracking-widest uppercase opacity-70">{h.label}</div>
          <div
            className="grid gap-[3px]"
            style={{ gridTemplateColumns: `repeat(${mid}, minmax(0, 1fr))`, gridTemplateRows: "repeat(7, minmax(0,1fr))", gridAutoFlow: "column" }}
          >
            {h.weeks.flatMap((col, wi) =>
              col.map((cell, d) =>
                cell ? (
                  <span
                    key={`${wi}-${d}`}
                    title={cell.future ? undefined : `${formatShortDate(dateAt(year, cell.i))}: ${cell.count} contributions`}
                    className="heat-cell aspect-square rounded-[3px]"
                    style={{
                      background: cell.future ? "color-mix(in srgb, currentColor 6%, transparent)" : LEVEL_BG[cell.level],
                      animationDelay: `${(h.start + wi) * 18}ms`,
                    }}
                  />
                ) : (
                  <span key={`${wi}-${d}`} className="aspect-square" />
                ),
              ),
            )}
          </div>
        </div>
      ))}
      <div className="flex items-center justify-end gap-1.5 font-mono text-[11px] font-bold opacity-80">
        less
        {LEVEL_BG.map((bg) => (
          <span key={bg} className="h-2.5 w-2.5 rounded-[3px]" style={{ background: bg }} />
        ))}
        more
      </div>
    </div>
  );
}
