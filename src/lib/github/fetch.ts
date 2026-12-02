import "server-only";
import { GitHubError, graphql, rest } from "./client";
import { historyQuery, IMPACT_QUERY, MAIN_QUERY, SEARCH_QUERY } from "./queries";
import type { RawExternalMerge, RawGitHubData, RawRepo } from "../types";
import { yearRange } from "../year";

// ---------------------------------------------------------------------------
// GraphQL response shapes (only the fields we ask for)
// ---------------------------------------------------------------------------

interface GqlRepo {
  nameWithOwner: string;
  name: string;
  owner: { login: string };
  url: string;
  isPrivate: boolean;
  isFork: boolean;
  stargazerCount: number;
  forkCount: number;
  createdAt: string;
  primaryLanguage: { name: string; color: string | null } | null;
  languages: { edges: { size: number; node: { name: string; color: string | null } }[] } | null;
}

interface MainResponse {
  user: {
    id: string;
    login: string;
    name: string | null;
    avatarUrl: string;
    url: string;
    createdAt: string;
    followers: { totalCount: number };
    contributionsCollection: {
      totalCommitContributions: number;
      totalIssueContributions: number;
      totalPullRequestContributions: number;
      totalPullRequestReviewContributions: number;
      totalRepositoryContributions: number;
      restrictedContributionsCount: number;
      contributionCalendar: {
        totalContributions: number;
        weeks: { contributionDays: { date: string; contributionCount: number }[] }[];
      };
      commitContributionsByRepository: { contributions: { totalCount: number }; repository: GqlRepo | null }[];
    };
    repositories: { nodes: (GqlRepo | null)[] };
  } | null;
}

interface SearchResponse {
  merged: { issueCount: number };
  external: { issueCount: number };
  bugs: { issueCount: number };
  firstExternal: {
    nodes: (
      | { mergedAt: string | null; title: string; url: string; repository: { nameWithOwner: string; isPrivate: boolean } }
      | Record<string, never>
    )[];
  };
}

interface ImpactResponse {
  user: {
    repositories: {
      nodes: ({
        stargazerCount: number;
        forkCount: number;
        stargazers: { edges: { starredAt: string }[] };
        forks: { nodes: { createdAt: string }[] };
      } | null)[];
    };
  } | null;
}

type HistoryResponse = Record<
  string,
  { defaultBranchRef: { target: { history?: { nodes: { oid: string; authoredDate: string }[] } } } | null } | null
>;

interface CommitSearchResponse {
  items: { sha: string; commit: { author: { date: string } | null } }[];
}

// ---------------------------------------------------------------------------

function toRawRepo(r: GqlRepo): RawRepo {
  return {
    nameWithOwner: r.nameWithOwner,
    name: r.name,
    owner: r.owner.login,
    url: r.url,
    isPrivate: r.isPrivate,
    isFork: r.isFork,
    stargazerCount: r.stargazerCount,
    forkCount: r.forkCount,
    createdAt: r.createdAt,
    primaryLanguage: r.primaryLanguage,
    languages: (r.languages?.edges ?? []).map((e) => ({ size: e.size, name: e.node.name, color: e.node.color })),
  };
}

/** Runs an optional enrichment step; failures degrade gracefully instead of failing the whole wrapped. */
async function optional<T>(label: string, fallback: T, fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof GitHubError && err.code === "UNAUTHORIZED") throw err;
    console.warn(`[wrapped] optional step "${label}" failed:`, err instanceof Error ? err.message : err);
    return fallback;
  }
}

export interface FetchOptions {
  token: string;
  includesPrivate: boolean;
  now?: Date;
}

