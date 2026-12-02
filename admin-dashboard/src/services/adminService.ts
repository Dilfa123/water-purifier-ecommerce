import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import {
  CATALOG_SEED_CATEGORIES,
  CATALOG_SEED_PRODUCTS,
} from '../data/catalogSeed';
import {
  Category,
  DealerApplication,
  OrderRecord,
  OrderStatus,
  PaymentRecord,
  Product,
  ServiceRequestRecord,
  ServiceStatus,
  StoreSettings,
  UserRecord,
} from '../types';

export async function loginAdmin(
  email: string,
  password: string
): Promise<UserRecord> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  const snap = await getDoc(doc(db, 'users', cred.user.uid));
  if (!snap.exists()) {
    await signOut(auth);
    throw new Error('Admin user profile not found in Firestore.');
  }
  const user = snap.data() as UserRecord;
  if (user.role !== 'ADMIN' || user.accountStatus !== 'ACTIVE') {
    await signOut(auth);
    throw new Error('Access denied: Account is not an active ADMIN.');
  }
  return user;
}

export async function logoutAdmin(): Promise<void> {
  await signOut(auth);
}

export async function verifyAdminUser(uid: string): Promise<UserRecord | null> {
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) {
    return null;
  }
  const data = snap.data() as UserRecord;
  if (data.role !== 'ADMIN' || data.accountStatus !== 'ACTIVE') {
    return null;
  }
  return data;
}

export function subscribeCollection<T>(
  collectionName: string,
  onData: (rows: T[]) => void,
  onError?: (err: Error) => void
): () => void {
  return onSnapshot(
    collection(db, collectionName),
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T);
      onData(list);
    },
    (err) => {
      if (onError) {
        onError(err);
      }
    }
  );
}

export async function seedCatalog(): Promise<void> {
  const batch = writeBatch(db);
  for (const cat of CATALOG_SEED_CATEGORIES) {
    batch.set(doc(db, 'categories', cat.id), cat);
  }
  for (const prod of CATALOG_SEED_PRODUCTS) {
    batch.set(doc(db, 'products', prod.id), prod);
  }
  await batch.commit();
}

export async function upsertProduct(product: Product): Promise<void> {
  await setDoc(doc(db, 'products', product.id), product, { merge: true });
}

export async function deleteProduct(productId: string): Promise<void> {
  await deleteDoc(doc(db, 'products', productId));
}

export async function upsertCategory(category: Category): Promise<void> {
  await setDoc(doc(db, 'categories', category.id), category, { merge: true });
}

export async function deleteCategory(categoryId: string): Promise<void> {
  await deleteDoc(doc(db, 'categories', categoryId));
}

export async function updateOrderStatus(
  orderId: string,
  orderStatus: OrderStatus
): Promise<void> {
  await updateDoc(doc(db, 'orders', orderId), { orderStatus });
}

export async function reviewDealer(
  userId: string,
  decision: 'APPROVED' | 'REJECTED' | 'SUSPENDED'
): Promise<void> {
  const batch = writeBatch(db);
  const appRef = doc(db, 'dealerApplications', userId);
  const userRef = doc(db, 'users', userId);

  if (decision === 'SUSPENDED') {
    batch.update(appRef, { approvalStatus: 'REJECTED' });
    batch.update(userRef, { accountStatus: 'SUSPENDED' });
  } else {
    batch.update(appRef, { approvalStatus: decision });
    batch.update(userRef, {
      accountStatus: decision === 'APPROVED' ? 'ACTIVE' : 'REJECTED',
    });
  }
  await batch.commit();
}

export async function updateServiceRequest(
  requestId: string,
  status: ServiceStatus,
  technicianName?: string
): Promise<void> {
  await updateDoc(doc(db, 'serviceRequests', requestId), {
    status,
    technicianName: technicianName?.trim() || '',
  });
}

export async function loadStoreSettings(): Promise<StoreSettings> {
  const snap = await getDoc(doc(db, 'settings', 'store'));
  if (snap.exists()) {
    return snap.data() as StoreSettings;
  }
  return {
    storeName: 'Califnco Water Purifiers',
    supportEmail: 'support@califnco.com',
    supportPhone: '+91 9876543210',
    retailDeliveryFee: 199,
    retailFreeThreshold: 5000,
    wholesaleDeliveryFee: 399,
    wholesaleFreeThreshold: 15000,
  };
}

export async function saveStoreSettings(settings: StoreSettings): Promise<void> {
  await setDoc(doc(db, 'settings', 'store'), settings, { merge: true });
}

export async function uploadToCloudinary(file: File): Promise<string> {
  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
  const preset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;
  if (!cloudName || !preset) {
    throw new Error(
      'Set VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET in admin-dashboard/.env.'
    );
  }
  const fd = new FormData();
  fd.append('file', file);
  fd.append('upload_preset', preset);
  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    { method: 'POST', body: fd }
  );
  if (!res.ok) {
    throw new Error(`Cloudinary upload failed (HTTP ${res.status}).`);
  }
  const json = (await res.json()) as { secure_url?: string };
  if (!json.secure_url) {
    throw new Error('Cloudinary did not return secure_url.');
  }
  return json.secure_url;
}

export type AdminDataState = {
  orders: OrderRecord[];
  products: Product[];
  categories: Category[];
  users: UserRecord[];
  dealers: DealerApplication[];
  services: ServiceRequestRecord[];
  payments: PaymentRecord[];
};
