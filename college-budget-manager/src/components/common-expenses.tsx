import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from './themed-text';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency } from '@/lib/budget';
import { type CommonExpense } from '@/lib/year';

type CommonExpensesProps = {
  /** History-derived suggestions, already filtered against the current month. */
  suggestions: CommonExpense[];
  /** Prefill the expense form with this suggestion. */
  onSelect: (expense: CommonExpense) => void;
};

/**
 * Horizontal chip row of the user's most frequent expenses from past months.
 * Renders nothing when there is no history, so new users see no change.
 */
export function CommonExpenses({ suggestions, onSelect }: CommonExpensesProps) {
  const theme = useTheme();

  if (suggestions.length === 0) {
    return null;
  }

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <ThemedText type="smallBold" themeColor="textSecondary">
          Common expenses
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          From your past months — tap one to fill the form.
        </ThemedText>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
        keyboardShouldPersistTaps="handled">
        {suggestions.map((suggestion) => (
          <Pressable
            key={suggestion.name.toLowerCase()}
            accessibilityRole="button"
            accessibilityLabel={`Fill form with ${suggestion.name}`}
            onPress={() => onSelect(suggestion)}
            style={({ pressed }) => [
              styles.chip,
              { backgroundColor: theme.backgroundSelected },
              pressed && { borderColor: theme.accent, opacity: 0.8 },
            ]}>
            <ThemedText type="smallBold" numberOfLines={1} style={styles.chipName}>
              {suggestion.name}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {formatCurrency(suggestion.cost)} × {suggestion.frequency} / mo
            </ThemedText>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.two,
  },
  header: {
    gap: Spacing.half,
  },
  chips: {
    gap: Spacing.two,
    paddingRight: Spacing.four, /* Room for the last chip past the edge. */
  },
  chip: {
    gap: Spacing.half,
    maxWidth: 180,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.two,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  chipName: {
    flexShrink: 1,
  },
});
