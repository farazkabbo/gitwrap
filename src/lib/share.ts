import type { SlideId } from "./slides";
import { DEFAULT_THEME, type ThemeId } from "./themes";

export type CardFormat = "story" | "x" | "og";

export const FORMATS: Record<CardFormat, { width: number; height: number; label: string }> = {
  story: { width: 1080, height: 1920, label: "Story · 1080×1920" },
  x: { width: 1600, height: 900, label: "X / Twitter · 1600×900" },
  og: { width: 1200, height: 630, label: "Link preview · 1200×630" },
};

export function parseFormat(v: unknown): CardFormat {
  return v === "x" || v === "og" ? v : "story";
}

/** Absolute site origin for links, watermarks and OG images. */
export function siteUrl(): string {
  const env =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
    (process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`);
  if (env) return env.replace(/\/$/, "");
  if (typeof window !== "undefined") return window.location.origin;
  return "http://localhost:3000";
}

export function displayHost(): string {
  return siteUrl().replace(/^https?:\/\//, "");
}

export function wrappedPath(login: string, year: number, slide?: SlideId, theme?: ThemeId): string {
  const q = new URLSearchParams({ year: String(year) });
  if (slide && slide !== "summary") q.set("slide", slide);
  if (theme && theme !== DEFAULT_THEME) q.set("theme", theme);
  return `/wrapped/${encodeURIComponent(login)}?${q}`;
}

export function cardPath(
  login: string,
  opts: { year: number; slide: SlideId; format: CardFormat; theme: ThemeId; v?: string },
): string {
  const q = new URLSearchParams({ year: String(opts.year), slide: opts.slide, format: opts.format, theme: opts.theme });
  if (opts.v) q.set("v", opts.v);
  return `/api/card/${encodeURIComponent(login)}?${q}`;
}

export const HASHTAGS = ["GitHubWrapped", "100DaysOfCode", "DevCommunity"];

export function xIntentUrl(text: string, url: string, hashtags = HASHTAGS): string {
  const q = new URLSearchParams({ text, url, hashtags: hashtags.join(",") });
  return `https://x.com/intent/tweet?${q}`;
}