export async function fetchGitHubData(login: string, year: number, opts: FetchOptions): Promise<RawGitHubData> {
  const { token, includesPrivate } = opts;
  const { from, to } = yearRange(year, opts.now);

  const main = await graphql<MainResponse>(MAIN_QUERY, { login, from, to }, token);
  const user = main.user;
  if (!user) throw new GitHubError("NOT_FOUND", "No GitHub user with that name.");

  const cc = user.contributionsCollection;
  const commitRepos = cc.commitContributionsByRepository
    .filter((c): c is { contributions: { totalCount: number }; repository: GqlRepo } => c.repository !== null)
    .map((c) => ({ repo: toRawRepo(c.repository), commits: c.contributions.totalCount }))
    .sort((a, b) => b.commits - a.commits);
  const ownedRepos = user.repositories.nodes.filter((r): r is GqlRepo => r !== null).map(toRawRepo);
  const realLogin = user.login;
  const dFrom = from.slice(0, 10);
  const dTo = to.slice(0, 10);

  const [search, impact, timestamps] = await Promise.all([
    optional("search", { prsMerged: 0, externalPrsMerged: 0, bugIssues: 0, firstExternalMerge: null as RawExternalMerge | null }, async () => {
      const s = await graphql<SearchResponse>(
        SEARCH_QUERY,
        {
          merged: `is:pr author:${realLogin} is:merged merged:${dFrom}..${dTo}`,
          external: `is:pr author:${realLogin} is:merged -user:${realLogin} merged:${dFrom}..${dTo}`,
          firstExternal: `is:pr author:${realLogin} is:merged -user:${realLogin} sort:created-asc`,
          bugs: `is:issue author:${realLogin} label:bug created:${dFrom}..${dTo}`,
        },
        token,
      );
      const first = s.firstExternal.nodes[0];
      const firstExternalMerge =
        first && "mergedAt" in first && first.mergedAt
          ? first.repository.isPrivate
            ? { mergedAt: first.mergedAt, title: "A private contribution", url: "", repo: "a private repo" }
            : { mergedAt: first.mergedAt, title: first.title, url: first.url, repo: first.repository.nameWithOwner }
          : null;
      return {
        prsMerged: s.merged.issueCount,
        externalPrsMerged: s.external.issueCount,
        bugIssues: s.bugs.issueCount,
        firstExternalMerge,
      };
    }),

    optional(
      "impact",
      { starsEarned: 0, starsEarnedCapped: true, forksEarned: 0 },
      async () => {
        const r = await graphql<ImpactResponse>(IMPACT_QUERY, { login: realLogin }, token);
        let starsEarned = 0;
        let forksEarned = 0;
        let capped = false;
        for (const repo of r.user?.repositories.nodes ?? []) {
          if (!repo) continue;
          const stars = repo.stargazers.edges.map((e) => e.starredAt);
          starsEarned += stars.filter((d) => d >= from && d <= to).length;
          // We only see the latest 100: if they don't reach back past Jan 1, the count is a lower bound.
          if (stars.length === 100 && stars[stars.length - 1] >= from) capped = true;
          const forks = repo.forks.nodes.map((f) => f.createdAt);
          forksEarned += forks.filter((d) => d >= from && d <= to).length;
        }
        return { starsEarned, starsEarnedCapped: capped, forksEarned };
      },
    ),

    optional("commit-times", [] as string[], () => sampleCommitTimes(realLogin, user.id, commitRepos, from, to, dFrom, dTo, token)),
  ]);

  const days = cc.contributionCalendar.weeks
    .flatMap((w) => w.contributionDays)
    .filter((d) => d.date >= dFrom && d.date <= dTo)
    .map((d) => ({ date: d.date, count: d.contributionCount }));

  return {
    year,
    from,
    to,
    includesPrivate,
    user: {
      id: user.id,
      login: realLogin,
      name: user.name,
      avatarUrl: user.avatarUrl,
      url: user.url,
      createdAt: user.createdAt,
      followers: user.followers.totalCount,
    },
    collection: {
      totalCommitContributions: cc.totalCommitContributions,
      totalIssueContributions: cc.totalIssueContributions,
      totalPullRequestContributions: cc.totalPullRequestContributions,
      totalPullRequestReviewContributions: cc.totalPullRequestReviewContributions,
      totalRepositoryContributions: cc.totalRepositoryContributions,
      restrictedContributionsCount: cc.restrictedContributionsCount,
      calendar: { totalContributions: cc.contributionCalendar.totalContributions, days },
      commitRepos,
    },
    ownedRepos,
    search,
    impact: { ...impact, totalStars: ownedRepos.reduce((s, r) => s + r.stargazerCount, 0) },
    commitTimestamps: timestamps,
    followersAtYearStart: null,
  };
}

/**
 * GraphQL contribution data has no time of day, so we sample real commit timestamps:
 * REST commit search (public repos, both ends of the year) + GraphQL history of the
 * top repos (covers private repos when the viewer's own token is used).
 * Timestamps keep the author's UTC offset, so the hour is the author's local hour.
 */
async function sampleCommitTimes(
  login: string,
  authorId: string,
  commitRepos: { repo: RawRepo; commits: number }[],
  from: string,
  to: string,
  dFrom: string,
  dTo: string,
  token: string,
): Promise<string[]> {
  const bySha = new Map<string, string>();
  const q = encodeURIComponent(`author:${login} author-date:${dFrom}..${dTo}`);

  const searches = (["desc", "asc"] as const).map((order) =>
    optional("commit-search", { items: [] } as CommitSearchResponse, () =>
      rest<CommitSearchResponse>(`/search/commits?q=${q}&sort=author-date&order=${order}&per_page=100`, token),
    ),
  );

  const top = commitRepos.slice(0, 4);
  const history = top.length
    ? optional("history", {} as HistoryResponse, () => {
        const vars: Record<string, string> = { author: authorId, since: from, until: to };
        top.forEach((c, i) => {
          vars[`o${i}`] = c.repo.owner;
          vars[`n${i}`] = c.repo.name;
        });
        return graphql<HistoryResponse>(historyQuery(top.length), vars, token);
      })
    : Promise.resolve({} as HistoryResponse);

  const [desc, asc, hist] = await Promise.all([searches[0], searches[1], history]);
  for (const res of [desc, asc]) {
    for (const item of res.items) {
      if (item.commit.author?.date) bySha.set(item.sha, item.commit.author.date);
    }
  }
  for (const repo of Object.values(hist)) {
    for (const node of repo?.defaultBranchRef?.target.history?.nodes ?? []) bySha.set(node.oid, node.authoredDate);
  }
  return [...bySha.values()];
}
