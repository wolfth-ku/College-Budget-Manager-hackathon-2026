/**
 * Twelve-month calendar data model and pure helpers.
 *
 * A `YearState` maps a month key ("YYYY-MM") to the monthly `BudgetState`
 * the calculator already works with. Months missing from the map have no
 * data yet, which the calendar renders as empty.
 *
 * Like `budget.ts`, every helper is pure, money is rounded to cents, and
 * `sanitizeYearState` never throws on bad storage input.
 */

import {
  type BudgetState,
  roundCents,
  sanitizeState,
  summarize,
} from '@/lib/budget';

/** A month identifier in the form "YYYY-MM", e.g. "2026-12". */
export type MonthKey = string;

/** All twelve months of budget data for one or more years, keyed by `MonthKey`. */
export type YearState = Record<MonthKey, BudgetState>;

/** A month with no budget and no expenses — the "no data yet" state. */
export const EMPTY_MONTH: BudgetState = { budget: 0, expenses: [] };

/** Short month labels for grid cells: "Jan" ... "Dec". */
export const MONTH_LABELS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

/** Full month names for titles: "January" ... "December". */
export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

/** Derived numbers shown by the calendar header. */
export interface YearSummary {
  year: number;
  /** Sum of leftover across every tracked month in this year, in dollars. */
  totalLeftover: number;
  /** How many months in this year have data. */
  monthsTracked: number;
  /** How many tracked months are over budget (leftover < 0). */
  monthsOverBudget: number;
}

const MONTH_KEY_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/;

/* ------------------------------------------------------------------ */
/* Month keys                                                          */
/* ------------------------------------------------------------------ */

/** Build a month key from a year and a 0-11 month index, e.g. (2026, 11) -> "2026-12". */
export function monthKey(year: number, monthIndex: number): MonthKey {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
}

/** The current month key in local time, e.g. "2026-12". */
export function currentMonthKey(now: Date = new Date()): MonthKey {
  return monthKey(now.getFullYear(), now.getMonth());
}

/** True when `key` is a well-formed "YYYY-MM" month key. */
export function isValidMonthKey(key: string): key is MonthKey {
  return MONTH_KEY_PATTERN.test(key);
}

/**
 * Split a month key into its parts.
 * `monthIndex` is 0-11 (JS Date convention). Returns null for anything
 * that isn't a well-formed key.
 */
export function parseMonthKey(key: string): { year: number; monthIndex: number } | null {
  const match = MONTH_KEY_PATTERN.exec(key);
  if (match === null) {
    return null;
  }
  return { year: Number(match[1]), monthIndex: Number(match[2]) - 1 };
}

/** The year part of a month key, or null when the key is malformed. */
export function yearOfKey(key: string): number | null {
  return parseMonthKey(key)?.year ?? null;
}

/** The twelve month keys of a calendar year, January through December. */
export function monthsOfYear(year: number): MonthKey[] {
  return Array.from({ length: 12 }, (_, monthIndex) => monthKey(year, monthIndex));
}

/** Short label for a month key, e.g. "2026-12" -> "Dec" (falls back to the key). */
export function monthLabel(key: string): string {
  const parsed = parseMonthKey(key);
  return parsed === null ? key : MONTH_LABELS[parsed.monthIndex];
}

/** Title for a month key, e.g. "2026-12" -> "December 2026" (falls back to the key). */
export function monthTitle(key: string): string {
  const parsed = parseMonthKey(key);
  return parsed === null ? key : `${MONTH_NAMES[parsed.monthIndex]} ${parsed.year}`;
}

/* ------------------------------------------------------------------ */
/* Reading the year state                                              */
/* ------------------------------------------------------------------ */

/** True when a state has neither a budget nor any expenses. */
export function isEmptyMonth(state: BudgetState): boolean {
  return state.budget === 0 && state.expenses.length === 0;
}

/** The state stored for one month, or `EMPTY_MONTH` when the month has no entry. */
export function getMonth(year: YearState, key: MonthKey): BudgetState {
  if (!Object.prototype.hasOwnProperty.call(year, key)) {
    return EMPTY_MONTH;
  }
  return year[key] ?? EMPTY_MONTH;
}

