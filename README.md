# GitHub Wrapped

A yearly recap of your GitHub activity, told as a full-screen, Instagram-Stories-style slideshow and built to be shared on X/Twitter and Instagram.

- **12 animated slides** in a bold, flat style: each has its own solid colour, a wide heavy headline face (Archivo Expanded), mono labels and tilted squares with hard shadows. The slides are: intro (with your monogram), total contributions plus percentile, breakdown, full-year heatmap, streaks, coding rhythm (month, weekday and hour of day), languages (by commits and by bytes), top repos, impact (stars, forks, followers), developer personality, badges, and a summary **bento card**.
- **Bento card:** one card with your contributions (plus a monthly mini chart), longest streak, best month, best day, stars, language mix, personality, power level and a mini heatmap. It appears in the app and as the shareable image.
- **No emojis:** every icon is a hand-drawn line SVG (`src/lib/icons.ts`) that renders the same in the browser and in the share images.
- **Story controls:** tap the left or right side, swipe, hold to pause, use ←/→, Space and Home/End on desktop. Progress bars sit at the top, and optional background music (generated with Web Audio, no audio files) has a mute toggle (`M`).
- **Motion:** numbers count up, charts draw in, badges flip over to reveal themselves, and confetti fires on big milestones. All of it respects `prefers-reduced-motion`.
- **Sharing:**
  - Every slide renders a pixel-perfect PNG at **1080×1920** (Instagram Story) or **1600×900** (X), with your avatar, username and a watermark URL. Images are rendered server-side with Satori (`next/og`).
  - Five card colourways: **Electric** (blue, the default), **Neon Pink**, **Retro Terminal**, **Pastel** and **Dark Minimal**. You can switch them on the summary slide or in the share sheet.
  - **Web Share API** with files on mobile, **one-click PNG download**, **Post to X** (intent with prefilled text, hashtags and link) and **Copy link**.
  - **Video export:** records the whole story as **MP4/WebM** in the browser with MediaRecorder, including the music if it's on.
  - Public page at **`/wrapped/[username]`** with dynamic **Open Graph and Twitter Card** images per slide and theme, so links unfurl well.
- **Developer personality:** Night Owl, Early Bird, Weekend Warrior, PR Machine, Code Critic, Polyglot, Streak Lord, Bug Hunter, Commit Cannon, Steady Shipper, Fresh Start or The Hibernator.
- **19 badges** in common, rare, epic and legendary tiers. Locked badges show your progress toward them.
- Works with a **public username** (no sign-in) or **Sign in with GitHub** to include private contributions.
- Username `demo` uses built-in sample data, so you can try the app without any tokens.

Stack: Next.js 16 (App Router), TypeScript, Tailwind CSS v4, Framer Motion, NextAuth (GitHub OAuth), GitHub GraphQL plus REST, `next/og` (Satori) and canvas-confetti. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the file structure and data model.

---

## Quick start

```bash
npm install
cp .env.example .env.local   # then fill it in (see below)
npm run dev
```

Open http://localhost:3000 and enter a username, or go to http://localhost:3000/wrapped/demo to try it without any setup.

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production build / server |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest unit tests for the stats engine |

> **Windows note:** run `npm test` from a path with an upper-case drive letter (`C:\…`, as PowerShell or cmd give you). Some shells, such as Git Bash or the VS Code terminal, can report `c:\…`, and Vitest then fails with `Cannot read properties of undefined (reading 'config')`.

---

## Setup

### 1. Personal access token (public lookups)

Typing in any username uses a server-side token. GitHub's GraphQL API requires authentication even for public data.

1. Go to **GitHub → Settings → Developer settings → Personal access tokens**.
2. Create either:
   - a **fine-grained token** with *Public repositories (read-only)* access and no extra permissions, or
   - a **classic token** with only the `read:user` scope.
3. Set it as `GITHUB_TOKEN`.

The token is only ever used on the server. If it's missing, signed-in users can still view their own Wrapped, and lookups of other users fall back to the viewer's own token.

### 2. GitHub OAuth app (Sign in with GitHub)

1. Go to **GitHub → Settings → Developer settings → OAuth Apps → New OAuth App**.
2. Fill in:
   - **Application name:** GitHub Wrapped (or anything you like)
   - **Homepage URL:** `http://localhost:3000`
   - **Authorization callback URL:** `http://localhost:3000/api/auth/callback/github`
3. Click **Register application**, then **Generate a new client secret**.
4. Copy the **Client ID** into `GITHUB_ID` and the **secret** into `GITHUB_SECRET`.

Create a **second OAuth app for production**, with homepage `https://your-domain` and callback `https://your-domain/api/auth/callback/github`. GitHub OAuth apps allow only one callback URL each.

