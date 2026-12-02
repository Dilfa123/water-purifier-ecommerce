import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BadgeVariant, StatusBadge } from '../components/StatusBadge';
import { ScreenHeader } from '../components/ScreenHeader';
import { COLORS } from '../constants/theme';
import { useAppBootstrap } from '../context/AppBootstrapContext';
import { runTemporaryFirestoreReadWriteTest } from '../services/firebaseStatusService';
import { ServiceConnectionState, ServiceProbeResult } from '../types';

interface CheckRowProps {
  title: string;
  subtitle: string;
  variant: BadgeVariant;
  label: string;
}

function mapProbeVariant(state: ServiceConnectionState): {
  variant: BadgeVariant;
  label: string;
} {
  switch (state) {
    case 'connected':
      return { variant: 'success', label: 'Connected' };
    case 'needs_configuration':
      return { variant: 'warning', label: 'Setup Needed' };
    case 'error':
      return { variant: 'error', label: 'Error' };
  }
}

function CheckRow({ title, subtitle, variant, label }: CheckRowProps) {
  return (
    <View style={styles.row}>
      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={styles.rowSubtitle}>{subtitle}</Text>
      </View>
      <StatusBadge label={label} variant={variant} />
    </View>
  );
}

export function Phase1StatusScreen({ onBack }: { onBack?: () => void }) {
  const { status, isLoading, refresh } = useAppBootstrap();
  const [rwResult, setRwResult] = useState<ServiceProbeResult | null>(null);
  const [isTestingRw, setIsTestingRw] = useState(false);

  const authBadge = mapProbeVariant(status.authProbe.state);
  const firestoreBadge = mapProbeVariant(status.firestoreProbe.state);
  const rwBadge = rwResult ? mapProbeVariant(rwResult.state) : null;

  const handleRunReadWriteTest = async () => {
    setIsTestingRw(true);
    const result = await runTemporaryFirestoreReadWriteTest();
    setRwResult(result);
    setIsTestingRw(false);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ScreenHeader
        eyebrow="CALIFNCO TECHNICAL ASSIGNMENT"
        title="WaterPurifierApp"
        subtitle="Phase 1 Foundation: Expo + TypeScript + Firebase SDK + AsyncStorage Persistence"
        onBack={onBack}
      />

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>System & Firebase Connectivity</Text>

        {isLoading ? (
          <View style={styles.loader}>
            <ActivityIndicator size="small" color={COLORS.primary} />
            <Text style={styles.loaderText}>
              Running safe Firebase connectivity checks...
            </Text>
          </View>
        ) : (
          <>
            <CheckRow
              title="Environment Variables (.env)"
              subtitle={
                status.isConfigured
                  ? `Project ID: ${status.projectId}`
                  : `Missing or placeholder keys (${status.missingEnvKeys.length})`
              }
              variant={status.isConfigured ? 'success' : 'warning'}
              label={status.isConfigured ? 'Loaded' : 'Pending Keys'}
            />
            <CheckRow
              title="Firebase App"
              subtitle={
                status.isAppInitialized
                  ? `Initialized (${status.appName ?? '[DEFAULT]'})`
                  : status.errorMessage ?? 'Not initialized'
              }
              variant={status.isAppInitialized ? 'success' : 'error'}
              label={status.isAppInitialized ? 'Ready' : 'Error'}
            />
            <CheckRow
              title="Firebase Authentication"
              subtitle={status.authProbe.detail}
              variant={authBadge.variant}
              label={authBadge.label}
            />
            <CheckRow
              title="Cloud Firestore"
              subtitle={status.firestoreProbe.detail}
              variant={firestoreBadge.variant}
              label={firestoreBadge.label}
            />
            <CheckRow
              title="AsyncStorage"
              subtitle={
                status.isAsyncStorageAvailable
                  ? 'Local persistence read/write verified'
                  : 'AsyncStorage probe failed'
              }
              variant={status.isAsyncStorageAvailable ? 'success' : 'error'}
              label={status.isAsyncStorageAvailable ? 'Ready' : 'Error'}
            />
            {rwResult && rwBadge && (
              <CheckRow
                title="Firestore Temp Read/Write"
                subtitle={rwResult.detail}
                variant={rwBadge.variant}
                label={rwBadge.label}
              />
            )}
          </>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Connectivity Actions</Text>
        <Text style={styles.note}>
          Customer Registration & Login, Dealer Registration, Admin Authentication, and
          Role-Based Access Control will build directly on this architecture.
        </Text>
        <Pressable style={styles.button} onPress={() => void refresh()}>
          <Text style={styles.buttonText}>Run Connectivity Test</Text>
        </Pressable>
        <Pressable
          style={[styles.button, styles.secondaryButton]}
          disabled={isTestingRw}
          onPress={() => void handleRunReadWriteTest()}
        >
          <Text style={[styles.buttonText, styles.secondaryButtonText]}>
            {isTestingRw
              ? 'Testing Firestore Read/Write...'
              : 'Test Firestore Temp Read/Write'}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: COLORS.background,
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 32,
    gap: 16,
  },
  header: {
    gap: 6,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    color: COLORS.primary,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.textSecondary,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  rowSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  loader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
  },
  loaderText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  note: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
  },
  button: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  secondaryButton: {
    backgroundColor: COLORS.primaryLight,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  secondaryButtonText: {
    color: COLORS.primary,
  },
});
