import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';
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

interface RazorpaySuccessResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayMessage {
  type: 'SUCCESS' | 'FAILED' | 'DISMISSED';
  razorpay_order_id?: string;
  razorpay_payment_id?: string;
  razorpay_signature?: string;
  reason?: string;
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
  const [webCheckoutReady, setWebCheckoutReady] = useState(false);
  const webOpenedRef = useRef(false);

  const razorpayOptions = useMemo(
    () => ({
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
    }),
    [
      customerEmail,
      customerName,
      customerPhone,
      orderNumber,
      razorpayKeyId,
      razorpayOrderId,
      total,
    ]
  );

  const processMessage = async (msg: RazorpayMessage) => {
    try {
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

  const handleMessage = async (event: WebViewMessageEvent) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data) as RazorpayMessage;
      await processMessage(msg);
    } catch {
      setError('Unable to process Razorpay response.');
    }
  };

  // Web path: load Razorpay checkout.js and open the checkout modal directly.
  useEffect(() => {
    if (Platform.OS !== 'web' || webOpenedRef.current) {
      return;
    }
    webOpenedRef.current = true;

    const openCheckout = () => {
      const Razorpay = (
        window as unknown as {
          Razorpay?: new (opts: Record<string, unknown>) => { open: () => void };
        }
      ).Razorpay;
      if (!Razorpay) {
        setError('Razorpay checkout script failed to load.');
        return;
      }
      const rzp = new Razorpay({
        ...razorpayOptions,
        handler: (response: RazorpaySuccessResponse) => {
          void processMessage({
            type: 'SUCCESS',
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });
        },
        modal: {
          ondismiss: () => {
            void processMessage({ type: 'DISMISSED' });
          },
        },
      });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (rzp as any).on('payment.failed', (resp: { error?: { description?: string } }) => {
        void processMessage({
          type: 'FAILED',
          reason: resp?.error?.description ?? 'Payment failed',
        });
      });
      rzp.open();
    };

    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      openCheckout();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => {
      setWebCheckoutReady(true);
      openCheckout();
    };
    script.onerror = () => {
      setError('Failed to load Razorpay checkout script. Check your connection.');
    };
    document.body.appendChild(script);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const checkoutHtml = useMemo(() => {
    const options = JSON.stringify(razorpayOptions);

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
  }, [razorpayOptions]);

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

  if (Platform.OS === 'web') {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        {!webCheckoutReady ? (
          <>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>
              Opening Razorpay Test Checkout...
            </Text>
          </>
        ) : null}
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
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 24,
  },
});
