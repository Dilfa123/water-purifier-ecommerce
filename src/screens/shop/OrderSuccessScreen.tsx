import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PrimaryButton } from '../../components/PrimaryButton';
import { formatINR } from '../../constants/orders';
import { useTheme } from '../../context/ThemeContext';

interface OrderSuccessScreenProps {
  orderNumber: string;
  total: number;
  onViewOrder: () => void;
  onContinueShopping: () => void;
}

export function OrderSuccessScreen({
  orderNumber,
  total,
  onViewOrder,
  onContinueShopping,
}: OrderSuccessScreenProps) {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={styles.icon}>✅</Text>
        <Text style={[styles.title, { color: colors.textPrimary }]}>
          Order Confirmed!
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Thank you for ordering with Califnco. Your order has been saved to Firestore
          and synced with our fulfillment team.
        </Text>

        <View style={[styles.metaBox, { backgroundColor: colors.surfaceAlt }]}>
          <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>
            Order Reference
          </Text>
          <Text style={[styles.metaValue, { color: colors.primary }]}>
            {orderNumber}
          </Text>
          <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>
            Amount: {formatINR(total)}
          </Text>
        </View>

        <PrimaryButton title="View Order Details" onPress={onViewOrder} />
        <PrimaryButton
          title="Continue Shopping"
          variant="secondary"
          onPress={onContinueShopping}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 22,
    gap: 14,
  },
  icon: {
    fontSize: 44,
    textAlign: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  metaBox: {
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    gap: 4,
  },
  metaLabel: {
    fontSize: 12,
  },
  metaValue: {
    fontSize: 16,
    fontWeight: '700',
  },
});
