/**
 * Loads, holds, and persists the 12-month year state with AsyncStorage.
 *
 * - One `YearProvider` owns the single source of truth; the budget screen
 *   and the calendar both subscribe to it, so edits appear everywhere.
 * - Reads once on mount; malformed storage falls back to an empty year
 *   (see `sanitizeYearState`), so bad data can never crash a screen.
 * - First launch of the feature migrates the legacy single-budget
 *   `budget-v1` payload into the current month, then writes it out so the
 *   migration runs exactly once.
 * - Writes on every change after the initial load, skipping no-op writes.
 * - `useMonth(key)` exposes the same surface `useBudget()` did, scoped to
 *   one month, so screens stay render-only.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import {
  type BudgetState,
  type BudgetSummary,
  type Expense,
  createExpense,
  isValidExpense,
  removeExpense,
  roundCents,
  sanitizeState,
  summarize,
  updateExpense,
} from '@/lib/budget';
import {
  type MonthKey,
  type YearState,
  EMPTY_MONTH,
  currentMonthKey,
  getMonth,
  isEmptyMonth,
  isValidMonthKey,
  putMonth,
  removeMonth,
  sanitizeYearState,
} from '@/lib/year';

/** Current format: a map of month key -> monthly budget state. */
const YEAR_STORAGE_KEY = '@college-budget-manager/year-v1';
/** Pre-calendar format: a single `{ budget, expenses }` object. */
const LEGACY_STORAGE_KEY = '@college-budget-manager/budget-v1';

const EMPTY_YEAR: YearState = {};

export type ExpenseChanges = Pick<Expense, 'name' | 'cost' | 'frequency'>;

/** Per-month surface — identical to what `useBudget()` returned. */
export interface UseMonthResult {
  /** False until the initial storage read finishes; gate the UI on this. */
  ready: boolean;
  state: BudgetState;
  /** Derived numbers for the results card. */
  summary: BudgetSummary;
  setBudget: (value: number) => void;
  /** Returns the created expense, or null if it failed validation. */
  addExpense: (name: string, cost: number, frequency: number) => Expense | null;
  /** No-op when `changes` fail validation or the id doesn't exist. */
  editExpense: (id: string, changes: ExpenseChanges) => void;
  deleteExpense: (id: string) => void;
  /** Clear the month's budget and expenses (drops it from the year). */
  reset: () => void;
}

/** Whole-year surface for the calendar screen. */
export interface UseYearResult {
  /** False until the initial storage read finishes; gate the UI on this. */
  ready: boolean;
  year: YearState;
}

type YearContextValue = {
  ready: boolean;
  year: YearState;
  /**
   * Replace one month's state. `updater` must be pure — React may invoke
   * it more than once. Months that end up empty are dropped so in-memory
   * state always matches what a reload would produce.
   */
  updateMonth: (key: MonthKey, updater: (state: BudgetState) => BudgetState) => void;
};

const YearContext = createContext<YearContextValue | null>(null);

function useYearContext(): YearContextValue {
  const context = useContext(YearContext);
  if (context === null) {
    throw new Error('useYear/useMonth must be used within <YearProvider>');
  }
  return context;
}

/**
 * Read a storage key, treating any failure (missing key, quota, decode)
 * as "not there" so callers can fall through to a backup source.
 */
async function safeGet(key: string): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Load the year, falling back to (and migrating) the legacy budget key. */
async function loadYear(): Promise<{ state: YearState; migrated: boolean }> {
  const yearRaw = await safeGet(YEAR_STORAGE_KEY);
  if (yearRaw !== null) {
    try {
      return { state: sanitizeYearState(JSON.parse(yearRaw)), migrated: false };
    } catch {
      /* Corrupt year payload — try the legacy key before starting fresh. */
    }
  }

  const legacyRaw = await safeGet(LEGACY_STORAGE_KEY);
  if (legacyRaw !== null) {
    try {
      const legacy = sanitizeState(JSON.parse(legacyRaw));
      if (!isEmptyMonth(legacy)) {
        return { state: putMonth(EMPTY_YEAR, currentMonthKey(), legacy), migrated: true };
      }
    } catch {
      /* Unreadable legacy payload -> start fresh. */
    }
  }

  return { state: EMPTY_YEAR, migrated: false };
}

