import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { db } from '../config/firebase';
import { FIRESTORE_COLLECTIONS } from '../constants/collections';
import { APPROVAL_STATUSES, USER_ROLES } from '../constants/roles';
import { useAuth } from '../hooks/useAuth';
import { buildOrderSummary } from '../services/orderService';
import { CartItem, OrderItem } from '../types';
import { useCatalog } from './CatalogContext';

interface CartContextValue {
  items: CartItem[];
  orderItems: OrderItem[];
  itemCount: number;
  subtotal: number;
  deliveryCharge: number;
  total: number;
  isWholesale: boolean;
  addToCart: (productId: string, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

function cartStorageKey(uid: string | undefined): string {
  return `@califnco/cart_${uid ?? 'guest'}`;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { firebaseUser, profile, dealerApplication } = useAuth();
  const { productsById } = useCatalog();
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydratedKey, setHydratedKey] = useState<string | null>(null);

  const isWholesale =
    profile?.role === USER_ROLES.DEALER &&
    profile.accountStatus === 'ACTIVE' &&
    dealerApplication?.approvalStatus === APPROVAL_STATUSES.APPROVED;

  const uid = firebaseUser?.uid;
  const storageKey = cartStorageKey(uid);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const localRaw = await AsyncStorage.getItem(storageKey);
        if (localRaw && active) {
          const parsed = JSON.parse(localRaw) as CartItem[];
          if (Array.isArray(parsed)) {
            setItems(parsed);
          }
        } else if (active) {
          setItems([]);
        }

        if (uid && db) {
          const remoteSnap = await getDoc(
            doc(db, FIRESTORE_COLLECTIONS.CARTS, uid)
          );
          if (remoteSnap.exists() && active) {
            const remoteItems = (remoteSnap.data().items ?? []) as CartItem[];
            if (Array.isArray(remoteItems) && remoteItems.length > 0) {
              setItems(remoteItems);
              await AsyncStorage.setItem(storageKey, JSON.stringify(remoteItems));
            }
          }
        }
      } catch {
        // Local cart remains functional even if Firestore sync is unavailable.
      } finally {
        if (active) {
          setHydratedKey(storageKey);
        }
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [storageKey, uid]);

  useEffect(() => {
    if (hydratedKey !== storageKey) {
      return;
    }
    void AsyncStorage.setItem(storageKey, JSON.stringify(items)).catch(
      () => undefined
    );

    if (uid && db) {
      void setDoc(
        doc(db, FIRESTORE_COLLECTIONS.CARTS, uid),
        {
          userId: uid,
          items,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      ).catch(() => undefined);
    }
  }, [hydratedKey, items, storageKey, uid]);

  const addToCart = useCallback((productId: string, quantity = 1) => {
    if (quantity <= 0) {
      return;
    }
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === productId);
      if (existing) {
        return prev.map((i) =>
          i.productId === productId
            ? { ...i, quantity: i.quantity + quantity }
            : i
        );
      }
      return [...prev, { productId, quantity }];
    });
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }
    setItems((prev) =>
      prev.map((i) => (i.productId === productId ? { ...i, quantity } : i))
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const summary = useMemo(
    () => buildOrderSummary(items, productsById, isWholesale),
    [items, productsById, isWholesale]
  );

  const itemCount = useMemo(
    () => items.reduce((sum, i) => sum + i.quantity, 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        orderItems: summary.items,
        itemCount,
        subtotal: summary.subtotal,
        deliveryCharge: summary.deliveryCharge,
        total: summary.total,
        isWholesale,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within CartProvider');
  }
  return ctx;
}
