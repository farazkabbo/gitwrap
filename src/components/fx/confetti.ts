"use client";

import { useEffect } from "react";

type Kind = "burst" | "fireworks" | "stars";

/** Fires confetti (lazy-loaded, skipped automatically for prefers-reduced-motion). */
export async function fireConfetti(kind: Kind = "burst") {
  if (typeof window === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const confetti = (await import("canvas-confetti")).default;
  const base = { disableForReducedMotion: true, zIndex: 60 };

  if (kind === "burst") {
    confetti({ ...base, particleCount: 140, spread: 90, startVelocity: 45, origin: { y: 0.65 } });
    return;
  }
  if (kind === "stars") {
    const opts = { ...base, spread: 360, ticks: 60, gravity: 0, decay: 0.94, startVelocity: 25, shapes: ["star" as const], colors: ["#FFE400", "#FFBD00", "#E89400", "#FFCA6C", "#FDFFB8"] };
    confetti({ ...opts, particleCount: 50, scalar: 1.2 });
    setTimeout(() => confetti({ ...opts, particleCount: 30, scalar: 0.8 }), 180);
    return;
  }
  const end = Date.now() + 1600;
  const frame = () => {
    confetti({ ...base, particleCount: 6, angle: 60, spread: 60, origin: { x: 0, y: 0.7 } });
    confetti({ ...base, particleCount: 6, angle: 120, spread: 60, origin: { x: 1, y: 0.7 } });
    if (Date.now() < end) requestAnimationFrame(frame);
  };
  frame();
}

/** Fire once after `delay` when `when` is true (slides mount fresh, so this runs per visit). */
export function useConfetti(when: boolean, kind: Kind = "burst", delay = 900) {
  useEffect(() => {
    if (!when) return;
    const t = setTimeout(() => void fireConfetti(kind), delay);
    return () => clearTimeout(t);
  }, [when, kind, delay]);
}
