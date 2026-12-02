import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { FIRESTORE_COLLECTIONS } from '../constants/collections';
import { Address } from '../types';
import { mapFirebaseErrorMessage } from '../utils/validation';

function requireDb() {
  if (!db) {
    throw new Error('Firestore is not initialized.');
  }
  return db;
}

export async function fetchUserAddresses(userId: string): Promise<Address[]> {
  const firestore = requireDb();
  try {
    const snap = await getDocs(
      query(
        collection(firestore, FIRESTORE_COLLECTIONS.ADDRESSES),
        where('userId', '==', userId)
      )
    );
    const items = snap.docs.map(
      (d) => ({ id: d.id, ...d.data() }) as Address
    );
    return items.sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
  } catch (error) {
    throw new Error(mapFirebaseErrorMessage(error));
  }
}

export async function createUserAddress(
  userId: string,
  input: Omit<Address, 'id' | 'userId' | 'createdAt'>
): Promise<Address> {
  const firestore = requireDb();
  try {
    if (input.isDefault) {
      const existing = await fetchUserAddresses(userId);
      if (existing.length > 0) {
        const batch = writeBatch(firestore);
        for (const addr of existing) {
          if (addr.isDefault) {
            batch.update(
              doc(firestore, FIRESTORE_COLLECTIONS.ADDRESSES, addr.id),
              { isDefault: false }
            );
          }
        }
        await batch.commit();
      }
    }

    const docRef = await addDoc(
      collection(firestore, FIRESTORE_COLLECTIONS.ADDRESSES),
      {
        ...input,
        userId,
        createdAt: serverTimestamp(),
      }
    );

    return {
      ...input,
      id: docRef.id,
      userId,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    throw new Error(mapFirebaseErrorMessage(error));
  }
}

export async function setDefaultAddress(
  userId: string,
  addressId: string
): Promise<void> {
  const firestore = requireDb();
  try {
    const existing = await fetchUserAddresses(userId);
    const batch = writeBatch(firestore);
    for (const addr of existing) {
      batch.update(doc(firestore, FIRESTORE_COLLECTIONS.ADDRESSES, addr.id), {
        isDefault: addr.id === addressId,
      });
    }
    await batch.commit();
  } catch (error) {
    throw new Error(mapFirebaseErrorMessage(error));
  }
}

export async function removeUserAddress(addressId: string): Promise<void> {
  const firestore = requireDb();
  try {
    await deleteDoc(doc(firestore, FIRESTORE_COLLECTIONS.ADDRESSES, addressId));
  } catch (error) {
    throw new Error(mapFirebaseErrorMessage(error));
  }
}

export async function updateUserAddress(
  addressId: string,
  patch: Partial<Omit<Address, 'id' | 'userId' | 'createdAt'>>
): Promise<void> {
  const firestore = requireDb();
  try {
    await updateDoc(
      doc(firestore, FIRESTORE_COLLECTIONS.ADDRESSES, addressId),
      patch
    );
  } catch (error) {
    throw new Error(mapFirebaseErrorMessage(error));
  }
}
