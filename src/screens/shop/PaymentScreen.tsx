import React, { useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { FeedbackBanner } from '../../components/FeedbackBanner';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useCart } from '../../context/CartContext';
import { useTheme } from '../../context/ThemeContext';
import { verifyRazorpayPaymentOnBackend } from '../../services/orderService';

interface PaymentScreenProps {
  orderId: string;
  orderNumber: string;
  total: number;
  razorpayOrderId: string;
  razorpayKeyId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  onSuccess: (orderId: string, orderNumber: string, total: number) => void;
  onCancel: () => void;
}

export function PaymentScreen({
  orderId,
  orderNumber,
  total,
  razorpayOrderId,
  razorpayKeyId,
  customerName,
  customerEmail,
  customerPhone,
  onSuccess,
  onCancel,
}: PaymentScreenProps) {
  const { clearCart } = useCart();
  const { colors } = useTheme();
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checkoutHtml = useMemo(() => {
    const options = JSON.stringify({
      key: razorpayKeyId,
      amount: Math.round(total * 100),
      currency: 'INR',
      name: 'Califnco Water Purifiers',
      description: `Order ${orderNumber}`,
      order_id: razorpayOrderId,
      prefill: {
        name: customerName,
        email: customerEmail,
        contact: customerPhone,
      },
      theme: { color: '#0B6E99' },
    });

    return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
</head>
<body style="font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;background:#F4F8FB;">
  <p style="color:#0F172A;">Opening Razorpay Test Checkout...</p>
  <script>
    var opts = ${options};
    opts.handler = function (response) {
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'SUCCESS',
        razorpay_order_id: response.razorpay_order_id,
        razorpay_payment_id: response.razorpay_payment_id,
        razorpay_signature: response.razorpay_signature
      }));
    };
    opts.modal = {
      ondismiss: function () {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'DISMISSED' }));
      }
    };
    var rzp = new Razorpay(opts);
    rzp.on('payment.failed', function (resp) {
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'FAILED',
        reason: (resp.error && resp.error.description) || 'Payment failed'
      }));
    });
    rzp.open();
  </script>
</body>
</html>`;
  }, [
    customerEmail,
    customerName,
    customerPhone,
    orderNumber,
    razorpayKeyId,
    razorpayOrderId,
    total,
  ]);

  const handleMessage = async (event: WebViewMessageEvent) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data) as {
        type: 'SUCCESS' | 'FAILED' | 'DISMISSED';
        razorpay_order_id?: string;
        razorpay_payment_id?: string;
        razorpay_signature?: string;
        reason?: string;
      };

      if (msg.type === 'DISMISSED') {
        setError('Payment was cancelled before completion.');
        return;
      }

      if (msg.type === 'FAILED') {
        setError(msg.reason ?? 'Razorpay payment failed.');
        return;
      }

      if (
        msg.type === 'SUCCESS' &&
        msg.razorpay_order_id &&
        msg.razorpay_payment_id &&
        msg.razorpay_signature
      ) {
        setVerifying(true);
        setError(null);
        await verifyRazorpayPaymentOnBackend({
          orderId,
          razorpayOrderId: msg.razorpay_order_id,
          razorpayPaymentId: msg.razorpay_payment_id,
          razorpaySignature: msg.razorpay_signature,
        });
        clearCart();
        onSuccess(orderId, orderNumber, total);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Payment verification failed.'
      );
    } finally {
      setVerifying(false);
    }
  };

  if (verifying) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>
          Verifying Razorpay signature on backend...
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <FeedbackBanner message={error} variant="error" />
        <PrimaryButton title="Back to Checkout" onPress={onCancel} />
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      <WebView
        source={{ html: checkoutHtml }}
        onMessage={(e) => void handleMessage(e)}
        javaScriptEnabled
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    gap: 14,
  },
});
