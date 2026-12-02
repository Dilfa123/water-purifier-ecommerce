import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { FeedbackBanner } from '../../components/FeedbackBanner';
import { FormInput } from '../../components/FormInput';
import { PrimaryButton } from '../../components/PrimaryButton';
import { formatINR } from '../../constants/orders';
import { useCart } from '../../context/CartContext';
import { useCatalog } from '../../context/CatalogContext';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../hooks/useAuth';
import { fetchUserAddresses } from '../../services/addressService';
import { placeOrder } from '../../services/orderService';
import { Address, DeliveryAddressSnapshot, PaymentMethod } from '../../types';
import { validatePhone, validateRequiredText } from '../../utils/validation';

interface CheckoutScreenProps {
  selectedAddress?: Address | null;
  onChooseAddress: () => void;
  onStartRazorpayPayment: (params: {
    orderId: string;
    orderNumber: string;
    total: number;
    razorpayOrderId: string;
    razorpayKeyId: string;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
  }) => void;
  onOrderPlaced: (orderId: string, orderNumber: string, total: number) => void;
}

export function CheckoutScreen({
  selectedAddress,
  onChooseAddress,
  onStartRazorpayPayment,
  onOrderPlaced,
}: CheckoutScreenProps) {
  const { firebaseUser, profile } = useAuth();
  const { productsById } = useCatalog();
  const { items, orderItems, subtotal, deliveryCharge, total, isWholesale, clearCart } =
    useCart();
  const { colors } = useTheme();

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [name, setName] = useState(selectedAddress?.name ?? profile?.name ?? '');
  const [phone, setPhone] = useState(selectedAddress?.phone ?? profile?.phone ?? '');
  const [addressLine, setAddressLine] = useState(selectedAddress?.addressLine ?? '');
  const [city, setCity] = useState(selectedAddress?.city ?? '');
  const [stateName, setStateName] = useState(selectedAddress?.state ?? '');
  const [postalCode, setPostalCode] = useState(selectedAddress?.postalCode ?? '');
  const [instructions, setInstructions] = useState(
    selectedAddress?.instructions ?? ''
  );
  const [defaultAddress, setDefaultAddress] = useState<Address | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (selectedAddress) {
      setName(selectedAddress.name);
      setPhone(selectedAddress.phone);
      setAddressLine(selectedAddress.addressLine);
      setCity(selectedAddress.city);
      setStateName(selectedAddress.state);
      setPostalCode(selectedAddress.postalCode);
      setInstructions(selectedAddress.instructions ?? '');
      return;
    }

    if (firebaseUser) {
      void fetchUserAddresses(firebaseUser.uid)
        .then((list) => {
          const def = list.find((a) => a.isDefault) ?? list[0];
          if (def) {
            setDefaultAddress(def);
            setName(def.name);
            setPhone(def.phone);
            setAddressLine(def.addressLine);
            setCity(def.city);
            setStateName(def.state);
            setPostalCode(def.postalCode);
            setInstructions(def.instructions ?? '');
          }
        })
        .catch(() => undefined);
    }
  }, [firebaseUser, selectedAddress]);

  const handlePlaceOrder = async () => {
    if (!firebaseUser || !profile) {
      return;
    }
    const validationErr =
      validateRequiredText(name, 'Recipient name') ??
      validatePhone(phone) ??
      validateRequiredText(addressLine, 'Delivery address') ??
      validateRequiredText(city, 'City') ??
      validateRequiredText(stateName, 'State') ??
      (postalCode.trim().length < 5 ? 'Enter a valid postal code.' : null);

    if (validationErr) {
      setError(validationErr);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const activeAddress = selectedAddress ?? defaultAddress;
      const trimmedInstructions = instructions.trim();
      const deliveryAddress: DeliveryAddressSnapshot = {
        name: name.trim(),
        phone: phone.trim(),
        addressLine: addressLine.trim(),
        city: city.trim(),
        state: stateName.trim(),
        postalCode: postalCode.trim(),
        ...(trimmedInstructions ? { instructions: trimmedInstructions } : {}),
        ...(typeof activeAddress?.latitude === 'number' &&
        Number.isFinite(activeAddress.latitude)
          ? { latitude: activeAddress.latitude }
          : {}),
        ...(typeof activeAddress?.longitude === 'number' &&
        Number.isFinite(activeAddress.longitude)
          ? { longitude: activeAddress.longitude }
          : {}),
      };

      const result = await placeOrder({
        userId: firebaseUser.uid,
        customerName: name.trim(),
        customerEmail: profile.email,
        customerPhone: phone.trim(),
        orderType: isWholesale ? 'WHOLESALE' : 'RETAIL',
        cartItems: items,
        productsById,
        deliveryAddress,
        paymentMethod,
      });

      if (
        paymentMethod === 'RAZORPAY' &&
        result.razorpayOrderId &&
        result.razorpayKeyId
      ) {
        onStartRazorpayPayment({
          orderId: result.orderId,
          orderNumber: result.orderNumber,
          total: result.total,
          razorpayOrderId: result.razorpayOrderId,
          razorpayKeyId: result.razorpayKeyId,
          customerName: name.trim(),
          customerEmail: profile.email,
          customerPhone: phone.trim(),
        });
        return;
      }

      clearCart();
      onOrderPlaced(result.orderId, result.orderNumber, result.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.container}
    >
      <FeedbackBanner message={error} variant="error" />

      {/* Address Card */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={styles.rowBetween}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Delivery Details
          </Text>
          <Pressable onPress={onChooseAddress}>
            <Text style={[styles.linkText, { color: colors.primary }]}>
              Saved Addresses
            </Text>
          </Pressable>
        </View>

        <FormInput label="Customer / Contact Name" value={name} onChangeText={setName} />
        <FormInput
          label="Phone Number"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />
        <FormInput
          label="Delivery Address"
          value={addressLine}
          onChangeText={setAddressLine}
          placeholder="Flat / House No, Street, Area"
        />
        <View style={styles.twoCol}>
          <View style={{ flex: 1 }}>
            <FormInput label="City" value={city} onChangeText={setCity} />
          </View>
          <View style={{ flex: 1 }}>
            <FormInput label="State" value={stateName} onChangeText={setStateName} />
          </View>
        </View>
        <FormInput
          label="Postal Code"
          value={postalCode}
          onChangeText={setPostalCode}
          keyboardType="number-pad"
        />
        <FormInput
          label="Delivery Instructions"
          value={instructions}
          onChangeText={setInstructions}
        />
      </View>

      {/* Order Summary */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          Order Summary ({orderItems.length} items • {isWholesale ? 'WHOLESALE' : 'RETAIL'})
        </Text>
        {orderItems.map((item) => (
          <View key={item.productId} style={styles.summaryLine}>
            <Text
              style={[styles.lineName, { color: colors.textSecondary }]}
              numberOfLines={1}
            >
              {item.quantity} × {item.productName}
            </Text>
            <Text style={[styles.lineVal, { color: colors.textPrimary }]}>
              {formatINR(item.lineTotal)}
            </Text>
          </View>
        ))}
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <View style={styles.summaryLine}>
          <Text style={{ color: colors.textSecondary }}>Subtotal</Text>
          <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>
            {formatINR(subtotal)}
          </Text>
        </View>
        <View style={styles.summaryLine}>
          <Text style={{ color: colors.textSecondary }}>Delivery Charge</Text>
          <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>
            {deliveryCharge === 0 ? 'FREE' : formatINR(deliveryCharge)}
          </Text>
        </View>
        <View style={styles.summaryLine}>
          <Text style={[styles.totalText, { color: colors.textPrimary }]}>Total</Text>
          <Text style={[styles.totalText, { color: colors.primary }]}>
            {formatINR(total)}
          </Text>
        </View>
      </View>

      {/* Payment Selection */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          Payment Method
        </Text>

        {(
          [
            {
              key: 'COD' as const,
              title: 'Cash on Delivery (COD)',
              sub: 'Pay at delivery; order saved directly in Firestore.',
            },
            {
              key: 'RAZORPAY' as const,
              title: 'Razorpay Test Mode (UPI / Card / NetBanking)',
              sub: 'Requires trusted backend API with Razorpay test keys for signature verification.',
            },
          ] as const
        ).map((opt) => {
          const active = paymentMethod === opt.key;
          return (
            <Pressable
              key={opt.key}
              onPress={() => setPaymentMethod(opt.key)}
              style={[
                styles.paymentOpt,
                {
                  borderColor: active ? colors.primary : colors.border,
                  backgroundColor: active ? colors.primaryLight : colors.surface,
                },
              ]}
            >
              <Text style={[styles.payTitle, { color: colors.textPrimary }]}>
                {active ? '◉ ' : '○ '}
                {opt.title}
              </Text>
              <Text style={[styles.paySub, { color: colors.textSecondary }]}>
                {opt.sub}
              </Text>
            </Pressable>
          );
        })}

        <PrimaryButton
          title={
            paymentMethod === 'RAZORPAY'
              ? `Pay ${formatINR(total)} with Razorpay`
              : `Place Order • ${formatINR(total)}`
          }
          onPress={() => void handlePlaceOrder()}
          loading={submitting}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 14,
    paddingBottom: 28,
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  linkText: {
    fontSize: 13,
    fontWeight: '700',
  },
  twoCol: {
    flexDirection: 'row',
    gap: 10,
  },
  summaryLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  lineName: {
    flex: 1,
    fontSize: 13,
  },
  lineVal: {
    fontSize: 13,
    fontWeight: '600',
  },
  divider: {
    height: 1,
  },
  totalText: {
    fontSize: 17,
    fontWeight: '700',
  },
  paymentOpt: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  payTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  paySub: {
    fontSize: 12,
  },
});
