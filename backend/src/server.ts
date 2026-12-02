import cors from 'cors';
import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import crypto from 'node:crypto';
import { getFirebaseAdmin } from './lib/firebaseAdmin.js';
import {
  sendEmailViaEmailJs,
  sendExpoPush,
  sendSmsViaTextBee,
} from './lib/notifications.js';

const app = express();
app.use(cors());
app.use(express.json());

interface AuthedRequest extends Request {
  uid?: string;
}

async function requireFirebaseAuth(
  req: AuthedRequest,
  res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing Bearer token.' });
    return;
  }

  try {
    const token = authHeader.slice(7);
    const { auth } = getFirebaseAdmin();
    const decoded = await auth.verifyIdToken(token);
    req.uid = decoded.uid;
    next();
  } catch (err) {
    res.status(401).json({
      error: err instanceof Error ? err.message : 'Invalid auth token.',
    });
  }
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'califnco-backend',
    razorpayConfigured: Boolean(
      process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
    ),
    emailConfigured: Boolean(
      process.env.EMAILJS_SERVICE_ID && process.env.EMAILJS_PRIVATE_KEY
    ),
    smsConfigured: Boolean(
      process.env.TEXTBEE_API_KEY && process.env.TEXTBEE_DEVICE_ID
    ),
  });
});

