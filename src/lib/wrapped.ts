import "server-only";
import { cache as reactCache } from "react";
import { cache, cached } from "./cache";
import { GitHubError } from "./github/client";
import { fetchGitHubData } from "./github/fetch";
import { computeStats } from "./stats/compute";
import { DEMO_LOGIN, demoRawData } from "./demo";
import type { WrappedStats } from "./types";
import type { Viewer } from "./auth";

const HOUR = 3600;
const DAY = 24 * HOUR;
const PUBLISHED_TTL = 30 * DAY;

type Variant = "public" | "private";

const statsKey = (login: string, year: number, v: Variant) => `wrapped:v1:${login.toLowerCase()}:${year}:${v}`;
const publishedKey = (login: string, year: number) => `published:v1:${login.toLowerCase()}:${year}`;
const followersKey = (login: string) => `followers:v1:${login.toLowerCase()}`;

function ttlFor(year: number): number {
  return year === new Date().getUTCFullYear() ? 6 * HOUR : 7 * DAY;
}

export function isDemo(login: string): boolean {
  return login.toLowerCase() === DEMO_LOGIN;
}

interface Snapshot {
  date: string;
  count: number;
}

/**
 * GitHub doesn't expose *when* someone followed you, so we keep our own follower
 * snapshots. "New followers" is only reported when we have one near Jan 1.
 */
async function followerBaseline(login: string, year: number, current: number): Promise<number | null> {
  const key = followersKey(login);
  const snaps = (await cache.get<Snapshot[]>(key)) ?? [];
  const today = new Date().toISOString().slice(0, 10);
  if (snaps[snaps.length - 1]?.date !== today) {
    snaps.push({ date: today, count: current });
    await cache.set(key, snaps.slice(-400), 400 * DAY);
  }
  const lo = `${year - 1}-12-01`;
  const hi = `${year}-01-31`;
  const target = Date.UTC(year, 0, 1);
  const candidates = snaps.filter((s) => s.date >= lo && s.date <= hi && s.date !== today);
  if (!candidates.length) return null;
  candidates.sort((a, b) => Math.abs(Date.parse(a.date) - target) - Math.abs(Date.parse(b.date) - target));
  return candidates[0].count;
}

async function build(login: string, year: number, token: string, includesPrivate: boolean): Promise<WrappedStats> {
  const raw = await fetchGitHubData(login, year, { token, includesPrivate });
  raw.followersAtYearStart = await followerBaseline(raw.user.login, year, raw.user.followers);
  return computeStats(raw);
}

function serverToken(fallback?: string): string {
  const token = process.env.GITHUB_TOKEN || fallback;
  if (!token) {
    throw new GitHubError(
      "NO_TOKEN",
      "This deployment has no GITHUB_TOKEN configured. Sign in with GitHub, or ask the site owner to set one.",
    );
  }
  return token;
}

/** Stats anyone may see: the owner's published (private-inclusive) snapshot, else public data. */
export async function getPublicStats(login: string, year: number, fallbackToken?: string): Promise<WrappedStats> {
  if (isDemo(login)) return computeStats(demoRawData(year));
  if (await cache.get<boolean>(publishedKey(login, year))) {
    const published = await cache.get<WrappedStats>(statsKey(login, year, "private"));
    if (published) return published;
  }
  return cached(statsKey(login, year, "public"), ttlFor(year), () =>
    build(login, year, serverToken(fallbackToken), false),
  );
}

export interface WrappedResult {
  stats: WrappedStats;
  isOwner: boolean;
}

/** Stats for the person looking: their own (incl. private) when signed in as `login`. */
export async function getWrappedForViewer(login: string, year: number, viewer: Viewer | null): Promise<WrappedResult> {
  const isOwner = !!viewer && viewer.login.toLowerCase() === login.toLowerCase();
  if (isOwner && viewer) {
    try {
      const stats = await cached(statsKey(login, year, "private"), ttlFor(year), () =>
        build(login, year, viewer.accessToken, true),
      );
      return { stats, isOwner };
    } catch (err) {
      // Revoked/expired OAuth token: fall back to the public view.
      if (!(err instanceof GitHubError && err.code === "UNAUTHORIZED")) throw err;
    }
  }
  return { stats: await getPublicStats(login, year, viewer?.accessToken), isOwner };
}

/** Request-scoped de-dupe so generateMetadata and the page share one lookup. */
export const getWrappedForViewerCached = reactCache(getWrappedForViewer);
export const getPublicStatsCached = reactCache(getPublicStats);

/** Owner opts in to sharing their private-inclusive snapshot on public surfaces. */
export async function publishSnapshot(viewer: Viewer, year: number): Promise<boolean> {
  const key = statsKey(viewer.login, year, "private");
  const stats =
    (await cache.get<WrappedStats>(key)) ?? (await build(viewer.login, year, viewer.accessToken, true));
  await cache.set(key, stats, PUBLISHED_TTL);
  await cache.set(publishedKey(viewer.login, year), true, PUBLISHED_TTL);
  return true;
}

export function describeError(err: unknown): { code: string; message: string; resetAt?: number; status: number } {
  if (err instanceof GitHubError) {
    const status = { NOT_FOUND: 404, RATE_LIMITED: 429, UNAUTHORIZED: 401, NO_TOKEN: 503, UPSTREAM: 502 }[err.code];
    return { code: err.code, message: err.message, resetAt: err.resetAt, status };
  }
  console.error("[wrapped] unexpected error", err);
  return { code: "INTERNAL", message: "Something went wrong building this Wrapped.", status: 500 };
}
