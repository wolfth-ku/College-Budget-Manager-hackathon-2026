import { Alert, Platform, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { type Expense, formatCurrency, monthlyCost } from '@/lib/budget';

type ExpenseListProps = {
  expenses: Expense[];
  /** Row highlighted while it's being edited in the form. */
  editingId?: string | null;
  onEdit: (expense: Expense) => void;
  onDelete: (id: string) => void;
};

/** Rows of expenses with their monthly subtotal plus edit/delete actions. */
export function ExpenseList({ expenses, editingId, onEdit, onDelete }: ExpenseListProps) {
  const theme = useTheme();

  if (expenses.length === 0) {
    return (
      <ThemedText type="small" themeColor="textSecondary">
        No expenses yet — add your first one above.
      </ThemedText>
    );
  }

  /* RNW has no Alert; delete immediately on web, confirm on native. */
  function confirmDelete(expense: Expense) {
    if (Platform.OS === 'web') {
      onDelete(expense.id);
      return;
    }
    Alert.alert('Delete expense?', `Remove "${expense.name}" from this month?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => onDelete(expense.id) },
    ]);
  }

  return (
    <View style={styles.list}>
      {expenses.map((expense) => {
        const isEditing = expense.id === editingId;
        return (
          <ThemedView
            key={expense.id}
            type="backgroundElement"
            style={[
              styles.row,
              isEditing && { borderColor: theme.accent, borderWidth: 1 },
            ]}>
            <View style={styles.info}>
              <ThemedText type="smallBold">{expense.name}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {formatCurrency(expense.cost)} × {expense.frequency} / month
              </ThemedText>
            </View>

            <View style={styles.right}>
              <ThemedText type="smallBold">{formatCurrency(monthlyCost(expense))}</ThemedText>
              <View style={styles.actions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Edit ${expense.name}`}
                  onPress={() => onEdit(expense)}
                  hitSlop={8}
                  style={({ pressed }) => pressed && styles.pressed}>
                  <ThemedText type="small" style={{ color: theme.accent }}>
                    Edit
                  </ThemedText>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Delete ${expense.name}`}
                  onPress={() => confirmDelete(expense)}
                  hitSlop={8}
                  style={({ pressed }) => pressed && styles.pressed}>
                  <ThemedText type="small" themeColor="danger">
                    Delete
                  </ThemedText>
                </Pressable>
              </View>
            </View>
          </ThemedView>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Spacing.two,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  info: {
    gap: Spacing.half,
    flexShrink: 1,
  },
  right: {
    alignItems: 'flex-end',
    gap: Spacing.one,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  pressed: {
    opacity: 0.6,
  },
});
