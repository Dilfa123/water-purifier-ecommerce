import AsyncStorage from '@react-native-async-storage/async-storage';
import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import * as firebaseAuth from 'firebase/auth';
import type { Auth, Persistence } from 'firebase/auth';
import { Firestore, getFirestore } from 'firebase/firestore';
import { Platform } from 'react-native';
import { getMissingFirebaseEnvKeys } from '../utils/envValidation';
import { firebaseEnvConfig } from './env';

type ReactNativePersistenceFactory = (storage: typeof AsyncStorage) => Persistence;

function getReactNativePersistenceSafe(): Persistence | undefined {
  const candidate = (
    firebaseAuth as typeof firebaseAuth & {
      getReactNativePersistence?: ReactNativePersistenceFactory;
    }
  ).getReactNativePersistence;

  if (typeof candidate === 'function') {
    return candidate(AsyncStorage);
  }
  return undefined;
}

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;
let initializationError: string | null = null;

function createFirebaseApp(): FirebaseApp {
  if (getApps().length > 0) {
    return getApp();
  }
  return initializeApp(firebaseEnvConfig);
}

function createFirebaseAuth(firebaseApp: FirebaseApp): Auth {
  if (Platform.OS === 'web') {
    return firebaseAuth.getAuth(firebaseApp);
  }

  const persistence = getReactNativePersistenceSafe();
  try {
    return firebaseAuth.initializeAuth(
      firebaseApp,
      persistence ? { persistence } : undefined
    );
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (code === 'auth/already-initialized') {
      return firebaseAuth.getAuth(firebaseApp);
    }
    throw error;
  }
}

try {
  appInstance = createFirebaseApp();
  authInstance = createFirebaseAuth(appInstance);
  dbInstance = getFirestore(appInstance);
} catch (error) {
  initializationError =
    error instanceof Error ? error.message : 'Unknown Firebase initialization error';
}

export const app = appInstance;
export const auth = authInstance;
export const db = dbInstance;
export const firebaseInitializationError = initializationError;
export const missingFirebaseEnvKeys = getMissingFirebaseEnvKeys(firebaseEnvConfig);
export const isFirebaseConfigured = missingFirebaseEnvKeys.length === 0;
