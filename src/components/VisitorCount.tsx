"use client";

import { useEffect, useState } from "react";
import { formatNumber } from "@/lib/format";

/**
 * Registers this browser as a visitor (once, via a cookie on the server) and,
 * when `display` is set, shows the running total.
 */
export function VisitorCount({ display = true, className = "" }: { display?: boolean; className?: string }) {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/visits", { method: "POST" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { count?: number } | null) => alive && typeof d?.count === "number" && setCount(d.count))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  if (!display) return null;
  return (
    <span className={`inline-flex items-center gap-2 ${className}`} aria-live="polite">
      <span aria-hidden className="h-2 w-2 rounded-full bg-[#d7ff3a]" />
      {count === null ? "Counting visitors…" : `${formatNumber(count)} ${count === 1 ? "visitor" : "visitors"}`}
    </span>
  );
}
