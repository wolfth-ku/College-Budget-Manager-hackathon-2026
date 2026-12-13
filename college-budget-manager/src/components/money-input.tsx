import { StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from './themed-text';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type MoneyInputProps = {
  label: string;
  /** Raw text as typed; parse with `parseAmount` from `@/lib/budget`. */
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  /** Validation message shown under the field when present. */
  error?: string | null;
};

/**
 * Currency field with a "$" prefix and a decimal-pad keyboard.
 * The parent owns the raw text so partially typed values (e.g. "15.")
 * are never reformatted out from under the user.
 */
export function MoneyInput({
  label,
  value,
  onChangeText,
  placeholder = '0.00',
  error,
}: MoneyInputProps) {
  const theme = useTheme();

  return (
    <View style={styles.container}>
      <ThemedText type="smallBold">{label}</ThemedText>
      <View
        style={[
          styles.inputRow,
          { backgroundColor: theme.backgroundSelected, borderColor: error ? theme.danger : 'transparent' },
        ]}>
        <ThemedText style={styles.prefix} themeColor="textSecondary">
          $
        </ThemedText>
        <TextInput
          style={[styles.input, { color: theme.text }]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={theme.textSecondary}
          keyboardType="decimal-pad"
          accessibilityLabel={label}
        />
      </View>
      {error ? (
        <ThemedText type="small" themeColor="danger">
          {error}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.one,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Spacing.two,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
  },
  prefix: {
    fontSize: 16,
    fontWeight: 600,
    marginRight: Spacing.one,
  },
  input: {
    flex: 1,
    paddingVertical: Spacing.two,
    fontSize: 16,
    fontWeight: 600,
  },
});
