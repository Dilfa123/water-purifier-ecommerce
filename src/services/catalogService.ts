import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { FIRESTORE_COLLECTIONS } from '../constants/collections';
import {
  CATALOG_SEED_CATEGORIES,
  CATALOG_SEED_PRODUCTS,
} from '../data/catalogSeed';
import { Category, Product } from '../types';

export async function fetchCategories(): Promise<Category[]> {
  if (!db) {
    return CATALOG_SEED_CATEGORIES;
  }
  try {
    const snap = await getDocs(
      query(
        collection(db, FIRESTORE_COLLECTIONS.CATEGORIES),
        orderBy('sortOrder', 'asc')
      )
    );
    if (snap.empty) {
      return CATALOG_SEED_CATEGORIES;
    }
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Category);
  } catch {
    return CATALOG_SEED_CATEGORIES;
  }
}

export async function fetchProducts(): Promise<Product[]> {
  if (!db) {
    return CATALOG_SEED_PRODUCTS;
  }
  try {
    const snap = await getDocs(collection(db, FIRESTORE_COLLECTIONS.PRODUCTS));
    if (snap.empty) {
      return CATALOG_SEED_PRODUCTS;
    }
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Product);
  } catch {
    return CATALOG_SEED_PRODUCTS;
  }
}

export function subscribeProducts(
  onProducts: (products: Product[]) => void
): () => void {
  if (!db) {
    onProducts(CATALOG_SEED_PRODUCTS);
    return () => undefined;
  }

  return onSnapshot(
    collection(db, FIRESTORE_COLLECTIONS.PRODUCTS),
    (snap) => {
      if (snap.empty) {
        onProducts(CATALOG_SEED_PRODUCTS);
        return;
      }
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Product);
      onProducts(list);
    },
    () => {
      onProducts(CATALOG_SEED_PRODUCTS);
    }
  );
}

export async function seedCatalogToFirestore(): Promise<{
  categoriesSeeded: number;
  productsSeeded: number;
}> {
  if (!db) {
    throw new Error('Firestore is not initialized.');
  }
  const batch = writeBatch(db);

  for (const cat of CATALOG_SEED_CATEGORIES) {
    batch.set(doc(db, FIRESTORE_COLLECTIONS.CATEGORIES, cat.id), cat);
  }
  for (const prod of CATALOG_SEED_PRODUCTS) {
    batch.set(doc(db, FIRESTORE_COLLECTIONS.PRODUCTS, prod.id), prod);
  }

  await batch.commit();
  return {
    categoriesSeeded: CATALOG_SEED_CATEGORIES.length,
    productsSeeded: CATALOG_SEED_PRODUCTS.length,
  };
}
