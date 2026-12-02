import { onAuthStateChanged, User } from 'firebase/auth';
import React, {
  createContext,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { auth } from '../config/firebase';
import { USER_ROLES } from '../constants/roles';
import {
  fetchUserSession,
  loginWithRole,
  logoutAccount,
  registerCustomerAccount,
  registerDealerAccount,
  sendPasswordReset,
  updateOwnUserProfile,
  UserSessionData,
} from '../services/authService';
import {
  CustomerRegistrationInput,
  DealerApplication,
  DealerRegistrationInput,
  LoginInput,
  ProfileUpdateInput,
  UserProfile,
  UserRole,
} from '../types';

export interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  dealerApplication: DealerApplication | null;
  isHydrating: boolean;
  isSubmitting: boolean;
  sessionError: string | null;
  refreshSession: () => Promise<void>;
  registerCustomer: (input: CustomerRegistrationInput) => Promise<void>;
  registerDealer: (input: DealerRegistrationInput) => Promise<void>;
  loginAsRole: (input: LoginInput, role: UserRole) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updateProfile: (input: ProfileUpdateInput) => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [dealerApplication, setDealerApplication] =
    useState<DealerApplication | null>(null);
  const [isHydrating, setIsHydrating] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sessionError, setSessionError] = useState<string | null>(null);

  // Prevents onAuthStateChanged from reading Firestore before registration batch commits.
  const transactionInFlightRef = useRef(false);

  const applySession = useCallback((session: UserSessionData | null) => {
    setProfile(session?.profile ?? null);
    setDealerApplication(session?.dealerApplication ?? null);
  }, []);

  const refreshSession = useCallback(async () => {
    if (!auth?.currentUser) {
      applySession(null);
      return;
    }
    try {
      setSessionError(null);
      const session = await fetchUserSession(auth.currentUser.uid);
      applySession(session);
    } catch (error) {
      setSessionError(
        error instanceof Error ? error.message : 'Failed to load account profile.'
      );
    }
  }, [applySession]);

  useEffect(() => {
    if (!auth) {
      setIsHydrating(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (transactionInFlightRef.current) {
        return;
      }

      setFirebaseUser(user);

      if (!user) {
        applySession(null);
        setSessionError(null);
        setIsHydrating(false);
        return;
      }

      setIsHydrating(true);
      try {
        setSessionError(null);
        const session = await fetchUserSession(user.uid);
        applySession(session);
      } catch (error) {
        setSessionError(
          error instanceof Error ? error.message : 'Failed to restore session.'
        );
      } finally {
        setIsHydrating(false);
      }
    });

    return unsubscribe;
  }, [applySession]);

  const runAuthTransaction = useCallback(
    async (task: () => Promise<UserSessionData>) => {
      transactionInFlightRef.current = true;
      setIsSubmitting(true);
      setSessionError(null);
      try {
        const session = await task();
        setFirebaseUser(auth?.currentUser ?? null);
        applySession(session);
      } finally {
        transactionInFlightRef.current = false;
        setIsSubmitting(false);
      }
    },
    [applySession]
  );

  const registerCustomer = useCallback(
    async (input: CustomerRegistrationInput) => {
      await runAuthTransaction(() => registerCustomerAccount(input));
    },
    [runAuthTransaction]
  );

  const registerDealer = useCallback(
    async (input: DealerRegistrationInput) => {
      await runAuthTransaction(() => registerDealerAccount(input));
    },
    [runAuthTransaction]
  );

  const loginAsRole = useCallback(
    async (input: LoginInput, role: UserRole) => {
      await runAuthTransaction(() => loginWithRole(input, role));
    },
    [runAuthTransaction]
  );

  const resetPassword = useCallback(async (email: string) => {
    setIsSubmitting(true);
    try {
      await sendPasswordReset(email);
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const updateProfile = useCallback(
    async (input: ProfileUpdateInput) => {
      if (!firebaseUser) {
        throw new Error('No signed-in user.');
      }
      setIsSubmitting(true);
      try {
        const updated = await updateOwnUserProfile(firebaseUser.uid, input);
        applySession(updated);
      } finally {
        setIsSubmitting(false);
      }
    },
    [applySession, firebaseUser]
  );

  const logout = useCallback(async () => {
    setIsSubmitting(true);
    try {
      await logoutAccount();
      applySession(null);
      setFirebaseUser(null);
      setSessionError(null);
    } finally {
      setIsSubmitting(false);
    }
  }, [applySession]);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        dealerApplication,
        isHydrating,
        isSubmitting,
        sessionError,
        refreshSession,
        registerCustomer,
        registerDealer,
        loginAsRole,
        resetPassword,
        updateProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export { USER_ROLES };
