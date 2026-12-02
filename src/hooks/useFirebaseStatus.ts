import { useCallback, useEffect, useState } from 'react';
import { inspectFirebaseStatus } from '../services/firebaseStatusService';
import { FirebaseStatus } from '../types';

const INITIAL_STATUS: FirebaseStatus = {
  isConfigured: false,
  isAppInitialized: false,
  isAuthInitialized: false,
  isFirestoreInitialized: false,
  isAsyncStorageAvailable: false,
  missingEnvKeys: [],
  appName: null,
  projectId: null,
  errorMessage: null,
  checkedAt: null,
  authProbe: { state: 'needs_configuration', detail: 'Pending check...' },
  firestoreProbe: { state: 'needs_configuration', detail: 'Pending check...' },
};

export function useFirebaseStatus() {
  const [status, setStatus] = useState<FirebaseStatus>(INITIAL_STATUS);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    const nextStatus = await inspectFirebaseStatus();
    setStatus(nextStatus);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { status, isLoading, refresh };
}
