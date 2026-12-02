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
          deliveryAddress: params.deliveryAddress,
          paymentMethod: params.paymentMethod,
          orderType: params.orderType,
        }),
      });
    } catch {
      if (params.paymentMethod === 'RAZORPAY') {
        throw new Error(
          'Razorpay Test Checkout requires the trusted backend API to create and sign orders. Start the backend server or configure EXPO_PUBLIC_API_BASE_URL.'
        );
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
    throw new Error(
      'Razorpay payment verification requires the trusted backend server (EXPO_PUBLIC_API_BASE_URL + RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET). Use Cash on Delivery or start the backend.'
    );
  }

  return placeDirectCodFirestoreOrder(params);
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
      deliveryAddress: params.deliveryAddress,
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
  const res = await fetch(`${publicAppEnv.apiBaseUrl}/api/payments/verify`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(params),
  });

  const data = (await res.json()) as { error?: string; verified?: boolean };
  if (!res.ok || !data.verified) {
    throw new Error(data.error ?? 'Payment signature verification failed.');
  }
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
