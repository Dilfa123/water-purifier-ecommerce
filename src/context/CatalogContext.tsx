import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  CATALOG_SEED_CATEGORIES,
  CATALOG_SEED_PRODUCTS,
} from '../data/catalogSeed';
import {
  fetchCategories,
  fetchProducts,
  subscribeProducts,
} from '../services/catalogService';
import { Category, Product } from '../types';

interface CatalogContextValue {
  categories: Category[];
  products: Product[];
  productsById: Record<string, Product>;
  isLoading: boolean;
  refreshCatalog: () => Promise<void>;
}

const CatalogContext = createContext<CatalogContextValue | undefined>(undefined);

export function CatalogProvider({ children }: { children: React.ReactNode }) {
  const [categories, setCategories] = useState<Category[]>(CATALOG_SEED_CATEGORIES);
  const [products, setProducts] = useState<Product[]>(CATALOG_SEED_PRODUCTS);
  const [isLoading, setIsLoading] = useState(true);

  const refreshCatalog = useCallback(async () => {
    setIsLoading(true);
    const [cats, prods] = await Promise.all([fetchCategories(), fetchProducts()]);
    setCategories(cats);
    setProducts(prods);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    void fetchCategories().then((cats) => {
      if (active) {
        setCategories(cats);
      }
    });

    const unsub = subscribeProducts((nextProducts) => {
      if (active) {
        setProducts(nextProducts);
        setIsLoading(false);
      }
    });

    return () => {
      active = false;
      unsub();
    };
  }, []);

  const productsById = useMemo(() => {
    const map: Record<string, Product> = {};
    for (const product of products) {
      map[product.id] = product;
    }
    return map;
  }, [products]);

  return (
    <CatalogContext.Provider
      value={{ categories, products, productsById, isLoading, refreshCatalog }}
    >
      {children}
    </CatalogContext.Provider>
  );
}

export function useCatalog(): CatalogContextValue {
  const ctx = useContext(CatalogContext);
  if (!ctx) {
    throw new Error('useCatalog must be used within CatalogProvider');
  }
  return ctx;
}
