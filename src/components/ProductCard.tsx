import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { formatINR } from '../constants/orders';
import { useTheme } from '../context/ThemeContext';
import { Product } from '../types';
import { resolveProductImageSource } from '../utils/productImages';

interface ProductCardProps {
  product: Product;
  isWholesale?: boolean;
  onPress: () => void;
  onAddToCart: () => void;
  compact?: boolean;
}

export function ProductCard({
  product,
  isWholesale = false,
  onPress,
  onAddToCart,
  compact = false,
}: ProductCardProps) {
  const { colors } = useTheme();
  const activePrice = isWholesale ? product.dealerPrice : product.customerPrice;
  const outOfStock = !product.isAvailable || product.stock <= 0;

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.card,
        compact && styles.compactCard,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <View style={[styles.imageWrap, { backgroundColor: colors.surfaceAlt }]}>
        <Image
          source={resolveProductImageSource(product.imageKey, product.imageUrl)}
          style={styles.image}
          resizeMode="contain"
        />
        {isWholesale ? (
          <View style={[styles.badge, { backgroundColor: colors.primary }]}>
            <Text style={styles.badgeText}>MOQ {product.minDealerQty}</Text>
          </View>
        ) : product.discountPercent ? (
          <View style={[styles.badge, { backgroundColor: colors.success }]}>
            <Text style={styles.badgeText}>{product.discountPercent}% OFF</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.body}>
        <Text style={[styles.category, { color: colors.primary }]} numberOfLines={1}>
          {product.categoryName}
        </Text>
        <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={2}>
          {product.name}
        </Text>

        <View style={styles.priceRow}>
          <Text style={[styles.price, { color: colors.textPrimary }]}>
            {formatINR(activePrice)}
          </Text>
          {isWholesale ? (
            <Text style={[styles.mrp, { color: colors.textSecondary }]}>
              MRP {formatINR(product.customerPrice)}
            </Text>
          ) : null}
        </View>

        <View style={styles.footerRow}>
          <Text
            style={[
              styles.stock,
              { color: outOfStock ? colors.error : colors.success },
            ]}
          >
            {outOfStock ? 'Out of stock' : `${product.stock} in stock`}
          </Text>

          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onAddToCart();
            }}
            disabled={outOfStock}
            style={[
              styles.addBtn,
              { backgroundColor: outOfStock ? colors.border : colors.primary },
            ]}
          >
            <Text style={styles.addBtnText}>
              {isWholesale ? `+${product.minDealerQty}` : 'Add'}
            </Text>
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
    flex: 1,
  },
  compactCard: {
    width: 190,
    flex: undefined,
  },
  imageWrap: {
    height: 132,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  image: {
    width: '88%',
    height: '88%',
  },
  badge: {
    position: 'absolute',
    top: 8,
    left: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  body: {
    padding: 10,
    gap: 5,
    flex: 1,
    justifyContent: 'space-between',
  },
  category: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 17,
    minHeight: 34,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  price: {
    fontSize: 15,
    fontWeight: '700',
  },
  mrp: {
    fontSize: 11,
    textDecorationLine: 'line-through',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  stock: {
    fontSize: 11,
    fontWeight: '600',
  },
  addBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});
