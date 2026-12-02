import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../constants/theme';

interface FeedbackBannerProps {
  message: string | null;
  variant?: 'error' | 'success' | 'info';
}

export function FeedbackBanner({
  message,
  variant = 'error',
}: FeedbackBannerProps) {
  if (!message) {
    return null;
  }

  const palette =
    variant === 'success'
      ? { bg: COLORS.successBg, border: COLORS.success, text: COLORS.success }
      : variant === 'info'
        ? { bg: COLORS.primaryLight, border: COLORS.primary, text: COLORS.primary }
        : { bg: COLORS.errorBg, border: COLORS.error, text: COLORS.error };

  return (
    <View
      style={[
        styles.banner,
        { backgroundColor: palette.bg, borderColor: palette.border },
      ]}
    >
      <Text style={[styles.text, { color: palette.text }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  text: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
  },
});
