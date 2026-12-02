"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { ColumnBars, RowBars } from "@/components/charts/Bars";
import { CountUp } from "@/components/charts/CountUp";
import { HourClock } from "@/components/charts/HourClock";
import { Icon } from "@/components/Icon";
import { useConfetti } from "@/components/fx/confetti";
import { starsFigure } from "@/cards/BentoCard";
import { COLORS } from "@/lib/slides";
import type { IconName } from "@/lib/icons";
import { MONTHS_SHORT, WEEKDAYS_SHORT, formatCompact, formatHour, formatNumber, formatPercent } from "@/lib/format";
import { Block, Kicker, Pop, Rise, SlideShell, Tile, fitWide, useSlideMeta, type SlideProps } from "./shared";

export function RhythmSlide({ stats }: SlideProps) {
  const r = stats.rhythm;
  const hasData = r.busiestMonth.count > 0;
  const vibe: { icon: IconName; text: string } | null = !r.hours
    ? null
    : r.nightShare >= 0.25
      ? { icon: "moon", text: `${formatPercent(r.nightShare)} of your commits landed after 10 PM.` }
      : r.earlyShare >= 0.2
        ? { icon: "sunrise", text: `${formatPercent(r.earlyShare)} of your commits happened before 9 AM.` }
        : { icon: "sun", text: "Mostly a daytime coder." };

  return (
    <SlideShell footer={r.busiestHour ? [`Peak hour ${formatHour(r.busiestHour.index)}`, `${r.hourSamples} commits sampled`] : [`Best day ${r.busiestWeekday.label}`, undefined]}>
      <Kicker>Your rhythm</Kicker>
      <Rise delay={0.2}>
        <h2 className="font-wide text-[10cqw] leading-[0.95]">{hasData ? `${r.busiestMonth.label} was your month.` : "Your rhythm is still forming."}</h2>
        {hasData && <p className="mt-2 text-lg font-bold">{formatNumber(r.busiestMonth.count)} contributions in one month.</p>}
      </Rise>
      <ColumnBars
        values={r.months}
        labels={MONTHS_SHORT.map((m) => m[0])}
        highlight={r.busiestMonth.index}
        height={84}
        ariaLabel={`Contributions per month; busiest was ${r.busiestMonth.label}`}
      />
      <div className="grid grid-cols-[1fr_auto] items-center gap-4">
        <div>
          <p className="mb-2 font-mono text-[11px] font-bold tracking-wider uppercase">Best day: {r.busiestWeekday.label}</p>
          <ColumnBars
            values={r.weekdays}
            labels={WEEKDAYS_SHORT.map((d) => d[0])}
            highlight={r.busiestWeekday.index}
            height={56}
            delay={0.9}
            ariaLabel={`Contributions per weekday; busiest was ${r.busiestWeekday.label}`}
          />
        </div>
        {r.hours && r.busiestHour && (
          <Rise delay={1.1} className="flex flex-col items-center">
            <HourClock hours={r.hours} peak={r.busiestHour.index} size={124} />
          </Rise>
        )}
      </div>
      {vibe && (
        <Rise delay={1.5} className="flex items-center gap-2.5 text-lg font-bold">
          <Icon name={vibe.icon} size={22} strokeWidth={2.4} />
          {vibe.text}
        </Rise>
      )}
    </SlideShell>
  );
}

const LANG_COLORS = [COLORS.ink, COLORS.blue, COLORS.pink, COLORS.cream, COLORS.lilac];

