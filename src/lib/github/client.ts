import "server-only";

export type GitHubErrorCode = "NOT_FOUND" | "RATE_LIMITED" | "UNAUTHORIZED" | "NO_TOKEN" | "UPSTREAM";

export class GitHubError extends Error {
  constructor(
    public code: GitHubErrorCode,
    message: string,
    /** epoch ms when the rate limit resets */
    public resetAt?: number,
  ) {
    super(message);
    this.name = "GitHubError";
  }
}

const API = "https://api.github.com";
const MAX_ATTEMPTS = 3;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function baseHeaders(token: string): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "github-wrapped-app",
  };
}

function resetFrom(res: Response): number | undefined {
  const reset = res.headers.get("x-ratelimit-reset");
  return reset ? Number(reset) * 1000 : undefined;
}

async function request(url: string, init: RequestInit, token: string): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    let res: Response;
    try {
      res = await fetch(url, {
        ...init,
        headers: { ...baseHeaders(token), ...(init.headers ?? {}) },
        cache: "no-store",
        signal: AbortSignal.timeout(20_000),
      });
    } catch (err) {
      lastError = err;
      await sleep(400 * 2 ** attempt);
      continue;
    }

    if (res.ok) return res;
    if (res.status === 401) throw new GitHubError("UNAUTHORIZED", "GitHub rejected the access token.");
    if (res.status === 404) throw new GitHubError("NOT_FOUND", "Not found on GitHub.");

    if (res.status === 403 || res.status === 429) {
      // Primary limit exhausted: don't retry, surface reset time.
      if (res.headers.get("x-ratelimit-remaining") === "0") {
        throw new GitHubError("RATE_LIMITED", "GitHub API rate limit reached.", resetFrom(res));
      }
      // Secondary limit: honour short Retry-After, otherwise give up.
      const retryAfter = Number(res.headers.get("retry-after") ?? "0");
      if (attempt < MAX_ATTEMPTS - 1 && retryAfter > 0 && retryAfter <= 5) {
        await sleep(retryAfter * 1000);
        continue;
      }
      throw new GitHubError(
        "RATE_LIMITED",
        "GitHub is throttling requests right now.",
        Date.now() + Math.max(retryAfter, 60) * 1000,
      );
    }

    if (res.status >= 500 && attempt < MAX_ATTEMPTS - 1) {
      lastError = new Error(`GitHub ${res.status}`);
      await sleep(500 * 2 ** attempt);
      continue;
    }
    throw new GitHubError("UPSTREAM", `GitHub responded with ${res.status}.`);
  }
  throw new GitHubError("UPSTREAM", `Could not reach GitHub: ${String(lastError)}`);
}

interface GraphQLErrorItem {
  type?: string;
  message: string;
  path?: (string | number)[];
}

/**
 * Runs a GraphQL query. Partial errors (e.g. one inaccessible repo) are tolerated
 * when data is present; NOT_FOUND on `user` and rate limits are surfaced.
 */
export async function graphql<T>(query: string, variables: Record<string, unknown>, token: string): Promise<T> {
  const res = await request(`${API}/graphql`, { method: "POST", body: JSON.stringify({ query, variables }) }, token);
  const json = (await res.json()) as { data?: T; errors?: GraphQLErrorItem[] };

  if (json.errors?.length) {
    const rate = json.errors.find((e) => e.type === "RATE_LIMITED");
    if (rate) throw new GitHubError("RATE_LIMITED", "GitHub GraphQL rate limit reached.", resetFrom(res));
    const notFoundUser = json.errors.find((e) => e.type === "NOT_FOUND" && e.path?.[0] === "user");
    if (notFoundUser) throw new GitHubError("NOT_FOUND", "No GitHub user with that name.");
    if (!json.data) throw new GitHubError("UPSTREAM", json.errors[0].message);
  }
  if (!json.data) throw new GitHubError("UPSTREAM", "Empty GraphQL response.");
  return json.data;
}

export async function rest<T>(path: string, token: string): Promise<T> {
  const res = await request(`${API}${path}`, { method: "GET" }, token);
  return (await res.json()) as T;
}
