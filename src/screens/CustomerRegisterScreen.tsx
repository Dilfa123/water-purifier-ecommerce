import React, { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { AuthLayout } from '../components/AuthLayout';
import { FeedbackBanner } from '../components/FeedbackBanner';
import { FormInput } from '../components/FormInput';
import { PrimaryButton } from '../components/PrimaryButton';
import { COLORS } from '../constants/theme';
import { useAuth } from '../hooks/useAuth';
import {
  validateEmail,
  validatePassword,
  validatePhone,
  validateRequiredText,
} from '../utils/validation';

interface CustomerRegisterScreenProps {
  onBack: () => void;
  onNavigateLogin: () => void;
}

export function CustomerRegisterScreen({
  onBack,
  onNavigateLogin,
}: CustomerRegisterScreenProps) {
  const { registerCustomer, isSubmitting } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleRegister = async () => {
    const nextErrors: Record<string, string | null> = {
      name: validateRequiredText(name, 'Full name'),
      email: validateEmail(email),
      phone: validatePhone(phone),
      password: validatePassword(password, true),
      confirmPassword:
        confirmPassword !== password ? 'Passwords do not match.' : null,
    };

    setErrors(nextErrors);
    setSubmitError(null);

    if (Object.values(nextErrors).some(Boolean)) {
      return;
    }

    try {
      await registerCustomer({ name, email, phone, password });
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : 'Customer registration failed.'
      );
    }
  };

  return (
    <AuthLayout
      eyebrow="CUSTOMER PORTAL"
      title="Create Customer Account"
      subtitle="Register to shop water purifiers and book service visits."
      onBack={onBack}
    >
      <FeedbackBanner message={submitError} variant="error" />

      <FormInput
        label="Full Name"
        placeholder="Rahul Sharma"
        value={name}
        onChangeText={setName}
        autoCapitalize="words"
        error={errors.name}
      />

      <FormInput
        label="Email Address"
        placeholder="rahul@example.com"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        error={errors.email}
      />

      <FormInput
        label="Phone Number"
        placeholder="9876543210"
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
        error={errors.phone}
      />

      <FormInput
        label="Password"
        placeholder="Minimum 6 characters"
        value={password}
        onChangeText={setPassword}
        isPassword
        error={errors.password}
      />

      <FormInput
        label="Confirm Password"
        placeholder="Re-enter password"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        isPassword
        error={errors.confirmPassword}
      />

      <PrimaryButton
        title="Create Account"
        onPress={() => void handleRegister()}
        loading={isSubmitting}
      />

      <Pressable
        onPress={onNavigateLogin}
        style={styles.linkCenter}
        accessibilityRole="button"
      >
        <Text style={styles.linkText}>Already have a customer account? Sign in</Text>
      </Pressable>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  linkCenter: {
    alignItems: 'center',
    paddingTop: 4,
  },
  linkText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },
});
