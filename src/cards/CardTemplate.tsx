/* Satori templates: every element with children must be display:flex. */
import type { CSSProperties, ReactNode } from "react";
import type { WrappedStats } from "@/lib/types";
import type { CardTheme } from "@/lib/themes";
import type { SlideId } from "@/lib/slides";
import { FORMATS, type CardFormat } from "@/lib/share";
import { MONTHS_SHORT, avatarAt, formatCompact, formatHour, formatNumber, formatShortDate, formatTopPercent, plural } from "@/lib/format";
import { weekdayAt } from "@/lib/stats/calendar";
import { Icon } from "@/components/Icon";
import { BentoCard, starsFigure } from "./BentoCard";
import { CARD_FONTS, RARITY_COLORS, RARITY_INK, daysElapsed, firstName, initials } from "./shared";

const F = (s: CSSProperties = {}): CSSProperties => ({ display: "flex", ...s });
const COL = (s: CSSProperties = {}): CSSProperties => F({ flexDirection: "column", ...s });

interface Ctx {
  s: WrappedStats;
  t: CardTheme;
  u: number;
  portrait: boolean;
  detailWidth: number;
  wide: string;
  body: string;
  mono: string;
}

// ---------------------------------------------------------------------------

function Label({ c, children }: { c: Ctx; children: string }) {
  return (
    <div style={F({ fontFamily: c.mono, fontSize: 30 * c.u, fontWeight: 700, letterSpacing: 3 * c.u, textTransform: "uppercase", color: c.t.accent })}>
      {children}
    </div>
  );
}

function Wide({ c, children, size, color }: { c: Ctx; children: string; size: number; color?: string }) {
  return (
    <div style={F({ fontFamily: c.wide, fontWeight: 800, fontSize: size * c.u, lineHeight: 0.95, letterSpacing: -0.04 * size * c.u, color: color ?? c.t.fg })}>
      {children}
    </div>
  );
}

function Body({ c, children, size = 44 }: { c: Ctx; children: string; size?: number }) {
  return <div style={F({ fontFamily: c.body, fontWeight: 700, fontSize: size * c.u, lineHeight: 1.2, color: c.t.fg })}>{children}</div>;
}

function Box({ c, children, bg, fg, style }: { c: Ctx; children: ReactNode; bg: string; fg: string; style?: CSSProperties }) {
  return (
    <div
      style={COL({
        background: bg,
        color: fg,
        border: `${3 * c.u}px solid #0d0d0d`,
        borderRadius: 24 * c.u,
        boxShadow: `${8 * c.u}px ${8 * c.u}px 0 #0d0d0d`,
        padding: 28 * c.u,
        ...style,
      })}
    >
      {children}
    </div>
  );
}

function StatBox({ c, label, value, bg, fg }: { c: Ctx; label: string; value: string; bg: string; fg: string }) {
  return (
    <Box c={c} bg={bg} fg={fg} style={{ flex: 1, gap: 8 * c.u }}>
      <div style={F({ fontFamily: c.mono, fontSize: 24 * c.u, fontWeight: 700, letterSpacing: 2 * c.u, textTransform: "uppercase", color: fg })}>{label}</div>
      <div style={F({ fontFamily: c.wide, fontWeight: 800, fontSize: 60 * c.u, lineHeight: 1, color: fg })}>{value}</div>
    </Box>
  );
}

function Bar({ c, label, value, max, color, display }: { c: Ctx; label: string; value: number; max: number; color: string; display: string }) {
  const pct = max > 0 ? Math.max(3, (value / max) * 100) : 3;
  return (
    <div style={COL({ gap: 10 * c.u })}>
      <div style={F({ justifyContent: "space-between", fontSize: 34 * c.u, fontWeight: 700, color: c.t.fg, fontFamily: c.body })}>
        <div style={F({})}>{label}</div>
        <div style={F({ fontFamily: c.wide })}>{display}</div>
      </div>
      <div style={F({ height: 30 * c.u, width: "100%", borderRadius: 10 * c.u, border: `${3 * c.u}px solid ${c.t.border}` })}>
        <div style={F({ height: "100%", width: `${pct}%`, borderRadius: 7 * c.u, background: color })} />
      </div>
    </div>
  );
}

