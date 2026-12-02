import type { WrappedStats } from "./types";
import { formatHour, formatNumber, formatTopPercent, plural } from "./format";

export const SLIDE_IDS = [
  "intro",
  "total",
  "breakdown",
  "heatmap",
  "streaks",
  "rhythm",
  "languages",
  "repos",
  "impact",
  "personality",
  "badges",
  "summary",
] as const;

export type SlideId = (typeof SLIDE_IDS)[number];

export interface SlideMeta {
  id: SlideId;
  label: string;
  /** flat background colour */
  bg: string;
  /** text colour on that background */
  ink: string;
  /** colour for hero numbers / kickers */
  accent: string;
  /** tilted decoration square */
  deco: { color: string; at: "tl" | "tr" | "bl" | "br" };
  /** auto-advance duration */
  duration: number;
}

export const COLORS = {
  green: "#38d45a",
  blue: "#3333ff",
  pink: "#ff4fb4",
  cream: "#f4f1ea",
  orange: "#ff6a1a",
  lime: "#d7ff3a",
  lilac: "#c7b8ff",
  ink: "#0d0d0d",
  white: "#ffffff",
} as const;

const C = COLORS;

export const SLIDES: Record<SlideId, SlideMeta> = {
  intro: { id: "intro", label: "Intro", duration: 6000, bg: C.green, ink: C.ink, accent: C.ink, deco: { color: C.blue, at: "br" } },
  total: { id: "total", label: "Contributions", duration: 7000, bg: C.pink, ink: C.ink, accent: C.ink, deco: { color: C.orange, at: "bl" } },
  breakdown: { id: "breakdown", label: "Breakdown", duration: 8000, bg: C.cream, ink: C.ink, accent: C.ink, deco: { color: C.pink, at: "tr" } },
  heatmap: { id: "heatmap", label: "Heatmap", duration: 8000, bg: C.ink, ink: C.white, accent: C.lime, deco: { color: C.pink, at: "tr" } },
  streaks: { id: "streaks", label: "Streaks", duration: 7000, bg: C.blue, ink: C.white, accent: C.lime, deco: { color: C.pink, at: "br" } },
  rhythm: { id: "rhythm", label: "Rhythm", duration: 9000, bg: C.lilac, ink: C.ink, accent: C.ink, deco: { color: C.orange, at: "tr" } },
  languages: { id: "languages", label: "Languages", duration: 8000, bg: C.orange, ink: C.ink, accent: C.ink, deco: { color: C.blue, at: "tr" } },
  repos: { id: "repos", label: "Top repos", duration: 8000, bg: C.lime, ink: C.ink, accent: C.ink, deco: { color: C.pink, at: "tr" } },
  impact: { id: "impact", label: "Impact", duration: 7000, bg: C.blue, ink: C.white, accent: C.lime, deco: { color: C.orange, at: "bl" } },
  personality: { id: "personality", label: "Personality", duration: 8000, bg: C.pink, ink: C.ink, accent: C.ink, deco: { color: C.lime, at: "br" } },
  badges: { id: "badges", label: "Badges", duration: 10000, bg: C.ink, ink: C.white, accent: C.lime, deco: { color: C.blue, at: "tr" } },
  summary: { id: "summary", label: "Summary", duration: 15000, bg: C.cream, ink: C.ink, accent: C.ink, deco: { color: C.pink, at: "bl" } },
};

export function parseSlide(v: unknown): SlideId {
  return typeof v === "string" && (SLIDE_IDS as readonly string[]).includes(v) ? (v as SlideId) : "summary";
}

