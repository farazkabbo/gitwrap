import { describe, expect, it } from "vitest";
import { computeStats, localHour } from "@/lib/stats/compute";
import { currentStreak, denseCounts, intensityLevels, longestStreak } from "@/lib/stats/calendar";
import { estimatePercentile } from "@/lib/stats/percentile";
import { demoRawData } from "@/lib/demo";
import type { RawGitHubData } from "@/lib/types";

const NOW = new Date("2026-12-02T12:00:00Z");

function emptyRaw(year = 2026, createdAt = "2015-01-01T00:00:00Z"): RawGitHubData {
  return {
    year,
    from: `${year}-01-01T00:00:00.000Z`,
    to: NOW.toISOString(),
    includesPrivate: false,
    user: { id: "U", login: "newbie", name: null, avatarUrl: "https://avatars.githubusercontent.com/u/1?v=4", url: "https://github.com/newbie", createdAt, followers: 0 },
    collection: {
      totalCommitContributions: 0,
      totalIssueContributions: 0,
      totalPullRequestContributions: 0,
      totalPullRequestReviewContributions: 0,
      totalRepositoryContributions: 0,
      restrictedContributionsCount: 0,
      calendar: { totalContributions: 0, days: [] },
      commitRepos: [],
    },
    ownedRepos: [],
    search: { prsMerged: 0, externalPrsMerged: 0, bugIssues: 0, firstExternalMerge: null },
    impact: { starsEarned: 0, starsEarnedCapped: false, forksEarned: 0, totalStars: 0 },
    commitTimestamps: [],
    followersAtYearStart: null,
  };
}

describe("calendar helpers", () => {
  it("expands sparse days to a dense year", () => {
    const counts = denseCounts(2024, [{ date: "2024-01-02", count: 3 }, { date: "2024-12-31", count: 1 }]);
    expect(counts).toHaveLength(366);
    expect(counts[1]).toBe(3);
    expect(counts[365]).toBe(1);
  });

  it("finds the longest streak with dates", () => {
    const counts = [1, 1, 0, 1, 1, 1, 0, 0];
    expect(longestStreak(2025, counts, counts.length - 1)).toEqual({ length: 3, start: "2025-01-04", end: "2025-01-06" });
    expect(longestStreak(2025, [0, 0], 1).length).toBe(0);
  });

  it("does not break the current streak on an unfinished today", () => {
    const counts = [0, 1, 1, 1, 0];
    expect(currentStreak(2026, counts, 4, true).length).toBe(3);
    expect(currentStreak(2026, counts, 4, false).length).toBe(0);
  });

  it("assigns quartile levels", () => {
    const levels = intensityLevels([0, 1, 2, 3, 4, 50]);
    expect(levels[0]).toBe(0);
    expect(levels[5]).toBe(4);
    expect(levels.every((l) => l >= 0 && l <= 4)).toBe(true);
  });
});

describe("localHour", () => {
  it("keeps the author's local hour from the offset timestamp", () => {
    expect(localHour("2026-03-01T23:14:05-07:00")).toBe(23);
    expect(localHour("2026-03-01T02:00:00Z")).toBe(2);
    expect(localHour("garbage")).toBeNull();
  });
});

describe("percentile", () => {
  it("is monotonic (more contributions → smaller top %)", () => {
    const values = [0, 5, 50, 300, 1200, 6000].map((c) => estimatePercentile(c).top);
    for (let i = 1; i < values.length; i++) expect(values[i]).toBeLessThanOrEqual(values[i - 1]);
    expect(estimatePercentile(10_000).top).toBeLessThan(1);
  });
});

describe("computeStats", () => {
  const stats = computeStats(demoRawData(2025, NOW), NOW);

  it("produces a complete, consistent snapshot", () => {
    expect(stats.calendar.counts).toHaveLength(365);
    expect(stats.calendar.levels).toHaveLength(365);
    expect(stats.rhythm.months.reduce((a, b) => a + b, 0)).toBe(stats.totals.contributions);
    expect(stats.streaks.longest.length).toBeGreaterThanOrEqual(128);
    expect(stats.languages.byCommits.length).toBeLessThanOrEqual(5);
    expect(stats.languages.byCommits.reduce((s, l) => s + l.share, 0)).toBeLessThanOrEqual(1.0001);
    expect(stats.rhythm.hours).toHaveLength(24);
    expect(stats.impact.newFollowers).toBe(1287 - 1094);
  });

  it("redacts private repository names", () => {
    const priv = stats.topRepos.find((r) => r.isPrivate);
    expect(priv?.name).toBe("Private repo");
    expect(priv?.url).toBeNull();
    expect(JSON.stringify(stats)).not.toContain("secret-startup");
  });

  it("assigns a personality and sorts unlocked badges first by rarity", () => {
    expect(stats.personality.title.length).toBeGreaterThan(0);
    const firstLocked = stats.badges.findIndex((b) => !b.unlocked);
    if (firstLocked > 0) expect(stats.badges.slice(firstLocked).every((b) => !b.unlocked)).toBe(true);
    expect(stats.badges.find((b) => b.id === "streak-100")?.unlocked).toBe(true);
    expect(stats.badges.find((b) => b.id === "first-contact")?.unlocked).toBe(true);
  });

  it("handles an account with no activity", () => {
    const empty = computeStats(emptyRaw(), NOW);
    expect(empty.totals.contributions).toBe(0);
    expect(empty.streaks.longest).toEqual({ length: 0, start: null, end: null });
    expect(empty.rhythm.hours).toBeNull();
    expect(empty.rhythm.busiestHour).toBeNull();
    expect(empty.languages.byBytes).toEqual([]);
    expect(empty.personality.id).toBe("hibernator");
    expect(empty.badges.every((b) => !b.unlocked)).toBe(true);
  });

  it("welcomes brand-new accounts", () => {
    const fresh = computeStats(emptyRaw(2026, "2026-09-01T00:00:00Z"), NOW);
    expect(fresh.user.isNewAccount).toBe(true);
    expect(fresh.personality.id).toBe("fresh-start");
  });
});
