import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { MoneyInput } from './money-input';
import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency, parseAmount, parseFrequency } from '@/lib/budget';

export type ExpenseFormInitial = {
  name: string;
  cost: string;
  frequency: string;
};

type ExpenseFormProps = {
  /** Button label: "Add expense" (default) or "Save changes" when editing. */
  submitLabel?: string;
  /** Prefilled values; pass `null`/omit for a blank add form. */
  initial?: ExpenseFormInitial | null;
  onSubmit: (name: string, cost: number, frequency: number) => void;
  /** Present in edit mode: shows a Cancel button instead of clearing fields. */
  onCancel?: () => void;
};

/**
 * Add/edit form for one expense: name, cost per occurrence, times per month.
 * Shows field-level errors on submit and a live "per month" preview.
 * Remount via `key` when switching between add and edit so fields reset.
 */
export function ExpenseForm({
  submitLabel = 'Add expense',
  initial,
  onSubmit,
  onCancel,
}: ExpenseFormProps) {
  const theme = useTheme();

  const [name, setName] = useState(initial?.name ?? '');
  const [cost, setCost] = useState(initial?.cost ?? '');
  const [frequency, setFrequency] = useState(initial?.frequency ?? '');

  const [nameError, setNameError] = useState<string | null>(null);
  const [costError, setCostError] = useState<string | null>(null);
  const [frequencyError, setFrequencyError] = useState<string | null>(null);

  /* Live preview: "$120.00 / month" once both fields parse. */
  const costValue = parseAmount(cost);
  const frequencyValue = parseFrequency(frequency);
  const preview =
    costValue !== null && costValue > 0 && frequencyValue !== null && frequencyValue >= 1
      ? formatCurrency(costValue * frequencyValue)
      : null;

  function handleSubmit() {
    const nameValue = name.trim();

    setNameError(nameValue.length > 0 ? null : 'Enter a name');
    setCostError(costValue !== null && costValue > 0 ? null : 'Enter an amount over $0');
    setFrequencyError(frequencyValue !== null && frequencyValue >= 1 ? null : 'Must be at least 1');

    if (
      nameValue.length === 0 ||
      costValue === null ||
      costValue <= 0 ||
      frequencyValue === null ||
      frequencyValue < 1
    ) {
      return;
    }

    onSubmit(nameValue, costValue, frequencyValue);

    /* Clear only in add mode so the user can enter another expense. */
    if (!onCancel) {
      setName('');
      setCost('');
      setFrequency('');
    }
  }

  const inputStyle = (error: string | null) => [
    styles.input,
    {
      color: theme.text,
      backgroundColor: theme.backgroundSelected,
      borderColor: error ? theme.danger : 'transparent',
    },
  ];

  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <View style={styles.field}>
        <ThemedText type="smallBold">Name</ThemedText>
        <TextInput
          style={inputStyle(nameError)}
          value={name}
          onChangeText={(text) => {
            setName(text);
            if (nameError) {
              setNameError(null);
            }
          }}
          placeholder="Gas"
          placeholderTextColor={theme.textSecondary}
          autoCapitalize="words"
          accessibilityLabel="Expense name"
        />
        {nameError ? (
          <ThemedText type="small" themeColor="danger">
            {nameError}
          </ThemedText>
        ) : null}
      </View>

      <MoneyInput
        label="Cost per time"
        value={cost}
        onChangeText={(text) => {
          setCost(text);
          if (costError) {
            setCostError(null);
          }
        }}
        error={costError}
      />

      <View style={styles.field}>
        <ThemedText type="smallBold">Times per month</ThemedText>
        <TextInput
          style={inputStyle(frequencyError)}
          value={frequency}
          onChangeText={(text) => {
            setFrequency(text);
            if (frequencyError) {
              setFrequencyError(null);
            }
          }}
          placeholder="4"
          placeholderTextColor={theme.textSecondary}
          keyboardType="decimal-pad"
          accessibilityLabel="Times per month"
        />
        {frequencyError ? (
          <ThemedText type="small" themeColor="danger">
            {frequencyError}
          </ThemedText>
        ) : null}
      </View>

      <View style={styles.footer}>
        <ThemedText type="small" themeColor="textSecondary">
          {preview ? `${preview} / month` : ' '}
        </ThemedText>
        <View style={styles.actions}>
          {onCancel ? (
            <Pressable
              accessibilityRole="button"
              onPress={onCancel}
              style={({ pressed }) => [styles.cancelButton, pressed && styles.pressed]}>
              <ThemedText type="smallBold" themeColor="textSecondary">
                Cancel
              </ThemedText>
            </Pressable>
          ) : null}
          <Pressable
            accessibilityRole="button"
            onPress={handleSubmit}
            style={({ pressed }) => [
              { backgroundColor: theme.accent },
              styles.submitButton,
              pressed && styles.pressed,
            ]}>
            <ThemedText type="smallBold" style={{ color: theme.onAccent }}>
              {submitLabel}
            </ThemedText>
          </Pressable>
        </View>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  field: {
    gap: Spacing.one,
  },
  input: {
    borderWidth: 1,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontSize: 16,
    fontWeight: 500,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.two,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  submitButton: {
    borderRadius: Spacing.two,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.four,
  },
  cancelButton: {
    borderRadius: Spacing.two,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  pressed: {
    opacity: 0.7,
  },
});
