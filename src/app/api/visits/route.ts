import { NextResponse, type NextRequest } from "next/server";
import { cache } from "@/lib/cache";
import { clientIp, rateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";

const KEY = "visitors:v1:unique";
const COOKIE = "gw_visitor";
const BOT_RE = /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|whatsapp|discord|telegram|headless|lighthouse/i;

/** GET → current unique-visitor count. */
export async function GET() {
  return NextResponse.json({ count: await cache.count(KEY) }, { headers: { "Cache-Control": "no-store" } });
}

/**
 * POST → counts this browser once (first-party cookie, no personal data),
 * then returns the total. Bots and repeat visits don't increment.
 */
export async function POST(req: NextRequest) {
  const seen = req.cookies.has(COOKIE);
  const isBot = BOT_RE.test(req.headers.get("user-agent") ?? "");
  const limited = !rateLimit(`visits:${clientIp(req.headers)}`, 20).ok;

  const count = seen || isBot || limited ? await cache.count(KEY) : await cache.incr(KEY);
  const res = NextResponse.json({ count }, { headers: { "Cache-Control": "no-store" } });
  if (!seen && !isBot) {
    res.cookies.set(COOKIE, "1", {
      maxAge: 60 * 60 * 24 * 365,
      path: "/",
      sameSite: "lax",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
    });
  }
  return res;
}
