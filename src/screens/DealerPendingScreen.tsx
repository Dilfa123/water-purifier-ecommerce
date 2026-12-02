import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { FeedbackBanner } from '../components/FeedbackBanner';
import { PrimaryButton } from '../components/PrimaryButton';
import { ScreenHeader } from '../components/ScreenHeader';
import { StatusBadge } from '../components/StatusBadge';
import { APPROVAL_STATUSES } from '../constants/roles';
import { COLORS } from '../constants/theme';
import { useAuth } from '../hooks/useAuth';

export function DealerPendingScreen() {
  const {
    profile,
    dealerApplication,
    refreshSession,
    logout,
    isSubmitting,
  } = useAuth();

  if (!profile) {
    return null;
  }

  const approvalStatus =
    dealerApplication?.approvalStatus ?? APPROVAL_STATUSES.PENDING;
  const isRejected = approvalStatus === APPROVAL_STATUSES.REJECTED;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ScreenHeader
        eyebrow="DEALER PORTAL"
        title={
          isRejected
            ? 'Dealer Application Declined'
            : 'Dealer Application Pending'
        }
        subtitle="Wholesale features are restricted to administrator-approved dealers."
      />

      <FeedbackBanner
        variant={isRejected ? 'error' : 'info'}
        message={
          isRejected
            ? 'Your dealer application was rejected by an administrator. Wholesale access remains disabled.'
            : 'Your dealer application has been saved and is awaiting administrator approval. Wholesale access is locked until approved.'
        }
      />

      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.sectionTitle}>Application Details</Text>
          <StatusBadge
            label={approvalStatus}
            variant={isRejected ? 'error' : 'warning'}
          />
        </View>

        <DetailLine
          label="Business Name"
          value={dealerApplication?.businessName ?? profile.name}
        />
        <DetailLine label="Email" value={dealerApplication?.email ?? profile.email} />
        <DetailLine label="Phone" value={dealerApplication?.phone ?? profile.phone} />
        <DetailLine label="Account Status" value={profile.accountStatus} />

        <PrimaryButton
          title="Refresh Approval Status"
          onPress={() => void refreshSession()}
          loading={isSubmitting}
        />
      </View>

      <PrimaryButton
        title="Sign Out"
        variant="danger"
        onPress={() => void logout()}
        loading={isSubmitting}
      />
    </ScrollView>
  );
}

function DetailLine({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: COLORS.background,
    paddingHorizontal: 20,
    paddingTop: 52,
    paddingBottom: 32,
    gap: 16,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  detailRow: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 8,
    gap: 2,
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  detailValue: {
    fontSize: 14,
    color: COLORS.textPrimary,
  },
});
