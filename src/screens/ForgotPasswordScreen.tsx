import React, { useState } from 'react';
import { AuthLayout } from '../components/AuthLayout';
import { FeedbackBanner } from '../components/FeedbackBanner';
import { FormInput } from '../components/FormInput';
import { PrimaryButton } from '../components/PrimaryButton';
import { useAuth } from '../hooks/useAuth';
import { validateEmail } from '../utils/validation';

interface ForgotPasswordScreenProps {
  onBack: () => void;
}

export function ForgotPasswordScreen({ onBack }: ForgotPasswordScreenProps) {
  const { resetPassword, isSubmitting } = useAuth();
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleReset = async () => {
    const err = validateEmail(email);
    setEmailError(err);
    setSubmitError(null);
    setSuccessMessage(null);

    if (err) {
      return;
    }

    try {
      await resetPassword(email);
      setSuccessMessage(
        'If an account exists for that email, a password reset link has been sent.'
      );
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : 'Unable to send reset email.'
      );
    }
  };

  return (
    <AuthLayout
      eyebrow="ACCOUNT RECOVERY"
      title="Forgot Password"
      subtitle="Enter your registered email address to receive a Firebase password reset link."
      onBack={onBack}
    >
      <FeedbackBanner message={submitError} variant="error" />
      <FeedbackBanner message={successMessage} variant="success" />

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

      <PrimaryButton
        title="Send Reset Link"
        onPress={() => void handleReset()}
        loading={isSubmitting}
      />
    </AuthLayout>
  );
}
