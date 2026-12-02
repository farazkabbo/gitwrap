/** Helpers shared by the Satori templates and the in-app slides (safe on the client). */
import type { Rarity, WrappedStats } from "@/lib/types";

/** Family names the Satori card templates register fonts under. */
export const CARD_FONTS = {
  wide: "Archivo Expanded",
  display: "Space Grotesk",
  mono: "JetBrains Mono",
} as const;

export const RARITY_COLORS: Record<Rarity, string> = {
  common: "#f4f1ea",
  rare: "#3333ff",
  epic: "#ff4fb4",
  legendary: "#d7ff3a",
};

export const RARITY_INK: Record<Rarity, string> = { common: "#0d0d0d", rare: "#ffffff", epic: "#0d0d0d", legendary: "#0d0d0d" };

export function initials(s: WrappedStats): string {
  const words = (s.user.name ?? "").trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return (words[0] ?? s.user.login).slice(0, 2).toUpperCase();
}

export function firstName(s: WrappedStats): string {
  return (s.user.name ?? "").trim().split(/\s+/)[0] || s.user.login;
}

/** Days covered so far (365/366 for past years, days to date for the current one). */
export function daysElapsed(s: WrappedStats): number {
  const [y, m, d] = s.calendar.end.split("-").map(Number);
  return Math.max(1, Math.round((Date.UTC(y, m - 1, d) - Date.UTC(s.year, 0, 1)) / 86_400_000) + 1);
}
