# Firebase Setup Guide

Project ID: `water-purifier-ecommerce-da98e`

## 1. Enable Authentication Providers

1. Open Firebase Console -> **Authentication** -> **Sign-in method**.
2. Enable **Email/Password**.

## 2. Publish Security Rules & Indexes

1. Open **Firestore Database** -> **Rules**.
2. Paste the full contents of `WaterPurifierApp/firestore.rules` and click **Publish**.
3. Alternatively, with Firebase CLI (`firebase login`):
   ```powershell
   cd WaterPurifierApp
   firebase deploy --only firestore:rules,firestore:indexes
   ```

## 3. Collections Maintained

- `users/{uid}`: `uid, name, email, phone, role, accountStatus, referralCode?, expoPushToken?, createdAt`
- `dealerApplications/{uid}`: `userId, businessName, phone, email, approvalStatus, createdAt`
- `categories/{id}`: `id, name, description, icon, sortOrder`
- `products/{id}`: `id, name, description, category, categoryName, imageKey, imageUrl, customerPrice, dealerPrice, minDealerQty, stock, sku, isAvailable, ...`
- `carts/{uid}`: `userId, items, updatedAt`
- `addresses/{id}`: `userId, label, name, phone, addressLine, city, state, postalCode, instructions, latitude, longitude, isDefault, createdAt`
- `orders/{id}`: `orderNumber, userId, customerName, customerEmail, customerPhone, orderType, items, subtotal, deliveryCharge, total, paymentMethod, paymentStatus, orderStatus, razorpayOrderId?, razorpayPaymentId?, deliveryAddress, createdAt`
- `payments/{id}`: `orderId, orderNumber, userId, amount, currency, method, status, razorpayOrderId?, razorpayPaymentId?, createdAt`
- `serviceRequests/{id}`: `userId, customerName, phone, serviceType, productName, preferredDate, preferredSlot, addressText, notes, status, technicianName?, createdAt`
- `notifications/{id}`: `userId, title, body, type, isRead, relatedId?, createdAt`
- `settings/store`: store contact and delivery thresholds

## 4. Provision First Admin Account (Securely)

Admin accounts **cannot** be created through public registration (enforced in both UI and `firestore.rules`).

1. In Firebase Console -> **Authentication -> Users -> Add user**, create your admin email/password and copy the generated **User UID**.
2. In **Firestore Database -> Data**, create collection `users` -> document ID `<ADMIN_UID>` with:
   - `uid`: `"<ADMIN_UID>"` (string)
   - `name`: `"Califnco Admin"` (string)
   - `email`: `"<admin-email>"` (string)
   - `phone`: `"9876543210"` (string)
   - `role`: `"ADMIN"` (string)
   - `accountStatus`: `"ACTIVE"` (string)
   - `createdAt`: timestamp (current time)

## 5. Seed the 56-Product Catalog

Sign in as Admin (either on Mobile Admin Console or `admin-dashboard/` -> **Product Management**) and click **Seed 56 Products**.
