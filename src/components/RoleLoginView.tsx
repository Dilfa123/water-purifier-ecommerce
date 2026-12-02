import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../constants/theme';
import { useAuth } from '../hooks/useAuth';
import { UserRole } from '../types';
import { validateEmail, validatePassword } from '../utils/validation';
import { AuthLayout } from './AuthLayout';
import { FeedbackBanner } from './FeedbackBanner';
import { FormInput } from './FormInput';
import { PrimaryButton } from './PrimaryButton';

interface RoleLoginViewProps {
  role: UserRole;
  eyebrow: string;
  title: string;
  subtitle: string;
  submitLabel: string;
  infoMessage?: string;
  onBack: () => void;
  onForgotPassword?: () => void;
  onNavigateRegister?: () => void;
  registerPrompt?: string;
}

export function RoleLoginView({
  role,
  eyebrow,
  title,
  subtitle,
  submitLabel,
  infoMessage,
  onBack,
  onForgotPassword,
  onNavigateRegister,
  registerPrompt,
}: RoleLoginViewProps) {
  const { loginAsRole, isSubmitting } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleSubmit = async () => {
    const nextEmailError = validateEmail(email);
    const nextPasswordError = validatePassword(password, false);
    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);
    setSubmitError(null);

    if (nextEmailError || nextPasswordError) {
      return;
    }

    try {
      await loginAsRole({ email, password }, role);
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : 'Unable to sign in.'
      );
    }
  };

  return (
    <AuthLayout
      eyebrow={eyebrow}
      title={title}
      subtitle={subtitle}
      onBack={onBack}
    >
      {infoMessage ? <FeedbackBanner message={infoMessage} variant="info" /> : null}
      <FeedbackBanner message={submitError} variant="error" />

      <FormInput
        label="Email Address"
        placeholder="name@example.com"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        error={emailError}
      />

      <FormInput
        label="Password"
        placeholder="Enter your password"
        value={password}
        onChangeText={setPassword}
        isPassword
        error={passwordError}
      />

      {onForgotPassword ? (
        <Pressable
          onPress={onForgotPassword}
          style={styles.linkRight}
          accessibilityRole="button"
        >
          <Text style={styles.linkText}>Forgot password?</Text>
        </Pressable>
      ) : null}

      <PrimaryButton
        title={submitLabel}
        onPress={() => void handleSubmit()}
        loading={isSubmitting}
      />

      {onNavigateRegister && registerPrompt ? (
        <View style={styles.footerRow}>
          <Pressable onPress={onNavigateRegister} accessibilityRole="button">
            <Text style={styles.linkText}>{registerPrompt}</Text>
          </Pressable>
        </View>
      ) : null}
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  linkRight: {
    alignSelf: 'flex-end',
  },
  linkText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },
  footerRow: {
    alignItems: 'center',
    paddingTop: 4,
  },
});
