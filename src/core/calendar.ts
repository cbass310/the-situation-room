/**
 * Terminal Mogul Core — Layer 1: Calendar Engine
 * Pure TypeScript weekly, quarterly, annual, and multi-term progression.
 */

export interface CalendarConfig {
  readonly weeksPerYear: number;
  readonly weeksPerQuarter: number;
  readonly yearsPerTerm: number;
  readonly startYear: number;
}

export const DEFAULT_CALENDAR_CONFIG: CalendarConfig = {
  weeksPerYear: 52,
  weeksPerQuarter: 13,
  yearsPerTerm: 4,
  startYear: 2025,
};

export interface CalendarState {
  /** Monotonic 1-based week counter across the entire career. */
  totalWeek: number;
  /** 1-based presidential/executive term number. */
  term: number;
  /** 1-based year within the current term (1..yearsPerTerm). */
  yearInTerm: number;
  /** 1-based week within the current year (1..weeksPerYear). */
  weekInYear: number;
  /** 1-based week within the current term (1..weeksPerYear*yearsPerTerm). */
  weekInTerm: number;
  /** 1-based fiscal quarter (1..4). */
  quarter: 1 | 2 | 3 | 4;
  /** Calendar year (e.g. 2025, 2026...). */
  calendarYear: number;
}

export interface CalendarAdvanceResult {
  nextState: CalendarState;
  isQuarterBoundary: boolean;
  isYearBoundary: boolean;
  isMidtermWeek: boolean;
  isTermEndWeek: boolean;
}

export function createCalendarState(
  config: CalendarConfig = DEFAULT_CALENDAR_CONFIG
): CalendarState {
  return {
    totalWeek: 1,
    term: 1,
    yearInTerm: 1,
    weekInYear: 1,
    weekInTerm: 1,
    quarter: 1,
    calendarYear: config.startYear,
  };
}

export function computeQuarter(
  weekInYear: number,
  weeksPerQuarter: number = DEFAULT_CALENDAR_CONFIG.weeksPerQuarter
): 1 | 2 | 3 | 4 {
  const q = Math.floor((Math.max(1, weekInYear) - 1) / weeksPerQuarter) + 1;
  return Math.min(4, Math.max(1, q)) as 1 | 2 | 3 | 4;
}

export function advanceCalendarWeek(
  state: CalendarState,
  config: CalendarConfig = DEFAULT_CALENDAR_CONFIG
): CalendarAdvanceResult {
  const weeksPerTerm = config.weeksPerYear * config.yearsPerTerm;
  const nextTotalWeek = state.totalWeek + 1;
  const zeroBased = nextTotalWeek - 1;

  const term = Math.floor(zeroBased / weeksPerTerm) + 1;
  const weekInTerm = (zeroBased % weeksPerTerm) + 1;
  const yearInTerm = Math.floor((weekInTerm - 1) / config.weeksPerYear) + 1;
  const weekInYear = ((weekInTerm - 1) % config.weeksPerYear) + 1;
  const quarter = computeQuarter(weekInYear, config.weeksPerQuarter);
  const calendarYear = config.startYear + Math.floor(zeroBased / config.weeksPerYear);

  const nextState: CalendarState = {
    totalWeek: nextTotalWeek,
    term,
    yearInTerm,
    weekInYear,
    weekInTerm,
    quarter,
    calendarYear,
  };

  // Quarter review triggers every 13 weeks (weeks 13, 26, 39, 52...)
  const isQuarterBoundary = nextTotalWeek % config.weeksPerQuarter === 0;
  const isYearBoundary = weekInYear === 1 && nextTotalWeek > 1;
  // Midterm election occurs at Year 2 / Week 104 of each term
  const isMidtermWeek = weekInTerm === config.weeksPerYear * 2;
  // Presidential election / term end occurs at Year 4 / Week 208 of each term
  const isTermEndWeek = weekInTerm === weeksPerTerm;

  return {
    nextState,
    isQuarterBoundary,
    isYearBoundary,
    isMidtermWeek,
    isTermEndWeek,
  };
}

export function formatCalendarStamp(state: CalendarState): string {
  const wk = String(state.weekInYear).padStart(2, '0');
  return `T${state.term} Y${state.yearInTerm} WK ${wk}`;
}

export function formatCalendarLong(state: CalendarState): string {
  const wk = String(state.weekInYear).padStart(2, '0');
  return `TERM ${state.term} · ${state.calendarYear} Q${state.quarter} · WK ${wk}`;
}

export function weeksUntilNextQuarter(
  state: CalendarState,
  config: CalendarConfig = DEFAULT_CALENDAR_CONFIG
): number {
  const rem = state.totalWeek % config.weeksPerQuarter;
  return rem === 0 ? 0 : config.weeksPerQuarter - rem;
}
