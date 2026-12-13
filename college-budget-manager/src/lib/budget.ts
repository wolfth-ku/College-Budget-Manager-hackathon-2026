/**
 * Budget data model and pure calculation helpers.
 *
 * All money values are stored as plain numbers (dollars) and rounded to
 * cents after every calculation to avoid floating-point drift.
 */

/** A single recurring expense, e.g. "Gas, $30, 4 times a month". */
export interface Expense {
  /** Stable identifier used for list keys and editing. */
  id: string;
  /** What the expense is for, e.g. "Gas". */
  name: string;
  /** Cost per occurrence, in dollars. Must be > 0. */
  cost: number;
  /** How many times it occurs per month. Must be >= 1. */
  frequency: number;
}

/** Everything the calculator needs to produce a result. */
export interface BudgetState {
  /** Total money available for the month, in dollars. */
  budget: number;
  expenses: Expense[];
}

/** Derived numbers shown on the results card. */
export interface BudgetSummary {
  budget: number;
  totalExpenses: number;
  /** budget - totalExpenses; negative when over budget. */
  leftover: number;
  overBudget: boolean;
}

const CURRENCY_FORMATTER = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

/** Round a dollar amount to the nearest cent. */
export function roundCents(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Monthly cost of one expense line: cost x frequency, rounded to cents. */
export function monthlyCost(expense: Expense): number {
  return roundCents(expense.cost * expense.frequency);
}

/** Sum of the monthly cost of every expense, rounded to cents. */
export function totalExpenses(expenses: Expense[]): number {
  return roundCents(expenses.reduce((sum, expense) => sum + monthlyCost(expense), 0));
}

/** Money left over: budget minus total expenses (negative = over budget). */
export function leftover(budget: number, expenses: Expense[]): number {
  return roundCents(budget - totalExpenses(expenses));
}

/** Compute every number the results card needs. */
export function summarize(state: BudgetState): BudgetSummary {
  const total = totalExpenses(state.expenses);
  const remaining = roundCents(state.budget - total);
  return {
    budget: roundCents(state.budget),
    totalExpenses: total,
    leftover: remaining,
    overBudget: remaining < 0,
  };
}

/** Format a dollar amount for display, e.g. 1234.5 -> "$1,234.50". */
export function formatCurrency(value: number): string {
  return CURRENCY_FORMATTER.format(roundCents(value));
}

/** Create a new expense with a unique id. Validates via `isValidExpense`. */
export function createExpense(name: string, cost: number, frequency: number): Expense {
  return {
    id: generateId(),
    name: name.trim(),
    cost: roundCents(cost),
    frequency,
  };
}

/** Replace an existing expense (matched by id) with edited values. */
export function updateExpense(
  expenses: Expense[],
  id: string,
  changes: Pick<Expense, 'name' | 'cost' | 'frequency'>,
): Expense[] {
  return expenses.map((expense) =>
    expense.id === id
      ? { ...expense, name: changes.name.trim(), cost: roundCents(changes.cost), frequency: changes.frequency }
      : expense,
  );
}

/** Remove an expense (matched by id). */
export function removeExpense(expenses: Expense[], id: string): Expense[] {
  return expenses.filter((expense) => expense.id !== id);
}

/* ------------------------------------------------------------------ */
/* Validation                                                          */
/* ------------------------------------------------------------------ */

/** A finite, non-negative dollar amount (0 is allowed for the budget). */
export function isValidAmount(value: number): boolean {
  return Number.isFinite(value) && value >= 0;
}

/** A strictly positive dollar amount (for expense costs). */
export function isValidCost(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}

/** Occurrences per month: a finite number of at least 1. */
export function isValidFrequency(value: number): boolean {
  return Number.isFinite(value) && value >= 1;
}

/** A non-empty expense name. */
export function isValidName(name: string): boolean {
  return name.trim().length > 0;
}

/** True when an expense has a name, a positive cost, and a valid frequency. */
export function isValidExpense(expense: Pick<Expense, 'name' | 'cost' | 'frequency'>): boolean {
  return (
    isValidName(expense.name) && isValidCost(expense.cost) && isValidFrequency(expense.frequency)
  );
}

/**
 * Parse user input into a dollar amount.
 * Accepts "30", "$30", "1,234.56". Returns null for anything invalid.
 */
export function parseAmount(input: string): number | null {
  const cleaned = input.replace(/[$,\s]/g, '');
  if (cleaned === '' || !/^\d*\.?\d*$/.test(cleaned)) {
    return null;
  }
  const value = Number(cleaned);
  return Number.isFinite(value) ? roundCents(value) : null;
}

/**
 * Parse user input into a frequency (times per month).
 * Accepts "4" and "4.5". Returns null for anything invalid.
 */
export function parseFrequency(input: string): number | null {
  const cleaned = input.replace(/[,\s]/g, '');
  if (cleaned === '' || !/^\d*\.?\d*$/.test(cleaned)) {
    return null;
  }
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

/**
 * Turn arbitrary JSON read from storage into a valid `BudgetState`.
 * Never throws: bad shapes fall back to safe defaults, invalid expense
 * entries are dropped, and duplicate ids are de-duplicated.
 */
export function sanitizeState(raw: unknown): BudgetState {
  if (typeof raw !== 'object' || raw === null) {
    return { budget: 0, expenses: [] };
  }

  const { budget, expenses } = raw as { budget?: unknown; expenses?: unknown };

  const safeBudget =
    typeof budget === 'number' && isValidAmount(budget) ? roundCents(budget) : 0;

  const safeExpenses: Expense[] = [];
  const seenIds = new Set<string>();

  if (Array.isArray(expenses)) {
    for (const candidate of expenses) {
      const expense = sanitizeExpense(candidate);
      if (expense && !seenIds.has(expense.id)) {
        seenIds.add(expense.id);
        safeExpenses.push(expense);
      }
    }
  }

  return { budget: safeBudget, expenses: safeExpenses };
}

/** Validate/coerce one stored expense entry; returns null if unusable. */
function sanitizeExpense(candidate: unknown): Expense | null {
  if (typeof candidate !== 'object' || candidate === null) {
    return null;
  }

  const value = candidate as { id?: unknown; name?: unknown; cost?: unknown; frequency?: unknown };
  if (typeof value.name !== 'string' || typeof value.cost !== 'number' || typeof value.frequency !== 'number') {
    return null;
  }

  // Entries with a missing/duplicate id get a fresh one via createExpense.
  const expense: Expense =
    typeof value.id === 'string' && value.id.length > 0
      ? {
          id: value.id,
          name: value.name.trim(),
          cost: roundCents(value.cost),
          frequency: value.frequency,
        }
      : createExpense(value.name, value.cost, value.frequency);

  return isValidExpense(expense) ? expense : null;
}

/* ------------------------------------------------------------------ */

/** Small unique id: timestamp + random suffix (no dependencies). */
function generateId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
