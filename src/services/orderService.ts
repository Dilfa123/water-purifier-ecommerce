import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { publicAppEnv } from '../config/env';
import { auth, db } from '../config/firebase';
import { FIRESTORE_COLLECTIONS } from '../constants/collections';
import { calculateDeliveryCharge } from '../constants/orders';
import {
  CartItem,
  DeliveryAddressSnapshot,
  Order,
  OrderItem,
  OrderType,
  PaymentMethod,
  Product,
} from '../types';
import { mapFirebaseErrorMessage } from '../utils/validation';
import {
  createInAppNotification,
  dispatchBackendOrderNotification,
  triggerLocalNotification,
} from './notificationService';

export interface OrderPreviewSummary {
  items: OrderItem[];
  subtotal: number;
  deliveryCharge: number;
  total: number;
}

export function buildOrderSummary(
  cartItems: CartItem[],
  productsById: Record<string, Product>,
  isWholesale: boolean
): OrderPreviewSummary {
  const items: OrderItem[] = [];
  let subtotal = 0;

  for (const cartItem of cartItems) {
    const product = productsById[cartItem.productId];
    if (!product || cartItem.quantity <= 0) {
      continue;
    }
    const unitPrice = isWholesale ? product.dealerPrice : product.customerPrice;
    const lineTotal = unitPrice * cartItem.quantity;
    subtotal += lineTotal;
    items.push({
      productId: product.id,
      productName: product.name,
      sku: product.sku,
      imageKey: product.imageKey,
      imageUrl: product.imageUrl,
      quantity: cartItem.quantity,
      unitPrice,
      lineTotal,
    });
  }

  const deliveryCharge = calculateDeliveryCharge(subtotal, isWholesale);
  return {
    items,
    subtotal,
    deliveryCharge,
    total: subtotal + deliveryCharge,
  };
}

export interface PlaceOrderParams {
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  orderType: OrderType;
  cartItems: CartItem[];
  productsById: Record<string, Product>;
  deliveryAddress: DeliveryAddressSnapshot;
  paymentMethod: PaymentMethod;
}

export interface PlaceOrderResult {
  orderId: string;
  orderNumber: string;
  total: number;
  razorpayOrderId?: string;
  razorpayKeyId?: string;
  usedTrustedBackend: boolean;
}

function generateOrderNumber(orderType: OrderType): string {
  const prefix = orderType === 'WHOLESALE' ? 'CAL-W' : 'CAL-R';
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${Date.now().toString().slice(-6)}-${rand}`;
}

/**
 * Strips optional undefined properties before writing to Firestore,
 * since Firestore rejects any field whose value is `undefined`.
 */
function sanitizeDeliveryAddress(
  address: DeliveryAddressSnapshot
): DeliveryAddressSnapshot {
  const sanitized: DeliveryAddressSnapshot = {
    name: address.name,
    phone: address.phone,
    addressLine: address.addressLine,
    city: address.city,
    state: address.state,
    postalCode: address.postalCode,
  };

  if (typeof address.instructions === 'string' && address.instructions.length > 0) {
    sanitized.instructions = address.instructions;
  }
  if (typeof address.latitude === 'number' && Number.isFinite(address.latitude)) {
    sanitized.latitude = address.latitude;
  }
  if (typeof address.longitude === 'number' && Number.isFinite(address.longitude)) {
    sanitized.longitude = address.longitude;
  }

  return sanitized;
}

export async function placeOrder(
  params: PlaceOrderParams
): Promise<PlaceOrderResult> {
  if (!auth?.currentUser || !db) {
    throw new Error('Authentication and Firestore must be initialized.');
  }

  if (params.cartItems.length === 0) {
    throw new Error('Your cart is empty.');
  }

  // Prefer trusted backend API when configured (enforces server-side Firestore pricing + Razorpay).
  if (publicAppEnv.apiBaseUrl) {
    const idToken = await auth.currentUser.getIdToken();
    let response: Response;
    try {
      response = await fetch(`${publicAppEnv.apiBaseUrl}/api/orders/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          items: params.cartItems.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
          })),
          deliveryAddress: sanitizeDeliveryAddress(params.deliveryAddress),
          paymentMethod: params.paymentMethod,
          orderType: params.orderType,
        }),
      });
    } catch {
      if (params.paymentMethod === 'RAZORPAY') {
        // Backend unreachable — fall back to direct Firestore order + lightweight Razorpay endpoints.
        return placeDirectRazorpayFirestoreOrder(params);
      }
      // For COD, fall through to direct Firestore creation below when local backend is offline.
      return placeDirectCodFirestoreOrder(params);
    }

    const payload = (await response.json()) as {
      error?: string;
      orderId?: string;
      orderNumber?: string;
      total?: number;
      razorpayOrderId?: string;
      razorpayKeyId?: string;
    };

    if (!response.ok || !payload.orderId || !payload.orderNumber) {
      // Trusted backend rejected (e.g. missing Firebase Admin credentials) —
      // fall back to the client-side order flow which only needs the
      // lightweight /api/razorpay/* endpoints. 4xx business rejections
      // (400/403/404) still surface to the user.
      if (response.status >= 500 || response.status === 401 || response.status === 503) {
        if (params.paymentMethod === 'RAZORPAY') {
          return placeDirectRazorpayFirestoreOrder(params);
        }
        return placeDirectCodFirestoreOrder(params);
      }
      throw new Error(
        payload.error ?? `Backend order creation failed (HTTP ${response.status}).`
      );
    }

    return {
      orderId: payload.orderId,
      orderNumber: payload.orderNumber,
      total: payload.total ?? 0,
      razorpayOrderId: payload.razorpayOrderId,
      razorpayKeyId: payload.razorpayKeyId ?? publicAppEnv.razorpayKeyId,
      usedTrustedBackend: true,
    };
  }

  if (params.paymentMethod === 'RAZORPAY') {
    if (!publicAppEnv.apiBaseUrl) {
      throw new Error(
        'Razorpay payment requires the backend server (EXPO_PUBLIC_API_BASE_URL). Use Cash on Delivery or start the backend.'
      );
    }
    return placeDirectRazorpayFirestoreOrder(params);
  }

  return placeDirectCodFirestoreOrder(params);
}

