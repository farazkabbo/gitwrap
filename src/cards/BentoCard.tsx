/**
 * The shareable "bento" summary card. Inline styles + flexbox only, every div
 * display:flex, no hooks: renders identically in the browser and in Satori.
 */
import { Children, Fragment, createElement, isValidElement, type CSSProperties, type ReactNode } from "react";
import type { WrappedStats } from "@/lib/types";
import type { CardTheme } from "@/lib/themes";
import { Icon } from "@/components/Icon";
import { MONTHS, WEEKDAYS_SHORT, avatarAt, formatCompact, formatNumber, formatTopPercent } from "@/lib/format";
import { powerLevel } from "@/lib/stats/percentile";
import { weekdayAt } from "@/lib/stats/calendar";

export interface BentoFonts {
  wide: string;
  body: string;
  mono: string;
}

const F = (s: CSSProperties = {}): CSSProperties => ({ display: "flex", ...s });

/**
 * Satori lays a React fragment out as its own (row) box instead of flattening it,
 * so containers unwrap a fragment child into its children before rendering.
 */
function unwrap(node: ReactNode): ReactNode[] {
  if (isValidElement<{ children?: ReactNode }>(node) && node.type === Fragment) return Children.toArray(node.props.children);
  return [node];
}
const COL = (s: CSSProperties = {}): CSSProperties => F({ flexDirection: "column", ...s });

function dayIdx(year: number, date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(year, 0, 1)) / 86_400_000);
}

/** Stars earned this year when we can count them, otherwise total stars. */
export function starsFigure(s: WrappedStats): { value: string; label: string } {
  const i = s.impact;
  if (i.starsEarnedCapped && i.starsEarned === 0) return { value: formatCompact(i.totalStars), label: "Total stars" };
  return { value: `${formatCompact(i.starsEarned)}${i.starsEarnedCapped ? "+" : ""}`, label: "Stars" };
}

