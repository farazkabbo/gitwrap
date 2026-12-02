const REPO_FIELDS = /* GraphQL */ `
  nameWithOwner
  name
  owner { login }
  url
  isPrivate
  isFork
  stargazerCount
  forkCount
  createdAt
  primaryLanguage { name color }
  languages(first: 8, orderBy: { field: SIZE, direction: DESC }) {
    edges { size node { name color } }
  }
`;

export const MAIN_QUERY = /* GraphQL */ `
  query Wrapped($login: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $login) {
      id
      login
      name
      avatarUrl
      url
      createdAt
      followers { totalCount }
      contributionsCollection(from: $from, to: $to) {
        totalCommitContributions
        totalIssueContributions
        totalPullRequestContributions
        totalPullRequestReviewContributions
        totalRepositoryContributions
        restrictedContributionsCount
        contributionCalendar {
          totalContributions
          weeks { contributionDays { date contributionCount } }
        }
        commitContributionsByRepository(maxRepositories: 100) {
          contributions { totalCount }
          repository { ${REPO_FIELDS} }
        }
      }
      repositories(
        first: 100
        ownerAffiliations: OWNER
        isFork: false
        orderBy: { field: STARGAZERS, direction: DESC }
      ) {
        nodes { ${REPO_FIELDS} }
      }
    }
  }
`;

export const SEARCH_QUERY = /* GraphQL */ `
  query WrappedSearch($merged: String!, $external: String!, $firstExternal: String!, $bugs: String!) {
    merged: search(type: ISSUE, query: $merged, first: 1) { issueCount }
    external: search(type: ISSUE, query: $external, first: 1) { issueCount }
    bugs: search(type: ISSUE, query: $bugs, first: 1) { issueCount }
    firstExternal: search(type: ISSUE, query: $firstExternal, first: 1) {
      nodes {
        ... on PullRequest { mergedAt title url repository { nameWithOwner isPrivate } }
      }
    }
  }
`;

/** Recent stargazers / forks of the user's most-starred repos, to count those earned this year. */
export const IMPACT_QUERY = /* GraphQL */ `
  query WrappedImpact($login: String!) {
    user(login: $login) {
      repositories(
        first: 12
        ownerAffiliations: OWNER
        isFork: false
        orderBy: { field: STARGAZERS, direction: DESC }
      ) {
        nodes {
          stargazerCount
          forkCount
          stargazers(first: 100, orderBy: { field: STARRED_AT, direction: DESC }) {
            edges { starredAt }
          }
          forks(first: 100, orderBy: { field: CREATED_AT, direction: DESC }) {
            nodes { createdAt }
          }
        }
      }
    }
  }
`;

/** Builds an aliased query sampling the user's commit timestamps in a few repos. */
export function historyQuery(count: number): string {
  const vars = Array.from({ length: count }, (_, i) => `$o${i}: String!, $n${i}: String!`).join(", ");
  const blocks = Array.from(
    { length: count },
    (_, i) => /* GraphQL */ `
    r${i}: repository(owner: $o${i}, name: $n${i}) {
      defaultBranchRef {
        target {
          ... on Commit {
            history(first: 100, author: { id: $author }, since: $since, until: $until) {
              nodes { oid authoredDate }
            }
          }
        }
      }
    }`,
  ).join("\n");
  return `query WrappedHistory($author: ID!, $since: GitTimestamp!, $until: GitTimestamp!, ${vars}) {${blocks}\n}`;
}