function Heatmap({ c }: { c: Ctx }) {
  const { counts, levels, end } = c.s.calendar;
  const year = c.s.year;
  const offset = weekdayAt(year, 0);
  const weeks = Math.ceil((counts.length + offset) / 7);
  const step = Math.max(6, Math.floor(c.detailWidth / weeks));
  const gap = step >= 14 ? 3 : 2;
  const cell = step - gap;
  const [y, m, d] = end.split("-").map(Number);
  const endIdx = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(year, 0, 1)) / 86_400_000);
  const cols: ReactNode[] = [];
  for (let w = 0; w < weeks; w++) {
    const cells: ReactNode[] = [];
    for (let dd = 0; dd < 7; dd++) {
      const i = w * 7 + dd - offset;
      const inYear = i >= 0 && i < counts.length;
      cells.push(
        <div
          key={dd}
          style={{
            width: cell,
            height: cell,
            borderRadius: Math.max(2, cell / 4),
            background: !inYear ? "transparent" : i > endIdx ? c.t.panel : c.t.heat[levels[i]],
          }}
        />,
      );
    }
    cols.push(
      <div key={w} style={COL({ gap })}>
        {cells}
      </div>,
    );
  }
  return <div style={F({ gap })}>{cols}</div>;
}

function Blocks({ c, count, color }: { c: Ctx; count: number; color: string }) {
  const n = Math.min(c.portrait ? 13 : 9, Math.max(0, count));
  return (
    <div style={F({ gap: 14 * c.u })}>
      {Array.from({ length: Math.max(n, 1) }, (_, i) => (
        <div key={i} style={{ width: 54 * c.u, height: 54 * c.u, borderRadius: 12 * c.u, background: n ? color : c.t.panel }} />
      ))}
    </div>
  );
}

function Deco({ c, color, at, size }: { c: Ctx; color: string; at: "tl" | "tr" | "bl" | "br"; size: number }) {
  const sz = size * c.u;
  const pos: CSSProperties =
    at === "br" ? { right: -sz * 0.18, bottom: sz * 0.62 } : at === "bl" ? { left: -sz * 0.22, bottom: sz * 0.6 } : at === "tr" ? { right: -sz * 0.25, top: sz * 0.9 } : { left: -sz * 0.25, top: sz * 0.9 };
  return (
    <div
      style={{
        position: "absolute",
        width: sz,
        height: sz,
        borderRadius: sz * 0.14,
        background: color,
        boxShadow: `${10 * c.u}px ${10 * c.u}px 0 #0d0d0d`,
        transform: `rotate(${at === "br" || at === "tl" ? -8 : 9}deg)`,
        ...pos,
      }}
    />
  );
}

// ---------------------------------------------------------------------------

