import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { AppBootstrapProvider } from './src/context/AppBootstrapContext';
import { AuthProvider } from './src/context/AuthContext';
import { RootNavigator } from './src/navigation/RootNavigator';

export default function App() {
  return (
    <AppBootstrapProvider>
      <AuthProvider>
        <RootNavigator />
        <StatusBar style="auto" />
      </AuthProvider>
    </AppBootstrapProvider>
  );
}
