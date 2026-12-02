import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { PrimaryButton } from '../components/PrimaryButton';
import { ProfileCard } from '../components/ProfileCard';
import { ScreenHeader } from '../components/ScreenHeader';
import { StatusBadge } from '../components/StatusBadge';
import { COLORS } from '../constants/theme';
import { useAuth } from '../hooks/useAuth';

export function DealerHomeScreen() {
  const { profile, dealerApplication, logout, isSubmitting } = useAuth();

  if (!profile) {
    return null;
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ScreenHeader
        eyebrow="DEALER WHOLESALE PORTAL"
        title={dealerApplication?.businessName ?? profile.name}
        subtitle="Your dealer account is approved for wholesale functionality."
      />

      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.sectionTitle}>Wholesale Access</Text>
          <StatusBadge label="APPROVED" variant="success" />
        </View>
        <Text style={styles.item}>• Bulk Purifier & Spare Parts Pricing (Phase 3+)</Text>
        <Text style={styles.item}>• Wholesale Purchase Orders & Invoices</Text>
        <Text style={styles.item}>• Assigned Service & Installation Leads</Text>
      </View>

      <ProfileCard profile={profile} nameLabel="Business / Contact Name" />

      <PrimaryButton
        title="Sign Out"
        variant="danger"
        onPress={() => void logout()}
        loading={isSubmitting}
      />
    </ScrollView>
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
    gap: 8,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  item: {
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.textSecondary,
  },
});
