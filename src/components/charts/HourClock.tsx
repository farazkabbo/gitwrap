"use client";

import { motion } from "framer-motion";
import { formatHour } from "@/lib/format";

/** Round so server- and client-rendered SVG attributes match exactly (no hydration diff). */
const r2 = (n: number) => Math.round(n * 100) / 100;

/** 24-hour radial chart: one spoke per hour, drawn in clockwise. Uses currentColor. */
export function HourClock({ hours, peak, size = 180 }: { hours: number[]; peak: number; size?: number }) {
  const max = Math.max(1, ...hours);
  const c = size / 2;
  const r0 = size * 0.2;
  const rMax = size * 0.46;

  return (
    <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} role="img" aria-label={`Commits by hour of day; peak at ${formatHour(peak)}`}>
      <circle cx={c} cy={c} r={r0 - 4} fill="none" stroke="currentColor" strokeWidth={2} opacity={0.5} />
      {hours.map((v, h) => {
        const a = (h / 24) * Math.PI * 2 - Math.PI / 2;
        const len = r0 + (rMax - r0) * (v / max);
        return (
          <motion.line
            key={h}
            x1={r2(c + Math.cos(a) * r0)}
            y1={r2(c + Math.sin(a) * r0)}
            x2={r2(c + Math.cos(a) * Math.max(r0 + 2, len))}
            y2={r2(c + Math.sin(a) * Math.max(r0 + 2, len))}
            stroke="currentColor"
            strokeOpacity={h === peak ? 1 : 0.4}
            strokeWidth={r2(size * (h === peak ? 0.05 : 0.035))}
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ delay: 0.3 + h * 0.035, duration: 0.5 }}
          />
        );
      })}
      {(
        [
          ["12a", 0],
          ["6a", 6],
          ["12p", 12],
          ["6p", 18],
        ] as const
      ).map(([label, h]) => {
        const a = (h / 24) * Math.PI * 2 - Math.PI / 2;
        const rr = r0 - size * 0.08;
        return (
          <text
            key={label}
            x={r2(c + Math.cos(a) * rr)}
            y={r2(c + Math.sin(a) * rr)}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize={size * 0.055}
            fontWeight={700}
            fill="currentColor"
            fontFamily="var(--font-mono)"
          >
            {label}
          </text>
        );
      })}
    </svg>
  );
}
