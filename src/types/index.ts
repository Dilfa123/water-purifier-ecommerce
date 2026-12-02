import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'CUSTOMER' | 'DEALER' | 'ADMIN';

export type AccountStatus = 'ACTIVE' | 'PENDING' | 'REJECTED' | 'SUSPENDED';

export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  accountStatus: AccountStatus;
  createdAt: Timestamp | null;
}

export interface DealerApplication {
  userId: string;
  businessName: string;
  phone: string;
  email: string;
  approvalStatus: ApprovalStatus;
  createdAt: Timestamp | null;
}

export interface CustomerRegistrationInput {
  name: string;
  email: string;
  phone: string;
  password: string;
}

export interface DealerRegistrationInput {
  businessName: string;
  phone: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface ProfileUpdateInput {
  name: string;
  phone: string;
}

export interface AppUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  role: UserRole;
  createdAt?: string;
}

export type ServiceConnectionState = 'connected' | 'needs_configuration' | 'error';

export interface ServiceProbeResult {
  state: ServiceConnectionState;
  detail: string;
  code?: string;
}

export interface FirebaseStatus {
  isConfigured: boolean;
  isAppInitialized: boolean;
  isAuthInitialized: boolean;
  isFirestoreInitialized: boolean;
  isAsyncStorageAvailable: boolean;
  missingEnvKeys: string[];
  appName: string | null;
  projectId: string | null;
  errorMessage: string | null;
  checkedAt: string | null;
  authProbe: ServiceProbeResult;
  firestoreProbe: ServiceProbeResult;
}