app.post('/api/orders/create', requireFirebaseAuth, async (req: AuthedRequest, res) => {
  try {
    const uid = req.uid!;
    const { db, FieldValue } = getFirebaseAdmin();
    const { items, deliveryAddress, paymentMethod, orderType } = req.body as {
      items?: Array<{ productId: string; quantity: number }>;
      deliveryAddress?: Record<string, unknown>;
      paymentMethod?: 'RAZORPAY' | 'COD';
      orderType?: 'RETAIL' | 'WHOLESALE';
    };

    if (!Array.isArray(items) || items.length === 0 || !deliveryAddress) {
      res.status(400).json({ error: 'Order items and delivery address are required.' });
      return;
    }

    const userSnap = await db.collection('users').doc(uid).get();
    if (!userSnap.exists) {
      res.status(403).json({ error: 'User profile not found.' });
      return;
    }
    const userData = userSnap.data() as {
      name: string;
      email: string;
      phone: string;
      role: string;
      accountStatus: string;
      expoPushToken?: string;
    };

    let isApprovedDealer = false;
    if (orderType === 'WHOLESALE' || userData.role === 'DEALER') {
      const appSnap = await db.collection('dealerApplications').doc(uid).get();
      isApprovedDealer =
        userData.role === 'DEALER' &&
        userData.accountStatus === 'ACTIVE' &&
        appSnap.exists &&
        appSnap.data()?.approvalStatus === 'APPROVED';

      if (orderType === 'WHOLESALE' && !isApprovedDealer) {
        res.status(403).json({
          error: 'Only approved dealers can place wholesale orders.',
        });
        return;
      }
    }

    // Validate every product & price server-side from Firestore
    let subtotal = 0;
    const verifiedItems: Array<Record<string, unknown>> = [];

    for (const reqItem of items) {
      if (!reqItem.productId || !Number.isInteger(reqItem.quantity) || reqItem.quantity <= 0) {
        res.status(400).json({ error: 'Invalid product or quantity.' });
        return;
      }

      const prodSnap = await db.collection('products').doc(reqItem.productId).get();
      if (!prodSnap.exists) {
        res.status(404).json({ error: `Product ${reqItem.productId} not found.` });
        return;
      }

      const prod = prodSnap.data() as {
        name: string;
        sku: string;
        imageKey: string;
        imageUrl: string;
        customerPrice: number;
        dealerPrice: number;
        stock: number;
        isAvailable: boolean;
      };

      if (!prod.isAvailable || prod.stock < reqItem.quantity) {
        res.status(400).json({
          error: `Insufficient stock for ${prod.name}.`,
        });
        return;
      }

      const unitPrice = isApprovedDealer ? prod.dealerPrice : prod.customerPrice;
      const lineTotal = unitPrice * reqItem.quantity;
      subtotal += lineTotal;

      verifiedItems.push({
        productId: prodSnap.id,
        productName: prod.name,
        sku: prod.sku,
        imageKey: prod.imageKey,
        imageUrl: prod.imageUrl,
        quantity: reqItem.quantity,
        unitPrice,
        lineTotal,
      });
    }

    const deliveryCharge = isApprovedDealer
      ? subtotal >= 15000
        ? 0
        : 399
      : subtotal >= 5000
        ? 0
        : 199;
    const total = subtotal + deliveryCharge;
    const resolvedMethod = paymentMethod === 'RAZORPAY' ? 'RAZORPAY' : 'COD';
    const orderNumber = `${isApprovedDealer ? 'CAL-W' : 'CAL-R'}-${Date.now()
      .toString()
      .slice(-6)}-${Math.floor(1000 + Math.random() * 9000)}`;

    let razorpayOrderId: string | undefined;
    const rzpKeyId = process.env.RAZORPAY_KEY_ID;
    const rzpSecret = process.env.RAZORPAY_KEY_SECRET;

    if (resolvedMethod === 'RAZORPAY') {
      if (!rzpKeyId || !rzpSecret) {
        res.status(503).json({
          error:
            'Razorpay Test Mode credentials (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET) are not configured on the backend.',
        });
        return;
      }

      const authToken = Buffer.from(`${rzpKeyId}:${rzpSecret}`).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Basic ${authToken}`,
        },
        body: JSON.stringify({
          amount: Math.round(total * 100),
          currency: 'INR',
          receipt: orderNumber,
        }),
      });

      if (!rzpRes.ok) {
        const errText = await rzpRes.text();
        res.status(502).json({ error: `Razorpay order creation failed: ${errText}` });
        return;
      }

      const rzpJson = (await rzpRes.json()) as { id: string };
      razorpayOrderId = rzpJson.id;
    }

    const orderRef = db.collection('orders').doc();
    const paymentRef = db.collection('payments').doc();

    await db.runTransaction(async (tx) => {
      for (const reqItem of items) {
        const pRef = db.collection('products').doc(reqItem.productId);
        tx.update(pRef, {
          stock: FieldValue.increment(-reqItem.quantity),
        });
      }

      tx.set(orderRef, {
        orderNumber,
        userId: uid,
        customerName: userData.name,
        customerEmail: userData.email,
        customerPhone: userData.phone,
        orderType: isApprovedDealer ? 'WHOLESALE' : 'RETAIL',
        items: verifiedItems,
        subtotal,
        deliveryCharge,
        total,
        paymentMethod: resolvedMethod,
        paymentStatus: resolvedMethod === 'RAZORPAY' ? 'PENDING' : 'COD_PENDING',
        orderStatus: 'PENDING',
        razorpayOrderId: razorpayOrderId ?? null,
        deliveryAddress,
        createdAt: FieldValue.serverTimestamp(),
      });

      tx.set(paymentRef, {
        orderId: orderRef.id,
        orderNumber,
        userId: uid,
        amount: total,
        currency: 'INR',
        method: resolvedMethod,
        status: resolvedMethod === 'RAZORPAY' ? 'CREATED' : 'COD_PENDING',
        razorpayOrderId: razorpayOrderId ?? null,
        createdAt: FieldValue.serverTimestamp(),
      });
    });

    // Best-effort notifications
    void Promise.allSettled([
      sendEmailViaEmailJs({
        toEmail: userData.email,
        toName: userData.name,
        subject: `Califnco Order ${orderNumber} Received`,
        message: `Your order ${orderNumber} totaling INR ${total} has been created.`,
      }),
      sendSmsViaTextBee({
        phone: userData.phone,
        message: `Califnco: Order ${orderNumber} (INR ${total}) received.`,
      }),
      userData.expoPushToken
        ? sendExpoPush(
            userData.expoPushToken,
            `Order ${orderNumber} Placed`,
            `Order total INR ${total}`
          )
        : Promise.resolve(),
    ]);

    res.json({
      orderId: orderRef.id,
      orderNumber,
      total,
      razorpayOrderId,
      razorpayKeyId: rzpKeyId,
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Order creation failed.',
    });
  }
});

app.post('/api/payments/verify', requireFirebaseAuth, async (req: AuthedRequest, res) => {
  try {
    const uid = req.uid!;
    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } =
      req.body as {
        orderId?: string;
        razorpayOrderId?: string;
        razorpayPaymentId?: string;
        razorpaySignature?: string;
      };

    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!secret) {
      res.status(503).json({ error: 'RAZORPAY_KEY_SECRET is not configured.' });
      return;
    }

    if (!orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      res.status(400).json({ error: 'Missing payment verification fields.' });
      return;
    }

    const expected = crypto
      .createHmac('sha256', secret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    if (expected !== razorpaySignature) {
      res.status(400).json({ verified: false, error: 'Invalid payment signature.' });
      return;
    }

    const { db, FieldValue } = getFirebaseAdmin();
    const orderRef = db.collection('orders').doc(orderId);
    const orderSnap = await orderRef.get();
    if (!orderSnap.exists || orderSnap.data()?.userId !== uid) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    await orderRef.update({
      paymentStatus: 'PAID',
      orderStatus: 'CONFIRMED',
      razorpayPaymentId,
      paidAt: FieldValue.serverTimestamp(),
    });

    const paySnaps = await db
      .collection('payments')
      .where('orderId', '==', orderId)
      .limit(1)
      .get();
    if (!paySnaps.empty) {
      await paySnaps.docs[0].ref.update({
        status: 'PAID',
        razorpayPaymentId,
        verifiedAt: FieldValue.serverTimestamp(),
      });
    }

    res.json({ verified: true });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Verification error.',
    });
  }
});

app.post('/api/notifications/send', requireFirebaseAuth, async (req: AuthedRequest, res) => {
  try {
    const uid = req.uid!;
    const { title, message } = req.body as { title?: string; message?: string };
    const { db } = getFirebaseAdmin();
    const userSnap = await db.collection('users').doc(uid).get();
    const u = userSnap.data() as
      | { name?: string; email?: string; phone?: string; expoPushToken?: string }
      | undefined;

    if (!u) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    const [email, sms, push] = await Promise.all([
      u.email
        ? sendEmailViaEmailJs({
            toEmail: u.email,
            toName: u.name ?? 'Customer',
            subject: title ?? 'Califnco Update',
            message: message ?? '',
          })
        : Promise.resolve({ sent: false, reason: 'No email' }),
      u.phone
        ? sendSmsViaTextBee({ phone: u.phone, message: message ?? '' })
        : Promise.resolve({ sent: false, reason: 'No phone' }),
      u.expoPushToken
        ? sendExpoPush(u.expoPushToken, title ?? 'Califnco', message ?? '')
        : Promise.resolve({ sent: false, reason: 'No push token' }),
    ]);

    res.json({ email, sms, push });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Notification dispatch failed.',
    });
  }
});

// Lightweight Razorpay endpoints — no Firebase Admin SDK required.
// Used by the web client which writes the order document to Firestore itself
// (allowed by firestore.rules for PENDING orders) and only needs the backend
// for server-side Razorpay order creation + HMAC signature verification.

app.post('/api/razorpay/create-order', async (req, res) => {
  try {
    const { amount, currency, receipt } = req.body as {
      amount?: number;
      currency?: string;
      receipt?: string;
    };

    const rzpKeyId = process.env.RAZORPAY_KEY_ID;
    const rzpSecret = process.env.RAZORPAY_KEY_SECRET;
    if (!rzpKeyId || !rzpSecret) {
      res.status(503).json({
        error:
          'Razorpay Test Mode credentials (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET) are not configured on the backend.',
      });
      return;
    }

    if (!Number.isFinite(amount) || (amount ?? 0) <= 0) {
      res.status(400).json({ error: 'A positive amount (INR) is required.' });
      return;
    }

    const authToken = Buffer.from(`${rzpKeyId}:${rzpSecret}`).toString('base64');
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${authToken}`,
      },
      body: JSON.stringify({
        amount: Math.round((amount as number) * 100),
        currency: currency ?? 'INR',
        receipt: receipt ?? `rcpt_${Date.now()}`,
      }),
    });

    if (!rzpRes.ok) {
      const errText = await rzpRes.text();
      res.status(502).json({ error: `Razorpay order creation failed: ${errText}` });
      return;
    }

    const rzpJson = (await rzpRes.json()) as { id: string };
    res.json({ id: rzpJson.id, keyId: rzpKeyId });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Razorpay order creation failed.',
    });
  }
});

app.post('/api/razorpay/verify', (req, res) => {
  try {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature } =
      req.body as {
        razorpayOrderId?: string;
        razorpayPaymentId?: string;
        razorpaySignature?: string;
      };

    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!secret) {
      res.status(503).json({ error: 'RAZORPAY_KEY_SECRET is not configured.' });
      return;
    }

    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      res.status(400).json({ error: 'Missing payment verification fields.' });
      return;
    }

    const expected = crypto
      .createHmac('sha256', secret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    if (expected !== razorpaySignature) {
      res.status(400).json({ verified: false, error: 'Invalid payment signature.' });
      return;
    }

    res.json({ verified: true });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Verification error.',
    });
  }
});

const port = Number(process.env.PORT ?? 4000);
app.listen(port, () => {
  console.log(`Califnco backend listening on http://localhost:${port}`);
});

export default app;