async function placeDirectRazorpayFirestoreOrder(
  params: PlaceOrderParams
): Promise<PlaceOrderResult> {
  if (!db || !publicAppEnv.apiBaseUrl) {
    throw new Error('Firestore and backend API URL must be configured.');
  }
  const firestore = db;

  const verifiedProducts: Record<string, Product> = { ...params.productsById };
  await Promise.all(
    params.cartItems.map(async (ci) => {
      try {
        const snap = await getDoc(
          doc(firestore, FIRESTORE_COLLECTIONS.PRODUCTS, ci.productId)
        );
        if (snap.exists()) {
          verifiedProducts[ci.productId] = {
            id: snap.id,
            ...snap.data(),
          } as Product;
        }
      } catch {
        // Keep seeded fallback if products collection has not been seeded yet.
      }
    })
  );

  const isWholesale = params.orderType === 'WHOLESALE';
  const summary = buildOrderSummary(params.cartItems, verifiedProducts, isWholesale);
  if (summary.items.length === 0) {
    throw new Error('No valid products found in cart.');
  }

  const orderRef = doc(collection(firestore, FIRESTORE_COLLECTIONS.ORDERS));
  const paymentRef = doc(collection(firestore, FIRESTORE_COLLECTIONS.PAYMENTS));
  const orderNumber = generateOrderNumber(params.orderType);

  // Create the Razorpay order server-side first so we can store its id.
  const rzpRes = await fetch(`${publicAppEnv.apiBaseUrl}/api/razorpay/create-order`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      amount: summary.total,
      currency: 'INR',
      receipt: orderNumber,
    }),
  });
  const rzpPayload = (await rzpRes.json()) as {
    id?: string;
    keyId?: string;
    error?: string;
  };
  if (!rzpRes.ok || !rzpPayload.id) {
    throw new Error(
      rzpPayload.error ?? 'Failed to create Razorpay order on backend.'
    );
  }

  try {
    const batch = writeBatch(firestore);
    batch.set(orderRef, {
      orderNumber,
      userId: params.userId,
      customerName: params.customerName,
      customerEmail: params.customerEmail,
      customerPhone: params.customerPhone,
      orderType: params.orderType,
      items: summary.items,
      subtotal: summary.subtotal,
      deliveryCharge: summary.deliveryCharge,
      total: summary.total,
      paymentMethod: 'RAZORPAY',
      paymentStatus: 'PENDING',
      orderStatus: 'PENDING',
      razorpayOrderId: rzpPayload.id,
      deliveryAddress: sanitizeDeliveryAddress(params.deliveryAddress),
      createdAt: serverTimestamp(),
    });

    batch.set(paymentRef, {
      orderId: orderRef.id,
      orderNumber,
      userId: params.userId,
      amount: summary.total,
      currency: 'INR',
      method: 'RAZORPAY',
      status: 'CREATED',
      razorpayOrderId: rzpPayload.id,
      createdAt: serverTimestamp(),
    });

    await batch.commit();

    await createInAppNotification(
      params.userId,
      `Order ${orderNumber} Placed`,
      `Your ${params.orderType.toLowerCase()} order of ₹${summary.total} is awaiting payment.`,
      'ORDER',
      orderRef.id
    );
    void dispatchBackendOrderNotification({
      event: 'ORDER_CREATED',
      title: `Order ${orderNumber} Placed`,
      message: `Thank you for ordering with Califnco! Order total: ₹${summary.total}.`,
      orderNumber,
    });

    return {
      orderId: orderRef.id,
      orderNumber,
      total: summary.total,
      razorpayOrderId: rzpPayload.id,
      razorpayKeyId: rzpPayload.keyId ?? publicAppEnv.razorpayKeyId,
      usedTrustedBackend: false,
    };
  } catch (error) {
    throw new Error(mapFirebaseErrorMessage(error));
  }
}

