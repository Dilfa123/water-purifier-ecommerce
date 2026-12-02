import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { FeedbackBanner } from '../components/FeedbackBanner';
import { PrimaryButton } from '../components/PrimaryButton';
import {
  ACCOUNT_STATUSES,
  APPROVAL_STATUSES,
  USER_ROLES,
} from '../constants/roles';
import { COLORS } from '../constants/theme';
import { useAuth } from '../hooks/useAuth';
import { AdminHomeScreen } from '../screens/AdminHomeScreen';
import { AdminLoginScreen } from '../screens/AdminLoginScreen';
import { CustomerHomeScreen } from '../screens/CustomerHomeScreen';
import { CustomerLoginScreen } from '../screens/CustomerLoginScreen';
import { CustomerRegisterScreen } from '../screens/CustomerRegisterScreen';
import { DealerHomeScreen } from '../screens/DealerHomeScreen';
import { DealerLoginScreen } from '../screens/DealerLoginScreen';
import { DealerPendingScreen } from '../screens/DealerPendingScreen';
import { DealerRegisterScreen } from '../screens/DealerRegisterScreen';
import { ForgotPasswordScreen } from '../screens/ForgotPasswordScreen';
import { Phase1StatusScreen } from '../screens/Phase1StatusScreen';
import { AuthRoute, WelcomeScreen } from '../screens/WelcomeScreen';

export function RootNavigator() {
  const {
    firebaseUser,
    profile,
    dealerApplication,
    isHydrating,
    sessionError,
    refreshSession,
    logout,
  } = useAuth();

  const [authRoute, setAuthRoute] = useState<AuthRoute>('welcome');
  const prevUserRef = React.useRef(firebaseUser);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!firebaseUser && authRoute !== 'welcome') {
        setAuthRoute('welcome');
        return true;
      }
      return false;
    });
    return () => subscription.remove();
  }, [firebaseUser, authRoute]);

  useEffect(() => {
    if (prevUserRef.current && !firebaseUser) {
      setAuthRoute('welcome');
    }
    prevUserRef.current = firebaseUser;
  }, [firebaseUser]);

  if (isHydrating) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Restoring your session...</Text>
      </View>
    );
  }

  if (firebaseUser) {
    if (sessionError || !profile) {
      return (
        <View style={styles.centered}>
          <FeedbackBanner
            message={
              sessionError ??
              'Unable to load your user profile from Firestore.'
            }
            variant="error"
          />
          <View style={styles.recoveryActions}>
            <PrimaryButton
              title="Retry"
              onPress={() => void refreshSession()}
            />
            <PrimaryButton
              title="Sign Out"
              variant="danger"
              onPress={() => void logout()}
            />
          </View>
        </View>
      );
    }

    if (profile.role === USER_ROLES.ADMIN) {
      return <AdminHomeScreen />;
    }

    if (profile.role === USER_ROLES.DEALER) {
      const isApproved =
        profile.accountStatus === ACCOUNT_STATUSES.ACTIVE &&
        dealerApplication?.approvalStatus === APPROVAL_STATUSES.APPROVED;
      return isApproved ? <DealerHomeScreen /> : <DealerPendingScreen />;
    }

    return <CustomerHomeScreen />;
  }

  switch (authRoute) {
    case 'customerLogin':
      return (
        <CustomerLoginScreen
          onBack={() => setAuthRoute('welcome')}
          onForgotPassword={() => setAuthRoute('forgotPassword')}
          onNavigateRegister={() => setAuthRoute('customerRegister')}
        />
      );
    case 'customerRegister':
      return (
        <CustomerRegisterScreen
          onBack={() => setAuthRoute('welcome')}
          onNavigateLogin={() => setAuthRoute('customerLogin')}
        />
      );
    case 'dealerLogin':
      return (
        <DealerLoginScreen
          onBack={() => setAuthRoute('welcome')}
          onForgotPassword={() => setAuthRoute('forgotPassword')}
          onNavigateRegister={() => setAuthRoute('dealerRegister')}
        />
      );
    case 'dealerRegister':
      return (
        <DealerRegisterScreen
          onBack={() => setAuthRoute('welcome')}
          onNavigateLogin={() => setAuthRoute('dealerLogin')}
        />
      );
    case 'forgotPassword':
      return <ForgotPasswordScreen onBack={() => setAuthRoute('welcome')} />;
    case 'adminLogin':
      return <AdminLoginScreen onBack={() => setAuthRoute('welcome')} />;
    case 'diagnostics':
      return <Phase1StatusScreen onBack={() => setAuthRoute('welcome')} />;
    case 'welcome':
    default:
      return <WelcomeScreen onNavigate={setAuthRoute} />;
  }
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 14,
  },
  loadingText: {
    textAlign: 'center',
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  recoveryActions: {
    gap: 10,
  },
});
