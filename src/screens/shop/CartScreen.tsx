import React from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { PrimaryButton } from '../../components/PrimaryButton';
import { DELIVERY_FEE_RULES, formatINR } from '../../constants/orders';
import { useCart } from '../../context/CartContext';
import { useTheme } from '../../context/ThemeContext';
import { resolveProductImageSource } from '../../utils/productImages';

interface CartScreenProps {
  onBrowseCatalog: () => void;
  onProceedToCheckout: () => void;
}

export function CartScreen({
  onBrowseCatalog,
  onProceedToCheckout,
}: CartScreenProps) {
  const {
    orderItems,
    subtotal,
    deliveryCharge,
    total,
    isWholesale,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useCart();
  const { colors } = useTheme();

  const freeThreshold = isWholesale
    ? DELIVERY_FEE_RULES.WHOLESALE_FREE_THRESHOLD
    : DELIVERY_FEE_RULES.RETAIL_FREE_THRESHOLD;

  if (orderItems.length === 0) {
    return (
      <View style={[styles.emptyContainer, { backgroundColor: colors.background }]}>
        <Text style={styles.emptyIcon}>🛒</Text>
        <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
          Your Cart is Empty
        </Text>
        <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
          Explore Califnco RO purifiers, dispensers, booster pumps, and genuine spares.
        </Text>
        <PrimaryButton title="Browse Products" onPress={onBrowseCatalog} />
      </View>
    );
  }

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.container}
    >
      <View style={styles.headerRow}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>
          {isWholesale ? 'Wholesale Bulk Cart' : 'Shopping Cart'}
        </Text>
        <Pressable onPress={clearCart}>
          <Text style={[styles.clearText, { color: colors.error }]}>Clear All</Text>
        </Pressable>
      </View>

      {deliveryCharge > 0 ? (
        <View
          style={[
            styles.tipBox,
            { backgroundColor: colors.primaryLight, borderColor: colors.primary },
          ]}
        >
          <Text style={[styles.tipText, { color: colors.primary }]}>
            Add {formatINR(freeThreshold - subtotal)} more for FREE delivery!
          </Text>
        </View>
      ) : null}

      {orderItems.map((item) => (
        <View
          key={item.productId}
          style={[
            styles.itemCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Image
            source={resolveProductImageSource(item.imageKey, item.imageUrl)}
            style={styles.thumb}
            resizeMode="contain"
          />
          <View style={styles.itemBody}>
            <Text style={[styles.itemName, { color: colors.textPrimary }]} numberOfLines={2}>
              {item.productName}
            </Text>
            <Text style={[styles.itemSku, { color: colors.textSecondary }]}>
              {item.sku} • {formatINR(item.unitPrice)} / unit
            </Text>

            <View style={styles.controlsRow}>
              <View style={styles.stepper}>
                <Pressable
                  onPress={() => updateQuantity(item.productId, item.quantity - 1)}
                  style={[styles.stepBtn, { borderColor: colors.border }]}
                >
                  <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>−</Text>
                </Pressable>
                <Text style={[styles.qtyText, { color: colors.textPrimary }]}>
                  {item.quantity}
                </Text>
                <Pressable
                  onPress={() => updateQuantity(item.productId, item.quantity + 1)}
                  style={[styles.stepBtn, { borderColor: colors.border }]}
                >
                  <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>+</Text>
                </Pressable>
              </View>

              <Text style={[styles.lineTotal, { color: colors.textPrimary }]}>
                {formatINR(item.lineTotal)}
              </Text>
            </View>

            <Pressable onPress={() => removeFromCart(item.productId)}>
              <Text style={[styles.removeText, { color: colors.error }]}>
                Remove
              </Text>
            </Pressable>
          </View>
        </View>
      ))}

      <View
        style={[
          styles.summaryCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.summaryTitle, { color: colors.textPrimary }]}>
          Price Summary
        </Text>
        <SummaryRow
          label="Subtotal"
          value={formatINR(subtotal)}
          textColor={colors.textPrimary}
          mutedColor={colors.textSecondary}
        />
        <SummaryRow
          label="Delivery Fee"
          value={deliveryCharge === 0 ? 'FREE' : formatINR(deliveryCharge)}
          textColor={deliveryCharge === 0 ? colors.success : colors.textPrimary}
          mutedColor={colors.textSecondary}
        />
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <SummaryRow
          label="Final Total"
          value={formatINR(total)}
          textColor={colors.textPrimary}
          mutedColor={colors.textPrimary}
          bold
        />
        <PrimaryButton
          title={`Proceed to Checkout (${formatINR(total)})`}
          onPress={onProceedToCheckout}
        />
      </View>
    </ScrollView>
  );
}

function SummaryRow({
  label,
  value,
  textColor,
  mutedColor,
  bold = false,
}: {
  label: string;
  value: string;
  textColor: string;
  mutedColor: string;
  bold?: boolean;
}) {
  return (
    <View style={styles.summaryRow}>
      <Text
        style={{
          fontSize: bold ? 16 : 14,
          fontWeight: bold ? '700' : '500',
          color: mutedColor,
        }}
      >
        {label}
      </Text>
      <Text
        style={{
          fontSize: bold ? 17 : 14,
          fontWeight: bold ? '700' : '600',
          color: textColor,
        }}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    gap: 12,
  },
  emptyIcon: {
    fontSize: 48,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  emptySub: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  container: {
    padding: 16,
    gap: 12,
    paddingBottom: 28,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
  },
  clearText: {
    fontSize: 13,
    fontWeight: '600',
  },
  tipBox: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
  },
  tipText: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  itemCard: {
    flexDirection: 'row',
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 12,
  },
  thumb: {
    width: 76,
    height: 76,
    borderRadius: 10,
  },
  itemBody: {
    flex: 1,
    gap: 6,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '600',
  },
  itemSku: {
    fontSize: 12,
  },
  controlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyText: {
    fontSize: 14,
    fontWeight: '700',
  },
  lineTotal: {
    fontSize: 15,
    fontWeight: '700',
  },
  removeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  summaryCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  divider: {
    height: 1,
    marginVertical: 2,
  },
});