async function placeDirectCodFirestoreOrder(
  params: PlaceOrderParams
): Promise<PlaceOrderResult> {
  if (!db) {
    throw new Error('Firestore is not initialized.');
  }
  const firestore = db;

  // Re-fetch product prices directly from Firestore when available so UI state is not trusted blindly.
  const verifiedProducts: Record<string, Product> = { ...params.productsById };
  await Promise.all(
    params.cartItems.map(async (ci) => {
      try {
        const snap = await getDoc(
          doc(firestore, FIRESTORE_COLLECTIONS.PRODUCTS, ci.productId)
        );
        if (snap.exists()) {
          verifiedProducts[ci.productId] = {
            id: snap.id,
            ...snap.data(),
          } as Product;
        }
      } catch {
        // Keep seeded fallback if products collection has not been seeded yet.
      }
    })
  );

  const isWholesale = params.orderType === 'WHOLESALE';
  const summary = buildOrderSummary(params.cartItems, verifiedProducts, isWholesale);
  if (summary.items.length === 0) {
    throw new Error('No valid products found in cart.');
  }

  const orderRef = doc(collection(firestore, FIRESTORE_COLLECTIONS.ORDERS));
  const paymentRef = doc(collection(firestore, FIRESTORE_COLLECTIONS.PAYMENTS));
  const orderNumber = generateOrderNumber(params.orderType);

  try {
    const batch = writeBatch(firestore);
    batch.set(orderRef, {
      orderNumber,
      userId: params.userId,
      customerName: params.customerName,
      customerEmail: params.customerEmail,
      customerPhone: params.customerPhone,
      orderType: params.orderType,
      items: summary.items,
      subtotal: summary.subtotal,
      deliveryCharge: summary.deliveryCharge,
      total: summary.total,
      paymentMethod: 'COD',
      paymentStatus: 'COD_PENDING',
      orderStatus: 'PENDING',
      deliveryAddress: sanitizeDeliveryAddress(params.deliveryAddress),
      createdAt: serverTimestamp(),
    });

    batch.set(paymentRef, {
      orderId: orderRef.id,
      orderNumber,
      userId: params.userId,
      amount: summary.total,
      currency: 'INR',
      method: 'COD',
      status: 'COD_PENDING',
      createdAt: serverTimestamp(),
    });

    await batch.commit();

    await createInAppNotification(
      params.userId,
      `Order ${orderNumber} Placed`,
      `Your ${params.orderType.toLowerCase()} order of ₹${summary.total} is awaiting confirmation.`,
      'ORDER',
      orderRef.id
    );
    await triggerLocalNotification(
      `Order ${orderNumber} Confirmed`,
      `Total ₹${summary.total} • Cash on Delivery`
    );
    void dispatchBackendOrderNotification({
      event: 'ORDER_CREATED',
      title: `Order ${orderNumber} Placed`,
      message: `Thank you for ordering with Califnco! Order total: ₹${summary.total}.`,
      orderNumber,
    });

    return {
      orderId: orderRef.id,
      orderNumber,
      total: summary.total,
      usedTrustedBackend: false,
    };
  } catch (error) {
    throw new Error(mapFirebaseErrorMessage(error));
  }
}

