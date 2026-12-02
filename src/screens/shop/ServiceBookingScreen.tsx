import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { FeedbackBanner } from '../../components/FeedbackBanner';
import { FormInput } from '../../components/FormInput';
import { PrimaryButton } from '../../components/PrimaryButton';
import { StatusBadge } from '../../components/StatusBadge';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../hooks/useAuth';
import {
  createInAppNotification,
  triggerLocalNotification,
} from '../../services/notificationService';
import {
  createServiceRequest,
  subscribeUserServiceRequests,
} from '../../services/serviceBookingService';
import { ServiceRequest, ServiceType } from '../../types';
import { validatePhone, validateRequiredText } from '../../utils/validation';

const SERVICE_TYPES: ReadonlyArray<{ key: ServiceType; label: string }> = [
  { key: 'INSTALLATION', label: 'New Purifier Installation' },
  { key: 'FILTER_REPLACEMENT', label: 'RO Filter Replacement' },
  { key: 'REPAIR', label: 'Leakage / Repair' },
  { key: 'AMC_PLAN', label: 'Annual Maintenance (AMC)' },
  { key: 'TDS_CHECK', label: 'TDS & Water Quality Check' },
];

const TIME_SLOTS = ['10:00 AM - 1:00 PM', '2:00 PM - 5:00 PM', '5:00 PM - 8:00 PM'];

export function ServiceBookingScreen() {
  const { firebaseUser, profile } = useAuth();
  const { colors } = useTheme();
  const [serviceType, setServiceType] = useState<ServiceType>('FILTER_REPLACEMENT');
  const [productName, setProductName] = useState('Califnco AquaShield Pro 12L');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [preferredDate, setPreferredDate] = useState('2026-12-05');
  const [preferredSlot, setPreferredSlot] = useState(TIME_SLOTS[0]);
  const [addressText, setAddressText] = useState('');
  const [notes, setNotes] = useState('');
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!firebaseUser) {
      return;
    }
    return subscribeUserServiceRequests(firebaseUser.uid, setRequests);
  }, [firebaseUser]);

  const handleBook = async () => {
    if (!firebaseUser || !profile) {
      return;
    }
    const err =
      validateRequiredText(productName, 'Purifier / Product model') ??
      validatePhone(phone) ??
      validateRequiredText(preferredDate, 'Preferred date') ??
      validateRequiredText(addressText, 'Service address');

    if (err) {
      setError(err);
      setSuccess(null);
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      const id = await createServiceRequest({
        userId: firebaseUser.uid,
        customerName: profile.name,
        phone: phone.trim(),
        serviceType,
        productName: productName.trim(),
        preferredDate: preferredDate.trim(),
        preferredSlot,
        addressText: addressText.trim(),
        notes: notes.trim(),
      });

      await createInAppNotification(
        firebaseUser.uid,
        'Service Request Booked',
        `Scheduled ${serviceType.replace('_', ' ')} for ${preferredDate} (${preferredSlot}).`,
        'SERVICE',
        id
      );
      await triggerLocalNotification(
        'Califnco Service Scheduled',
        `${serviceType.replace('_', ' ')} booked for ${preferredDate}.`
      );
      setSuccess(`Service booking submitted (ID: ${id.slice(0, 8)}).`);
      setNotes('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to book service.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.container}
    >
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          Book Technician Visit
        </Text>

        <FeedbackBanner message={error} variant="error" />
        <FeedbackBanner message={success} variant="success" />

        <Text style={[styles.label, { color: colors.textPrimary }]}>
          Service Type
        </Text>
        <View style={styles.chipGrid}>
          {SERVICE_TYPES.map((st) => {
            const active = serviceType === st.key;
            return (
              <Pressable
                key={st.key}
                onPress={() => setServiceType(st.key)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.primary : colors.surfaceAlt,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '600',
                    color: active ? '#FFFFFF' : colors.textPrimary,
                  }}
                >
                  {st.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <FormInput
          label="Purifier Model"
          value={productName}
          onChangeText={setProductName}
        />
        <FormInput
          label="Contact Phone"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />
        <FormInput
          label="Preferred Date (YYYY-MM-DD)"
          value={preferredDate}
          onChangeText={setPreferredDate}
        />

        <Text style={[styles.label, { color: colors.textPrimary }]}>
          Preferred Time Slot
        </Text>
        <View style={styles.chipGrid}>
          {TIME_SLOTS.map((slot) => {
            const active = preferredSlot === slot;
            return (
              <Pressable
                key={slot}
                onPress={() => setPreferredSlot(slot)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.primary : colors.surfaceAlt,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '600',
                    color: active ? '#FFFFFF' : colors.textPrimary,
                  }}
                >
                  {slot}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <FormInput
          label="Service Address"
          value={addressText}
          onChangeText={setAddressText}
          placeholder="Flat / House No, Street, City"
        />
        <FormInput
          label="Issue Notes (Optional)"
          value={notes}
          onChangeText={setNotes}
          placeholder="Low flow, TDS high, filter change due..."
        />

        <PrimaryButton
          title="Confirm Service Booking"
          onPress={() => void handleBook()}
          loading={submitting}
        />
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          Your Service Requests ({requests.length})
        </Text>
        {requests.length === 0 ? (
          <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
            No service bookings yet.
          </Text>
        ) : (
          requests.map((req) => (
            <View
              key={req.id}
              style={[styles.reqRow, { borderTopColor: colors.border }]}
            >
              <View style={styles.rowBetween}>
                <Text style={[styles.reqTitle, { color: colors.textPrimary }]}>
                  {req.serviceType.replace('_', ' ')}
                </Text>
                <StatusBadge
                  label={req.status}
                  variant={
                    req.status === 'COMPLETED'
                      ? 'success'
                      : req.status === 'CANCELLED'
                        ? 'error'
                        : 'warning'
                  }
                />
              </View>
              <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                {req.productName} • {req.preferredDate} ({req.preferredSlot})
              </Text>
              <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                {req.addressText}
              </Text>
            </View>
          ))
        )}
      </View>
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
    fontSize: 16,
    fontWeight: '700',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  reqRow: {
    borderTopWidth: 1,
    paddingTop: 10,
    gap: 4,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reqTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
});
