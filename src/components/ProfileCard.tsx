import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../constants/theme';
import { useAuth } from '../hooks/useAuth';
import { UserProfile } from '../types';
import { validatePhone, validateRequiredText } from '../utils/validation';
import { FeedbackBanner } from './FeedbackBanner';
import { FormInput } from './FormInput';
import { PrimaryButton } from './PrimaryButton';
import { StatusBadge } from './StatusBadge';

interface ProfileCardProps {
  profile: UserProfile;
  nameLabel?: string;
}

export function ProfileCard({
  profile,
  nameLabel = 'Full Name',
}: ProfileCardProps) {
  const { updateProfile, isSubmitting } = useAuth();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    setName(profile.name);
    setPhone(profile.phone);
  }, [profile.name, profile.phone]);

  const handleSave = async () => {
    const nameErr = validateRequiredText(name, nameLabel);
    const phoneErr = validatePhone(phone);
    if (nameErr || phoneErr) {
      setError(nameErr ?? phoneErr);
      setSuccess(null);
      return;
    }

    setError(null);
    setSuccess(null);
    try {
      await updateProfile({ name, phone });
      setEditing(false);
      setSuccess('Profile updated in Firestore.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update profile.');
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>Account Profile</Text>
        <StatusBadge
          label={`${profile.role} • ${profile.accountStatus}`}
          variant={profile.accountStatus === 'ACTIVE' ? 'success' : 'warning'}
        />
      </View>

      <FeedbackBanner message={error} variant="error" />
      <FeedbackBanner message={success} variant="success" />

      {editing ? (
        <View style={styles.formGap}>
          <FormInput label={nameLabel} value={name} onChangeText={setName} />
          <FormInput
            label="Phone Number"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />
          <View style={styles.actionRow}>
            <View style={styles.flexButton}>
              <PrimaryButton
                title="Save"
                onPress={() => void handleSave()}
                loading={isSubmitting}
              />
            </View>
            <View style={styles.flexButton}>
              <PrimaryButton
                title="Cancel"
                variant="secondary"
                onPress={() => {
                  setEditing(false);
                  setName(profile.name);
                  setPhone(profile.phone);
                  setError(null);
                }}
              />
            </View>
          </View>
        </View>
      ) : (
        <View style={styles.details}>
          <DetailRow label={nameLabel} value={profile.name} />
          <DetailRow label="Email" value={profile.email} />
          <DetailRow label="Phone" value={profile.phone} />
          <DetailRow label="User ID" value={profile.uid} />
          <PrimaryButton
            title="Edit Profile"
            variant="secondary"
            onPress={() => {
              setSuccess(null);
              setEditing(true);
            }}
          />
        </View>
      )}
    </View>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  headerRow: {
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
  details: {
    gap: 10,
  },
  detailRow: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 8,
    gap: 2,
  },
  detailLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  detailValue: {
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  formGap: {
    gap: 12,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  flexButton: {
    flex: 1,
  },
});
