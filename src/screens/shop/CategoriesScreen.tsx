import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useCatalog } from '../../context/CatalogContext';
import { useTheme } from '../../context/ThemeContext';
import { Category } from '../../types';

interface CategoriesScreenProps {
  onSelectCategory: (category: Category) => void;
  onViewAllProducts: () => void;
}

export function CategoriesScreen({
  onSelectCategory,
  onViewAllProducts,
}: CategoriesScreenProps) {
  const { categories, products } = useCatalog();
  const { colors } = useTheme();

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.container}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>
          Product Categories
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Browse {products.length} Califnco purifiers, dispensers, pumps, filters & spares.
        </Text>
      </View>

      <Pressable
        onPress={onViewAllProducts}
        style={[
          styles.allCard,
          { backgroundColor: colors.primaryLight, borderColor: colors.primary },
        ]}
      >
        <Text style={[styles.allTitle, { color: colors.primary }]}>
          View Full Catalog ({products.length} Products) →
        </Text>
      </Pressable>

      {categories.map((cat) => {
        const count = products.filter((p) => p.category === cat.id).length;
        return (
          <Pressable
            key={cat.id}
            onPress={() => onSelectCategory(cat)}
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={[styles.iconBox, { backgroundColor: colors.surfaceAlt }]}>
              <Text style={styles.icon}>{cat.icon}</Text>
            </View>
            <View style={styles.info}>
              <Text style={[styles.catTitle, { color: colors.textPrimary }]}>
                {cat.name}
              </Text>
              <Text style={[styles.catDesc, { color: colors.textSecondary }]}>
                {cat.description}
              </Text>
              <Text style={[styles.catCount, { color: colors.primary }]}>
                {count} products available
              </Text>
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 12,
  },
  header: {
    gap: 4,
    marginBottom: 4,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 13,
  },
  allCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    alignItems: 'center',
  },
  allTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  card: {
    flexDirection: 'row',
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 14,
    alignItems: 'center',
  },
  iconBox: {
    width: 54,
    height: 54,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    fontSize: 26,
  },
  info: {
    flex: 1,
    gap: 4,
  },
  catTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  catDesc: {
    fontSize: 12,
    lineHeight: 17,
  },
  catCount: {
    fontSize: 12,
    fontWeight: '600',
  },
});
