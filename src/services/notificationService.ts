import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { Platform } from 'react-native';
import { publicAppEnv } from '../config/env';
import { auth, db } from '../config/firebase';
import { FIRESTORE_COLLECTIONS } from '../constants/collections';
import { AppNotification } from '../types';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function registerExpoPushNotifications(
  userId: string
): Promise<string | null> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('califnco-orders', {
        name: 'Orders & Service Updates',
        importance: Notifications.AndroidImportance.HIGH,
      });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted' || !Device.isDevice) {
      return null;
    }

    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ??
      Constants.easConfig?.projectId;
    if (!projectId) {
      return null;
    }

    const tokenResponse = await Notifications.getExpoPushTokenAsync({ projectId });
    const token = tokenResponse.data;

    if (db && token) {
      await updateDoc(doc(db, FIRESTORE_COLLECTIONS.USERS, userId), {
        expoPushToken: token,
      }).catch(() => undefined);
    }

    return token;
  } catch {
    // Expo Go on Android may disable remote push tokens; local notifications still work.
    return null;
  }
}

export async function triggerLocalNotification(
  title: string,
  body: string
): Promise<void> {
  try {
    await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: true },
      trigger: null,
    });
  } catch {
    // Ignore when notification permission is not granted.
  }
}

export async function createInAppNotification(
  userId: string,
  title: string,
  body: string,
  type: AppNotification['type'],
  relatedId?: string
): Promise<void> {
  if (!db) {
    return;
  }
  await addDoc(collection(db, FIRESTORE_COLLECTIONS.NOTIFICATIONS), {
    userId,
    title,
    body,
    type,
    isRead: false,
    relatedId: relatedId ?? null,
    createdAt: serverTimestamp(),
  }).catch(() => undefined);
}

export async function markNotificationAsRead(notificationId: string): Promise<void> {
  if (!db) {
    return;
  }
  await updateDoc(doc(db, FIRESTORE_COLLECTIONS.NOTIFICATIONS, notificationId), {
    isRead: true,
  });
}

export function subscribeUserNotifications(
  userId: string,
  onUpdate: (items: AppNotification[]) => void
): () => void {
  if (!db) {
    return () => undefined;
  }

  return onSnapshot(
    query(
      collection(db, FIRESTORE_COLLECTIONS.NOTIFICATIONS),
      where('userId', '==', userId)
    ),
    (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }) as AppNotification)
        .sort((a, b) => {
          const aSec =
            typeof a.createdAt === 'object' && a.createdAt !== null && 'seconds' in a.createdAt
              ? a.createdAt.seconds
              : 0;
          const bSec =
            typeof b.createdAt === 'object' && b.createdAt !== null && 'seconds' in b.createdAt
              ? b.createdAt.seconds
              : 0;
          return bSec - aSec;
        });
      onUpdate(list);
    },
    () => undefined
  );
}

export async function dispatchBackendOrderNotification(payload: {
  event: 'REGISTRATION' | 'ORDER_CREATED' | 'PAYMENT_CONFIRMED' | 'SERVICE_BOOKED';
  title: string;
  message: string;
  orderNumber?: string;
}): Promise<{ dispatched: boolean; reason?: string }> {
  if (!publicAppEnv.apiBaseUrl || !auth?.currentUser) {
    return {
      dispatched: false,
      reason: 'Backend notification API URL not configured.',
    };
  }

  try {
    const idToken = await auth.currentUser.getIdToken();
    const res = await fetch(`${publicAppEnv.apiBaseUrl}/api/notifications/send`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      return { dispatched: false, reason: `HTTP ${res.status}` };
    }
    return { dispatched: true };
  } catch (error) {
    return {
      dispatched: false,
      reason: error instanceof Error ? error.message : 'Network error',
    };
  }
}
