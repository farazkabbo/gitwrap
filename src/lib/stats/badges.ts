import type { Badge, Rarity } from "../types";
import type { IconName } from "../icons";
import type { Signals } from "./signals";

interface BadgeRule {
  id: string;
  name: string;
  description: string;
  icon: IconName;
  rarity: Rarity;
  /** 0..1; ≥1 means unlocked */
  progress: (s: Signals) => number;
}

const ratio = (v: number, target: number) => v / target;

const RULES: BadgeRule[] = [
  { id: "contrib-100", name: "Getting Started", icon: "sprout", rarity: "common", description: "100+ contributions", progress: (s) => ratio(s.contributions, 100) },
  { id: "streak-7", name: "Perfect Week", icon: "calendar", rarity: "common", description: "7-day contribution streak", progress: (s) => ratio(s.longestStreak, 7) },
  { id: "first-pr-out", name: "Outside Contributor", icon: "users", rarity: "common", description: "A PR merged into someone else's repo", progress: (s) => ratio(s.externalPrsMerged, 1) },
  { id: "night-owl", name: "Midnight Oil", icon: "moon", rarity: "common", description: "25%+ of commits after 10 PM", progress: (s) => (s.hourSamples >= 15 ? ratio(s.nightShare, 0.25) : 0) },
  { id: "weekends", name: "No Days Off", icon: "sun", rarity: "common", description: "Contributed on 20+ weekend days", progress: (s) => ratio(s.weekendDays, 20) },

  { id: "contrib-365", name: "One a Day", icon: "commit", rarity: "rare", description: "365+ contributions", progress: (s) => ratio(s.contributions, 365) },
  { id: "streak-30", name: "Monthly Grind", icon: "flame", rarity: "rare", description: "30-day contribution streak", progress: (s) => ratio(s.longestStreak, 30) },
  { id: "polyglot", name: "Polyglot", icon: "globe", rarity: "rare", description: "5+ languages", progress: (s) => ratio(s.languageCount, 5) },
  { id: "issues-50", name: "Bug Bounty", icon: "bug", rarity: "rare", description: "50+ issues opened", progress: (s) => ratio(s.issues, 50) },
  { id: "year-rounder", name: "Year-Rounder", icon: "repeat", rarity: "rare", description: "Active every month", progress: (s) => ratio(s.activeMonths, s.monthsInScope) },
  { id: "big-day", name: "Big Bang", icon: "zap", rarity: "rare", description: "50+ contributions in one day", progress: (s) => ratio(s.maxDay, 50) },

  { id: "contrib-1k", name: "Kilo Committer", icon: "rocket", rarity: "epic", description: "1,000+ contributions", progress: (s) => ratio(s.contributions, 1000) },
  { id: "first-contact", name: "First Contact", icon: "merge", rarity: "epic", description: "Your first-ever merged PR to someone else's repo", progress: (s) => (s.firstExternalMergeThisYear ? 1 : 0) },
  { id: "stars-100", name: "Star Collector", icon: "star", rarity: "epic", description: "100 stars earned", progress: (s) => ratio(s.starsEarned, 100) },
  { id: "reviews-100", name: "Eagle Eye", icon: "eye", rarity: "epic", description: "100+ code reviews", progress: (s) => ratio(s.reviews, 100) },
  { id: "prs-100", name: "Merge Master", icon: "pr", rarity: "epic", description: "100+ PRs merged", progress: (s) => ratio(s.prsMerged, 100) },

  { id: "streak-100", name: "Centurion", icon: "trophy", rarity: "legendary", description: "100+ day streak", progress: (s) => ratio(s.longestStreak, 100) },
  { id: "contrib-5k", name: "Contribution Titan", icon: "mountain", rarity: "legendary", description: "5,000+ contributions", progress: (s) => ratio(s.contributions, 5000) },
  { id: "stars-1k", name: "Supernova", icon: "sparkle", rarity: "legendary", description: "1,000 stars earned", progress: (s) => ratio(s.starsEarned, 1000) },
];

export const RARITY_ORDER: Record<Rarity, number> = { legendary: 3, epic: 2, rare: 1, common: 0 };

export function evaluateBadges(s: Signals): Badge[] {
  return RULES.map((r) => {
    const raw = r.progress(s);
    const progress = Number.isFinite(raw) ? Math.max(0, Math.min(1, raw)) : 0;
    return {
      id: r.id,
      name: r.name,
      description: r.description,
      icon: r.icon,
      rarity: r.rarity,
      unlocked: progress >= 1,
      progress,
    };
  }).sort((a, b) => {
    if (a.unlocked !== b.unlocked) return a.unlocked ? -1 : 1;
    if (a.unlocked) return RARITY_ORDER[b.rarity] - RARITY_ORDER[a.rarity];
    return b.progress - a.progress;
  });
}
