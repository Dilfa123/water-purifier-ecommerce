import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchSignInMethodsForEmail } from 'firebase/auth';
import {
  deleteDoc,
  doc,
  getDocFromServer,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  app,
  auth,
  db,
  firebaseInitializationError,
  isFirebaseConfigured,
  missingFirebaseEnvKeys,
} from '../config/firebase';
import { FirebaseStatus, ServiceProbeResult } from '../types';
import { extractErrorCode } from '../utils/validation';

const ASYNC_STORAGE_PROBE_KEY = '@califnco/phase1_bootstrap_check';
const AUTH_PROBE_EMAIL = 'connectivity-probe@invalid.local';

async function checkAsyncStorageAvailability(): Promise<boolean> {
  try {
    await AsyncStorage.setItem(ASYNC_STORAGE_PROBE_KEY, 'ok');
    const value = await AsyncStorage.getItem(ASYNC_STORAGE_PROBE_KEY);
    await AsyncStorage.removeItem(ASYNC_STORAGE_PROBE_KEY);
    return value === 'ok';
  } catch {
    return false;
  }
}

/**
 * Verifies Firebase Auth persistence hydration and performs a read-only
 * Identity Toolkit check without creating any user records.
 */
async function probeFirebaseAuth(): Promise<ServiceProbeResult> {
  if (!auth) {
    return { state: 'error', detail: 'Auth SDK failed to initialize.' };
  }
  if (!isFirebaseConfigured) {
    return {
      state: 'needs_configuration',
      detail: 'Missing Firebase environment variables in .env.',
    };
  }

  try {
    await auth.authStateReady();
    await fetchSignInMethodsForEmail(auth, AUTH_PROBE_EMAIL);
    return {
      state: 'connected',
      detail: 'Auth persistence hydrated & Identity Toolkit reachable.',
    };
  } catch (error) {
    const code = extractErrorCode(error);
    if (
      code === 'auth/configuration-not-found' ||
      code === 'auth/operation-not-allowed'
    ) {
      return {
        state: 'needs_configuration',
        code,
        detail: 'Enable Authentication & Sign-in providers in Firebase Console.',
      };
    }
    if (code === 'auth/invalid-api-key') {
      return {
        state: 'error',
        code,
        detail: 'Firebase API key rejected by Auth backend.',
      };
    }
    if (code === 'auth/network-request-failed') {
      return {
        state: 'error',
        code,
        detail: 'Network request to Firebase Auth failed.',
      };
    }
    return {
      state: 'error',
      code: code || undefined,
      detail: code ? `Auth probe returned ${code}.` : 'Auth probe failed.',
    };
  }
}

/**
 * Performs a read-only server fetch on a non-existent probe doc.
 * Creates no collections or documents; `permission-denied` confirms the
 * Firestore backend is reachable and security rules are enforced.
 */
async function probeCloudFirestore(): Promise<ServiceProbeResult> {
  if (!db) {
    return { state: 'error', detail: 'Firestore SDK failed to initialize.' };
  }
  if (!isFirebaseConfigured) {
    return {
      state: 'needs_configuration',
      detail: 'Missing Firebase environment variables in .env.',
    };
  }

  try {
    await getDocFromServer(doc(db, '_healthcheck', 'ping'));
    return {
      state: 'connected',
      detail: 'Firestore reachable (verify rules do not permit public reads).',
    };
  } catch (error) {
    const code = extractErrorCode(error);
    if (code === 'permission-denied') {
      return {
        state: 'connected',
        code,
        detail: 'Firestore server reachable & security rules enforced.',
      };
    }
    if (code === 'failed-precondition' || code === 'not-found') {
      return {
        state: 'needs_configuration',
        code,
        detail: 'Cloud Firestore database is not ready in Firebase Console.',
      };
    }
    if (code === 'unavailable') {
      return {
        state: 'error',
        code,
        detail: 'Cloud Firestore server unreachable (offline or blocked).',
      };
    }
    return {
      state: 'error',
      code: code || undefined,
      detail: code
        ? `Firestore probe returned ${code}.`
        : 'Firestore probe failed.',
    };
  }
}

/**
 * Runs an explicit temporary write -> server read -> delete cycle on a
 * single probe document, cleaning up in `finally`.
 */
export async function runTemporaryFirestoreReadWriteTest(): Promise<ServiceProbeResult> {
  if (!db) {
    return { state: 'error', detail: 'Firestore SDK failed to initialize.' };
  }
  if (!isFirebaseConfigured) {
    return {
      state: 'needs_configuration',
      detail: 'Missing Firebase environment variables in .env.',
    };
  }

  const tempDocRef = doc(db, '_connectivity_test', `probe_${Date.now()}`);
  let wroteDoc = false;

  try {
    await setDoc(tempDocRef, {
      check: 'phase1_ping',
      createdAt: serverTimestamp(),
    });
    wroteDoc = true;

    const snap = await getDocFromServer(tempDocRef);
    if (!snap.exists() || snap.data()?.check !== 'phase1_ping') {
      return {
        state: 'error',
        detail: 'Temporary document write completed, but server read verification failed.',
      };
    }

    return {
      state: 'connected',
      detail: 'Write, server read, and delete cleanup succeeded.',
    };
  } catch (error) {
    const code = extractErrorCode(error);
    if (code === 'permission-denied') {
      return {
        state: 'needs_configuration',
        code,
        detail:
          'Blocked by Firestore rules (permission-denied); secure mode is active.',
      };
    }
    return {
      state: 'error',
      code: code || undefined,
      detail: code
        ? `Read/write test returned ${code}.`
        : 'Temporary Firestore read/write test failed.',
    };
  } finally {
    if (wroteDoc) {
      await deleteDoc(tempDocRef).catch(() => undefined);
    }
  }
}

export async function inspectFirebaseStatus(): Promise<FirebaseStatus> {
  const [isAsyncStorageAvailable, authProbe, firestoreProbe] = await Promise.all([
    checkAsyncStorageAvailability(),
    probeFirebaseAuth(),
    probeCloudFirestore(),
  ]);

  return {
    isConfigured: isFirebaseConfigured,
    isAppInitialized: app !== null,
    isAuthInitialized: auth !== null,
    isFirestoreInitialized: db !== null,
    isAsyncStorageAvailable,
    missingEnvKeys: missingFirebaseEnvKeys,
    appName: app?.name ?? null,
    projectId: app?.options.projectId ?? null,
    errorMessage: firebaseInitializationError,
    checkedAt: new Date().toISOString(),
    authProbe,
    firestoreProbe,
  };
}
