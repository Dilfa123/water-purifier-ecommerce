import React from 'react';
import { RoleLoginView } from '../components/RoleLoginView';
import { USER_ROLES } from '../constants/roles';

interface DealerLoginScreenProps {
  onBack: () => void;
  onForgotPassword: () => void;
  onNavigateRegister: () => void;
}

export function DealerLoginScreen({
  onBack,
  onForgotPassword,
  onNavigateRegister,
}: DealerLoginScreenProps) {
  return (
    <RoleLoginView
      role={USER_ROLES.DEALER}
      eyebrow="DEALER PORTAL"
      title="Dealer Sign In"
      subtitle="Sign in to check your application status or access wholesale pricing."
      submitLabel="Sign In as Dealer"
      infoMessage="Wholesale features remain locked until an authorized administrator approves your dealer application."
      onBack={onBack}
      onForgotPassword={onForgotPassword}
      onNavigateRegister={onNavigateRegister}
      registerPrompt="Not registered as a dealer? Apply here"
    />
  );
}
