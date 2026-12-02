"use client";

import { motion } from "framer-motion";
import { formatNumber } from "@/lib/format";

/** Vertical bars that grow in; the peak is filled with the slide accent. */
export function ColumnBars({
  values,
  labels,
  highlight,
  height = 120,
  delay = 0.2,
  ariaLabel,
}: {
  values: number[];
  labels: string[];
  highlight: number;
  height?: number;
  delay?: number;
  ariaLabel: string;
}) {
  const max = Math.max(1, ...values);
  return (
    <div role="img" aria-label={ariaLabel} className="flex w-full items-end gap-1.5" style={{ height: height + 22 }}>
      {values.map((v, i) => {
        const peak = i === highlight && v > 0;
        return (
          <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
            <motion.div
              className={`w-full rounded-[5px] border-2 border-current ${peak ? "bg-current" : "bg-current/15"}`}
              style={{ originY: 1 }}
              initial={{ height: 6 }}
              animate={{ height: Math.max(6, (v / max) * height) }}
              transition={{ delay: delay + i * 0.05, type: "spring", stiffness: 120, damping: 18 }}
            />
            <span className={`font-mono text-[10px] font-bold ${peak ? "" : "opacity-60"}`}>{labels[i]}</span>
          </div>
        );
      })}
    </div>
  );
}

/** Horizontal labelled bars with an outlined track (breakdown, languages). */
export function RowBars({
  rows,
  delay = 0.3,
  max: maxOverride,
}: {
  rows: { label: string; value: number; color: string; display?: string }[];
  delay?: number;
  max?: number;
}) {
  const max = maxOverride ?? Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="flex w-full flex-col gap-3.5">
      {rows.map((r, i) => (
        <li key={r.label}>
          <div className="mb-1.5 flex items-baseline justify-between">
            <span className="text-base font-bold">{r.label}</span>
            <span className="font-wide text-lg tabular-nums">{r.display ?? formatNumber(r.value)}</span>
          </div>
          <div className="h-5 w-full overflow-hidden rounded-lg border-2 border-current">
            <motion.div
              className="h-full border-r-2 border-current"
              style={{ background: r.color }}
              initial={{ width: 0 }}
              animate={{ width: `${Math.max(3, (r.value / max) * 100)}%` }}
              transition={{ delay: delay + i * 0.12, duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
