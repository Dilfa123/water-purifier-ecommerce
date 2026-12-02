import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { FeedbackBanner } from '../components/FeedbackBanner';
import { PrimaryButton } from '../components/PrimaryButton';
import {
  ACCOUNT_STATUSES,
  APPROVAL_STATUSES,
  USER_ROLES,
} from '../constants/roles';
import { useCart } from '../context/CartContext';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../hooks/useAuth';
import { AdminHomeScreen } from '../screens/AdminHomeScreen';
import { AdminLoginScreen } from '../screens/AdminLoginScreen';
import { CustomerLoginScreen } from '../screens/CustomerLoginScreen';
import { CustomerRegisterScreen } from '../screens/CustomerRegisterScreen';
import { DealerLoginScreen } from '../screens/DealerLoginScreen';
import { DealerPendingScreen } from '../screens/DealerPendingScreen';
import { DealerRegisterScreen } from '../screens/DealerRegisterScreen';
import { ForgotPasswordScreen } from '../screens/ForgotPasswordScreen';
import { Phase1StatusScreen } from '../screens/Phase1StatusScreen';
import { WelcomeScreen } from '../screens/WelcomeScreen';
import { AddressManagementScreen } from '../screens/shop/AddressManagementScreen';
import { CartScreen } from '../screens/shop/CartScreen';
import { CategoriesScreen } from '../screens/shop/CategoriesScreen';
import { CheckoutScreen } from '../screens/shop/CheckoutScreen';
import { NotificationsScreen } from '../screens/shop/NotificationsScreen';
import { OrderDetailsScreen } from '../screens/shop/OrderDetailsScreen';
import { OrderHistoryScreen } from '../screens/shop/OrderHistoryScreen';
import { OrderSuccessScreen } from '../screens/shop/OrderSuccessScreen';
import { PaymentScreen } from '../screens/shop/PaymentScreen';
import { ProductDetailsScreen } from '../screens/shop/ProductDetailsScreen';
import { ProductListingScreen } from '../screens/shop/ProductListingScreen';
import { ProfileScreen } from '../screens/shop/ProfileScreen';
import { SearchScreen } from '../screens/shop/SearchScreen';
import { ServiceBookingScreen } from '../screens/shop/ServiceBookingScreen';
import { ShopHomeScreen } from '../screens/shop/ShopHomeScreen';
import { Address, CategorySlug, Order, Product } from '../types';

export type AuthStackParamList = {
  Welcome: undefined;
  CustomerLogin: undefined;
  CustomerRegister: undefined;
  DealerLogin: undefined;
  DealerRegister: undefined;
  ForgotPassword: undefined;
  AdminLogin: undefined;
  Diagnostics: undefined;
};

export type ShopTabParamList = {
  HomeTab: undefined;
  CategoriesTab: undefined;
  CartTab: undefined;
  OrdersTab: undefined;
  ProfileTab: undefined;
};

export type ShopStackParamList = {
  MainTabs: undefined;
  ProductListing: { categoryId?: CategorySlug; title?: string };
  ProductDetails: { product: Product };
  Search: undefined;
  Checkout: undefined;
  AddressManagement: { selectForCheckout?: boolean };
  Payment: {
    orderId: string;
    orderNumber: string;
    total: number;
    razorpayOrderId: string;
    razorpayKeyId: string;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
  };
  OrderSuccess: { orderId: string; orderNumber: string; total: number };
  OrderDetails: { orderId: string; initialOrder?: Order | null };
  ServiceBooking: undefined;
  Notifications: undefined;
};

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const Tab = createBottomTabNavigator<ShopTabParamList>();
const ShopStack = createNativeStackNavigator<ShopStackParamList>();

