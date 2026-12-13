import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Link, useLocalSearchParams } from 'expo-router';

import { CommonExpenses } from '@/components/common-expenses';
import { type ExpenseFormInitial, ExpenseForm } from '@/components/expense-form';
import { ExpenseList } from '@/components/expense-list';
import { MoneyInput } from '@/components/money-input';
import { ResultsCard } from '@/components/results-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useMonth, useYear } from '@/hooks/use-year';
import { type Expense, formatCurrency, parseAmount } from '@/lib/budget';
import { type CommonExpense, currentMonthKey, isValidMonthKey, monthTitle, mostCommonExpenses } from '@/lib/year';

/**
 * The whole calculator on one scrollable screen:
 * budget -> expenses (with a live per-month total) -> money left over.
 *
 * Edits the month named by the `month` query param (tapped on the
 * calendar), falling back to the current month on a plain visit.
 */
export default function BudgetScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();

  const params = useLocalSearchParams<{ month?: string }>();
  const monthKey =
    typeof params.month === 'string' && isValidMonthKey(params.month)
      ? params.month
      : currentMonthKey();

  const { ready, state, summary, setBudget, addExpense, editExpense, deleteExpense } =
    useMonth(monthKey);
  const { year } = useYear();

  const [budgetText, setBudgetText] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  /* Values a chip tap puts into the add form; the nonce forces a remount
     even when the same chip is tapped twice in a row. */
  const [prefill, setPrefill] = useState<ExpenseFormInitial | null>(null);
  const [prefillNonce, setPrefillNonce] = useState(0);

  const scrollViewRef = useRef<ScrollViewInstance>(null);
  const formY = useRef(0);
  /* Which month's budget currently fills the text field. */
  const syncedMonth = useRef<string | null>(null);

  /* Fill the budget field whenever the active month changes (including
     the first load), and drop any edit carried over from another month. */
  useEffect(() => {
    if (!ready || syncedMonth.current === monthKey) {
      return;
    }
    syncedMonth.current = monthKey;
    setBudgetText(state.budget === 0 ? '' : String(state.budget));
    setEditingId(null);
  }, [ready, monthKey, state.budget]);

  function handleBudgetChange(text: string) {
    setBudgetText(text);
    const parsed = parseAmount(text);
    if (parsed !== null) {
      setBudget(parsed);
    }
  }

  const budgetTextTrimmed = budgetText.trim();
  const budgetParsed = budgetTextTrimmed === '' ? null : parseAmount(budgetText);
  const budgetError = budgetTextTrimmed !== '' && budgetParsed === null ? 'Enter a valid amount' : null;

  const editing = editingId ? state.expenses.find((e) => e.id === editingId) ?? null : null;

  /* History-derived suggestions, minus names already in this month's expenses
     so a suggestion disappears once you've added it. */
  const suggestions = useMemo(
    () =>
      mostCommonExpenses(year, 6).filter(
        (suggestion) =>
          !state.expenses.some(
            (expense) => expense.name.trim().toLowerCase() === suggestion.name.toLowerCase(),
          ),
      ),
    [year, state.expenses],
  );

  function handleFormSubmit(name: string, cost: number, frequency: number) {
    /* Drop any chip prefill so a later remount can't resurrect stale values. */
    setPrefill(null);
    if (editingId) {
      editExpense(editingId, { name, cost, frequency });
      setEditingId(null);
    } else {
      addExpense(name, cost, frequency);
    }
  }

  function handleEdit(expense: Expense) {
    Keyboard.dismiss();
    setPrefill(null);
    setEditingId(expense.id);
    /* The form sits above the list — bring it into view. */
    requestAnimationFrame(() => {
      scrollViewRef.current?.scrollTo({
        y: Math.max(formY.current - Spacing.four, 0),
        animated: true,
      });
    });
  }

  /* Chip tap: swap out of edit mode, fill the add form, scroll it into view. */
  function handleSuggestion(suggestion: CommonExpense) {
    Keyboard.dismiss();
    setEditingId(null);
    setPrefillNonce((n) => n + 1);
    setPrefill({
      name: suggestion.name,
      cost: String(suggestion.cost),
      frequency: String(suggestion.frequency),
    });
    requestAnimationFrame(() => {
      scrollViewRef.current?.scrollTo({
        y: Math.max(formY.current - Spacing.four, 0),
        animated: true,
      });
    });
  }

  function handleDelete(id: string) {
    if (editingId === id) {
      setEditingId(null);
    }
    deleteExpense(id);
  }

  if (!ready) {
    return (
      <ThemedView style={styles.loading}>
        <ThemedText themeColor="textSecondary">Loading your budget…</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView
          ref={scrollViewRef}
          style={styles.flex}
          contentContainerStyle={[
            styles.content,
            { paddingTop: insets.top + Spacing.four },
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag">
          <View style={styles.inner}>
            {/* Header */}
            <View style={styles.header}>
              <ThemedText type="subtitle">Monthly Budget</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Enter your budget and expenses for the month to see what&apos;s left over.
              </ThemedText>
              <View style={styles.editingRow}>
                <ThemedText type="smallBold" themeColor="textSecondary">
                  Editing: {monthTitle(monthKey)}
                </ThemedText>
                <Link href="/calendar" style={[styles.changeLink, { color: theme.accent }]}>
                  Change
                </Link>
              </View>
            </View>

            {/* 1. Budget */}
            <View style={styles.section}>
              <MoneyInput
                label="Monthly budget"
                value={budgetText}
                onChangeText={handleBudgetChange}
                placeholder="1500.00"
                error={budgetError}
              />
            </View>

            {/* 2. Expenses */}
            <View
              style={styles.section}
              onLayout={(e) => {
                formY.current = e.nativeEvent.layout.y;
              }}>
              <ThemedText type="smallBold" themeColor="textSecondary">
                Expenses
              </ThemedText>

              {/* Suggestions from past months; hidden while editing so a
                  stray tap can't discard an in-progress edit. */}
              {editingId === null ? (
                <CommonExpenses suggestions={suggestions} onSelect={handleSuggestion} />
              ) : null}

              <ExpenseForm
                key={editingId ?? (prefill ? `prefill-${prefillNonce}` : 'add')}
                submitLabel={editing ? 'Save changes' : 'Add expense'}
                initial={
                  editing
                    ? {
                        name: editing.name,
                        cost: String(editing.cost),
                        frequency: String(editing.frequency),
                      }
                    : prefill
                }
                onSubmit={handleFormSubmit}
                onCancel={editing ? () => setEditingId(null) : undefined}
              />

              <ExpenseList
                expenses={state.expenses}
                editingId={editingId}
                onEdit={handleEdit}
                onDelete={handleDelete}
              />

              {state.expenses.length > 0 ? (
                <View style={styles.totalRow}>
                  <ThemedText type="smallBold">Total expenses</ThemedText>
                  <ThemedText type="smallBold">
                    {formatCurrency(summary.totalExpenses)}
                  </ThemedText>
                </View>
              ) : null}
            </View>

            {/* 3. Results — only once a budget has been entered */}
            {budgetParsed !== null ? <ResultsCard summary={summary} /> : null}

            {/* 4. Jump to the year overview */}
            <View style={styles.section}>
              <Link href="/calendar" style={[styles.calendarLink, { color: theme.accent }]}>
                12-month calendar →
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.six,
  },
  inner: {
    gap: Spacing.five,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  header: {
    gap: Spacing.one,
  },
  editingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  changeLink: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 30, /* Matches ThemedText link sizing. */
  },
  calendarLink: {
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 24,
  },
  section: {
    gap: Spacing.three,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(128, 128, 128, 0.25)',
    paddingTop: Spacing.two,
  },
});
