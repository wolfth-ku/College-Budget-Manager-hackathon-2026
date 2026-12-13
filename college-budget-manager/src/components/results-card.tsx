import { StyleSheet, View } from 'react-native';

import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { type BudgetSummary, formatCurrency } from '@/lib/budget';

type ResultsCardProps = {
  summary: BudgetSummary;
};

/**
 * Budget vs. expenses vs. money left over.
 * The leftover turns green when positive and red with an
 * "Over budget by $X" note when negative.
 */
export function ResultsCard({ summary }: ResultsCardProps) {
  const theme = useTheme();
  const leftoverColor = summary.overBudget ? theme.danger : theme.success;

  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <ThemedText type="smallBold" themeColor="textSecondary">
        Results
      </ThemedText>

      <View style={styles.row}>
        <ThemedText themeColor="textSecondary">Monthly budget</ThemedText>
        <ThemedText>{formatCurrency(summary.budget)}</ThemedText>
      </View>

      <View style={styles.row}>
        <ThemedText themeColor="textSecondary">Total expenses</ThemedText>
        <ThemedText>{formatCurrency(summary.totalExpenses)}</ThemedText>
      </View>

      <View style={styles.divider} />

      <View style={styles.row}>
        <ThemedText type="smallBold">Money left over</ThemedText>
        <ThemedText style={[styles.leftover, { color: leftoverColor }]}>
          {formatCurrency(summary.leftover)}
        </ThemedText>
      </View>

      {summary.overBudget ? (
        <ThemedText type="small" themeColor="danger">
          Over budget by {formatCurrency(Math.abs(summary.leftover))}
        </ThemedText>
      ) : null}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.two,
    padding: Spacing.four,
    borderRadius: Spacing.three,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.two,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(128, 128, 128, 0.25)',
    marginVertical: Spacing.one,
  },
  leftover: {
    fontSize: 28,
    fontWeight: 700,
  },
});