export function BentoCard({
  stats: s,
  theme: t,
  width,
  height,
  host,
  fonts,
  radius = 28,
  animate = false,
}: {
  stats: WrappedStats;
  theme: CardTheme;
  width: number;
  height: number;
  host: string;
  fonts: BentoFonts;
  radius?: number;
  /** browser only: staggered tile entrance via CSS classes */
  animate?: boolean;
}) {
  const u = width / 480;
  const pad = 22 * u;
  const gap = 10 * u;
  const inner = width - pad * 2;
  const [tA, tB, tC, tD, tE] = t.bento.tiles;
  const body = t.font === "mono" ? fonts.mono : fonts.body;
  let order = 0;
  const anim = (): { className?: string; style: CSSProperties } =>
    animate ? { className: "bento-tile", style: { animationDelay: `${120 + order++ * 70}ms` } } : { style: {} };

  const label = (text: string, color: string): ReactNode => (
    <div
      style={F({
        fontFamily: fonts.mono,
        fontSize: 10.5 * u,
        fontWeight: 700,
        letterSpacing: 1.2 * u,
        textTransform: "uppercase",
        color,
      })}
    >
      {text}
    </div>
  );

  const big = (text: string, size: number, color: string): ReactNode => (
    <div
      style={F({
        fontFamily: fonts.wide,
        fontWeight: 800,
        fontStretch: "125%",
        fontSize: size * u,
        lineHeight: 1,
        letterSpacing: -1.5 * u,
        color,
      })}
    >
      {text}
    </div>
  );

  const tile = (sw: { bg: string; fg: string }, flex: number, children: ReactNode): ReactNode => {
    const a = anim();
    return createElement(
      "div",
      {
        className: a.className,
        style: COL({
          flex,
          minWidth: 0,
          background: sw.bg,
          color: sw.fg,
          borderRadius: 18 * u,
          padding: 14 * u,
          justifyContent: "space-between",
          ...a.style,
        }),
      },
      ...unwrap(children),
    );
  };

  const section = (children: ReactNode, style: CSSProperties = {}): ReactNode => {
    const a = anim();
    return createElement("div", { className: a.className, style: COL({ ...style, ...a.style }) }, ...unwrap(children));
  };

  // ---- figures -------------------------------------------------------------
  // Numbers are sized to fill their tile: bounded by tile width (≈0.74em per wide glyph)
  // and grown a little when the card is taller than the base 480×600 proportion.
  const hs = Math.min(1.35, Math.max(1, height / width / 1.25));
  const avail = (share: number, tiles: number) => ((inner - gap * (tiles - 1)) * share - 28 * u) / u;
  const fit = (text: string, room: number, cap: number) => Math.min(cap * hs, room / (Math.max(1, text.length) * 0.74));
  const contrib = formatNumber(s.totals.contributions);
  const contribSize = fit(contrib, avail(1.45 / 2.45, 2), 62);
  const streak = String(s.streaks.longest.length);
  const streakSize = fit(streak, avail(1 / 2.45, 2), 64);
  const month = s.rhythm.busiestMonth.count ? MONTHS[s.rhythm.busiestMonth.index] : "—";
  const day = s.rhythm.busiestWeekday.count ? WEEKDAYS_SHORT[s.rhythm.busiestWeekday.index] : "—";
  const monthSize = fit(month, avail(1.3 / 3.3, 3), 32);
  const daySize = fit(day, avail(1 / 3.3, 3), 34);
  const stars = starsFigure(s);
  const langs = s.languages.byCommits.slice(0, 5);
  const maxMonth = Math.max(1, ...s.rhythm.months);
  const filledDots = s.streaks.longest.length ? Math.max(1, Math.min(7, Math.round((s.streaks.longest.length / 100) * 7))) : 0;

  // ---- mini heatmap ------------------------------------------------------------
  const hGap = Math.max(1, Math.round(2 * u));
  const offset = weekdayAt(s.year, 0);
  const weeks = Math.ceil((s.calendar.counts.length + offset) / 7);
  const cell = Math.max(2, Math.floor((inner + hGap) / weeks) - hGap);
  const endIdx = dayIdx(s.year, s.calendar.end);
  const cols: ReactNode[] = [];
  for (let w = 0; w < weeks; w++) {
    const cells: ReactNode[] = [];
    for (let d = 0; d < 7; d++) {
      const i = w * 7 + d - offset;
      const inYear = i >= 0 && i < s.calendar.counts.length;
      cells.push(
        <div
          key={d}
          style={{
            width: cell,
            height: cell,
            borderRadius: Math.max(1, cell / 4),
            background: !inYear ? "transparent" : i > endIdx ? t.heat[0] : t.heat[s.calendar.levels[i]],
            opacity: inYear && i > endIdx ? 0.45 : 1,
          }}
        />,
      );
    }
    cols.push(
      <div key={w} style={COL({ gap: hGap })}>
        {cells}
      </div>,
    );
  }

  const outlineRow = (name: string, value: string, icon?: Parameters<typeof Icon>[0]["name"]): ReactNode =>
    section(
      <div
        style={F({
          alignItems: "center",
          justifyContent: "space-between",
          border: `${1.5 * u}px solid ${t.border}`,
          borderRadius: 12 * u,
          padding: `${9 * u}px ${14 * u}px`,
        })}
      >
        {label(name, t.muted)}
        <div style={F({ alignItems: "center", gap: 7 * u })}>
          {icon ? <Icon name={icon} size={16 * u} color={t.fg} strokeWidth={2.4} /> : null}
          <div style={F({ fontFamily: fonts.wide, fontStretch: "125%", fontWeight: 800, fontSize: 16 * u, color: t.fg })}>{value}</div>
        </div>
      </div>,
    );

  return (
    <div
      style={COL({
        width,
        height,
        boxSizing: "border-box",
        background: t.background,
        color: t.fg,
        borderRadius: radius,
        padding: pad,
        gap,
        overflow: "hidden",
        fontFamily: body,
      })}
    >
      {/* header */}
      {section(
        <div style={F({ alignItems: "center", gap: 14 * u })}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={avatarAt(s.user.avatarUrl, 160)}
            width={62 * u}
            height={62 * u}
            alt=""
            style={{ borderRadius: 14 * u, border: `${2.5 * u}px solid ${t.fg}`, objectFit: "cover" }}
          />
          <div style={COL({ gap: 6 * u })}>
            {big(`My ${s.year}`, 38, t.fg)}
            <div style={F({ alignItems: "center", gap: 8 * u })}>
              <div style={F({ fontFamily: fonts.mono, fontSize: 12.5 * u, color: t.muted })}>{`@${s.user.login}`}</div>
              <div
                style={F({
                  background: t.bento.pill.bg,
                  color: t.bento.pill.fg,
                  borderRadius: 999,
                  padding: `${3 * u}px ${9 * u}px`,
                  fontSize: 11 * u,
                  fontWeight: 700,
                  fontFamily: fonts.mono,
                })}
              >
                {`Top ${formatTopPercent(s.percentile.top)}`}
              </div>
            </div>
          </div>
        </div>,
      )}

      {/* row 1: contributions + streak */}
      <div style={F({ flex: 1.3, gap })}>
        {tile(
          tA,
          1.45,
          <>
            {label("Contributions", tA.fg)}
            {big(contrib, contribSize, tA.fg)}
            <div style={F({ alignItems: "flex-end", gap: 3 * u, height: 24 * u })}>
              {s.rhythm.months.map((m, i) => (
                <div
                  key={i}
                  style={{
                    flex: 1,
                    height: Math.max(2 * u, (m / maxMonth) * 24 * u),
                    borderRadius: 2 * u,
                    background: tA.fg,
                    opacity: i === s.rhythm.busiestMonth.index && m > 0 ? 1 : 0.35,
                  }}
                />
              ))}
            </div>
          </>,
        )}
        {tile(
          tB,
          1,
          <>
            {label("Streak", tB.fg)}
            <div style={COL({ gap: 4 * u })}>
              {big(streak, streakSize, tB.fg)}
              <div style={F({ fontSize: 12 * u, fontWeight: 700, color: tB.fg })}>days in a row</div>
            </div>
            <div style={F({ gap: 4 * u })}>
              {Array.from({ length: 7 }, (_, i) => (
                <div
                  key={i}
                  style={{ width: 10 * u, height: 10 * u, borderRadius: 2 * u, background: tB.fg, opacity: i < filledDots ? 1 : 0.2 }}
                />
              ))}
            </div>
          </>,
        )}
      </div>

      {/* row 2: month / day / stars */}
      <div style={F({ flex: 1, gap })}>
        {tile(
          tC,
          1.3,
          <>
            {label("Best month", tC.fg)}
            {big(month, monthSize, tC.fg)}
          </>,
        )}
        {tile(
          tD,
          1,
          <>
            {label("Best day", tD.fg)}
            {big(day, daySize, tD.fg)}
          </>,
        )}
        {tile(
          tE,
          1,
          <>
            <div style={F({ justifyContent: "space-between", alignItems: "flex-start" })}>
              {label("Stars", tE.fg)}
              <Icon name="sparkle" size={20 * u} color={tE.fg} />
            </div>
            {big(stars.value, fit(stars.value, avail(1 / 3.3, 3), 32), tE.fg)}
          </>,
        )}
      </div>

      {/* languages */}
      {section(
        <>
          <div style={F({ justifyContent: "space-between", alignItems: "center" })}>
            {label("Languages", t.muted)}
            <div style={F({ fontFamily: fonts.wide, fontStretch: "125%", fontWeight: 800, fontSize: 16 * u, color: t.fg })}>
              {langs[0]?.name ?? "—"}
            </div>
          </div>
          <div style={F({ gap: 3 * u, height: 12 * u, width: "100%" })}>
            {langs.length ? (
              langs.map((l, i) => (
                <div key={l.name} style={{ flex: Math.max(l.share, 0.02), borderRadius: 3 * u, background: t.bento.langs[i] }} />
              ))
            ) : (
              <div style={{ flex: 1, borderRadius: 3 * u, background: t.panel }} />
            )}
          </div>
          <div style={F({ flexWrap: "wrap", gap: `${5 * u}px ${12 * u}px` })}>
            {langs.map((l, i) => (
              <div key={l.name} style={F({ alignItems: "center", gap: 5 * u, fontSize: 11 * u, color: t.fg, fontFamily: fonts.mono })}>
                <div style={{ width: 9 * u, height: 9 * u, borderRadius: 2 * u, background: t.bento.langs[i] }} />
                <div style={F({})}>{`${l.name} ${Math.round(l.share * 100)}%`}</div>
              </div>
            ))}
          </div>
        </>,
        { gap: 7 * u },
      )}

      {outlineRow("Personality", s.personality.title, s.personality.icon)}
      {outlineRow("Power level", powerLevel(s.percentile.top))}

      {/* mini heatmap */}
      {section(<div style={F({ gap: hGap })}>{cols}</div>)}

      {/* footer */}
      <div style={F({ justifyContent: "space-between", alignItems: "center", fontFamily: fonts.mono, fontSize: 11 * u, color: t.muted })}>
        <div style={F({ alignItems: "center", gap: 7 * u })}>
          <div style={{ width: 10 * u, height: 10 * u, borderRadius: 2 * u, background: t.fg }} />
          <div style={F({})}>{host}</div>
        </div>
        <div style={F({ letterSpacing: 1 * u })}>{`WRAPPED ${s.year}`}</div>
      </div>
    </div>
  );
}
