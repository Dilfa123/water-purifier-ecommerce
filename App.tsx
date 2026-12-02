import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { AppBootstrapProvider } from './src/context/AppBootstrapContext';
import { AuthProvider } from './src/context/AuthContext';
import { CartProvider } from './src/context/CartContext';
import { CatalogProvider } from './src/context/CatalogContext';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import { RootNavigator } from './src/navigation/RootNavigator';

function AppShell() {
  const { isDark } = useTheme();
  return (
    <>
      <RootNavigator />
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppBootstrapProvider>
        <AuthProvider>
          <CatalogProvider>
            <CartProvider>
              <AppShell />
            </CartProvider>
          </CatalogProvider>
        </AuthProvider>
      </AppBootstrapProvider>
    </ThemeProvider>
  );
}
