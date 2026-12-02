import type { LangStat, RawRepo } from "../types";

const FALLBACK_COLORS = ["#f97316", "#22d3ee", "#a855f7", "#84cc16", "#f43f5e", "#eab308", "#14b8a6", "#6366f1"];

function colorFor(name: string, color: string | null): string {
  if (color) return color;
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return FALLBACK_COLORS[h % FALLBACK_COLORS.length];
}

function toStats(totals: Map<string, { value: number; color: string | null }>, limit: number): LangStat[] {
  const sum = [...totals.values()].reduce((s, v) => s + v.value, 0);
  if (sum <= 0) return [];
  return [...totals.entries()]
    .map(([name, v]) => ({ name, color: colorFor(name, v.color), value: v.value, share: v.value / sum }))
    .sort((a, b) => b.value - a.value)
    .slice(0, limit);
}

export interface LanguageResult {
  byBytes: LangStat[];
  byCommits: LangStat[];
  /** languages with ≥ 4% of commit-weighted share (for Polyglot) */
  significantCount: number;
}

/**
 * byBytes  – code volume across repos you committed to this year.
 * byCommits – each repo's commits split by its language byte share.
 * Falls back to your own repos when no commit data exists (e.g. PR-only years).
 */
export function computeLanguages(
  commitRepos: { repo: RawRepo; commits: number }[],
  ownedRepos: RawRepo[],
  year: number,
): LanguageResult {
  const bytes = new Map<string, { value: number; color: string | null }>();
  const commits = new Map<string, { value: number; color: string | null }>();

  const add = (m: typeof bytes, name: string, color: string | null, v: number) => {
    const cur = m.get(name);
    m.set(name, { value: (cur?.value ?? 0) + v, color: cur?.color ?? color });
  };

  let sources = commitRepos.filter((c) => c.repo.languages.length > 0);
  if (!sources.length) {
    sources = ownedRepos
      .filter((r) => r.languages.length > 0 && new Date(r.createdAt).getUTCFullYear() <= year)
      .slice(0, 30)
      .map((repo) => ({ repo, commits: 1 }));
  }

  for (const { repo, commits: n } of sources) {
    const total = repo.languages.reduce((s, l) => s + l.size, 0);
    if (total <= 0) continue;
    for (const lang of repo.languages) {
      add(bytes, lang.name, lang.color, lang.size);
      add(commits, lang.name, lang.color, (n * lang.size) / total);
    }
  }

  const allCommit = toStats(commits, Infinity);
  return {
    byBytes: toStats(bytes, 5),
    byCommits: allCommit.slice(0, 5),
    significantCount: allCommit.filter((l) => l.share >= 0.04).length,
  };
}
