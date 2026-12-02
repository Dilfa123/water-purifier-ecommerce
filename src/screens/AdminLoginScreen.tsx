import React from 'react';
import { RoleLoginView } from '../components/RoleLoginView';
import { USER_ROLES } from '../constants/roles';

interface AdminLoginScreenProps {
  onBack: () => void;
}

export function AdminLoginScreen({ onBack }: AdminLoginScreenProps) {
  return (
    <RoleLoginView
      role={USER_ROLES.ADMIN}
      eyebrow="ADMINISTRATION"
      title="Administrator Sign In"
      subtitle="Authorized administrators only. Admin accounts cannot be created via public registration."
      submitLabel="Sign In as Admin"
      infoMessage="Only users provisioned with role = ADMIN in Firestore can access dealer approvals."
      onBack={onBack}
    />
  );
}
