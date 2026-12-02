import {
  addDoc,
  collection,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { FIRESTORE_COLLECTIONS } from '../constants/collections';
import { ServiceRequest, ServiceType } from '../types';
import { mapFirebaseErrorMessage } from '../utils/validation';

function requireDb() {
  if (!db) {
    throw new Error('Firestore is not initialized.');
  }
  return db;
}

export interface CreateServiceRequestInput {
  userId: string;
  customerName: string;
  phone: string;
  serviceType: ServiceType;
  productName: string;
  preferredDate: string;
  preferredSlot: string;
  addressText: string;
  notes: string;
}

export async function createServiceRequest(
  input: CreateServiceRequestInput
): Promise<string> {
  const firestore = requireDb();
  try {
    const docRef = await addDoc(
      collection(firestore, FIRESTORE_COLLECTIONS.SERVICE_REQUESTS),
      {
        ...input,
        status: 'PENDING',
        createdAt: serverTimestamp(),
      }
    );
    return docRef.id;
  } catch (error) {
    throw new Error(mapFirebaseErrorMessage(error));
  }
}

export async function fetchUserServiceRequests(
  userId: string
): Promise<ServiceRequest[]> {
  const firestore = requireDb();
  try {
    const snap = await getDocs(
      query(
        collection(firestore, FIRESTORE_COLLECTIONS.SERVICE_REQUESTS),
        where('userId', '==', userId)
      )
    );
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() }) as ServiceRequest)
      .sort((a, b) => {
        const aTime =
          typeof a.createdAt === 'object' && a.createdAt !== null && 'seconds' in a.createdAt
            ? a.createdAt.seconds
            : 0;
        const bTime =
          typeof b.createdAt === 'object' && b.createdAt !== null && 'seconds' in b.createdAt
            ? b.createdAt.seconds
            : 0;
        return bTime - aTime;
      });
  } catch (error) {
    throw new Error(mapFirebaseErrorMessage(error));
  }
}

export function subscribeUserServiceRequests(
  userId: string,
  onUpdate: (items: ServiceRequest[]) => void
): () => void {
  if (!db) {
    return () => undefined;
  }

  return onSnapshot(
    query(
      collection(db, FIRESTORE_COLLECTIONS.SERVICE_REQUESTS),
      where('userId', '==', userId)
    ),
    (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }) as ServiceRequest)
        .sort((a, b) => {
          const aTime =
            typeof a.createdAt === 'object' && a.createdAt !== null && 'seconds' in a.createdAt
              ? a.createdAt.seconds
              : 0;
          const bTime =
            typeof b.createdAt === 'object' && b.createdAt !== null && 'seconds' in b.createdAt
              ? b.createdAt.seconds
              : 0;
          return bTime - aTime;
        });
      onUpdate(list);
    },
    () => undefined
  );
}
