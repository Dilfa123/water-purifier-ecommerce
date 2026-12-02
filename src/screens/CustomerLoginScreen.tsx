import React from 'react';
import { RoleLoginView } from '../components/RoleLoginView';
import { USER_ROLES } from '../constants/roles';

interface CustomerLoginScreenProps {
  onBack: () => void;
  onForgotPassword: () => void;
  onNavigateRegister: () => void;
}

export function CustomerLoginScreen({
  onBack,
  onForgotPassword,
  onNavigateRegister,
}: CustomerLoginScreenProps) {
  return (
    <RoleLoginView
      role={USER_ROLES.CUSTOMER}
      eyebrow="CUSTOMER PORTAL"
      title="Customer Sign In"
      subtitle="Sign in with your registered customer email and password."
      submitLabel="Sign In"
      onBack={onBack}
      onForgotPassword={onForgotPassword}
      onNavigateRegister={onNavigateRegister}
      registerPrompt="New customer? Create an account"
    />
  );
}
