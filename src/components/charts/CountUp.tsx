"use client";

import { useReducedMotion } from "framer-motion";
import { useEffect, useState, type CSSProperties } from "react";
import { formatNumber } from "@/lib/format";

/** Animated number (ease-out cubic). Screen readers get the final value only. */
export function CountUp({
  value,
  duration = 1600,
  delay = 0,
  format = formatNumber,
  className,
  style,
}: {
  value: number;
  duration?: number;
  delay?: number;
  format?: (n: number) => string;
  className?: string;
  style?: CSSProperties;
}) {
  const reduce = useReducedMotion();
  // Always start at 0 so server and client render the same text (no hydration mismatch).
  const [n, setN] = useState(0);

  useEffect(() => {
    if (reduce) {
      setN(value);
      return;
    }
    let raf = 0;
    const start = performance.now() + delay;
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      setN(value * (1 - (1 - t) ** 3));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration, delay, reduce]);

  return (
    <span className={className} style={style}>
      <span aria-hidden className="tabular-nums">
        {format(n)}
      </span>
      <span className="sr-only">{format(value)}</span>
    </span>
  );
}