function ShopTabs({ navigation }: { navigation: any }) {
  const { itemCount, isWholesale } = useCart();
  const { colors } = useTheme();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
      }}
    >
      <Tab.Screen
        name="HomeTab"
        options={{
          title: isWholesale ? 'Wholesale' : 'Home',
          tabBarIcon: () => <Text style={styles.tabIcon}>🏠</Text>,
        }}
      >
        {() => (
          <ShopHomeScreen
            onOpenSearch={() => navigation.navigate('Search')}
            onOpenCart={() => navigation.navigate('CartTab')}
            onOpenNotifications={() => navigation.navigate('Notifications')}
            onOpenProfile={() => navigation.navigate('ProfileTab')}
            onOpenCategory={(cat) =>
              navigation.navigate('ProductListing', {
                categoryId: cat.id,
                title: cat.name,
              })
            }
            onOpenProduct={(product) =>
              navigation.navigate('ProductDetails', { product })
            }
            onOpenServiceBooking={() => navigation.navigate('ServiceBooking')}
            onOpenAddresses={() =>
              navigation.navigate('AddressManagement', {
                selectForCheckout: false,
              })
            }
            onOpenOrders={() => navigation.navigate('OrdersTab')}
          />
        )}
      </Tab.Screen>

      <Tab.Screen
        name="CategoriesTab"
        options={{
          title: 'Catalog',
          tabBarIcon: () => <Text style={styles.tabIcon}>📦</Text>,
        }}
      >
        {() => (
          <CategoriesScreen
            onSelectCategory={(cat) =>
              navigation.navigate('ProductListing', {
                categoryId: cat.id,
                title: cat.name,
              })
            }
            onViewAllProducts={() =>
              navigation.navigate('ProductListing', { title: 'All Products' })
            }
          />
        )}
      </Tab.Screen>

      <Tab.Screen
        name="CartTab"
        options={{
          title: 'Cart',
          tabBarBadge: itemCount > 0 ? itemCount : undefined,
          tabBarIcon: () => <Text style={styles.tabIcon}>🛒</Text>,
        }}
      >
        {() => (
          <CartScreen
            onBrowseCatalog={() => navigation.navigate('CategoriesTab')}
            onProceedToCheckout={() => navigation.navigate('Checkout')}
          />
        )}
      </Tab.Screen>

      <Tab.Screen
        name="OrdersTab"
        options={{
          title: 'Orders',
          tabBarIcon: () => <Text style={styles.tabIcon}>🧾</Text>,
        }}
      >
        {() => (
          <OrderHistoryScreen
            onSelectOrder={(order) =>
              navigation.navigate('OrderDetails', {
                orderId: order.id,
                initialOrder: order,
              })
            }
          />
        )}
      </Tab.Screen>

      <Tab.Screen
        name="ProfileTab"
        options={{
          title: 'Profile',
          tabBarIcon: () => <Text style={styles.tabIcon}>👤</Text>,
        }}
      >
        {() => (
          <ProfileScreen
            onOpenAddresses={() =>
              navigation.navigate('AddressManagement', {
                selectForCheckout: false,
              })
            }
            onOpenServiceBooking={() => navigation.navigate('ServiceBooking')}
            onOpenNotifications={() => navigation.navigate('Notifications')}
          />
        )}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