export function YearProvider({ children }: { children: ReactNode }) {
  const [year, setYear] = useState<YearState>(EMPTY_YEAR);
  const [ready, setReady] = useState(false);

  /* JSON of the most recent successful write, to skip redundant saves. */
  const lastSaved = useRef<string | null>(null);

  /* Initial load — runs once. */
  useEffect(() => {
    let cancelled = false;

    async function load(): Promise<void> {
      const { state, migrated } = await loadYear();
      if (cancelled) {
        return;
      }

      /* Mark what's already on disk so the save effect doesn't rewrite it. */
      const serialized = JSON.stringify(state);
      lastSaved.current = serialized;
      if (migrated) {
        /* Persist the migration right away so it runs exactly once. */
        AsyncStorage.setItem(YEAR_STORAGE_KEY, serialized).catch(() => {
          /* Quota failures are non-fatal; migration re-runs next launch. */
        });
      }
      setYear(state);
      setReady(true);
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, []);

  /* Persist on every change once loaded. */
  useEffect(() => {
    if (!ready) {
      return;
    }
    const serialized = JSON.stringify(year);
    if (serialized === lastSaved.current) {
      return;
    }
    lastSaved.current = serialized;
    AsyncStorage.setItem(YEAR_STORAGE_KEY, serialized).catch(() => {
      /* Quota/serialization failures are non-fatal; state stays in memory. */
    });
  }, [year, ready]);

  const updateMonth = useCallback(
    (key: MonthKey, updater: (state: BudgetState) => BudgetState) => {
      if (!isValidMonthKey(key)) {
        return;
      }
      setYear((prev) => {
        const next = updater(getMonth(prev, key));
        /* Drop months that become empty (e.g. reset) so a reload of the
           stored JSON produces exactly this same map. */
        return isEmptyMonth(next) ? removeMonth(prev, key) : putMonth(prev, key, next);
      });
    },
    [],
  );

  const value = useMemo(
    () => ({ ready, year, updateMonth }),
    [ready, year, updateMonth],
  );

  return <YearContext.Provider value={value}>{children}</YearContext.Provider>;
}

/** Whole-year access for the calendar screen. */
export function useYear(): UseYearResult {
  const { ready, year } = useYearContext();
  return { ready, year };
}

/**
 * One month's budget, with the same API `useBudget()` had.
 * The month is read fresh from context on every render, so edits made on
 * any screen are immediately visible here.
 */
export function useMonth(key: MonthKey): UseMonthResult {
  const { ready, year, updateMonth } = useYearContext();

  const state = getMonth(year, key);
  const summary = useMemo(() => summarize(state), [state]);

  const setBudget = useCallback(
    (value: number) => {
      updateMonth(key, (prev) => ({ ...prev, budget: roundCents(value) }));
    },
    [key, updateMonth],
  );

  const addExpense = useCallback(
    (name: string, cost: number, frequency: number): Expense | null => {
      const expense = createExpense(name, cost, frequency);
      if (!isValidExpense(expense)) {
        return null;
      }
      updateMonth(key, (prev) => ({ ...prev, expenses: [...prev.expenses, expense] }));
      return expense;
    },
    [key, updateMonth],
  );

  const editExpense = useCallback(
    (id: string, changes: ExpenseChanges) => {
      if (!isValidExpense(changes)) {
        return;
      }
      updateMonth(key, (prev) => ({
        ...prev,
        expenses: updateExpense(prev.expenses, id, changes),
      }));
    },
    [key, updateMonth],
  );

  const deleteExpense = useCallback(
    (id: string) => {
      updateMonth(key, (prev) => ({ ...prev, expenses: removeExpense(prev.expenses, id) }));
    },
    [key, updateMonth],
  );

  const reset = useCallback(() => {
    updateMonth(key, () => EMPTY_MONTH);
  }, [key, updateMonth]);

  return {
    ready,
    state,
    summary,
    setBudget,
    addExpense,
    editExpense,
    deleteExpense,
    reset,
  };
}
