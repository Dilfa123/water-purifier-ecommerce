import React, { useMemo, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ProductCard } from '../../components/ProductCard';
import { APPROVAL_STATUSES, USER_ROLES } from '../../constants/roles';
import { useCart } from '../../context/CartContext';
import { useCatalog } from '../../context/CatalogContext';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../hooks/useAuth';
import { Product } from '../../types';

interface SearchScreenProps {
  onSelectProduct: (product: Product) => void;
}

export function SearchScreen({ onSelectProduct }: SearchScreenProps) {
  const { products } = useCatalog();
  const { addToCart } = useCart();
  const { profile, dealerApplication } = useAuth();
  const { colors } = useTheme();
  const [queryText, setQueryText] = useState('');

  const isWholesale =
    profile?.role === USER_ROLES.DEALER &&
    profile.accountStatus === 'ACTIVE' &&
    dealerApplication?.approvalStatus === APPROVAL_STATUSES.APPROVED;

  const results = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    if (!q) {
      return products;
    }
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
    );
  }, [products, queryText]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={styles.searchWrap}>
        <TextInput
          value={queryText}
          onChangeText={setQueryText}
          placeholder="Search by product name, SKU, or category..."
          placeholderTextColor={colors.textSecondary}
          autoFocus
          style={[
            styles.input,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              color: colors.textPrimary,
            },
          ]}
        />
      </View>

      {results.length === 0 ? (
        <View style={styles.empty}>
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            No products matched "{queryText}".
          </Text>
        </View>
      ) : (
        <FlatList
          data={results}
          numColumns={2}
          keyExtractor={(item) => item.id}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.grid}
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
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  searchWrap: {
    padding: 14,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
  },
  grid: {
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
  empty: {
    padding: 32,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
  },
});
