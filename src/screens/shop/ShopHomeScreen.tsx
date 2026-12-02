import React, { useMemo } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ProductCard } from '../../components/ProductCard';
import { APPROVAL_STATUSES, USER_ROLES } from '../../constants/roles';
import { useCart } from '../../context/CartContext';
import { useCatalog } from '../../context/CatalogContext';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../hooks/useAuth';
import { Category, Product } from '../../types';

interface ShopHomeScreenProps {
  onOpenSearch: () => void;
  onOpenCart: () => void;
  onOpenNotifications: () => void;
  onOpenProfile: () => void;
  onOpenCategory: (category: Category) => void;
  onOpenProduct: (product: Product) => void;
  onOpenServiceBooking: () => void;
  onOpenAddresses: () => void;
  onOpenOrders: () => void;
}

const PROMO_BANNERS = [
  {
    id: 'b1',
    tag: 'MEGA WATER WEEK',
    title: 'Up to 18% Off RO+UV+Alkaline Purifiers',
    subtitle: 'Free standard installation & 1-year warranty on domestic RO units.',
    bg: '#0B6E99',
  },
  {
    id: 'b2',
    tag: 'ANNUAL MAINTENANCE',
    title: 'Book Certified Technician Visit in 60s',
    subtitle: 'Filter replacement, TDS calibration & leak checks across India.',
    bg: '#0F766E',
  },
  {
    id: 'b3',
    tag: 'DEALER WHOLESALE',
    title: 'Bulk Pricing on Boosters, Filters & Spares',
    subtitle: 'Approved Califnco dealers unlock up to 35% margin on bulk orders.',
    bg: '#1E3A8A',
  },
];

