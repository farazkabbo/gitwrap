import type { Personality } from "../types";
import type { IconName } from "../icons";
import type { Signals } from "./signals";

interface Archetype {
  id: string;
  title: string;
  icon: IconName;
  tagline: string;
  description: (s: Signals) => string;
  /** null when the archetype doesn't apply; otherwise higher = stronger match */
  score: (s: Signals) => number | null;
}

const pct = (n: number) => `${Math.round(n * 100)}%`;

const ARCHETYPES: Archetype[] = [
  {
    id: "streak-lord",
    title: "Streak Lord",
    icon: "flame",
    tagline: "Consistency is your superpower.",
    description: (s) => `A ${s.longestStreak}-day streak. You showed up, day after day after day.`,
    score: (s) => (s.longestStreak >= 21 ? 0.5 + Math.min(s.longestStreak / 150, 0.8) : null),
  },
  {
    id: "night-owl",
    title: "Night Owl",
    icon: "moon",
    tagline: "Your best code ships after dark.",
    description: (s) => `${pct(s.nightShare)} of your commits landed between 10 PM and 4 AM.`,
    score: (s) => (s.hourSamples >= 15 && s.nightShare >= 0.25 ? 0.5 + s.nightShare : null),
  },
  {
    id: "early-bird",
    title: "Early Bird",
    icon: "sunrise",
    tagline: "Coffee in one hand, git push in the other.",
    description: (s) => `${pct(s.earlyShare)} of your commits happened between 5 and 9 AM.`,
    score: (s) => (s.hourSamples >= 15 && s.earlyShare >= 0.2 ? 0.5 + s.earlyShare : null),
  },
  {
    id: "weekend-warrior",
    title: "Weekend Warrior",
    icon: "calendar",
    tagline: "Saturdays are for side projects.",
    description: (s) => `${pct(s.weekendShare)} of your contributions came on weekends.`,
    score: (s) => (s.activeDays >= 10 && s.weekendShare >= 0.35 ? 0.4 + s.weekendShare : null),
  },
  {
    id: "pr-machine",
    title: "PR Machine",
    icon: "pr",
    tagline: "Branch, push, open, merge, repeat.",
    description: (s) => `${s.prsOpened} pull requests opened, ${s.prsMerged} merged.`,
    score: (s) =>
      s.prsOpened >= 30 && s.prsOpened / Math.max(1, s.contributions) >= 0.12 ? 0.6 + Math.min(s.prsOpened / 300, 0.6) : null,
  },
  {
    id: "code-critic",
    title: "Code Critic",
    icon: "eye",
    tagline: "Nothing merges without your blessing.",
    description: (s) => `${s.reviews} code reviews. Your teammates' code is better because of you.`,
    score: (s) => (s.reviews >= 30 && s.reviews >= s.prsOpened ? 0.6 + Math.min(s.reviews / 300, 0.6) : null),
  },
  {
    id: "polyglot",
    title: "Polyglot",
    icon: "globe",
    tagline: "You speak fluent everything.",
    description: (s) => `You wrote serious code in ${s.languageCount} languages this year.`,
    score: (s) => (s.languageCount >= 5 ? 0.5 + s.languageCount * 0.06 : null),
  },
  {
    id: "bug-hunter",
    title: "Bug Hunter",
    icon: "bug",
    tagline: "If it's broken, you've already filed it.",
    description: (s) => `${s.issues} issues opened${s.bugIssues ? `, ${s.bugIssues} of them bugs` : ""}.`,
    score: (s) => (s.issues >= 20 || s.bugIssues >= 8 ? 0.5 + Math.min(s.issues / 150, 0.6) : null),
  },
  {
    id: "commit-cannon",
    title: "Commit Cannon",
    icon: "zap",
    tagline: "git commit -m 'more'",
    description: (s) => `${s.commits.toLocaleString("en-US")} commits. Your keyboard deserves a vacation.`,
    score: (s) => (s.commits >= 1000 ? 0.6 + Math.min(s.commits / 5000, 0.6) : null),
  },
];

const FRESH: Personality = {
  id: "fresh-start",
  title: "Fresh Start",
  icon: "sprout",
  tagline: "Every legend has a first commit.",
  description: "You joined GitHub this year. The best is yet to come.",
  traits: [],
};

const HIBERNATOR: Personality = {
  id: "hibernator",
  title: "The Hibernator",
  icon: "moon",
  tagline: "Resting up for a big comeback.",
  description: "A quiet year on GitHub. Sometimes the best code is the code you think about.",
  traits: [],
};

export function assignPersonality(s: Signals): Personality {
  if (s.contributions < 10) return s.isNewAccount ? FRESH : HIBERNATOR;

  const matches = ARCHETYPES.map((a) => ({ a, score: a.score(s) }))
    .filter((m): m is { a: Archetype; score: number } => m.score !== null)
    .sort((x, y) => y.score - x.score);

  if (!matches.length) {
    return {
      id: "steady-shipper",
      title: "Steady Shipper",
      icon: "box",
      tagline: "Reliable, focused, always shipping.",
      description: `${s.activeDays} active days and ${s.contributions.toLocaleString("en-US")} contributions. Quietly excellent.`,
      traits: [],
    };
  }

  const [top, ...rest] = matches;
  return {
    id: top.a.id,
    title: top.a.title,
    icon: top.a.icon,
    tagline: top.a.tagline,
    description: top.a.description(s),
    traits: rest.slice(0, 2).map((m) => m.a.title),
  };
}
