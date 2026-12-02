import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { ProductCard } from '../../components/ProductCard';
import { APPROVAL_STATUSES, USER_ROLES } from '../../constants/roles';
import { useCart } from '../../context/CartContext';
import { useCatalog } from '../../context/CatalogContext';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../hooks/useAuth';
import { CategorySlug, Product } from '../../types';

interface ProductListingScreenProps {
  categoryId?: CategorySlug;
  onSelectProduct: (product: Product) => void;
}

type SortOption = 'featured' | 'price_asc' | 'price_desc';

export function ProductListingScreen({
  categoryId,
  onSelectProduct,
}: ProductListingScreenProps) {
  const { products, categories } = useCatalog();
  const { addToCart } = useCart();
  const { profile, dealerApplication } = useAuth();
  const { colors } = useTheme();
  const [selectedCategory, setSelectedCategory] = useState<CategorySlug | 'ALL'>(
    categoryId ?? 'ALL'
  );
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  const isWholesale =
    profile?.role === USER_ROLES.DEALER &&
    profile.accountStatus === 'ACTIVE' &&
    dealerApplication?.approvalStatus === APPROVAL_STATUSES.APPROVED;

  const filtered = useMemo(() => {
    const base =
      selectedCategory === 'ALL'
        ? products
        : products.filter((p) => p.category === selectedCategory);

    if (sortBy === 'price_asc') {
      return [...base].sort((a, b) =>
        (isWholesale ? a.dealerPrice : a.customerPrice) -
        (isWholesale ? b.dealerPrice : b.customerPrice)
      );
    }
    if (sortBy === 'price_desc') {
      return [...base].sort((a, b) =>
        (isWholesale ? b.dealerPrice : b.customerPrice) -
        (isWholesale ? a.dealerPrice : a.customerPrice)
      );
    }
    return base;
  }, [isWholesale, products, selectedCategory, sortBy]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* Category filter row */}
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterBar}
        contentContainerStyle={styles.filterContent}
        data={[{ id: 'ALL', name: 'All' }, ...categories.map((c) => ({ id: c.id, name: c.name }))]}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          const active = selectedCategory === item.id;
          return (
            <Pressable
              onPress={() => setSelectedCategory(item.id as CategorySlug | 'ALL')}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.primary : colors.surface,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: active ? '#FFFFFF' : colors.textPrimary },
                ]}
              >
                {item.name}
              </Text>
            </Pressable>
          );
        }}
      />

      {/* Sort Bar */}
      <View style={styles.sortRow}>
        <Text style={[styles.countText, { color: colors.textSecondary }]}>
          {filtered.length} products
        </Text>
        <View style={styles.sortButtons}>
          {(
            [
              { key: 'featured', label: 'Featured' },
              { key: 'price_asc', label: 'Price ↑' },
              { key: 'price_desc', label: 'Price ↓' },
            ] as const
          ).map((opt) => (
            <Pressable
              key={opt.key}
              onPress={() => setSortBy(opt.key)}
              style={[
                styles.sortBtn,
                {
                  backgroundColor:
                    sortBy === opt.key ? colors.primaryLight : colors.surface,
                  borderColor:
                    sortBy === opt.key ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '600',
                  color:
                    sortBy === opt.key ? colors.primary : colors.textSecondary,
                }}
              >
                {opt.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Product Grid */}
      <FlatList
        data={filtered}
        numColumns={2}
        keyExtractor={(item) => item.id}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.gridContent}
        renderItem={({ item }) => (
          <View style={styles.cell}>
            <ProductCard
              product={item}
              isWholesale={isWholesale}
              onPress={() => onSelectProduct(item)}
              onAddToCart={() =>
                addToCart(item.id, isWholesale ? item.minDealerQty : 1)
              }
            />
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  filterBar: {
    maxHeight: 54,
  },
  filterContent: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  sortRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  countText: {
    fontSize: 12,
    fontWeight: '600',
  },
  sortButtons: {
    flexDirection: 'row',
    gap: 6,
  },
  sortBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  gridContent: {
    paddingHorizontal: 12,
    paddingBottom: 24,
    gap: 10,
  },
  row: {
    gap: 10,
  },
  cell: {
    flex: 1,
  },
});
