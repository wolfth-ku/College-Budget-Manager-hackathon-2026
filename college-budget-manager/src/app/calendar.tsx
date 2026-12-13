import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Link, router } from 'expo-router';

import { MonthCard } from '@/components/month-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useYear } from '@/hooks/use-year';
import { formatCurrency } from '@/lib/budget';
import {
  currentMonthKey,
  getMonth,
  monthsOfYear,
  yearSummary,
} from '@/lib/year';

/**
 * 12-month calendar: the year's leftovers at a glance.
 *
 * Header shows the year switcher plus the summed leftover for the year;
 * the grid shows each month's leftover (green/red). Tapping a month
 * opens the budget calculator for that month.
 */
export default function CalendarScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { ready, year } = useYear();

  const [viewYear, setViewYear] = useState(() => new Date().getFullYear());

  if (!ready) {
    return (
      <ThemedView style={styles.loading}>
        <ThemedText themeColor="textSecondary">Loading your year…</ThemedText>
      </ThemedView>
    );
  }

  const summary = yearSummary(year, viewYear);
  const todayKey = currentMonthKey();
  const hasData = summary.monthsTracked > 0;
  const totalColor = !hasData
    ? theme.textSecondary
    : summary.totalLeftover < 0
      ? theme.danger
      : theme.success;

  function openMonth(key: string) {
    router.push({ pathname: '/', params: { month: key } });
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + Spacing.four, paddingBottom: insets.bottom + Spacing.six },
        ]}
        keyboardShouldPersistTaps="handled">
        <View style={styles.inner}>
          {/* Header */}
          <View style={styles.headerRow}>
            <View style={styles.headerText}>
              <ThemedText type="subtitle">12-Month Calendar</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Money left over in each month of {viewYear}.
              </ThemedText>
            </View>
            <Link href="/" style={[styles.backLink, { color: theme.accent }]}>
              Budget
            </Link>
          </View>

          {/* Year switcher */}
          <View style={styles.yearRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Show ${viewYear - 1}`}
              onPress={() => setViewYear((y) => y - 1)}
              hitSlop={12}
              style={({ pressed }) => pressed && styles.pressed}>
              <ThemedText type="subtitle" style={[styles.arrow, { color: theme.accent }]}>
                ‹
              </ThemedText>
            </Pressable>
            <ThemedText type="title" style={styles.yearLabel}>
              {viewYear}
            </ThemedText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Show ${viewYear + 1}`}
              onPress={() => setViewYear((y) => y + 1)}
              hitSlop={12}
              style={({ pressed }) => pressed && styles.pressed}>
              <ThemedText type="subtitle" style={[styles.arrow, { color: theme.accent }]}>
                ›
              </ThemedText>
            </Pressable>
          </View>

          {/* Year summary */}
          <ThemedView type="backgroundElement" style={styles.summaryCard}>
            <View style={styles.summaryRow}>
              <ThemedText themeColor="textSecondary">Money left over</ThemedText>
              <ThemedText style={[styles.summaryAmount, { color: totalColor }]}>
                {hasData ? formatCurrency(summary.totalLeftover) : '—'}
              </ThemedText>
            </View>
            <View style={styles.divider} />
            <View style={styles.summaryRow}>
              <ThemedText type="small" themeColor="textSecondary">
                {summary.monthsTracked} of 12 months tracked
              </ThemedText>
              <ThemedText
                type="small"
                themeColor={summary.monthsOverBudget > 0 ? 'danger' : 'textSecondary'}>
                {summary.monthsOverBudget > 0
                  ? `${summary.monthsOverBudget} over budget`
                  : 'None over budget'}
              </ThemedText>
            </View>
            {!hasData ? (
              <ThemedText type="small" themeColor="textSecondary">
                Tap a month below to enter its budget.
              </ThemedText>
            ) : null}
          </ThemedView>

          {/* 3 x 4 month grid */}
          <View style={styles.grid}>
            {monthsOfYear(viewYear).map((key) => (
              <MonthCard
                key={key}
                monthKey={key}
                state={getMonth(year, key)}
                isCurrent={key === todayKey}
                onPress={() => openMonth(key)}
              />
            ))}
          </View>
        </View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: Spacing.four,
  },
  inner: {
    gap: Spacing.four,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  headerText: {
    gap: Spacing.one,
    flexShrink: 1,
  },
  backLink: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 30, /* Matches ThemedText link sizing. */
  },
  yearRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.four,
  },
  arrow: {
    fontSize: 36,
    lineHeight: 44,
    fontWeight: '600',
  },
  yearLabel: {
    fontSize: 40,
    lineHeight: 48,
    minWidth: 150,
    textAlign: 'center',
  },
  summaryCard: {
    gap: Spacing.two,
    padding: Spacing.four,
    borderRadius: Spacing.three,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  summaryAmount: {
    fontSize: 28,
    fontWeight: 700,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(128, 128, 128, 0.25)',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  pressed: {
    opacity: 0.6,
  },
});
