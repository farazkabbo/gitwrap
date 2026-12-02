"use client";

import { motion } from "framer-motion";
import { CountUp } from "@/components/charts/CountUp";
import { RowBars } from "@/components/charts/Bars";
import { Heatmap } from "@/components/charts/Heatmap";
import { Icon } from "@/components/Icon";
import { useConfetti } from "@/components/fx/confetti";
import { daysElapsed, firstName, initials } from "@/cards/shared";
import { COLORS } from "@/lib/slides";
import { formatNumber, formatShortDate, formatTopPercent, plural } from "@/lib/format";
import { Kicker, Pop, Rise, SlideShell, fitWide, useSlideMeta, type SlideProps } from "./shared";

export function IntroSlide({ stats }: SlideProps) {
  const meta = useSlideMeta();
  const name = firstName(stats);
  const c = stats.totals.contributions;
  const line =
    c >= 500
      ? "You pushed a lot of code this year."
      : c >= 50
        ? "You shipped some solid work this year."
        : stats.user.isNewAccount
          ? "Your very first year on GitHub."
          : "A quiet year, but every commit counts.";

  return (
    <SlideShell footer={[`@${stats.user.login}`, `${stats.year} edition`]} align="start">
      <Pop delay={0.1} rotate={-7} className="w-max">
        <div
          className="font-wide flex h-36 w-36 items-center justify-center rounded-[26px] bg-[#0d0d0d] text-6xl shadow-[10px_10px_0_#ffffff]"
          style={{ color: meta.bg }}
          aria-hidden
        >
          {initials(stats)}
        </div>
      </Pop>
      <Rise delay={0.35} className="mt-8">
        <h2 className="font-wide leading-[0.9]" style={fitWide(`${name}.`, 17)}>
          Hey,
          <br />
          {name}.
        </h2>
      </Rise>
      <Rise delay={0.6}>
        <p className="max-w-[20ch] text-2xl leading-tight font-bold">
          {line} Let&apos;s rewind it.
        </p>
      </Rise>
    </SlideShell>
  );
}

/** Hollow "git commit" words drifting behind the number. */
function CommitBackdrop() {
  const row = "git commit git commit git commit ";
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-20 -rotate-[8deg] overflow-hidden opacity-35 select-none">
      {[0, 1, 2].map((i) => (
        <div key={i} className={`marquee font-wide text-outline text-[16cqw] leading-[1.05] whitespace-nowrap ${i % 2 ? "-ml-[30cqw]" : ""}`} style={{ animationDelay: `${-i * 4}s` }}>
          {row + row}
        </div>
      ))}
    </div>
  );
}

export function TotalSlide({ stats }: SlideProps) {
  const total = stats.totals.contributions;
  useConfetti(total >= 1000, total >= 5000 ? "fireworks" : "burst", 1700);
  const perDay = total / daysElapsed(stats);
  const text = formatNumber(total);

  return (
    <>
      <CommitBackdrop />
      <SlideShell footer={[`That's top ${formatTopPercent(stats.percentile.top)}`, "of developers"]} >
        <div className="h-[22cqw]" aria-hidden />
        <Kicker>Total contributions</Kicker>
        <Rise delay={0.2}>
          <CountUp value={total} duration={1800} delay={200} className="font-wide block leading-[0.9]" style={fitWide(text, 30)} />
        </Rise>
        <Rise delay={0.4}>
          <p className="max-w-[22ch] text-2xl leading-tight font-bold">
            {total > 0
              ? `Typing, clicking, shipping. That's ${perDay.toFixed(1)} contributions a day.`
              : "A quiet year. Every great streak starts with a single commit."}
          </p>
        </Rise>
      </SlideShell>
    </>
  );
}

export function BreakdownSlide({ stats }: SlideProps) {
  const t = stats.totals;
  return (
    <SlideShell footer={[plural(t.reposCreated, "new repo"), "created this year"]}>
      <Kicker>The breakdown</Kicker>
      <Rise delay={0.2}>
        <h2 className="font-wide text-[10.5cqw] leading-[0.95]">How the work got done.</h2>
      </Rise>
      <RowBars
        delay={0.5}
        rows={[
          { label: "Commits", value: t.commits, color: COLORS.blue },
          { label: "PRs opened", value: t.prsOpened, color: COLORS.pink },
          { label: "PRs merged", value: t.prsMerged, color: COLORS.orange },
          { label: "Issues", value: t.issues, color: COLORS.green },
          { label: "Code reviews", value: t.reviews, color: COLORS.lilac },
        ]}
      />
    </SlideShell>
  );
}

export function HeatmapSlide({ stats }: SlideProps) {
  const d = stats.rhythm.busiestDay;
  return (
    <SlideShell footer={d.date && d.count > 0 ? [`Biggest day ${formatShortDate(d.date)}`, plural(d.count, "contribution")] : ["The grid is waiting", undefined]}>
      <Kicker>Every single day</Kicker>
      <Rise delay={0.2}>
        <CountUp value={stats.rhythm.activeDays} delay={200} className="font-wide block text-[30cqw] leading-[0.85] text-[var(--accent)]" />
        <p className="font-wide mt-1 text-[9cqw] leading-none">days you showed up.</p>
      </Rise>
      <Rise delay={0.5}>
        <Heatmap stats={stats} />
      </Rise>
    </SlideShell>
  );
}

export function StreaksSlide({ stats }: SlideProps) {
  const { longest, current } = stats.streaks;
  useConfetti(longest.length >= 30, longest.length >= 100 ? "fireworks" : "burst", 1500);
  const blocks = Math.min(16, Math.max(longest.length, 0));
  const n = String(longest.length);

  return (
    <SlideShell
      footer={
        longest.length
          ? [`${formatShortDate(longest.start)} → ${formatShortDate(longest.end)}`, `Your best run of ${stats.year}`]
          : [`Current streak ${current.length} days`, undefined]
      }
    >
      <Kicker>Longest streak</Kicker>
      <Rise delay={0.15}>
        <p className="font-wide text-[7.4cqw] leading-[1.05]">
          {longest.length ? "Consistency is key. You didn't miss a day for" : "No streak yet. Day one starts tomorrow."}
        </p>
      </Rise>
      {longest.length > 0 && (
        <>
          <Rise delay={0.3}>
            <CountUp value={longest.length} delay={300} className="font-wide block leading-[0.85] text-[var(--accent)]" style={fitWide(n, 52)} />
          </Rise>
          <Rise delay={0.5}>
            <p className="font-wide text-[11cqw] leading-none">{longest.length === 1 ? "day straight." : "days straight."}</p>
          </Rise>
        </>
      )}
      <div className="-mx-6 mt-4 flex gap-2 overflow-hidden px-6" aria-hidden>
        {Array.from({ length: Math.max(blocks, 10) }, (_, i) => (
          <motion.span
            key={i}
            className="h-9 w-9 shrink-0 rounded-[7px]"
            style={{ background: i < blocks ? "var(--accent)" : "color-mix(in srgb, currentColor 18%, transparent)" }}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.8 + i * 0.05, type: "spring", stiffness: 300, damping: 18 }}
          />
        ))}
      </div>
      {longest.length >= 100 && (
        <Pop delay={1.6} className="w-max">
          <span className="flex items-center gap-2 rounded-full bg-[var(--accent)] px-4 py-2 font-mono text-xs font-bold tracking-wider text-[#0d0d0d] uppercase">
            <Icon name="trophy" size={16} strokeWidth={2.5} /> Centurion unlocked
          </span>
        </Pop>
      )}
    </SlideShell>
  );
}