export function LanguagesSlide({ stats }: SlideProps) {
  const [mode, setMode] = useState<"commits" | "bytes">("commits");
  const langs = mode === "commits" ? stats.languages.byCommits : stats.languages.byBytes;
  const top = stats.languages.byCommits[0];

  return (
    <SlideShell footer={top ? [`${top.name} · ${formatPercent(top.share)}`, "of your commits"] : ["No languages yet", undefined]}>
      <Kicker>Top languages</Kicker>
      <Rise delay={0.2}>
        <h2 className="font-wide text-[9cqw] leading-[0.95]">
          {langs.length >= 3 ? "Many languages. A few resonated deeply." : top ? `${top.name} was your language.` : "No languages yet."}
        </h2>
      </Rise>
      {langs.length > 0 ? (
        <>
          <div data-no-tap role="radiogroup" aria-label="Rank languages by" className="flex w-max gap-1 rounded-full border-2 border-current p-1">
            {(["commits", "bytes"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={mode === m}
                onClick={() => setMode(m)}
                className={`rounded-full px-4 py-1.5 font-mono text-xs font-bold tracking-wider uppercase transition ${mode === m ? "bg-[#0d0d0d] text-white" : ""}`}
              >
                By {m}
              </button>
            ))}
          </div>
          <RowBars
            key={mode}
            max={1}
            rows={langs.map((l, i) => ({
              label: l.name,
              value: l.share,
              color: LANG_COLORS[i],
              display: formatPercent(l.share, l.share < 0.1 ? 1 : 0),
            }))}
          />
        </>
      ) : (
        <Rise delay={0.5}>
          <p className="text-lg font-bold">Push some code to a repo and your languages will show up here.</p>
        </Rise>
      )}
    </SlideShell>
  );
}

export function ReposSlide({ stats }: SlideProps) {
  const repos = stats.topRepos;
  return (
    <SlideShell footer={repos[0] ? [`#1 ${repos[0].name}`, `${formatNumber(repos[0].commits)} commits`] : ["No repos yet", undefined]}>
      <Kicker>Where you lived</Kicker>
      <Rise delay={0.2}>
        <h2 className="font-wide text-[11cqw] leading-[0.95]">Your top repos.</h2>
      </Rise>
      {repos.length ? (
        <ol className="flex flex-col gap-2.5">
          {repos.map((r, i) => (
            <motion.li
              key={`${r.owner}/${r.name}/${i}`}
              initial={{ opacity: 0, x: 60 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 + i * 0.12, type: "spring", stiffness: 140, damping: 18 }}
              className="flex items-center gap-3 rounded-2xl border-2 border-[#0d0d0d] p-3 text-[#0d0d0d] shadow-[4px_4px_0_#0d0d0d]"
              style={{ background: i === 0 ? COLORS.pink : COLORS.cream }}
            >
              <span className="font-wide w-7 text-2xl">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 truncate text-lg font-bold">
                  {r.isPrivate && <Icon name="lock" size={15} strokeWidth={2.5} />}
                  {r.name}
                </p>
                <p className="flex items-center gap-2 truncate font-mono text-[11px] font-bold">
                  {r.language && <span>{r.language}</span>}
                  {r.stars > 0 && (
                    <span className="flex items-center gap-1">
                      <Icon name="star" size={11} /> {formatCompact(r.stars)}
                    </span>
                  )}
                  {r.owner && r.owner.toLowerCase() !== stats.user.login.toLowerCase() && <span>· {r.owner}</span>}
                </p>
              </div>
              <span className="text-right">
                <span className="font-wide block text-lg tabular-nums">{formatNumber(r.commits)}</span>
                <span className="block font-mono text-[9px] font-bold uppercase">commits</span>
              </span>
            </motion.li>
          ))}
        </ol>
      ) : (
        <Rise delay={0.4}>
          <p className="text-lg font-bold">No commits to repositories this year. PRs and reviews still count.</p>
        </Rise>
      )}
    </SlideShell>
  );
}

