import type { Peak, RawGitHubData, TopRepo, WrappedStats } from "../types";
import { MONTHS, WEEKDAYS, formatHour } from "../format";
import { currentStreak, dateAt, dayIndex, denseCounts, intensityLevels, longestStreak, weekdayAt } from "./calendar";
import { computeLanguages } from "./languages";
import { estimatePercentile } from "./percentile";
import { assignPersonality } from "./personality";
import { evaluateBadges } from "./badges";
import type { Signals } from "./signals";

function peak(values: number[], label: (i: number) => string): Peak {
  let index = 0;
  for (let i = 1; i < values.length; i++) if (values[i] > values[index]) index = i;
  return { index, label: label(index), count: values[index] ?? 0 };
}

/** Commit timestamps keep the author's offset ("…T23:14:05-07:00"), so the literal hour is local time. */
export function localHour(ts: string): number | null {
  const m = /T(\d{2}):/.exec(ts);
  if (!m) return null;
  const h = Number(m[1]);
  return h >= 0 && h < 24 ? h : null;
}

export function computeStats(raw: RawGitHubData, now = new Date()): WrappedStats {
  const { year } = raw;
  const isCurrentYear = year === now.getUTCFullYear();
  const cal = raw.collection.calendar;

  // --- calendar -----------------------------------------------------------
  const counts = denseCounts(year, cal.days);
  const lastDate = cal.days.length ? cal.days[cal.days.length - 1].date : raw.to.slice(0, 10);
  const endIdx = Math.max(0, Math.min(counts.length - 1, dayIndex(year, lastDate)));
  const levels = intensityLevels(counts);

  const months = new Array<number>(12).fill(0);
  const weekdays = new Array<number>(7).fill(0);
  let activeDays = 0;
  let weekendDays = 0;
  let weekendContribs = 0;
  let calendarSum = 0;
  let maxDayIdx = -1;
  for (let i = 0; i <= endIdx; i++) {
    const c = counts[i];
    if (c <= 0) continue;
    const month = Number(dateAt(year, i).slice(5, 7)) - 1;
    const wd = weekdayAt(year, i);
    months[month] += c;
    weekdays[wd] += c;
    calendarSum += c;
    activeDays++;
    if (wd === 0 || wd === 6) {
      weekendDays++;
      weekendContribs += c;
    }
    if (maxDayIdx < 0 || c > counts[maxDayIdx]) maxDayIdx = i;
  }

  // --- hours ----------------------------------------------------------------
  const hourList = raw.commitTimestamps.map(localHour).filter((h): h is number => h !== null);
  const hours = hourList.length ? new Array<number>(24).fill(0) : null;
  for (const h of hourList) hours![h]++;
  const share = (pred: (h: number) => boolean) => (hourList.length ? hourList.filter(pred).length / hourList.length : 0);
  const nightShare = share((h) => h >= 22 || h < 4);
  const earlyShare = share((h) => h >= 5 && h < 9);

  // --- account scope --------------------------------------------------------
  const created = new Date(raw.user.createdAt);
  const isNewAccount = created.getUTCFullYear() === year;
  const firstMonth = isNewAccount ? created.getUTCMonth() : 0;
  const lastMonth = Number(lastDate.slice(5, 7)) - 1;
  const monthsInScope = Math.max(1, lastMonth - firstMonth + 1);
  const activeMonths = months.slice(firstMonth, lastMonth + 1).filter((m) => m > 0).length;

  // --- languages / repos ----------------------------------------------------
  const langs = computeLanguages(raw.collection.commitRepos, raw.ownedRepos, year);
  const byCommits = [...raw.collection.commitRepos].sort((a, b) => b.commits - a.commits);
  const topRepos: TopRepo[] = byCommits.slice(0, 5).map(({ repo, commits }) => ({
    name: repo.isPrivate ? "Private repo" : repo.name,
    owner: repo.isPrivate ? "" : repo.owner,
    isPrivate: repo.isPrivate,
    commits,
    stars: repo.isPrivate ? 0 : repo.stargazerCount,
    language: repo.primaryLanguage?.name ?? null,
    color: repo.primaryLanguage?.color ?? null,
    url: repo.isPrivate ? null : repo.url,
  }));

  // --- totals ---------------------------------------------------------------
  const c = raw.collection;
  const contributions = Math.max(cal.totalContributions, calendarSum);
  const totals = {
    contributions,
    commits: c.totalCommitContributions,
    prsOpened: c.totalPullRequestContributions,
    prsMerged: raw.search.prsMerged,
    issues: c.totalIssueContributions,
    reviews: c.totalPullRequestReviewContributions,
    reposCreated: c.totalRepositoryContributions,
    privateContributions: c.restrictedContributionsCount,
  };

  const longest = longestStreak(year, counts, endIdx);
  const current = currentStreak(year, counts, endIdx, isCurrentYear);

  const firstExternalMergeThisYear =
    !!raw.search.firstExternalMerge && new Date(raw.search.firstExternalMerge.mergedAt).getUTCFullYear() === year;

  const signals: Signals = {
    year,
    isCurrentYear,
    isNewAccount,
    contributions,
    commits: totals.commits,
    prsOpened: totals.prsOpened,
    prsMerged: totals.prsMerged,
    issues: totals.issues,
    bugIssues: raw.search.bugIssues,
    reviews: totals.reviews,
    longestStreak: longest.length,
    activeDays,
    weekendDays,
    weekendShare: calendarSum ? weekendContribs / calendarSum : 0,
    nightShare,
    earlyShare,
    hourSamples: hourList.length,
    languageCount: langs.significantCount,
    starsEarned: raw.impact.starsEarned,
    externalPrsMerged: raw.search.externalPrsMerged,
    firstExternalMergeThisYear,
    activeMonths,
    monthsInScope,
    maxDay: maxDayIdx >= 0 ? counts[maxDayIdx] : 0,
  };

  const newFollowers =
    raw.followersAtYearStart === null ? null : Math.max(0, raw.user.followers - raw.followersAtYearStart);

  return {
    version: 1,
    generatedAt: now.toISOString(),
    year,
    isCurrentYear,
    includesPrivate: raw.includesPrivate,
    user: {
      login: raw.user.login,
      name: raw.user.name,
      avatarUrl: raw.user.avatarUrl,
      url: raw.user.url,
      createdAt: raw.user.createdAt,
      isNewAccount,
    },
    totals,
    calendar: { start: `${year}-01-01`, end: dateAt(year, endIdx), counts, levels },
    streaks: { longest, current },
    rhythm: {
      months,
      weekdays,
      hours,
      hourSamples: hourList.length,
      busiestMonth: peak(months, (i) => MONTHS[i]),
      busiestWeekday: peak(weekdays, (i) => WEEKDAYS[i]),
      busiestHour: hours ? peak(hours, formatHour) : null,
      busiestDay: { date: maxDayIdx >= 0 ? dateAt(year, maxDayIdx) : null, count: signals.maxDay },
      activeDays,
      weekendShare: signals.weekendShare,
      nightShare,
      earlyShare,
    },
    languages: { byBytes: langs.byBytes, byCommits: langs.byCommits },
    topRepos,
    impact: {
      starsEarned: raw.impact.starsEarned,
      starsEarnedCapped: raw.impact.starsEarnedCapped,
      forksEarned: raw.impact.forksEarned,
      totalStars: raw.impact.totalStars,
      followers: raw.user.followers,
      newFollowers,
      externalPrsMerged: raw.search.externalPrsMerged,
      firstExternalMerge: firstExternalMergeThisYear ? raw.search.firstExternalMerge : null,
    },
    percentile: estimatePercentile(contributions),
    personality: assignPersonality(signals),
    badges: evaluateBadges(signals),
  };
}