/** True when the month has a stored entry with actual data in it. */
export function hasMonthData(year: YearState, key: MonthKey): boolean {
  if (!Object.prototype.hasOwnProperty.call(year, key)) {
    return false;
  }
  return !isEmptyMonth(year[key] ?? EMPTY_MONTH);
}

/** Money left over for one month's budget (negative = over budget). */
export function leftoverForMonth(state: BudgetState): number {
  return summarize(state).leftover;
}

/** A frequent expense suggested from history, with its most recent values. */
export interface CommonExpense {
  /** Expense name as written in the most recent month it appeared in. */
  name: string;
  /** Cost per occurrence from that most recent month. */
  cost: number;
  /** Frequency from that most recent month. */
  frequency: number;
  /** How many distinct months this name appeared in. */
  months: number;
}

/** Aggregate one calendar year's leftovers for the header. */
export function yearSummary(year: YearState, yearNumber: number): YearSummary {
  let totalLeftover = 0;
  let monthsTracked = 0;
  let monthsOverBudget = 0;

  for (const key of monthsOfYear(yearNumber)) {
    if (!hasMonthData(year, key)) {
      continue;
    }
    const summary = summarize(getMonth(year, key));
    totalLeftover = roundCents(totalLeftover + summary.leftover);
    monthsTracked += 1;
    if (summary.overBudget) {
      monthsOverBudget += 1;
    }
  }

  return { year: yearNumber, totalLeftover, monthsTracked, monthsOverBudget };
}

/**
 * The most frequently used expense names across the year, most common first.
 *
 * Names are matched case- and whitespace-insensitively and counted once per
 * month, so a duplicated row in one month doesn't double-weight it. The
 * returned spelling, cost, and frequency come from the most recent month the
 * name appeared in. Ties break toward the more recently used name.
 */
export function mostCommonExpenses(year: YearState, limit = 6): CommonExpense[] {
  if (!Number.isInteger(limit) || limit < 1) {
    return [];
  }

  const byName = new Map<string, CommonExpense & { lastKey: MonthKey }>();

  /* Descending keys = most recent first, so a name's first sighting carries
     its newest values and marks it as the most recently used. */
  const keys = Object.keys(year)
    .filter(isValidMonthKey)
    .sort()
    .reverse();

  for (const key of keys) {
    const countedThisMonth = new Set<string>();

    for (const expense of getMonth(year, key).expenses) {
      const name = expense.name.trim();
      const normalized = name.toLowerCase();
      if (normalized.length === 0 || countedThisMonth.has(normalized)) {
        continue;
      }
      countedThisMonth.add(normalized);

      const existing = byName.get(normalized);
      if (existing !== undefined) {
        existing.months += 1;
      } else {
        byName.set(normalized, {
          name,
          cost: expense.cost,
          frequency: expense.frequency,
          months: 1,
          lastKey: key,
        });
      }
    }
  }

  return [...byName.values()]
    .sort((a, b) => b.months - a.months || (a.lastKey < b.lastKey ? 1 : -1))
    .slice(0, limit)
    .map(({ name, cost, frequency, months }) => ({ name, cost, frequency, months }));
}

/* ------------------------------------------------------------------ */
/* Updating the year state                                             */
/* ------------------------------------------------------------------ */

/** Store (or replace) one month's budget state. */
export function putMonth(year: YearState, key: MonthKey, state: BudgetState): YearState {
  return { ...year, [key]: state };
}

/** Drop a month entirely so it renders as "no data" again. Returns the same object when absent. */
export function removeMonth(year: YearState, key: MonthKey): YearState {
  if (!Object.prototype.hasOwnProperty.call(year, key)) {
    return year;
  }
  const next = { ...year };
  delete next[key];
  return next;
}

/**
 * Turn arbitrary JSON read from storage into a valid `YearState`.
 * Never throws: malformed keys and values are dropped, each surviving
 * value is normalized through `sanitizeState`, and months that sanitize
 * to empty are omitted so they still count as "no data".
 */
export function sanitizeYearState(raw: unknown): YearState {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return {};
  }

  const safe: YearState = {};

  for (const [key, value] of Object.entries(raw)) {
    if (!isValidMonthKey(key)) {
      continue;
    }
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      continue;
    }
    const state = sanitizeState(value);
    if (!isEmptyMonth(state)) {
      safe[key] = state;
    }
  }

  return safe;
}
