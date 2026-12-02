import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { authEnabled, getViewer } from "@/lib/auth";
import { cardPath, wrappedPath } from "@/lib/share";
import { altText, parseSlide, shareText, type SlideId } from "@/lib/slides";
import { parseTheme } from "@/lib/themes";
import { isValidUsername, parseYear } from "@/lib/year";
import { describeError, getPublicStatsCached, getWrappedForViewerCached } from "@/lib/wrapped";
import type { WrappedStats } from "@/lib/types";
import { StoryPlayer } from "@/components/story/StoryPlayer";
import { ErrorState } from "@/components/ErrorState";
import { VisitorCount } from "@/components/VisitorCount";

type Props = {
  params: Promise<{ username: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { username } = await params;
  const sp = await searchParams;
  if (!isValidUsername(username)) return { title: "Not found" };
  const year = parseYear(first(sp.year));
  const slide = parseSlide(first(sp.slide));
  const theme = parseTheme(first(sp.theme));

  // Owners get their private view on the page; metadata only matters for crawlers (public view).
  const viewer = await getViewer();
  const isOwner = viewer?.login.toLowerCase() === username.toLowerCase();
  let stats: WrappedStats | null = null;
  if (!isOwner) {
    try {
      stats = await getPublicStatsCached(username, year);
    } catch {
      stats = null;
    }
  }

  const who = stats ? (stats.user.name ?? `@${stats.user.login}`) : `@${username}`;
  const title = `${who}'s GitHub Wrapped ${year}`;
  const description = stats ? shareText(slide, stats) : `A story of ${who}'s ${year} on GitHub.`;
  const image = cardPath(username, { year, slide, format: "og", theme, v: stats?.generatedAt.slice(0, 13) });
  const alt = stats ? altText(slide, stats) : title;

  return {
    title,
    description,
    alternates: { canonical: wrappedPath(username, year) },
    openGraph: {
      title,
      description,
      type: "profile",
      url: wrappedPath(username, year, slide, theme),
      images: [{ url: image, width: 1200, height: 630, alt }],
    },
    twitter: { card: "summary_large_image", title, description, images: [{ url: image, alt }] },
  };
}

export default async function WrappedPage({ params, searchParams }: Props) {
  const { username } = await params;
  const sp = await searchParams;
  const year = parseYear(first(sp.year));
  const viewer = await getViewer();

  if (username === "me") {
    if (viewer) redirect(wrappedPath(viewer.login, year));
    redirect(authEnabled ? `/api/auth/signin?callbackUrl=${encodeURIComponent("/wrapped/me")}` : "/");
  }
  if (!isValidUsername(username)) notFound();

  let result: Awaited<ReturnType<typeof getWrappedForViewerCached>> | null = null;
  let error: ReturnType<typeof describeError> | null = null;
  try {
    result = await getWrappedForViewerCached(username, year, viewer);
  } catch (err) {
    error = describeError(err);
  }
  if (error?.code === "NOT_FOUND") notFound();
  if (!result) {
    return <ErrorState code={error!.code} message={error!.message} resetAt={error!.resetAt} canSignIn={authEnabled && !viewer} />;
  }

  const slideParam = first(sp.slide);
  const initialSlide: SlideId = slideParam ? parseSlide(slideParam) : "intro";

  return (
    <>
      {/* counts visitors who land straight on a shared link */}
      <VisitorCount display={false} />
      <StoryPlayer
        stats={result.stats}
        isOwner={result.isOwner}
        initialSlide={initialSlide}
        initialTheme={parseTheme(first(sp.theme))}
        canSignIn={authEnabled && !viewer}
      />
    </>
  );
}
