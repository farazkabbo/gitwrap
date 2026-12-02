import Link from "next/link";
import { getServerSession } from "next-auth";
import { authEnabled, authOptions } from "@/lib/auth";
import { availableYears, currentYear, defaultYear } from "@/lib/year";
import { UsernameForm } from "@/components/landing/UsernameForm";
import { AuthButton } from "@/components/landing/AuthButton";
import { VisitorCount } from "@/components/VisitorCount";
import { Icon } from "@/components/Icon";

// Re-render hourly so the default year rolls over without a redeploy.
export const revalidate = 3600;

export default async function Home() {
  const session = authEnabled ? await getServerSession(authOptions) : null;
  const login = session?.user?.login ?? null;
  const year = defaultYear();

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden bg-[#3333ff] text-white">
      {/* decoration squares */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="deco-float absolute -right-16 top-28 h-56 w-56 rounded-[36px] bg-[#ff4fb4] shadow-[10px_10px_0_#0d0d0d] [--deco-rot:10deg] sm:right-[8%] sm:h-72 sm:w-72" />
        <div className="deco-float absolute -bottom-12 -left-10 h-48 w-48 rounded-[32px] bg-[#ff6a1a] shadow-[10px_10px_0_#0d0d0d] [--deco-rot:-9deg] [animation-delay:-3s]" />
        <div className="deco-float absolute right-[22%] bottom-[12%] hidden h-28 w-28 rounded-[22px] bg-[#d7ff3a] shadow-[8px_8px_0_#0d0d0d] [--deco-rot:-6deg] [animation-delay:-5s] md:block" />
      </div>

      <header className="relative z-10 flex items-center justify-between px-6 py-5 sm:px-10">
        <span className="flex items-center gap-2.5 font-mono text-xs font-bold tracking-[0.16em] uppercase">
          <span aria-hidden className="h-4 w-4 rounded-[4px] bg-white" />
          GitHub Wrapped
        </span>
        {authEnabled && <AuthButton login={login} />}
      </header>

      <section className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-6 pb-16 sm:px-10">
        <p className="mb-5 font-mono text-xs font-bold tracking-[0.2em] text-[#d7ff3a] uppercase">Your {year} in code</p>
        <h1 className="font-wide text-[clamp(2.8rem,9vw,6.5rem)] leading-[0.9]">
          Your year
          <br />
          on GitHub,
          <br />
          <span className="text-[#d7ff3a]">wrapped.</span>
        </h1>
        <p className="mt-7 max-w-xl text-xl leading-snug font-bold">
          Contributions, streaks, languages, top repos and your developer personality, told as a story and boiled down to one card you can share.
        </p>

        <div className="mt-10 max-w-3xl">
          <UsernameForm years={availableYears()} defaultYear={year} />
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 font-mono text-xs font-bold tracking-wider uppercase">
          {authEnabled &&
            (login ? (
              <Link href={`/wrapped/${login}?year=${year}`} className="underline-offset-4 hover:underline">
                View your own Wrapped (incl. private) →
              </Link>
            ) : (
              <span className="opacity-80">Sign in to include private contributions</span>
            ))}
          <Link href={`/wrapped/demo?year=${year}`} className="rounded-full border-2 border-white px-4 py-2 hover:bg-white hover:text-[#3333ff]">
            Try the demo
          </Link>
        </div>
      </section>

      <footer className="relative z-10 flex flex-col gap-3 border-t-2 border-white/20 bg-[#3333ff] px-6 py-6 font-mono text-[11px] font-bold tracking-wider uppercase sm:flex-row sm:items-center sm:justify-between sm:px-10">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span>
            Made by farazkabbo · © {currentYear()}
          </span>
          <a
            href="https://www.linkedin.com/in/mohammed-faraz-kabbo/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-white px-3 py-1 hover:bg-white hover:text-[#3333ff]"
          >
            LinkedIn <Icon name="external" size={12} strokeWidth={2.6} />
          </a>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <VisitorCount className="text-[#d7ff3a]" />
          <span className="opacity-70">Not affiliated with GitHub</span>
        </div>
      </footer>
    </main>
  );
}
