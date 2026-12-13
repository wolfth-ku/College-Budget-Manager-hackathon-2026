import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { type BudgetState, formatCurrency } from '@/lib/budget';
import { type MonthKey, isEmptyMonth, leftoverForMonth, monthLabel, monthTitle } from '@/lib/year';

type MonthCardProps = {
  monthKey: MonthKey;
  /** The month's budget, or `EMPTY_MONTH` when it has no data. */
  state: BudgetState;
  /** Outlined in the accent color — the month being viewed today. */
  isCurrent?: boolean;
  onPress: () => void;
};

/**
 * One month in the 12-month calendar grid: name, money left over
 * (green when positive, red when over budget), and the budget beneath.
 * Months without data show a dimmed "—".
 */
export function MonthCard({ monthKey, state, isCurrent = false, onPress }: MonthCardProps) {
  const theme = useTheme();
  const hasData = !isEmptyMonth(state);
  const remaining = leftoverForMonth(state);
  const amountColor = remaining < 0 ? theme.danger : theme.success;

  const accessibilityLabel = hasData
    ? `${monthTitle(monthKey)}, ${
        remaining < 0 ? 'over budget by' : 'money left over'
      } ${formatCurrency(Math.abs(remaining))}, budget ${formatCurrency(state.budget)}`
    : `${monthTitle(monthKey)}, no data yet`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${accessibilityLabel}. Edit this month.`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <ThemedView
        type="backgroundElement"
        style={[styles.inner, isCurrent && { borderColor: theme.accent, borderWidth: 1 }]}>
        <ThemedText
          type="small"
          themeColor={isCurrent ? 'accent' : 'textSecondary'}
          numberOfLines={1}>
          {monthLabel(monthKey)}
        </ThemedText>

        <ThemedText
          style={[styles.amount, { color: hasData ? amountColor : theme.textSecondary }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}>
          {hasData ? formatCurrency(remaining) : '—'}
        </ThemedText>

        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={styles.budget}>
          {hasData ? formatCurrency(state.budget) : 'No data'}
        </ThemedText>
      </ThemedView>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    /* 3 per row inside the grid's wrapping, gap-aware flex basis. */
    flexBasis: '30%',
    flexGrow: 1,
  },
  pressed: {
    opacity: 0.6,
  },
  inner: {
    gap: Spacing.half,
    minHeight: 76,
    padding: Spacing.two,
    borderRadius: Spacing.two,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  amount: {
    fontSize: 15,
    fontWeight: 700,
  },
  budget: {
    fontSize: 11,
    lineHeight: 14,
  },
});