function AuthenticatedShopNavigator() {
  const { colors } = useTheme();
  const [checkoutAddress, setCheckoutAddress] = useState<Address | null>(null);

  return (
    <ShopStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.textPrimary,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <ShopStack.Screen name="MainTabs" options={{ headerShown: false }}>
        {({ navigation }) => <ShopTabs navigation={navigation} />}
      </ShopStack.Screen>

      <ShopStack.Screen
        name="ProductListing"
        options={({ route }) => ({
          title: route.params?.title ?? 'Products',
        })}
      >
        {({ route, navigation }) => (
          <ProductListingScreen
            categoryId={route.params?.categoryId}
            onSelectProduct={(product) =>
              navigation.navigate('ProductDetails', { product })
            }
          />
        )}
      </ShopStack.Screen>

      <ShopStack.Screen
        name="ProductDetails"
        options={{ title: 'Product Details' }}
      >
        {({ route, navigation }) => (
          <ProductDetailsScreen
            product={route.params.product}
            onGoToCart={() =>
              navigation.navigate('MainTabs', { screen: 'CartTab' } as any)
            }
            onBuyNow={() => navigation.navigate('Checkout')}
          />
        )}
      </ShopStack.Screen>

      <ShopStack.Screen name="Search" options={{ title: 'Search Products' }}>
        {({ navigation }) => (
          <SearchScreen
            onSelectProduct={(product) =>
              navigation.navigate('ProductDetails', { product })
            }
          />
        )}
      </ShopStack.Screen>

      <ShopStack.Screen name="Checkout" options={{ title: 'Checkout' }}>
        {({ navigation }) => (
          <CheckoutScreen
            selectedAddress={checkoutAddress}
            onChooseAddress={() =>
              navigation.navigate('AddressManagement', {
                selectForCheckout: true,
              })
            }
            onStartRazorpayPayment={(params) =>
              navigation.navigate('Payment', params)
            }
            onOrderPlaced={(orderId, orderNumber, total) =>
              navigation.replace('OrderSuccess', { orderId, orderNumber, total })
            }
          />
        )}
      </ShopStack.Screen>

      <ShopStack.Screen
        name="AddressManagement"
        options={{ title: 'Delivery Addresses' }}
      >
        {({ route, navigation }) => (
          <AddressManagementScreen
            onSelectForCheckout={
              route.params?.selectForCheckout
                ? (addr) => {
                    setCheckoutAddress(addr);
                    navigation.goBack();
                  }
                : undefined
            }
          />
        )}
      </ShopStack.Screen>

      <ShopStack.Screen
        name="Payment"
        options={{ title: 'Razorpay Test Checkout' }}
      >
        {({ route, navigation }) => (
          <PaymentScreen
            {...route.params}
            onSuccess={(orderId, orderNumber, total) =>
              navigation.replace('OrderSuccess', { orderId, orderNumber, total })
            }
            onCancel={() => navigation.goBack()}
          />
        )}
      </ShopStack.Screen>

      <ShopStack.Screen
        name="OrderSuccess"
        options={{ title: 'Order Confirmed', headerBackVisible: false }}
      >
        {({ route, navigation }) => (
          <OrderSuccessScreen
            orderNumber={route.params.orderNumber}
            total={route.params.total}
            onViewOrder={() =>
              navigation.replace('OrderDetails', {
                orderId: route.params.orderId,
              })
            }
            onContinueShopping={() => navigation.popToTop()}
          />
        )}
      </ShopStack.Screen>

      <ShopStack.Screen
        name="OrderDetails"
        options={{ title: 'Order Details' }}
      >
        {({ route }) => (
          <OrderDetailsScreen
            orderId={route.params.orderId}
            initialOrder={route.params.initialOrder}
          />
        )}
      </ShopStack.Screen>

      <ShopStack.Screen
        name="ServiceBooking"
        options={{ title: 'Service Booking' }}
      >
        {() => <ServiceBookingScreen />}
      </ShopStack.Screen>

      <ShopStack.Screen
        name="Notifications"
        options={{ title: 'Notifications' }}
      >
        {() => <NotificationsScreen />}
      </ShopStack.Screen>
    </ShopStack.Navigator>
  );
}

