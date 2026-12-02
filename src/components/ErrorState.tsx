import Link from "next/link";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/lib/icons";

const COPY: Record<string, { icon: IconName; title: string; bg: string }> = {
  RATE_LIMITED: { icon: "clock", title: "GitHub needs a breather.", bg: "#ff6a1a" },
  NO_TOKEN: { icon: "key", title: "This site isn't connected to GitHub yet.", bg: "#d7ff3a" },
  UNAUTHORIZED: { icon: "lock", title: "GitHub didn't accept our credentials.", bg: "#ff4fb4" },
  UPSTREAM: { icon: "alert", title: "GitHub is having a moment.", bg: "#c7b8ff" },
  INTERNAL: { icon: "alert", title: "Something broke on our side.", bg: "#ff4fb4" },
};

export function ErrorState({
  code,
  message,
  resetAt,
  canSignIn,
}: {
  code: string;
  message: string;
  resetAt?: number;
  canSignIn: boolean;
}) {
  const copy = COPY[code] ?? COPY.INTERNAL;
  const minutes = resetAt ? Math.max(1, Math.ceil((resetAt - Date.now()) / 60_000)) : null;

  return (
    <main className="flex min-h-dvh items-center justify-center px-6 text-[#0d0d0d]" style={{ background: copy.bg }}>
      <div className="max-w-md" role="alert">
        <div className="flex h-20 w-20 -rotate-6 items-center justify-center rounded-2xl bg-[#0d0d0d] shadow-[6px_6px_0_#ffffff]" style={{ color: copy.bg }}>
          <Icon name={copy.icon} size={40} strokeWidth={2.2} />
        </div>
        <h1 className="font-wide mt-8 text-4xl leading-[0.95]">{copy.title}</h1>
        <p className="mt-4 text-lg font-medium">{message}</p>
        {minutes && (
          <p className="mt-2 font-mono text-sm font-bold uppercase">
            Try again in about {minutes} minute{minutes === 1 ? "" : "s"}
          </p>
        )}
        {code === "RATE_LIMITED" && canSignIn && <p className="mt-2">Signing in with GitHub uses your own API quota, which usually gets you through.</p>}
        <div className="mt-8 flex gap-3">
          <Link href="/" className="rounded-xl border-2 border-[#0d0d0d] bg-[#0d0d0d] px-5 py-3 font-mono text-sm font-bold text-white uppercase">
            Back home
          </Link>
          {canSignIn && (
            <Link href="/api/auth/signin" className="rounded-xl border-2 border-[#0d0d0d] bg-white px-5 py-3 font-mono text-sm font-bold uppercase">
              Sign in with GitHub
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}
