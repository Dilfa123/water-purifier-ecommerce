import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBadge } from '../../components/StatusBadge';
import { formatINR } from '../../constants/orders';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../hooks/useAuth';
import { subscribeUserOrders } from '../../services/orderService';
import { Order, OrderStatus } from '../../types';

interface OrderHistoryScreenProps {
  onSelectOrder: (order: Order) => void;
}

function orderBadgeVariant(status: OrderStatus) {
  switch (status) {
    case 'DELIVERED':
      return 'success' as const;
    case 'CANCELLED':
      return 'error' as const;
    default:
      return 'warning' as const;
  }
}

export function OrderHistoryScreen({ onSelectOrder }: OrderHistoryScreenProps) {
  const { firebaseUser } = useAuth();
  const { colors } = useTheme();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firebaseUser) {
      setLoading(false);
      return;
    }
    const unsub = subscribeUserOrders(firebaseUser.uid, (next) => {
      setOrders(next);
      setLoading(false);
    });
    return unsub;
  }, [firebaseUser]);

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="small" color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.container}
    >
      <Text style={[styles.title, { color: colors.textPrimary }]}>
        Order History
      </Text>

      {orders.length === 0 ? (
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.empty, { color: colors.textSecondary }]}>
            You have not placed any orders yet.
          </Text>
        </View>
      ) : (
        orders.map((order) => (
          <Pressable
            key={order.id}
            onPress={() => onSelectOrder(order)}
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
                variant={orderBadgeVariant(order.orderStatus)}
              />
            </View>
            <Text style={[styles.meta, { color: colors.textSecondary }]}>
              {order.items.length} item(s) • {order.orderType} •{' '}
              {order.paymentMethod} ({order.paymentStatus})
            </Text>
            <View style={styles.rowBetween}>
              <Text style={[styles.total, { color: colors.textPrimary }]}>
                {formatINR(order.total)}
              </Text>
              <Text style={[styles.viewMore, { color: colors.primary }]}>
                View Details →
              </Text>
            </View>
          </Pressable>
        ))
      )}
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
  title: {
    fontSize: 20,
    fontWeight: '700',
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderNum: {
    fontSize: 15,
    fontWeight: '700',
  },
  meta: {
    fontSize: 12,
  },
  total: {
    fontSize: 16,
    fontWeight: '700',
  },
  viewMore: {
    fontSize: 13,
    fontWeight: '600',
  },
  empty: {
    fontSize: 13,
    textAlign: 'center',
    paddingVertical: 14,
  },
});