**Scopes:** the default is `read:user`. That includes private contribution *counts* in the calendar, but only if the user has enabled *"Include private contributions on my profile"* in their GitHub settings. To also see private repos' languages and top-repo entries, set `GITHUB_OAUTH_SCOPES="read:user repo"`. Be aware that `repo` is a broad scope and users will see it on the consent screen.

### 3. Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `GITHUB_TOKEN` | Yes, for public lookups | Server-side PAT (see step 1). |
| `GITHUB_ID` / `GITHUB_SECRET` | For sign-in | OAuth app credentials. Sign-in is hidden when these are unset. |
| `GITHUB_OAUTH_SCOPES` | No | Default `read:user`. Add `repo` for private repo details. |
| `NEXTAUTH_SECRET` | For sign-in | Random string: `openssl rand -base64 32`. |
| `NEXTAUTH_URL` | Local only | `http://localhost:3000`. Vercel sets this automatically. |
| `NEXT_PUBLIC_SITE_URL` | Recommended | Public origin used in share links, watermarks and OG images, e.g. `https://wrapped.example.com`. Falls back to the Vercel URL. |
| `KV_REST_API_URL` / `KV_REST_API_TOKEN` | Recommended in production | Upstash Redis / Vercel KV REST credentials for a shared cache. `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` also work. Without them, each server instance keeps its own in-memory cache. |

---

## Deploying to Vercel

1. Push the repo and click **Import Project** on Vercel. The defaults are fine; Vercel detects Next.js.
2. Add the environment variables above under **Project → Settings → Environment Variables**. Use your **production** OAuth app's ID and secret.
3. Optional but recommended: add **Upstash Redis** from the Vercel Marketplace. It injects the `KV_REST_API_*` variables, which gives every function instance the same cache. That shared cache is also what makes published private stats and follower snapshots work across instances.
4. Deploy, then make sure the OAuth app's callback URL matches `https://<your-domain>/api/auth/callback/github`.

---

## How it works

```
GitHub GraphQL + REST ──► lib/github/fetch.ts ──► RawGitHubData
                                                     │  (pure)
                                       lib/stats/compute.ts
                                                     ▼
                                              WrappedStats (JSON)
              ┌───────────────┬───────────────┬──────┴────────┬───────────────────┐
        Story slides     /api/card PNG    OG / Twitter     Video export      /api/wrapped JSON
       (Framer Motion)  (Satori, themes)    images        (canvas + MediaRecorder)
```

- **One fetch, one stats object.** One main GraphQL query pulls the contribution collection, calendar, commit repos with languages, and owned repos. A second query batches search counts (merged PRs, external merged PRs, first-ever external merge, bug issues). A third fetches recent stargazers and forks to count those earned this year. Commit **timestamps** are sampled from REST commit search (both ends of the year) plus GraphQL history of your top repos. They keep the author's UTC offset, so the "peak hour" is your local time.
- **Graceful degradation.** Only the main query is required. The other steps fail soft: if search is rate limited, for example, those numbers show as 0 instead of the whole page failing. Missing users get a 404 page. Rate limits produce a friendly page with the reset time, plus a hint that signing in uses your own quota.
- **Caching.** Results are cached for 6 hours for the current year and 7 days for past years, with in-flight de-duplication so concurrent viewers share one fetch. Card images are also cached at the CDN (`s-maxage`).
- **Private data.** When you're signed in and view your own Wrapped, your OAuth token is used server-side. The token is never sent to the browser. Your public link and share cards keep showing public data until **you open Share**, which publishes your private-inclusive totals. Private repo names are always replaced with "Private repo".

### Accuracy notes

- **Percentile** is an estimate from a fixed curve of yearly contributions (see `lib/stats/percentile.ts`). It's for fun, not an official GitHub statistic.
- **Stars earned this year** counts stars dated within the year on your 12 most-starred repos. GitHub only returns the latest 100 per request, so very popular repos show `N+`. For past years where those 100 don't reach back far enough, the slide shows total stars instead.
- **New followers:** GitHub doesn't expose when someone followed you, so the app records its own follower snapshots. "New followers" appears once a snapshot exists near January 1. Until then the slide shows your total followers.
- **Peak hour** comes from a sample of up to roughly 600 commits on default branches.

---

## Accessibility

- `prefers-reduced-motion` disables transforms, count-ups and confetti, and reveals content immediately. The story timer still runs.
- Every slide is a labelled group in a carousel, and a polite live region announces each slide's content as text.
- Share images get descriptive `alt` text, which is reused in the OG metadata.
- Full keyboard support; the share dialog traps focus and closes with Escape.
- Every control is a real `<button>` or `<a>` with a label.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| ← / → | Previous / next slide |
| Space or K | Pause / resume |
| M | Toggle music |
| S | Open share sheet |
| Home / End | First / last slide |
| Esc | Close share sheet |

---

Not affiliated with or endorsed by GitHub.