function AuthNavigator() {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name="Welcome">
        {({ navigation }) => (
          <WelcomeScreen
            onNavigate={(route) => {
              const map = {
                welcome: 'Welcome',
                customerLogin: 'CustomerLogin',
                customerRegister: 'CustomerRegister',
                dealerLogin: 'DealerLogin',
                dealerRegister: 'DealerRegister',
                forgotPassword: 'ForgotPassword',
                adminLogin: 'AdminLogin',
                diagnostics: 'Diagnostics',
              } as const;
              navigation.navigate(map[route]);
            }}
          />
        )}
      </AuthStack.Screen>
      <AuthStack.Screen name="CustomerLogin">
        {({ navigation }) => (
          <CustomerLoginScreen
            onBack={() => navigation.goBack()}
            onForgotPassword={() => navigation.navigate('ForgotPassword')}
            onNavigateRegister={() => navigation.navigate('CustomerRegister')}
          />
        )}
      </AuthStack.Screen>
      <AuthStack.Screen name="CustomerRegister">
        {({ navigation }) => (
          <CustomerRegisterScreen
            onBack={() => navigation.goBack()}
            onNavigateLogin={() => navigation.navigate('CustomerLogin')}
          />
        )}
      </AuthStack.Screen>
      <AuthStack.Screen name="DealerLogin">
        {({ navigation }) => (
          <DealerLoginScreen
            onBack={() => navigation.goBack()}
            onForgotPassword={() => navigation.navigate('ForgotPassword')}
            onNavigateRegister={() => navigation.navigate('DealerRegister')}
          />
        )}
      </AuthStack.Screen>
      <AuthStack.Screen name="DealerRegister">
        {({ navigation }) => (
          <DealerRegisterScreen
            onBack={() => navigation.goBack()}
            onNavigateLogin={() => navigation.navigate('DealerLogin')}
          />
        )}
      </AuthStack.Screen>
      <AuthStack.Screen name="ForgotPassword">
        {({ navigation }) => (
          <ForgotPasswordScreen onBack={() => navigation.goBack()} />
        )}
      </AuthStack.Screen>
      <AuthStack.Screen name="AdminLogin">
        {({ navigation }) => (
          <AdminLoginScreen onBack={() => navigation.goBack()} />
        )}
      </AuthStack.Screen>
      <AuthStack.Screen name="Diagnostics">
        {({ navigation }) => (
          <Phase1StatusScreen onBack={() => navigation.goBack()} />
        )}
      </AuthStack.Screen>
    </AuthStack.Navigator>
  );
}

export function RootNavigator() {
  const {
    firebaseUser,
    profile,
    dealerApplication,
    isHydrating,
    sessionError,
    refreshSession,
    logout,
  } = useAuth();
  const { isDark, colors } = useTheme();

  if (isHydrating) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
          Restoring your session...
        </Text>
      </View>
    );
  }

  const renderContent = () => {
    if (!firebaseUser) {
      return <AuthNavigator />;
    }

    if (sessionError || !profile) {
      return (
        <View style={[styles.centered, { backgroundColor: colors.background }]}>
          <FeedbackBanner
            message={
              sessionError ??
              'Unable to load your user profile from Firestore.'
            }
            variant="error"
          />
          <View style={styles.recoveryActions}>
            <PrimaryButton title="Retry" onPress={() => void refreshSession()} />
            <PrimaryButton
              title="Sign Out"
              variant="danger"
              onPress={() => void logout()}
            />
          </View>
        </View>
      );
    }

    if (profile.role === USER_ROLES.ADMIN) {
      return <AdminHomeScreen />;
    }

    if (profile.role === USER_ROLES.DEALER) {
      const isApproved =
        profile.accountStatus === ACCOUNT_STATUSES.ACTIVE &&
        dealerApplication?.approvalStatus === APPROVAL_STATUSES.APPROVED;
      if (!isApproved) {
        return <DealerPendingScreen />;
      }
    }

    return <AuthenticatedShopNavigator />;
  };

  return (
    <SafeAreaProvider>
      <NavigationContainer theme={isDark ? DarkTheme : DefaultTheme}>
        {renderContent()}
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 14,
  },
  loadingText: {
    textAlign: 'center',
    fontSize: 14,
  },
  recoveryActions: {
    gap: 10,
  },
  tabIcon: {
    fontSize: 18,
  },
});