export function ImpactSlide({ stats }: SlideProps) {
  const i = stats.impact;
  const fig = starsFigure(stats);
  const unknownYear = fig.label !== "Stars";
  const stars = unknownYear ? i.totalStars : i.starsEarned;
  useConfetti(stars >= 100, "stars", 1500);

  return (
    <SlideShell footer={[`${formatCompact(i.followers)} followers`, i.newFollowers !== null ? `+${formatCompact(i.newFollowers)} this year` : undefined]}>
      <Kicker>Your impact</Kicker>
      <Rise delay={0.2}>
        <div className="flex items-center gap-3 text-[var(--accent)]">
          <CountUp value={stars} delay={200} className="font-wide block leading-[0.85]" style={fitWide(formatCompact(stars), 34, 70)} format={(n) => formatNumber(n)} />
          <motion.span initial={{ rotate: -90, scale: 0 }} animate={{ rotate: 0, scale: 1 }} transition={{ delay: 1.2, type: "spring" }}>
            <Icon name="sparkle" size={56} />
          </motion.span>
        </div>
        <p className="font-wide mt-2 text-[9cqw] leading-none">
          {unknownYear ? "stars, all time." : `stars earned${i.starsEarnedCapped ? "+" : ""}.`}
        </p>
      </Rise>
      <div className="grid grid-cols-3 gap-2.5">
        <Tile label="Forks" delay={0.9}>
          {formatCompact(i.forksEarned)}
        </Tile>
        <Tile label={i.newFollowers !== null ? "New fans" : "Followers"} delay={1.05} bg={COLORS.pink}>
          {i.newFollowers !== null ? `+${formatCompact(i.newFollowers)}` : formatCompact(i.followers)}
        </Tile>
        <Tile label="Outside PRs" delay={1.2} bg={COLORS.lime}>
          {formatCompact(i.externalPrsMerged)}
        </Tile>
      </div>
      {i.firstExternalMerge && (
        <Block delay={1.5} bg={COLORS.orange}>
          <p className="flex items-center gap-2 font-mono text-[11px] font-bold tracking-wider uppercase">
            <Icon name="merge" size={14} strokeWidth={2.5} /> First contact
          </p>
          <p className="mt-1 font-bold">Your first-ever merged PR to someone else&apos;s repo: {i.firstExternalMerge.repo}</p>
        </Block>
      )}
    </SlideShell>
  );
}

const SCAN_ICONS: IconName[] = ["moon", "calendar", "pr", "globe", "flame", "bug", "eye", "zap", "sunrise"];

export function PersonalitySlide({ stats }: SlideProps) {
  const meta = useSlideMeta();
  const p = stats.personality;
  const [revealed, setRevealed] = useState(false);
  const [tick, setTick] = useState(0);

  // Suspense: shuffle archetypes, then reveal (immediate with reduced motion)
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setRevealed(true);
      return;
    }
    const iv = window.setInterval(() => setTick((t) => t + 1), 110);
    const to = window.setTimeout(() => {
      window.clearInterval(iv);
      setRevealed(true);
    }, 1500);
    return () => {
      window.clearInterval(iv);
      window.clearTimeout(to);
    };
  }, []);
  useConfetti(revealed, "burst", 150);

  return (
    <SlideShell footer={revealed ? ["Your developer personality", p.traits.length ? `Also: ${p.traits.join(", ")}` : undefined] : ["Analyzing…", undefined]}>
      <Kicker>Your developer personality</Kicker>
      <div className="flex h-40 items-center" aria-hidden={!revealed}>
        {revealed ? (
          <Pop rotate={-7}>
            <div className="flex h-36 w-36 items-center justify-center rounded-[26px] bg-[#0d0d0d] shadow-[10px_10px_0_#ffffff]" style={{ color: meta.bg }}>
              <Icon name={p.icon} size={76} strokeWidth={2.2} />
            </div>
          </Pop>
        ) : (
          <div className="flex h-36 w-36 -rotate-6 items-center justify-center rounded-[26px] bg-[#0d0d0d]/80" style={{ color: meta.bg }}>
            <Icon name={SCAN_ICONS[tick % SCAN_ICONS.length]} size={64} strokeWidth={2.2} />
          </div>
        )}
      </div>
      {revealed ? (
        <>
          <Rise delay={0.15}>
            <h2 className="font-wide leading-[0.9]" style={fitWide(p.title, 15)}>
              {p.title}
            </h2>
          </Rise>
          <Rise delay={0.35}>
            <p className="text-2xl leading-tight font-bold">{p.tagline}</p>
          </Rise>
          <Rise delay={0.55}>
            <p className="max-w-[30ch] text-base font-medium">{p.description}</p>
          </Rise>
        </>
      ) : (
        <p className="font-mono text-sm font-bold tracking-widest uppercase" aria-live="polite">
          Analyzing your patterns…
        </p>
      )}
    </SlideShell>
  );
}
