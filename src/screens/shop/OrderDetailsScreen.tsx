import { doc, onSnapshot } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBadge } from '../../components/StatusBadge';
import { db } from '../../config/firebase';
import { FIRESTORE_COLLECTIONS } from '../../constants/collections';
import { formatINR, ORDER_STATUSES } from '../../constants/orders';
import { useTheme } from '../../context/ThemeContext';
import { Order } from '../../types';

interface OrderDetailsScreenProps {
  initialOrder?: Order | null;
  orderId: string;
}

export function OrderDetailsScreen({
  initialOrder,
  orderId,
}: OrderDetailsScreenProps) {
  const { colors } = useTheme();
  const [order, setOrder] = useState<Order | null>(initialOrder ?? null);

  useEffect(() => {
    if (!db || !orderId) {
      return;
    }
    return onSnapshot(
      doc(db, FIRESTORE_COLLECTIONS.ORDERS, orderId),
      (snap) => {
        if (snap.exists()) {
          setOrder({ id: snap.id, ...snap.data() } as Order);
        }
      },
      () => undefined
    );
  }, [orderId]);

  if (!order) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.textSecondary }}>Loading order...</Text>
      </View>
    );
  }

  const activeIdx = ORDER_STATUSES.indexOf(order.orderStatus);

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
        <View style={styles.rowBetween}>
          <Text style={[styles.orderNum, { color: colors.primary }]}>
            {order.orderNumber}
          </Text>
          <StatusBadge
            label={order.orderStatus}
            variant={
              order.orderStatus === 'DELIVERED'
                ? 'success'
                : order.orderStatus === 'CANCELLED'
                  ? 'error'
                  : 'warning'
            }
          />
        </View>
        <Text style={[styles.meta, { color: colors.textSecondary }]}>
          Type: {order.orderType} • Payment: {order.paymentMethod} ({order.paymentStatus})
        </Text>
        {order.razorpayPaymentId ? (
          <Text style={[styles.meta, { color: colors.textSecondary }]}>
            Razorpay Payment ID: {order.razorpayPaymentId}
          </Text>
        ) : null}
      </View>

      {/* Status Timeline */}
      {order.orderStatus !== 'CANCELLED' ? (
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Order Progress
          </Text>
          {ORDER_STATUSES.filter((s) => s !== 'CANCELLED').map((st, idx) => {
            const done = idx <= activeIdx;
            return (
              <Text
                key={st}
                style={{
                  fontSize: 13,
                  fontWeight: done ? '700' : '400',
                  color: done ? colors.success : colors.textSecondary,
                }}
              >
                {done ? '✓ ' : '○ '}
                {st}
              </Text>
            );
          })}
        </View>
      ) : null}

      {/* Items */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          Items Ordered
        </Text>
        {order.items.map((item) => (
          <View key={item.productId} style={styles.itemRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.itemName, { color: colors.textPrimary }]}>
                {item.productName}
              </Text>
              <Text style={[styles.meta, { color: colors.textSecondary }]}>
                {item.quantity} × {formatINR(item.unitPrice)} ({item.sku})
              </Text>
            </View>
            <Text style={[styles.itemPrice, { color: colors.textPrimary }]}>
              {formatINR(item.lineTotal)}
            </Text>
          </View>
        ))}

        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <View style={styles.rowBetween}>
          <Text style={{ color: colors.textSecondary }}>Subtotal</Text>
          <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>
            {formatINR(order.subtotal)}
          </Text>
        </View>
        <View style={styles.rowBetween}>
          <Text style={{ color: colors.textSecondary }}>Delivery Charge</Text>
          <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>
            {order.deliveryCharge === 0 ? 'FREE' : formatINR(order.deliveryCharge)}
          </Text>
        </View>
        <View style={styles.rowBetween}>
          <Text style={[styles.total, { color: colors.textPrimary }]}>Total</Text>
          <Text style={[styles.total, { color: colors.primary }]}>
            {formatINR(order.total)}
          </Text>
        </View>
      </View>

      {/* Delivery Address */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          Delivery Address
        </Text>
        <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>
          {order.deliveryAddress.name} ({order.deliveryAddress.phone})
        </Text>
        <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
          {order.deliveryAddress.addressLine}, {order.deliveryAddress.city},{' '}
          {order.deliveryAddress.state} - {order.deliveryAddress.postalCode}
        </Text>
        {order.deliveryAddress.instructions ? (
          <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
            Instructions: {order.deliveryAddress.instructions}
          </Text>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    padding: 16,
    gap: 12,
    paddingBottom: 28,
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 8,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderNum: {
    fontSize: 17,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  meta: {
    fontSize: 12,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 4,
  },
  itemName: {
    fontSize: 13,
    fontWeight: '600',
  },
  itemPrice: {
    fontSize: 14,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    marginVertical: 4,
  },
  total: {
    fontSize: 17,
    fontWeight: '700',
  },
});