function slideContent(id: SlideId, c: Ctx): { hero: ReactNode; detail?: ReactNode } {
  const { s, t, u } = c;
  const T = s.totals;

  switch (id) {
    case "intro":
      return {
        hero: (
          <div style={COL({ gap: 40 * u })}>
            <div
              style={F({
                width: 260 * u,
                height: 260 * u,
                borderRadius: 36 * u,
                background: "#0d0d0d",
                boxShadow: `${12 * u}px ${12 * u}px 0 ${t.fg === "#0d0d0d" ? "#ffffff" : t.accent}`,
                transform: "rotate(-7deg)",
                alignItems: "center",
                justifyContent: "center",
              })}
            >
              <div style={F({ fontFamily: c.wide, fontWeight: 800, fontSize: 110 * u, color: t.base === "#0b0b0b" || t.base === "#04150c" ? t.accent : t.base })}>
                {initials(s)}
              </div>
            </div>
            <Wide c={c} size={150}>{`Hey,`}</Wide>
            <Wide c={c} size={150}>{`${firstName(s)}.`}</Wide>
          </div>
        ),
        detail: <Body c={c} size={52}>{T.contributions > 0 ? `You pushed ${formatNumber(T.contributions)} contributions in ${s.year}. Let's rewind it.` : `A quiet ${s.year} on GitHub. Let's rewind it anyway.`}</Body>,
      };

    case "total": {
      const perDay = T.contributions / daysElapsed(s);
      return {
        hero: (
          <div style={COL({ gap: 24 * u })}>
            <Label c={c}>Total contributions</Label>
            <Wide c={c} size={formatNumber(T.contributions).length > 5 ? 200 : 240} color={t.accent}>{formatNumber(T.contributions)}</Wide>
          </div>
        ),
        detail: (
          <div style={COL({ gap: 28 * u })}>
            <Body c={c} size={52}>{T.contributions ? `Typing, clicking, shipping. That's ${perDay.toFixed(1)} a day.` : "A quiet year. Next year is yours."}</Body>
            <div style={F({ alignSelf: "flex-start", padding: `${14 * u}px ${28 * u}px`, borderRadius: 999, background: t.accent, color: t.onAccent, fontFamily: c.mono, fontWeight: 700, fontSize: 32 * u })}>
              {`TOP ${formatTopPercent(s.percentile.top)} OF DEVELOPERS`}
            </div>
          </div>
        ),
      };
    }

    case "breakdown": {
      const rows: [string, number][] = [
        ["Commits", T.commits],
        ["PRs opened", T.prsOpened],
        ["PRs merged", T.prsMerged],
        ["Issues", T.issues],
        ["Code reviews", T.reviews],
      ];
      const colors = [t.bento.tiles[0].bg, t.bento.tiles[1].bg, t.bento.tiles[2].bg, t.bento.tiles[3].bg, t.accent];
      const max = Math.max(...rows.map((r) => r[1]));
      return {
        hero: (
          <div style={COL({ gap: 20 * u })}>
            <Label c={c}>The breakdown</Label>
            <Wide c={c} size={110}>How the work got done.</Wide>
          </div>
        ),
        detail: (
          <div style={COL({ gap: 28 * u, width: "100%" })}>
            {rows.map(([label, v], i) => (
              <Bar key={label} c={c} label={label} value={v} max={max} color={colors[i]} display={formatNumber(v)} />
            ))}
          </div>
        ),
      };
    }

    case "heatmap":
      return {
        hero: (
          <div style={COL({ gap: 20 * u })}>
            <Label c={c}>Every single day</Label>
            <Wide c={c} size={200} color={t.accent}>{String(s.rhythm.activeDays)}</Wide>
            <Wide c={c} size={80}>days you showed up.</Wide>
          </div>
        ),
        detail: (
          <div style={COL({ gap: 24 * u })}>
            <Heatmap c={c} />
            <div style={F({ fontFamily: c.mono, fontSize: 28 * u, fontWeight: 700, color: t.muted, letterSpacing: 2 * u })}>
              {s.rhythm.busiestDay.date ? `BIGGEST DAY ${formatShortDate(s.rhythm.busiestDay.date).toUpperCase()} · ${s.rhythm.busiestDay.count} CONTRIBUTIONS` : "THE GRID IS WAITING"}
            </div>
          </div>
        ),
      };

    case "streaks": {
      const L = s.streaks.longest;
      return {
        hero: (
          <div style={COL({ gap: 16 * u })}>
            <Label c={c}>Longest streak</Label>
            <Body c={c} size={58}>{L.length ? "Consistency is key. You didn't miss a day for" : "No streak yet. Day one starts tomorrow."}</Body>
            <Wide c={c} size={340} color={t.accent}>{String(L.length)}</Wide>
            <Wide c={c} size={90}>{L.length === 1 ? "day straight." : "days straight."}</Wide>
          </div>
        ),
        detail: (
          <div style={COL({ gap: 30 * u })}>
            <Blocks c={c} count={L.length} color={t.accent} />
            <div style={F({ fontFamily: c.mono, fontSize: 28 * u, fontWeight: 700, color: t.fg, letterSpacing: 2 * u })}>
              {L.length ? `${formatShortDate(L.start).toUpperCase()} → ${formatShortDate(L.end).toUpperCase()} · YOUR BEST RUN OF ${s.year}` : `CURRENT STREAK ${s.streaks.current.length} DAYS`}
            </div>
          </div>
        ),
      };
    }

    case "rhythm": {
      const R = s.rhythm;
      const max = Math.max(1, ...R.months);
      const h = (c.portrait ? 300 : 220) * u;
      return {
        hero: (
          <div style={COL({ gap: 20 * u })}>
            <Label c={c}>Your rhythm</Label>
            <Wide c={c} size={120}>{R.busiestMonth.count ? `${R.busiestMonth.label} was your month.` : "Your rhythm is forming."}</Wide>
            <Body c={c} size={40}>{`${R.busiestWeekday.label}s were your day${R.busiestHour ? `, peak hour ${formatHour(R.busiestHour.index)}` : ""}.`}</Body>
          </div>
        ),
        detail: (
          <div style={F({ alignItems: "flex-end", gap: 12 * u, height: h + 50 * u, width: "100%" })}>
            {R.months.map((v, i) => (
              <div key={i} style={COL({ flex: 1, alignItems: "center", gap: 10 * u })}>
                <div style={{ width: "100%", height: Math.max(6, (v / max) * h), borderRadius: 10 * u, background: i === R.busiestMonth.index ? t.accent : t.panel, border: `${3 * u}px solid ${t.border}` }} />
                <div style={F({ fontSize: 24 * u, color: t.fg, fontFamily: c.mono, fontWeight: 700 })}>{MONTHS_SHORT[i][0]}</div>
              </div>
            ))}
          </div>
        ),
      };
    }

    case "languages": {
      const langs = s.languages.byCommits;
      return {
        hero: (
          <div style={COL({ gap: 20 * u })}>
            <Label c={c}>Top languages</Label>
            <Wide c={c} size={langs[0] && langs[0].name.length > 9 ? 90 : 130}>{langs[0]?.name ?? "No languages yet"}</Wide>
            <Body c={c} size={40}>{langs[0] ? `${Math.round(langs[0].share * 100)}% of your commits. A few resonated deeply.` : "Push some code and they'll show up here."}</Body>
          </div>
        ),
        detail: (
          <div style={COL({ gap: 26 * u, width: "100%" })}>
            {langs.map((l, i) => (
              <Bar key={l.name} c={c} label={l.name} value={l.share} max={1} color={t.bento.langs[i]} display={`${Math.round(l.share * 100)}%`} />
            ))}
          </div>
        ),
      };
    }

    case "repos":
      return {
        hero: (
          <div style={COL({ gap: 20 * u })}>
            <Label c={c}>Where you lived</Label>
            <Wide c={c} size={s.topRepos[0] && s.topRepos[0].name.length > 10 ? 80 : 120}>{s.topRepos[0]?.name ?? "No repos yet"}</Wide>
          </div>
        ),
        detail: (
          <div style={COL({ gap: 20 * u, width: "100%" })}>
            {s.topRepos.slice(0, 5).map((r, i) => (
              <Box key={i} c={c} bg={i === 0 ? t.bento.tiles[0].bg : t.bento.tiles[1].bg} fg={i === 0 ? t.bento.tiles[0].fg : t.bento.tiles[1].fg} style={{ flexDirection: "row", alignItems: "center", gap: 24 * u, padding: 22 * u }}>
                <div style={F({ fontFamily: c.wide, fontSize: 44 * u, fontWeight: 800, width: 56 * u })}>{`${i + 1}`}</div>
                <div style={COL({ flex: 1 })}>
                  <div style={F({ fontSize: 36 * u, fontWeight: 700, fontFamily: c.body })}>{r.name}</div>
                  <div style={F({ fontSize: 22 * u, fontFamily: c.mono })}>{`${r.language ?? "—"}${r.stars ? ` · ${formatCompact(r.stars)} stars` : ""}`}</div>
                </div>
                <div style={F({ fontSize: 34 * u, fontWeight: 800, fontFamily: c.wide })}>{formatNumber(r.commits)}</div>
              </Box>
            ))}
          </div>
        ),
      };

    case "impact": {
      const I = s.impact;
      const st = starsFigure(s);
      return {
        hero: (
          <div style={COL({ gap: 20 * u })}>
            <Label c={c}>Your impact</Label>
            <div style={F({ alignItems: "center", gap: 30 * u })}>
              <Wide c={c} size={230} color={t.accent}>{st.value}</Wide>
              <Icon name="sparkle" size={130 * u} color={t.accent} />
            </div>
            <Wide c={c} size={80}>{st.label === "Stars" ? "stars earned." : "stars, all time."}</Wide>
          </div>
        ),
        detail: (
          <div style={F({ gap: 24 * u, width: "100%" })}>
            <StatBox c={c} label="Forks" value={formatCompact(I.forksEarned)} bg={t.bento.tiles[1].bg} fg={t.bento.tiles[1].fg} />
            <StatBox c={c} label={I.newFollowers !== null ? "New fans" : "Followers"} value={I.newFollowers !== null ? `+${formatCompact(I.newFollowers)}` : formatCompact(I.followers)} bg={t.bento.tiles[0].bg} fg={t.bento.tiles[0].fg} />
            <StatBox c={c} label="Outside PRs" value={formatCompact(I.externalPrsMerged)} bg={t.bento.tiles[2].bg} fg={t.bento.tiles[2].fg} />
          </div>
        ),
      };
    }

    case "personality": {
      const P = s.personality;
      return {
        hero: (
          <div style={COL({ gap: 34 * u })}>
            <Label c={c}>Your developer personality</Label>
            <div
              style={F({
                width: 220 * u,
                height: 220 * u,
                borderRadius: 32 * u,
                background: "#0d0d0d",
                transform: "rotate(-6deg)",
                boxShadow: `${12 * u}px ${12 * u}px 0 ${t.accent2}`,
                alignItems: "center",
                justifyContent: "center",
              })}
            >
              <Icon name={P.icon} size={130 * u} color={t.bento.tiles[0].bg} strokeWidth={2.2} />
            </div>
            <Wide c={c} size={P.title.length > 12 ? 110 : 140}>{P.title}</Wide>
          </div>
        ),
        detail: (
          <div style={COL({ gap: 20 * u })}>
            <Body c={c} size={50}>{P.tagline}</Body>
            <div style={F({ fontSize: 36 * u, color: t.muted, lineHeight: 1.3, fontFamily: c.body })}>{P.description}</div>
          </div>
        ),
      };
    }

    case "badges": {
      const unlocked = s.badges.filter((b) => b.unlocked);
      const shown = (unlocked.length ? unlocked : s.badges).slice(0, c.portrait ? 6 : 4);
      const w = (c.detailWidth - 28 * u) / 2;
      return {
        hero: (
          <div style={COL({ gap: 20 * u })}>
            <Label c={c}>Achievements</Label>
            <Wide c={c} size={220} color={t.accent}>{String(unlocked.length)}</Wide>
            <Wide c={c} size={80}>{unlocked.length === 1 ? "badge unlocked." : "badges unlocked."}</Wide>
          </div>
        ),
        detail: (
          <div style={F({ flexWrap: "wrap", gap: 28 * u, width: "100%" })}>
            {shown.map((b) => (
              <Box key={b.id} c={c} bg={b.unlocked ? RARITY_COLORS[b.rarity] : t.panel} fg={b.unlocked ? RARITY_INK[b.rarity] : t.fg} style={{ width: w, gap: 10 * u, padding: 24 * u, opacity: b.unlocked ? 1 : 0.55 }}>
                <Icon name={b.icon} size={56 * u} color={b.unlocked ? RARITY_INK[b.rarity] : t.fg} strokeWidth={2.2} />
                <div style={F({ fontSize: 32 * u, fontWeight: 700, fontFamily: c.body })}>{b.name}</div>
                <div style={F({ fontSize: 22 * u, textTransform: "uppercase", letterSpacing: 2 * u, fontFamily: c.mono, fontWeight: 700 })}>{b.rarity}</div>
              </Box>
            ))}
          </div>
        ),
      };
    }

    default:
      return { hero: <div style={F({})} /> };
  }
}

