import { NextResponse, type NextRequest } from "next/server";
import { getViewer } from "@/lib/auth";
import { describeError, publishSnapshot } from "@/lib/wrapped";
import { parseYear } from "@/lib/year";

export const runtime = "nodejs";

/**
 * POST /api/publish { year } — the signed-in owner opts in to showing their
 * private-inclusive totals on public share cards and their /wrapped page.
 * Private repository names are always redacted.
 */
export async function POST(req: NextRequest) {
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in first." } }, { status: 401 });

  const body = (await req.json().catch(() => ({}))) as { year?: unknown };
  const year = parseYear(typeof body.year === "number" ? String(body.year) : body.year);
  try {
    await publishSnapshot(viewer, year);
    return NextResponse.json({ ok: true, login: viewer.login, year });
  } catch (err) {
    const e = describeError(err);
    return NextResponse.json({ error: { code: e.code, message: e.message } }, { status: e.status });
  }
}
