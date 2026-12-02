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

interface DealerRegisterScreenProps {
  onBack: () => void;
  onNavigateLogin: () => void;
}

export function DealerRegisterScreen({
  onBack,
  onNavigateLogin,
}: DealerRegisterScreenProps) {
  const { registerDealer, isSubmitting } = useAuth();
  const [businessName, setBusinessName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleRegister = async () => {
    const nextErrors: Record<string, string | null> = {
      businessName: validateRequiredText(businessName, 'Business name'),
      phone: validatePhone(phone),
      email: validateEmail(email),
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
      await registerDealer({ businessName, phone, email, password });
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : 'Dealer registration failed.'
      );
    }
  };

  return (
    <AuthLayout
      eyebrow="DEALER PORTAL"
      title="Dealer Application"
      subtitle="Submit your business details. Applications start in PENDING status until admin review."
      onBack={onBack}
    >
      <FeedbackBanner
        message="New dealer accounts are created with PENDING status and cannot access wholesale functionality until approved."
        variant="info"
      />
      <FeedbackBanner message={submitError} variant="error" />

      <FormInput
        label="Business Name"
        placeholder="AquaPure Distributors Pvt Ltd"
        value={businessName}
        onChangeText={setBusinessName}
        autoCapitalize="words"
        error={errors.businessName}
      />

      <FormInput
        label="Contact Phone"
        placeholder="9876543210"
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
        error={errors.phone}
      />

      <FormInput
        label="Business Email"
        placeholder="orders@aquapuredist.com"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        error={errors.email}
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
        title="Submit Dealer Application"
        onPress={() => void handleRegister()}
        loading={isSubmitting}
      />

      <Pressable
        onPress={onNavigateLogin}
        style={styles.linkCenter}
        accessibilityRole="button"
      >
        <Text style={styles.linkText}>Already applied? Sign in to check status</Text>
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
