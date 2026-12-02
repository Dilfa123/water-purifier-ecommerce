import React, { createContext, useContext } from 'react';
import { useFirebaseStatus } from '../hooks/useFirebaseStatus';
import { FirebaseStatus } from '../types';

interface AppBootstrapContextValue {
  status: FirebaseStatus;
  isLoading: boolean;
  refresh: () => Promise<void>;
}

const AppBootstrapContext = createContext<AppBootstrapContextValue | undefined>(undefined);

export function AppBootstrapProvider({ children }: { children: React.ReactNode }) {
  const value = useFirebaseStatus();
  return (
    <AppBootstrapContext.Provider value={value}>
      {children}
    </AppBootstrapContext.Provider>
  );
}

export function useAppBootstrap(): AppBootstrapContextValue {
  const context = useContext(AppBootstrapContext);
  if (!context) {
    throw new Error('useAppBootstrap must be used within AppBootstrapProvider');
  }
  return context;
}