// ---------------------------------------------------------------------------
// Frame
// ---------------------------------------------------------------------------

export function CardTemplate({
  stats,
  slide,
  format,
  theme,
  host,
  hasFonts,
}: {
  stats: WrappedStats;
  slide: SlideId;
  format: CardFormat;
  theme: CardTheme;
  host: string;
  hasFonts: boolean;
}) {
  const { width: W, height: H } = FORMATS[format];
  const portrait = format === "story";
  const fonts = hasFonts
    ? { wide: CARD_FONTS.wide, body: theme.font === "mono" ? CARD_FONTS.mono : CARD_FONTS.display, mono: CARD_FONTS.mono }
    : { wide: "sans-serif", body: "sans-serif", mono: "monospace" };

  // The summary is the bento card itself.
  if (slide === "summary") {
    if (portrait) {
      // Card on a dark backdrop, framed by two tilted squares (reads like the in-app summary).
      const cardW = 940;
      const cardH = 1540;
      return (
        <div style={COL({ width: W, height: H, background: "#0d0d0d", alignItems: "center", justifyContent: "space-between", padding: "70px 0 64px", position: "relative", overflow: "hidden" })}>
          <div style={{ position: "absolute", right: -90, top: 40, width: 300, height: 300, borderRadius: 44, background: theme.deco[0], transform: "rotate(12deg)" }} />
          <div style={{ position: "absolute", left: -110, bottom: 30, width: 320, height: 320, borderRadius: 46, background: theme.deco[1], transform: "rotate(-10deg)" }} />
          <div style={F({ width: cardW, justifyContent: "space-between", alignItems: "center", fontFamily: fonts.mono, fontSize: 30, fontWeight: 700, letterSpacing: 4, color: "#ffffff" })}>
            <div style={F({ alignItems: "center", gap: 14 })}>
              <div style={{ width: 24, height: 24, borderRadius: 6, background: "#ffffff" }} />
              <div style={F({})}>GITHUB WRAPPED</div>
            </div>
            <div style={F({ color: "#d7ff3a" })}>{String(stats.year)}</div>
          </div>
          <div style={F({ boxShadow: "16px 16px 0 #ffffff", borderRadius: 56 })}>
            <BentoCard stats={stats} theme={theme} width={cardW} height={cardH} host={host} fonts={fonts} radius={56} />
          </div>
          <div style={F({ fontFamily: fonts.mono, fontSize: 28, fontWeight: 700, letterSpacing: 3, color: "#ffffff" })}>
            {`${host}/wrapped/${stats.user.login}`.toUpperCase()}
          </div>
        </div>
      );
    }
    const cardH = H - (format === "x" ? 80 : 56);
    const cardW = Math.round(cardH * 0.6);
    const u = format === "x" ? 0.8 : 0.58;
    return (
      <div style={F({ width: W, height: H, background: "#0d0d0d", alignItems: "center", justifyContent: "space-between", padding: `0 ${(format === "x" ? 90 : 56)}px`, position: "relative", overflow: "hidden" })}>
        <div style={{ position: "absolute", left: -120 * u, bottom: -100 * u, width: 420 * u, height: 420 * u, borderRadius: 60 * u, background: theme.deco[0], transform: "rotate(-10deg)" }} />
        <div style={COL({ gap: 26 * u, maxWidth: W - cardW - 220 * u })}>
          <div style={F({ fontFamily: fonts.mono, fontSize: 30 * u, fontWeight: 700, letterSpacing: 4 * u, color: "#d7ff3a" })}>{`GITHUB WRAPPED ${stats.year}`}</div>
          <div style={F({ fontFamily: fonts.wide, fontWeight: 800, fontSize: 130 * u, lineHeight: 0.95, color: "#ffffff", letterSpacing: -5 * u })}>{`My ${stats.year},`}</div>
          <div style={F({ fontFamily: fonts.wide, fontWeight: 800, fontSize: 130 * u, lineHeight: 0.95, color: "#ffffff", letterSpacing: -5 * u })}>one card.</div>
          <div style={F({ fontFamily: fonts.body, fontWeight: 700, fontSize: 40 * u, color: "rgba(255,255,255,0.8)" })}>
            {`${plural(stats.totals.contributions, "contribution")} · ${stats.personality.title}`}
          </div>
          <div style={F({ fontFamily: fonts.mono, fontSize: 28 * u, color: "rgba(255,255,255,0.7)" })}>{`${host}/wrapped/${stats.user.login}`}</div>
        </div>
        <BentoCard stats={stats} theme={theme} width={cardW} height={cardH} host={host} fonts={fonts} radius={Math.round(28 * (cardW / 480))} />
      </div>
    );
  }

  const u = portrait ? 1 : format === "x" ? 0.8 : 0.58;
  const pad = portrait ? 88 : format === "x" ? 64 : 44;
  const inner = W - pad * 2;
  const detailWidth = portrait ? inner : Math.floor(inner * 0.54);
  const c: Ctx = { s: stats, t: theme, u, portrait, detailWidth, ...fonts };
  const { hero, detail } = slideContent(slide, c);
  const avatar = 84 * u;
  const decoAt = (["intro", "streaks", "heatmap", "personality"] as SlideId[]).includes(slide) ? "br" : "bl";

  return (
    <div
      style={COL({
        width: W,
        height: H,
        background: theme.background,
        color: theme.fg,
        fontFamily: fonts.body,
        padding: pad,
        position: "relative",
        overflow: "hidden",
      })}
    >
      <Deco c={c} color={theme.deco[0]} at={decoAt} size={portrait ? 300 : 260} />

      {/* header */}
      <div style={F({ alignItems: "center", justifyContent: "space-between", width: "100%" })}>
        <div style={F({ alignItems: "center", gap: 20 * u })}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={avatarAt(stats.user.avatarUrl, 192)} width={avatar} height={avatar} alt="" style={{ borderRadius: 20 * u, border: `${4 * u}px solid ${theme.fg}` }} />
          <div style={COL({ gap: 4 * u })}>
            <div style={F({ fontSize: 36 * u, fontWeight: 700, color: theme.fg })}>{stats.user.name ?? stats.user.login}</div>
            <div style={F({ fontSize: 26 * u, color: theme.muted, fontFamily: fonts.mono })}>{`@${stats.user.login}`}</div>
          </div>
        </div>
        <div style={F({ alignItems: "center", gap: 12 * u, padding: `${12 * u}px ${24 * u}px`, borderRadius: 999, border: `${3 * u}px solid ${theme.fg}`, fontSize: 26 * u, fontWeight: 700, fontFamily: fonts.mono, color: theme.fg, letterSpacing: 2 * u })}>
          <div style={{ width: 18 * u, height: 18 * u, borderRadius: 4 * u, background: theme.fg }} />
          <div style={F({})}>{`WRAPPED ${stats.year}`}</div>
        </div>
      </div>

      {/* body */}
      {portrait ? (
        <div style={COL({ flex: 1, justifyContent: "center", gap: 70, width: "100%" })}>
          {hero}
          {detail}
        </div>
      ) : (
        <div style={F({ flex: 1, alignItems: "center", gap: 56 * u, width: "100%" })}>
          <div style={COL({ width: inner - detailWidth - 56 * u })}>{hero}</div>
          <div style={COL({ width: detailWidth })}>{detail}</div>
        </div>
      )}

      {/* watermark */}
      <div style={F({ alignItems: "center", justifyContent: "space-between", width: "100%", fontFamily: fonts.mono, fontWeight: 700, letterSpacing: 2 * u })}>
        <div style={F({ fontSize: 26 * u, color: theme.fg })}>{`${host}/wrapped/${stats.user.login}`.toUpperCase()}</div>
        <div style={F({ fontSize: 26 * u, color: theme.fg })}>#GITHUBWRAPPED</div>
      </div>
    </div>
  );
}
