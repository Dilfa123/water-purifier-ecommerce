import React, { useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { FeedbackBanner } from '../../components/FeedbackBanner';
import { PrimaryButton } from '../../components/PrimaryButton';
import { formatINR } from '../../constants/orders';
import { APPROVAL_STATUSES, USER_ROLES } from '../../constants/roles';
import { useCart } from '../../context/CartContext';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../hooks/useAuth';
import { Product } from '../../types';
import { resolveProductImageSource } from '../../utils/productImages';

interface ProductDetailsScreenProps {
  product: Product;
  onGoToCart: () => void;
  onBuyNow: () => void;
}

export function ProductDetailsScreen({
  product,
  onGoToCart,
  onBuyNow,
}: ProductDetailsScreenProps) {
  const { profile, dealerApplication } = useAuth();
  const { addToCart } = useCart();
  const { colors } = useTheme();

  const isWholesale =
    profile?.role === USER_ROLES.DEALER &&
    profile.accountStatus === 'ACTIVE' &&
    dealerApplication?.approvalStatus === APPROVAL_STATUSES.APPROVED;

  const initialQty = isWholesale ? product.minDealerQty : 1;
  const [quantity, setQuantity] = useState(initialQty);
  const [zoomVisible, setZoomVisible] = useState(false);
  const [addedBanner, setAddedBanner] = useState<string | null>(null);

  const unitPrice = isWholesale ? product.dealerPrice : product.customerPrice;
  const outOfStock = !product.isAvailable || product.stock <= 0;
  const imgSource = resolveProductImageSource(product.imageKey, product.imageUrl);

  const handleAdd = () => {
    addToCart(product.id, quantity);
    setAddedBanner(`Added ${quantity} × ${product.name} to cart.`);
  };

  const handleBuyNow = () => {
    addToCart(product.id, quantity);
    onBuyNow();
  };

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.container}
    >
      {/* Tappable Zoomable Image */}
      <Pressable
        onPress={() => setZoomVisible(true)}
        style={[
          styles.imageContainer,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Image source={imgSource} style={styles.image} resizeMode="contain" />
        <Text style={[styles.zoomHint, { color: colors.primary }]}>
          Tap image to zoom 🔍
        </Text>
      </Pressable>

      {/* Main Details Card */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.category, { color: colors.primary }]}>
          {product.categoryName} • SKU: {product.sku}
        </Text>
        <Text style={[styles.name, { color: colors.textPrimary }]}>
          {product.name}
        </Text>

        <View style={styles.priceBlock}>
          <Text style={[styles.price, { color: colors.textPrimary }]}>
            {formatINR(unitPrice)}
          </Text>
          {isWholesale ? (
            <Text style={[styles.wholesaleTag, { color: colors.success }]}>
              Wholesale Dealer Price (Retail MRP {formatINR(product.customerPrice)})
            </Text>
          ) : product.discountPercent ? (
            <Text style={[styles.wholesaleTag, { color: colors.success }]}>
              Special Offer: {product.discountPercent}% Savings
            </Text>
          ) : null}
        </View>

        <Text
          style={[
            styles.stock,
            { color: outOfStock ? colors.error : colors.success },
          ]}
        >
          {outOfStock
            ? 'Currently Out of Stock'
            : `In Stock (${product.stock} units available)`}
        </Text>

        <Text style={[styles.description, { color: colors.textSecondary }]}>
          {product.description}
        </Text>

        {product.specs && product.specs.length > 0 ? (
          <View style={styles.specBox}>
            <Text style={[styles.specTitle, { color: colors.textPrimary }]}>
              Key Specifications
            </Text>
            {product.specs.map((spec) => (
              <Text
                key={spec}
                style={[styles.specItem, { color: colors.textSecondary }]}
              >
                • {spec}
              </Text>
            ))}
          </View>
        ) : null}
      </View>

      {/* Quantity & Purchase Controls */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={styles.qtyRow}>
          <Text style={[styles.qtyLabel, { color: colors.textPrimary }]}>
            Quantity {isWholesale ? `(MOQ ${product.minDealerQty})` : ''}
          </Text>
          <View style={styles.stepper}>
            <Pressable
              onPress={() =>
                setQuantity((q) => Math.max(isWholesale ? product.minDealerQty : 1, q - 1))
              }
              style={[styles.stepBtn, { borderColor: colors.border }]}
            >
              <Text style={[styles.stepText, { color: colors.textPrimary }]}>−</Text>
            </Pressable>
            <Text style={[styles.qtyValue, { color: colors.textPrimary }]}>
              {quantity}
            </Text>
            <Pressable
              onPress={() => setQuantity((q) => Math.min(product.stock, q + 1))}
              style={[styles.stepBtn, { borderColor: colors.border }]}
            >
              <Text style={[styles.stepText, { color: colors.textPrimary }]}>+</Text>
            </Pressable>
          </View>
        </View>

        {isWholesale ? (
          <View style={styles.bulkPresets}>
            {[5, 10, 20].map((bulk) => (
              <Pressable
                key={bulk}
                onPress={() => setQuantity(Math.min(product.stock, bulk))}
                style={[
                  styles.bulkChip,
                  {
                    backgroundColor: colors.surfaceAlt,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text style={[styles.bulkText, { color: colors.primary }]}>
                  Bulk {bulk}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        <FeedbackBanner message={addedBanner} variant="success" />

        <PrimaryButton
          title={`Add to Cart • ${formatINR(unitPrice * quantity)}`}
          disabled={outOfStock}
          onPress={handleAdd}
        />
        <PrimaryButton
          title="Buy Now"
          variant="secondary"
          disabled={outOfStock}
          onPress={handleBuyNow}
        />
        {addedBanner ? (
          <PrimaryButton
            title="Go to Cart"
            variant="secondary"
            onPress={onGoToCart}
          />
        ) : null}
      </View>

      {/* Bonus: Product Image Zoom Modal */}
      <Modal
        visible={zoomVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setZoomVisible(false)}
      >
        <View style={styles.zoomOverlay}>
          <Pressable
            onPress={() => setZoomVisible(false)}
            style={styles.zoomClose}
          >
            <Text style={styles.zoomCloseText}>✕ Close</Text>
          </Pressable>
          <Image
            source={imgSource}
            style={styles.zoomedImage}
            resizeMode="contain"
          />
          <Text style={styles.zoomCaption}>{product.name}</Text>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 14,
  },
  imageContainer: {
    height: 270,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
  image: {
    width: '90%',
    height: '86%',
  },
  zoomHint: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  category: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  name: {
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 26,
  },
  priceBlock: {
    gap: 2,
  },
  price: {
    fontSize: 24,
    fontWeight: '700',
  },
  wholesaleTag: {
    fontSize: 12,
    fontWeight: '600',
  },
  stock: {
    fontSize: 13,
    fontWeight: '600',
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
  },
  specBox: {
    marginTop: 4,
    gap: 4,
  },
  specTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  specItem: {
    fontSize: 13,
    lineHeight: 19,
  },
  qtyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  qtyLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: {
    fontSize: 18,
    fontWeight: '700',
  },
  qtyValue: {
    fontSize: 16,
    fontWeight: '700',
    minWidth: 28,
    textAlign: 'center',
  },
  bulkPresets: {
    flexDirection: 'row',
    gap: 8,
  },
  bulkChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  bulkText: {
    fontSize: 12,
    fontWeight: '700',
  },
  zoomOverlay: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.94)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  zoomClose: {
    position: 'absolute',
    top: 48,
    right: 20,
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  zoomCloseText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  zoomedImage: {
    width: '100%',
    height: '68%',
  },
  zoomCaption: {
    color: '#E2E8F0',
    fontSize: 15,
    fontWeight: '600',
    marginTop: 14,
    textAlign: 'center',
  },
});
