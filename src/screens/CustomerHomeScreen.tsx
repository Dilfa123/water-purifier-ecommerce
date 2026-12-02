import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { PrimaryButton } from '../components/PrimaryButton';
import { ProfileCard } from '../components/ProfileCard';
import { ScreenHeader } from '../components/ScreenHeader';
import { COLORS } from '../constants/theme';
import { useAuth } from '../hooks/useAuth';

export function CustomerHomeScreen() {
  const { profile, logout, isSubmitting } = useAuth();

  if (!profile) {
    return null;
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ScreenHeader
        eyebrow="CUSTOMER PORTAL"
        title={`Welcome, ${profile.name}`}
        subtitle="Your session persists across app restarts via AsyncStorage."
      />

      <ProfileCard profile={profile} nameLabel="Full Name" />

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Customer Modules (Upcoming Phases)</Text>
        <Text style={styles.item}>• Water Purifier Catalog & Cart</Text>
        <Text style={styles.item}>• Razorpay Test Checkout & Order Tracking</Text>
        <Text style={styles.item}>• Installation & Filter Service Booking</Text>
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
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  item: {
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.textSecondary,
  },
});
