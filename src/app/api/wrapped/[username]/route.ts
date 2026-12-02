import { NextResponse, type NextRequest } from "next/server";
import { getViewer } from "@/lib/auth";
import { describeError, getWrappedForViewer } from "@/lib/wrapped";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { isValidUsername, parseYear } from "@/lib/year";

export const runtime = "nodejs";

/** JSON API: GET /api/wrapped/:username?year=2026 → WrappedStats */
export async function GET(req: NextRequest, { params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  if (!isValidUsername(username)) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid GitHub username." } }, { status: 400 });
  }
  const limit = rateLimit(`api:${clientIp(req.headers)}`, 30);
  if (!limit.ok) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Slow down a little." } },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  const year = parseYear(req.nextUrl.searchParams.get("year"));
  try {
    const viewer = await getViewer();
    const { stats, isOwner } = await getWrappedForViewer(username, year, viewer);
    return NextResponse.json(stats, {
      headers: {
        // personal data must not be cached by shared caches
        "Cache-Control": isOwner ? "private, no-store" : "public, max-age=300, s-maxage=1800, stale-while-revalidate=86400",
      },
    });
  } catch (err) {
    const e = describeError(err);
    return NextResponse.json(
      { error: { code: e.code, message: e.message, resetAt: e.resetAt } },
      { status: e.status },
    );
  }
}