export function ShopHomeScreen({
  onOpenSearch,
  onOpenCart,
  onOpenNotifications,
  onOpenProfile,
  onOpenCategory,
  onOpenProduct,
  onOpenServiceBooking,
  onOpenAddresses,
  onOpenOrders,
}: ShopHomeScreenProps) {
  const { profile, dealerApplication } = useAuth();
  const { categories, products } = useCatalog();
  const { addToCart, itemCount } = useCart();
  const { colors } = useTheme();

  const isApprovedDealer =
    profile?.role === USER_ROLES.DEALER &&
    profile.accountStatus === 'ACTIVE' &&
    dealerApplication?.approvalStatus === APPROVAL_STATUSES.APPROVED;

  const bestSellers = useMemo(
    () => products.filter((p) => p.isBestSeller).slice(0, 8),
    [products]
  );
  const recommended = useMemo(
    () => products.filter((p) => p.isRecommended).slice(0, 8),
    [products]
  );
  const featured = useMemo(
    () => products.filter((p) => p.isFeatured).slice(0, 8),
    [products]
  );
  const specialOffers = useMemo(
    () => products.filter((p) => p.isSpecialOffer).slice(0, 8),
    [products]
  );

  const handleQuickAdd = (product: Product) => {
    const qty = isApprovedDealer ? product.minDealerQty : 1;
    addToCart(product.id, qty);
  };

  const renderShelf = (title: string, data: Product[]) => {
    if (data.length === 0) {
      return null;
    }
    return (
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          {title}
        </Text>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={data}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.horizontalList}
          renderItem={({ item }) => (
            <ProductCard
              product={item}
              isWholesale={isApprovedDealer}
              compact
              onPress={() => onOpenProduct(item)}
              onAddToCart={() => handleQuickAdd(item)}
            />
          )}
        />
      </View>
    );
  };

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.container}
    >
      {/* Top Bar */}
      <View style={styles.topBar}>
        <View style={styles.brandBlock}>
          <Text style={[styles.eyebrow, { color: colors.primary }]}>
            {isApprovedDealer ? 'CALIFNCO WHOLESALE' : 'CALIFNCO STORE'}
          </Text>
          <Text style={[styles.greeting, { color: colors.textPrimary }]}>
            Hello, {profile?.name?.split(' ')[0] ?? 'Guest'}
          </Text>
        </View>

        <View style={styles.topActions}>
          <Pressable
            onPress={onOpenNotifications}
            style={[
              styles.iconBtn,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={styles.iconText}>🔔</Text>
          </Pressable>
          <Pressable
            onPress={onOpenCart}
            style={[
              styles.iconBtn,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={styles.iconText}>🛒</Text>
            {itemCount > 0 ? (
              <View style={[styles.cartBadge, { backgroundColor: colors.primary }]}>
                <Text style={styles.cartBadgeText}>{itemCount}</Text>
              </View>
            ) : null}
          </Pressable>
          <Pressable
            onPress={onOpenProfile}
            style={[
              styles.iconBtn,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={styles.iconText}>👤</Text>
          </Pressable>
        </View>
      </View>

      {/* Search Bar */}
      <Pressable
        onPress={onOpenSearch}
        style={[
          styles.searchBar,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.searchPlaceholder, { color: colors.textSecondary }]}>
          🔍 Search RO purifiers, booster pumps, membranes, spares...
        </Text>
      </Pressable>

      {/* Banners */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.bannerList}
      >
        {PROMO_BANNERS.map((banner) => (
          <View
            key={banner.id}
            style={[styles.bannerCard, { backgroundColor: banner.bg }]}
          >
            <Text style={styles.bannerTag}>{banner.tag}</Text>
            <Text style={styles.bannerTitle}>{banner.title}</Text>
            <Text style={styles.bannerSub}>{banner.subtitle}</Text>
          </View>
        ))}
      </ScrollView>

      {/* Quick Actions */}
      <View style={styles.quickRow}>
        <Pressable
          onPress={onOpenServiceBooking}
          style={[
            styles.quickCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={styles.quickIcon}>🛠️</Text>
          <Text style={[styles.quickLabel, { color: colors.textPrimary }]}>
            Book Service
          </Text>
        </Pressable>
        <Pressable
          onPress={onOpenAddresses}
          style={[
            styles.quickCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={styles.quickIcon}>📍</Text>
          <Text style={[styles.quickLabel, { color: colors.textPrimary }]}>
            Addresses
          </Text>
        </Pressable>
        <Pressable
          onPress={onOpenOrders}
          style={[
            styles.quickCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={styles.quickIcon}>📦</Text>
          <Text style={[styles.quickLabel, { color: colors.textPrimary }]}>
            My Orders
          </Text>
        </Pressable>
      </View>

      {/* Categories */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          Shop by Category
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.horizontalList}
        >
          {categories.map((cat) => (
            <Pressable
              key={cat.id}
              onPress={() => onOpenCategory(cat)}
              style={[
                styles.catPill,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={styles.catIcon}>{cat.icon}</Text>
              <Text style={[styles.catName, { color: colors.textPrimary }]}>
                {cat.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {renderShelf('Best-Selling Products', bestSellers)}
      {renderShelf('Special Offers', specialOffers)}
      {renderShelf('Recommended For You', recommended)}
      {renderShelf('Featured Systems', featured)}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 14,
    paddingBottom: 28,
    gap: 16,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  brandBlock: {
    gap: 2,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  greeting: {
    fontSize: 21,
    fontWeight: '700',
  },
  topActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  iconText: {
    fontSize: 18,
  },
  cartBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  cartBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  searchBar: {
    marginHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  searchPlaceholder: {
    fontSize: 13,
  },
  bannerList: {
    paddingHorizontal: 16,
    gap: 12,
  },
  bannerCard: {
    width: 295,
    borderRadius: 16,
    padding: 16,
    gap: 6,
  },
  bannerTag: {
    color: '#BAE6FD',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  bannerTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
    lineHeight: 22,
  },
  bannerSub: {
    color: '#E0F2FE',
    fontSize: 12,
    lineHeight: 17,
  },
  quickRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 10,
  },
  quickCard: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: 'center',
    gap: 4,
  },
  quickIcon: {
    fontSize: 20,
  },
  quickLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    paddingHorizontal: 16,
  },
  horizontalList: {
    paddingHorizontal: 16,
    gap: 12,
  },
  catPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  catIcon: {
    fontSize: 18,
  },
  catName: {
    fontSize: 13,
    fontWeight: '600',
  },
});