export async function verifyRazorpayPaymentOnBackend(params: {
  orderId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): Promise<void> {
  if (!publicAppEnv.apiBaseUrl || !auth?.currentUser) {
    throw new Error('Backend verification URL is not configured.');
  }

  const idToken = await auth.currentUser.getIdToken();
  let verified = false;
  let trustedBackendUpdated = false;

  try {
    const res = await fetch(`${publicAppEnv.apiBaseUrl}/api/payments/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify(params),
    });

    if (res.ok) {
      const data = (await res.json()) as { error?: string; verified?: boolean };
      if (data.verified) {
        verified = true;
        trustedBackendUpdated = true;
      } else {
        throw new Error(data.error ?? 'Payment signature verification failed.');
      }
    }
  } catch (err) {
    // Trusted endpoint unavailable (e.g. missing Firebase Admin credentials) —
    // fall through to the lightweight signature check below.
    if (err instanceof Error && err.message.includes('signature')) {
      throw err;
    }
  }

  if (!verified) {
    const res = await fetch(`${publicAppEnv.apiBaseUrl}/api/razorpay/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        razorpayOrderId: params.razorpayOrderId,
        razorpayPaymentId: params.razorpayPaymentId,
        razorpaySignature: params.razorpaySignature,
      }),
    });
    const data = (await res.json()) as { error?: string; verified?: boolean };
    if (!res.ok || !data.verified) {
      throw new Error(data.error ?? 'Payment signature verification failed.');
    }
    verified = true;
  }

  if (!verified || trustedBackendUpdated || !db) {
    return;
  }

  // Lightweight path: mark the order + payment as PAID directly in Firestore
  // (permitted by firestore.rules for the order owner with a razorpayPaymentId).
  const firestore = db;
  const orderRef = doc(firestore, FIRESTORE_COLLECTIONS.ORDERS, params.orderId);
  const orderSnap = await getDoc(orderRef);
  if (!orderSnap.exists() || orderSnap.data()?.userId !== auth?.currentUser?.uid) {
    throw new Error('Order not found for payment verification.');
  }

  const paySnap = await getDocs(
    query(
      collection(firestore, FIRESTORE_COLLECTIONS.PAYMENTS),
      where('orderId', '==', params.orderId)
    )
  );

  const batch = writeBatch(firestore);
  batch.update(orderRef, {
    paymentStatus: 'PAID',
    orderStatus: 'CONFIRMED',
    razorpayPaymentId: params.razorpayPaymentId,
    paidAt: serverTimestamp(),
  });
  paySnap.docs.forEach((d) => {
    batch.update(d.ref, {
      status: 'PAID',
      razorpayPaymentId: params.razorpayPaymentId,
      verifiedAt: serverTimestamp(),
    });
  });
  await batch.commit();

  const orderData = orderSnap.data() as { orderNumber?: string; total?: number };
  await createInAppNotification(
    auth.currentUser!.uid,
    `Payment Received for ${orderData.orderNumber ?? params.orderId}`,
    `₹${orderData.total ?? 0} paid via Razorpay. Thank you!`,
    'PAYMENT',
    params.orderId
  );
  void dispatchBackendOrderNotification({
    event: 'PAYMENT_CONFIRMED',
    title: `Payment Confirmed ${orderData.orderNumber ?? ''}`,
    message: `Razorpay payment of ₹${orderData.total ?? 0} verified successfully.`,
    orderNumber: orderData.orderNumber,
  });
}

export function subscribeUserOrders(
  userId: string,
  onUpdate: (orders: Order[]) => void
): () => void {
  if (!db) {
    return () => undefined;
  }

  return onSnapshot(
    query(
      collection(db, FIRESTORE_COLLECTIONS.ORDERS),
      where('userId', '==', userId)
    ),
    (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }) as Order)
        .sort((a, b) => {
          const aSec =
            typeof a.createdAt === 'object' && a.createdAt !== null && 'seconds' in a.createdAt
              ? a.createdAt.seconds
              : 0;
          const bSec =
            typeof b.createdAt === 'object' && b.createdAt !== null && 'seconds' in b.createdAt
              ? b.createdAt.seconds
              : 0;
          return bSec - aSec;
        });
      onUpdate(list);
    },
    () => undefined
  );
}

export async function fetchUserOrders(userId: string): Promise<Order[]> {
  if (!db) {
    return [];
  }
  const snap = await getDocs(
    query(
      collection(db, FIRESTORE_COLLECTIONS.ORDERS),
      where('userId', '==', userId)
    )
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Order);
}
