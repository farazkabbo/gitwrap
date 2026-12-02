import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { CardTemplate } from "@/cards/CardTemplate";
import { getCardFonts } from "@/cards/fonts";
import { FORMATS, displayHost, parseFormat } from "@/lib/share";
import { parseSlide } from "@/lib/slides";
import { THEMES, parseTheme } from "@/lib/themes";
import { parseYear, isValidUsername } from "@/lib/year";
import { describeError, getPublicStats } from "@/lib/wrapped";
import { clientIp, rateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";

/**
 * Pixel-perfect share card (Satori). Used for downloads, Web Share files,
 * Open Graph / Twitter Card images, and the video export frames.
 *   /api/card/:username?year=2026&slide=summary&format=story|x|og&theme=neon
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const sp = req.nextUrl.searchParams;
  if (!isValidUsername(username)) return new Response("Invalid username", { status: 400 });

  const limit = rateLimit(`card:${clientIp(req.headers)}`, 120);
  if (!limit.ok) return new Response("Too many requests", { status: 429, headers: { "Retry-After": String(limit.retryAfter) } });

  const year = parseYear(sp.get("year"));
  const slide = parseSlide(sp.get("slide"));
  const format = parseFormat(sp.get("format"));
  const theme = THEMES[parseTheme(sp.get("theme"))];
  const { width, height } = FORMATS[format];

  try {
    const [stats, fonts] = await Promise.all([getPublicStats(username, year), getCardFonts()]);
    return new ImageResponse(
      <CardTemplate stats={stats} slide={slide} format={format} theme={theme} host={displayHost()} hasFonts={fonts.length > 0} />,
      {
        width,
        height,
        emoji: "twemoji",
        ...(fonts.length ? { fonts } : {}),
        headers: {
          "Cache-Control": "public, max-age=600, s-maxage=3600, stale-while-revalidate=86400",
        },
      },
    );
  } catch (err) {
    const e = describeError(err);
    return new Response(e.message, { status: e.status });
  }
}
