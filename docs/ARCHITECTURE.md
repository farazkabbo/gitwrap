# GitHub Wrapped — Architecture

## File structure

```
src/
  app/
    layout.tsx                      Root layout, fonts, metadataBase, SessionProvider
    page.tsx                        Landing: username + year form, "Sign in with GitHub"
    globals.css                     Tailwind v4 + keyframes (heatmap, foil, etc.)
    wrapped/[username]/
      page.tsx                      Server: resolves viewer, loads stats, renders <StoryPlayer>
      loading.tsx                   Full-screen loading story
      not-found.tsx
    api/
      auth/[...nextauth]/route.ts   NextAuth (GitHub OAuth)
      wrapped/[username]/route.ts   GET JSON WrappedStats (cached, rate limited)
      card/[username]/route.tsx     GET PNG share card via next/og (Satori)
      publish/route.ts              POST: owner opts in to sharing private-inclusive snapshot
  components/
    landing/                        UsernameForm, AuthButton
    story/
      StoryPlayer.tsx               Gestures, keyboard, timer, transitions, chrome
      ProgressBars.tsx
      slides/*.tsx                  One component per slide (12)
    charts/                         CountUp, Heatmap, MonthBars, WeekdayBars, HourClock, LanguageBars
    share/
      ShareSheet.tsx                Format + theme picker, preview, Share / Download / Post to X
      VideoExport.ts                Canvas + MediaRecorder → MP4/WebM
    audio/synth.ts                  Procedural WebAudio background music (no assets)
    fx/confetti.ts                  canvas-confetti wrapper honouring reduced motion
  cards/
    CardTemplate.tsx                Satori JSX for every slide × format × theme
    BentoCard.tsx                   The summary card; same component in the app and in Satori
    shared.ts                       Client-safe helpers (font names, rarity colours, initials)
    fonts.ts                        Google Fonts TTF loader for Satori
  lib/
    types.ts                        Data model (below)
    github/client.ts                fetch wrapper: auth, retries, rate-limit → typed errors
    github/queries.ts               GraphQL documents
    github/fetch.ts                 Orchestrates queries → RawGitHubData
    stats/compute.ts                Pure: RawGitHubData → WrappedStats
    stats/{streaks,languages,percentile,personality,badges}.ts
    wrapped.ts                      getWrapped(login, year, viewer): cache + publish logic
    cache.ts                        Memory LRU | Upstash REST, in-flight dedupe
    ratelimit.ts                    Per-IP sliding window for API routes
    auth.ts                         NextAuth options + server-only access-token reader
    themes.ts                       neon / terminal / pastel / minimal
    slides.ts                       Slide registry: id, gradient, share text, alt text
    share.ts                        URLs, X intent, Web Share helpers
    demo.ts                         Fixture data for username "demo"
tests/
  stats.test.ts
```

## Data model

```ts
// Raw (only what we need from GitHub; produced by lib/github/fetch.ts)
interface RawGitHubData {
  year: number; from: string; to: string; includesPrivate: boolean;
  user: { id; login; name; avatarUrl; url; createdAt; followers: number };
  collection: {
    totalCommitContributions; totalIssueContributions; totalPullRequestContributions;
    totalPullRequestReviewContributions; totalRepositoryContributions; restrictedContributionsCount;
    calendar: { totalContributions; days: { date: string; count: number }[] };
    commitRepos: { repo: RawRepo; commits: number }[];   // commitContributionsByRepository
  };
  ownedRepos: RawRepo[];                                   // top 100 by stars, non-fork
  search: { prsMerged; externalPrsMerged; bugIssues; firstExternalMerge: { mergedAt; repo; title; url } | null };
  impact: { starsEarned; starsEarnedCapped: boolean; forksEarned; totalStars };
  commitTimestamps: string[];                              // ISO w/ original offset (local hour)
  followersAtYearStart: number | null;                     // from our own snapshots
}

// Computed (lib/types.ts → WrappedStats), the single object every surface renders
interface WrappedStats {
  version: 1; generatedAt; year; isCurrentYear; includesPrivate;
  user: { login; name; avatarUrl; url; createdAt; isNewAccount };
  totals: { contributions; commits; prsOpened; prsMerged; issues; reviews; reposCreated; privateContributions };
  calendar: { start: 'YYYY-01-01'; end: last day with data; counts: number[]; levels: (0-4)[] };
  streaks: { longest: Streak; current: Streak };          // Streak = { length; start; end }
  rhythm: { months: number[12]; weekdays: number[7]; hours: number[24] | null; hourSamples;
            busiestMonth; busiestWeekday; busiestHour | null; busiestDay; weekendShare; nightShare; earlyShare; activeDays };
  languages: { byBytes: LangStat[]; byCommits: LangStat[] };  // top 5, LangStat = { name; color; value; share }
  topRepos: { name; owner; isPrivate; commits; stars; language; color; url | null }[];
  impact: { starsEarned; starsEarnedCapped; forksEarned; totalStars; followers; newFollowers | null; externalPrsMerged; firstExternalMerge };
  percentile: { top: number; label: string };
  personality: { id; title; icon: IconName; tagline; description; traits: string[] };
  badges: { id; name; description; icon; rarity: 'common'|'rare'|'epic'|'legendary'; unlocked; progress: 0..1 }[];
}
```

## Cache keys

| Key | Value | TTL |
| --- | --- | --- |
| `wrapped:v1:{login}:{year}:public` | WrappedStats (server token) | 6 h current year, 7 d past |
| `wrapped:v1:{login}:{year}:private` | WrappedStats (owner's OAuth token, private repo names redacted) | same, 30 d once published |
| `published:{login}:{year}` | `true` once the owner opens Share | 30 d |
| `followers:{login}` | `{ date, count }[]` snapshots | 400 d |

Public surfaces (`/wrapped/[username]`, `/api/card`, OG images) use the private snapshot only when the owner published it.
