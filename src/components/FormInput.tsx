import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { COLORS } from '../constants/theme';

interface FormInputProps extends Omit<TextInputProps, 'style'> {
  label: string;
  error?: string | null;
  isPassword?: boolean;
}

export function FormInput({
  label,
  error,
  isPassword = false,
  ...inputProps
}: FormInputProps) {
  const [hidden, setHidden] = useState(isPassword);

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputRow, error ? styles.inputErrorBorder : null]}>
        <TextInput
          style={styles.input}
          placeholderTextColor="#94A3B8"
          secureTextEntry={isPassword ? hidden : false}
          autoCapitalize={isPassword ? 'none' : inputProps.autoCapitalize}
          {...inputProps}
        />
        {isPassword && (
          <Pressable
            onPress={() => setHidden((prev) => !prev)}
            style={styles.toggle}
            accessibilityRole="button"
          >
            <Text style={styles.toggleText}>{hidden ? 'Show' : 'Hide'}</Text>
          </Pressable>
        )}
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
  },
  inputErrorBorder: {
    borderColor: COLORS.error,
  },
  input: {
    flex: 1,
    paddingVertical: 11,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  toggle: {
    paddingLeft: 10,
    paddingVertical: 8,
  },
  toggleText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },
  errorText: {
    fontSize: 12,
    color: COLORS.error,
  },
});
