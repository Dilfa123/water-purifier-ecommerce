import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { COLORS } from '../constants/theme';
import { ScreenHeader } from './ScreenHeader';

interface AuthLayoutProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  onBack?: () => void;
  children: React.ReactNode;
}

export function AuthLayout({
  eyebrow,
  title,
  subtitle,
  onBack,
  children,
}: AuthLayoutProps) {
  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <ScreenHeader
          eyebrow={eyebrow}
          title={title}
          subtitle={subtitle}
          onBack={onBack}
        />
        <View style={styles.card}>{children}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 52,
    paddingBottom: 32,
    gap: 18,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 14,
  },
});
