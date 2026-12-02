import type { IconName } from "./icons";

// ---------------------------------------------------------------------------
// Raw data: the subset of GitHub data we fetch (lib/github/fetch.ts)
// ---------------------------------------------------------------------------

export interface RawLanguageEdge {
  size: number;
  name: string;
  color: string | null;
}

export interface RawRepo {
  nameWithOwner: string;
  name: string;
  owner: string;
  url: string;
  isPrivate: boolean;
  isFork: boolean;
  stargazerCount: number;
  forkCount: number;
  createdAt: string;
  primaryLanguage: { name: string; color: string | null } | null;
  languages: RawLanguageEdge[];
}

export interface RawExternalMerge {
  mergedAt: string;
  repo: string;
  title: string;
  url: string;
}

export interface RawGitHubData {
  year: number;
  /** ISO datetime, inclusive */
  from: string;
  /** ISO datetime, inclusive (clamped to "now" for the current year) */
  to: string;
  includesPrivate: boolean;
  user: {
    id: string;
    login: string;
    name: string | null;
    avatarUrl: string;
    url: string;
    createdAt: string;
    followers: number;
  };
  collection: {
    totalCommitContributions: number;
    totalIssueContributions: number;
    totalPullRequestContributions: number;
    totalPullRequestReviewContributions: number;
    totalRepositoryContributions: number;
    restrictedContributionsCount: number;
    calendar: {
      totalContributions: number;
      days: { date: string; count: number }[];
    };
    commitRepos: { repo: RawRepo; commits: number }[];
  };
  ownedRepos: RawRepo[];
  search: {
    prsMerged: number;
    externalPrsMerged: number;
    bugIssues: number;
    firstExternalMerge: RawExternalMerge | null;
  };
  impact: {
    starsEarned: number;
    starsEarnedCapped: boolean;
    forksEarned: number;
    totalStars: number;
  };
  /** Commit author timestamps, ISO-8601 keeping the author's UTC offset */
  commitTimestamps: string[];
  /** Follower count recorded by our own snapshots at/near the start of the year */
  followersAtYearStart: number | null;
}

// ---------------------------------------------------------------------------
// Computed data: what every surface (story, cards, OG, video) renders
// ---------------------------------------------------------------------------

export type Rarity = "common" | "rare" | "epic" | "legendary";

export interface Streak {
  length: number;
  start: string | null;
  end: string | null;
}

export interface LangStat {
  name: string;
  color: string;
  /** bytes, or weighted commits */
  value: number;
  /** 0..1 */
  share: number;
}

export interface TopRepo {
  name: string;
  owner: string;
  isPrivate: boolean;
  commits: number;
  stars: number;
  language: string | null;
  color: string | null;
  url: string | null;
}

export interface Personality {
  id: string;
  title: string;
  icon: IconName;
  tagline: string;
  description: string;
  traits: string[];
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: IconName;
  rarity: Rarity;
  unlocked: boolean;
  /** 0..1 progress toward unlocking */
  progress: number;
}

export interface Peak {
  index: number;
  label: string;
  count: number;
}

export interface WrappedStats {
  version: 1;
  generatedAt: string;
  year: number;
  isCurrentYear: boolean;
  includesPrivate: boolean;
  user: {
    login: string;
    name: string | null;
    avatarUrl: string;
    url: string;
    createdAt: string;
    isNewAccount: boolean;
  };
  totals: {
    contributions: number;
    commits: number;
    prsOpened: number;
    prsMerged: number;
    issues: number;
    reviews: number;
    reposCreated: number;
    privateContributions: number;
  };
  calendar: {
    /** YYYY-01-01 */
    start: string;
    /** last date that has data (today for the current year) */
    end: string;
    /** one entry per day from Jan 1 to Dec 31 (future days are 0) */
    counts: number[];
    /** 0..4 intensity per day, GitHub-style quartiles */
    levels: number[];
  };
  streaks: { longest: Streak; current: Streak };
  rhythm: {
    months: number[];
    weekdays: number[];
    hours: number[] | null;
    hourSamples: number;
    busiestMonth: Peak;
    busiestWeekday: Peak;
    busiestHour: Peak | null;
    busiestDay: { date: string | null; count: number };
    activeDays: number;
    weekendShare: number;
    nightShare: number;
    earlyShare: number;
  };
  languages: { byBytes: LangStat[]; byCommits: LangStat[] };
  topRepos: TopRepo[];
  impact: {
    starsEarned: number;
    starsEarnedCapped: boolean;
    forksEarned: number;
    totalStars: number;
    followers: number;
    newFollowers: number | null;
    externalPrsMerged: number;
    firstExternalMerge: RawExternalMerge | null;
  };
  percentile: { top: number; label: string };
  personality: Personality;
  badges: Badge[];
}
