import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { PrimaryButton } from '../components/PrimaryButton';
import { COLORS } from '../constants/theme';

export type AuthRoute =
  | 'welcome'
  | 'customerLogin'
  | 'customerRegister'
  | 'dealerLogin'
  | 'dealerRegister'
  | 'forgotPassword'
  | 'adminLogin'
  | 'diagnostics';

interface WelcomeScreenProps {
  onNavigate: (route: AuthRoute) => void;
}

export function WelcomeScreen({ onNavigate }: WelcomeScreenProps) {
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>CALIFNCO WATER PURIFIER</Text>
        <Text style={styles.title}>Pure Water, Trusted Service</Text>
        <Text style={styles.subtitle}>
          Shop RO/UV water purifiers, book installation & filter maintenance, or manage
          wholesale dealer orders.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Customer Portal</Text>
        <Text style={styles.cardDescription}>
          Purchase purifiers, schedule technician service, and track orders.
        </Text>
        <PrimaryButton
          title="Customer Login"
          onPress={() => onNavigate('customerLogin')}
        />
        <PrimaryButton
          title="Create Customer Account"
          variant="secondary"
          onPress={() => onNavigate('customerRegister')}
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Dealer Portal</Text>
        <Text style={styles.cardDescription}>
          Apply as an authorized Califnco dealer or sign in to check approval and
          wholesale access.
        </Text>
        <PrimaryButton
          title="Dealer Login"
          onPress={() => onNavigate('dealerLogin')}
        />
        <PrimaryButton
          title="Apply for Dealer Account"
          variant="secondary"
          onPress={() => onNavigate('dealerRegister')}
        />
      </View>

      <View style={styles.footer}>
        <Pressable
          onPress={() => onNavigate('adminLogin')}
          style={styles.footerLink}
          accessibilityRole="button"
        >
          <Text style={styles.footerLinkText}>Administrator Sign In</Text>
        </Pressable>
        <Pressable
          onPress={() => onNavigate('diagnostics')}
          style={styles.footerLink}
          accessibilityRole="button"
        >
          <Text style={styles.mutedLinkText}>System & Firebase Diagnostics</Text>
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
  hero: {
    gap: 8,
    marginBottom: 4,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.1,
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
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  cardDescription: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  footer: {
    marginTop: 4,
    alignItems: 'center',
    gap: 10,
  },
  footerLink: {
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  footerLinkText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  mutedLinkText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
});
