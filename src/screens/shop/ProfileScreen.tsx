import React from 'react';
import { ScrollView, Share, StyleSheet, Switch, Text, View } from 'react-native';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ProfileCard } from '../../components/ProfileCard';
import { USER_ROLES } from '../../constants/roles';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../hooks/useAuth';

interface ProfileScreenProps {
  onOpenAddresses: () => void;
  onOpenServiceBooking: () => void;
  onOpenNotifications: () => void;
}

export function ProfileScreen({
  onOpenAddresses,
  onOpenServiceBooking,
  onOpenNotifications,
}: ProfileScreenProps) {
  const { profile, logout, isSubmitting } = useAuth();
  const { colors, isDark, toggleTheme } = useTheme();

  if (!profile) {
    return null;
  }

  const referralCode =
    profile.referralCode ?? `CAL-${profile.uid.slice(0, 6).toUpperCase()}`;

  const handleShareReferral = async () => {
    await Share.share({
      message: `Get pure drinking water with Califnco! Use my referral code ${referralCode} on WaterPurifierApp for exclusive savings.`,
    }).catch(() => undefined);
  };

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.container}
    >
      <ProfileCard
        profile={profile}
        nameLabel={
          profile.role === USER_ROLES.DEALER
            ? 'Business / Contact Name'
            : 'Full Name'
        }
      />

      {/* Quick Links */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          Manage Account
        </Text>
        <PrimaryButton
          title="Delivery Addresses & Map Pin"
          variant="secondary"
          onPress={onOpenAddresses}
        />
        <PrimaryButton
          title="Service & Installation Bookings"
          variant="secondary"
          onPress={onOpenServiceBooking}
        />
        <PrimaryButton
          title="Notifications & Push Alerts"
          variant="secondary"
          onPress={onOpenNotifications}
        />
      </View>

      {/* Bonus Features: Dark Mode & Referral */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={styles.switchRow}>
          <View>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              Dark Mode
            </Text>
            <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
              Switch light / dark appearance
            </Text>
          </View>
          <Switch value={isDark} onValueChange={toggleTheme} />
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          Refer & Earn ({referralCode})
        </Text>
        <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
          Share your Califnco referral code with friends and family.
        </Text>
        <PrimaryButton
          title="Share Referral Code"
          variant="secondary"
          onPress={() => void handleShareReferral()}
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

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 14,
    paddingBottom: 28,
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  divider: {
    height: 1,
    marginVertical: 4,
  },
});