/** Short, punchy text for the X/Twitter intent and Web Share. */
export function shareText(id: SlideId, s: WrappedStats): string {
  const y = s.year;
  const t = s.totals;
  switch (id) {
    case "total":
      return `I made ${formatNumber(t.contributions)} contributions on GitHub in ${y}. That's top ${formatTopPercent(s.percentile.top)}.`;
    case "breakdown":
      return `My ${y} on GitHub: ${formatNumber(t.commits)} commits, ${formatNumber(t.prsOpened)} PRs, ${formatNumber(t.issues)} issues, ${formatNumber(t.reviews)} reviews.`;
    case "heatmap":
      return `${s.rhythm.activeDays} active days on GitHub in ${y}. Here's my whole year in one grid.`;
    case "streaks":
      return `My longest GitHub streak in ${y}: ${plural(s.streaks.longest.length, "day")}.`;
    case "rhythm":
      return s.rhythm.busiestHour
        ? `I code hardest on ${s.rhythm.busiestWeekday.label}s around ${formatHour(s.rhythm.busiestHour.index)}.`
        : `My busiest month on GitHub in ${y}: ${s.rhythm.busiestMonth.label}.`;
    case "languages":
      return s.languages.byCommits.length
        ? `My top languages of ${y}: ${s.languages.byCommits.slice(0, 3).map((l) => l.name).join(", ")}.`
        : `My ${y} GitHub Wrapped is here.`;
    case "repos":
      return s.topRepos[0] ? `My #1 repo of ${y}: ${s.topRepos[0].name}.` : `My ${y} GitHub Wrapped is here.`;
    case "impact":
      return `${formatNumber(s.impact.starsEarned)} stars earned on GitHub in ${y}.`;
    case "personality":
      return `My ${y} developer personality: ${s.personality.title}. ${s.personality.tagline}`;
    case "badges": {
      const n = s.badges.filter((b) => b.unlocked).length;
      return `I unlocked ${n} achievement badges in my ${y} GitHub Wrapped.`;
    }
    default:
      return `My ${y} on GitHub: ${formatNumber(t.contributions)} contributions, ${s.streaks.longest.length}-day streak, and I'm a ${s.personality.title}.`;
  }
}

/** Descriptive alt text for share images and the OG image. */
export function altText(id: SlideId, s: WrappedStats): string {
  const who = `@${s.user.login}`;
  const t = s.totals;
  switch (id) {
    case "intro":
      return `${who}'s GitHub Wrapped ${s.year} title card.`;
    case "total":
      return `${who} made ${formatNumber(t.contributions)} GitHub contributions in ${s.year}, estimated top ${formatTopPercent(s.percentile.top)}.`;
    case "breakdown":
      return `${who}'s ${s.year} breakdown: ${t.commits} commits, ${t.prsOpened} pull requests opened, ${t.prsMerged} merged, ${t.issues} issues, ${t.reviews} code reviews.`;
    case "heatmap":
      return `Contribution heatmap for ${who} in ${s.year}, with ${s.rhythm.activeDays} active days. Busiest day: ${s.rhythm.busiestDay.date ?? "none"} with ${s.rhythm.busiestDay.count} contributions.`;
    case "streaks":
      return `${who}'s longest streak in ${s.year} was ${s.streaks.longest.length} days; current streak ${s.streaks.current.length} days.`;
    case "rhythm":
      return `${who} was busiest in ${s.rhythm.busiestMonth.label}, on ${s.rhythm.busiestWeekday.label}s${s.rhythm.busiestHour ? `, around ${formatHour(s.rhythm.busiestHour.index)}` : ""}.`;
    case "languages":
      return `${who}'s top languages in ${s.year}: ${s.languages.byCommits.map((l) => `${l.name} ${(l.share * 100).toFixed(0)}%`).join(", ") || "none detected"}.`;
    case "repos":
      return `${who}'s top repositories in ${s.year}: ${s.topRepos.map((r) => `${r.name} (${r.commits} commits)`).join(", ") || "none"}.`;
    case "impact":
      return `${who} earned ${s.impact.starsEarned} stars and ${s.impact.forksEarned} forks in ${s.year} and has ${s.impact.followers} followers.`;
    case "personality":
      return `${who}'s developer personality: ${s.personality.title}. ${s.personality.description}`;
    case "badges":
      return `${who} unlocked ${s.badges.filter((b) => b.unlocked).map((b) => `${b.name} (${b.rarity})`).join(", ") || "no badges yet"}.`;
    case "summary":
      return `${who}'s GitHub Wrapped ${s.year} trading card: ${formatNumber(t.contributions)} contributions, ${s.streaks.longest.length}-day longest streak, top language ${s.languages.byCommits[0]?.name ?? "n/a"}, personality ${s.personality.title}.`;
  }
}
