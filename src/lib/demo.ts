import type { RawGitHubData, RawRepo } from "./types";
import { yearRange } from "./year";
import { daysInYear, dateAt, weekdayAt } from "./stats/calendar";

export const DEMO_LOGIN = "demo";

/** Small deterministic PRNG so demo data is stable between renders. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function repo(name: string, lang: [string, string, number][], stars: number, extra: Partial<RawRepo> = {}): RawRepo {
  return {
    nameWithOwner: `octodemo/${name}`,
    name,
    owner: "octodemo",
    url: `https://github.com/octodemo/${name}`,
    isPrivate: false,
    isFork: false,
    stargazerCount: stars,
    forkCount: Math.round(stars / 9),
    createdAt: "2021-04-01T00:00:00Z",
    primaryLanguage: { name: lang[0][0], color: lang[0][1] },
    languages: lang.map(([n, c, size]) => ({ name: n, color: c, size })),
    ...extra,
  };
}

/** Fixture used for username "demo" so the app works without any GitHub token. */
export function demoRawData(year: number, now = new Date()): RawGitHubData {
  const rand = mulberry32(year * 7919);
  const { from, to } = yearRange(year, now);
  const last = to.slice(0, 10);
  const days: { date: string; count: number }[] = [];
  const n = daysInYear(year);
  for (let i = 0; i < n; i++) {
    const date = dateAt(year, i);
    if (date > last) break;
    const wd = weekdayAt(year, i);
    const seasonal = 1 + 0.6 * Math.sin((i / n) * Math.PI * 2 - 1);
    const base = wd === 0 || wd === 6 ? 2.5 : 6;
    // a long summer streak, a quiet December week
    const inStreak = i >= 120 && i < 248;
    const quiet = i > 350 && i < 358;
    const roll = rand();
    let count = quiet ? 0 : roll < (inStreak ? 0 : 0.18) ? 0 : Math.round(base * seasonal * (0.3 + rand() * 1.6));
    if (inStreak) count = Math.max(1, count);
    if (i === 200) count = 63;
    days.push({ date, count });
  }
  const total = days.reduce((s, d) => s + d.count, 0);

  const ts = "#3178c6";
  const rs = "#dea584";
  const py = "#3572A5";
  const go = "#00ADD8";
  const css = "#663399";
  const sh = "#89e051";
  const repos = [
    repo("starship-ui", [["TypeScript", ts, 820_000], ["CSS", css, 120_000], ["Shell", sh, 8_000]], 1840),
    repo("ferris-db", [["Rust", rs, 1_200_000], ["Python", py, 40_000]], 420),
    repo("dotfiles", [["Shell", sh, 60_000], ["Lua", "#000080", 30_000]], 96),
    repo("ml-notebooks", [["Python", py, 510_000], ["Jupyter Notebook", "#DA5B0B", 900_000]], 210),
    repo("edge-proxy", [["Go", go, 380_000], ["Dockerfile", "#384d54", 4_000]], 155),
    repo("secret-startup", [["TypeScript", ts, 600_000]], 0, { isPrivate: true }),
  ];
  const commitShares = [0.34, 0.2, 0.08, 0.1, 0.12, 0.16];
  const commits = Math.round(total * 0.68);

  const timestamps: string[] = [];
  for (let i = 0; i < 260; i++) {
    const night = rand() < 0.42;
    const hour = night ? [22, 23, 0, 1, 2][Math.floor(rand() * 5)] : 9 + Math.floor(rand() * 10);
    const d = days[Math.floor(rand() * days.length)]?.date ?? `${year}-01-01`;
    timestamps.push(`${d}T${String(hour).padStart(2, "0")}:${String(Math.floor(rand() * 60)).padStart(2, "0")}:00-05:00`);
  }

  return {
    year,
    from,
    to,
    includesPrivate: false,
    user: {
      id: "DEMO",
      login: DEMO_LOGIN,
      name: "Demo Developer",
      avatarUrl: "https://avatars.githubusercontent.com/u/583231?v=4",
      url: "https://github.com/octocat",
      createdAt: "2014-02-11T00:00:00Z",
      followers: 1287,
    },
    collection: {
      totalCommitContributions: commits,
      totalIssueContributions: Math.round(total * 0.06),
      totalPullRequestContributions: Math.round(total * 0.14),
      totalPullRequestReviewContributions: Math.round(total * 0.11),
      totalRepositoryContributions: 7,
      restrictedContributionsCount: 0,
      calendar: { totalContributions: total, days },
      commitRepos: repos.map((r, i) => ({ repo: r, commits: Math.round(commits * commitShares[i]) })),
    },
    ownedRepos: repos.filter((r) => !r.isPrivate),
    search: {
      prsMerged: Math.round(total * 0.12),
      externalPrsMerged: 23,
      bugIssues: 11,
      firstExternalMerge: {
        mergedAt: `${year}-03-14T12:00:00Z`,
        repo: "vercel/next.js",
        title: "docs: fix typo in caching guide",
        url: "https://github.com/vercel/next.js",
      },
    },
    impact: { starsEarned: 612, starsEarnedCapped: false, forksEarned: 71, totalStars: 2721 },
    commitTimestamps: timestamps,
    followersAtYearStart: 1094,
  };
}
