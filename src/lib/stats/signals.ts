/** Everything personality + badge rules look at, derived once in compute.ts. */
export interface Signals {
  year: number;
  isCurrentYear: boolean;
  isNewAccount: boolean;
  contributions: number;
  commits: number;
  prsOpened: number;
  prsMerged: number;
  issues: number;
  bugIssues: number;
  reviews: number;
  longestStreak: number;
  activeDays: number;
  weekendDays: number;
  weekendShare: number;
  nightShare: number;
  earlyShare: number;
  hourSamples: number;
  languageCount: number;
  starsEarned: number;
  externalPrsMerged: number;
  firstExternalMergeThisYear: boolean;
  activeMonths: number;
  /** months elapsed in the year (12 for past years) */
  monthsInScope: number;
  maxDay: number;
}
