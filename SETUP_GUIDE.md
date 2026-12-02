# Setup Guide

## Prerequisites

- Node.js 20+ and npm
- Android SDK (`ANDROID_HOME` and `platform-tools` / `emulator` configured in `PATH`)
- Existing Android Virtual Device (`Medium_Phone_API_35` recommended on 8 GB RAM hosts)
- Firebase Project (`water-purifier-ecommerce-da98e`)

## 1. Mobile Application (`WaterPurifierApp/`)

```powershell
cd "WaterPurifierApp"
npm install
```

Copy `.env.example` to `.env` and ensure your Firebase Web App values are filled (never commit `.env`):
- `EXPO_PUBLIC_FIREBASE_API_KEY`
- `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `EXPO_PUBLIC_FIREBASE_PROJECT_ID`
- `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `EXPO_PUBLIC_FIREBASE_APP_ID`
- Optional public keys: `EXPO_PUBLIC_API_BASE_URL`, `EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME`, `EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET`, `EXPO_PUBLIC_RAZORPAY_KEY_ID`

Start Android Emulator & Expo:

```powershell
emulator -avd Medium_Phone_API_35 -no-snapshot-load
npx expo start --android --max-workers 1 --localhost
```

## 2. Trusted Backend API (`backend/`)

```powershell
cd "backend"
npm install
copy .env.example .env
```

Set `FIREBASE_SERVICE_ACCOUNT_JSON` (or `GOOGLE_APPLICATION_CREDENTIALS`), `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and optional `EMAILJS_*` / `TEXTBEE_*` values in `backend/.env`, then run:

```powershell
npm run dev
```

Health check: `http://localhost:4000/api/health`.

## 3. Admin Dashboard (`admin-dashboard/`)

```powershell
cd "admin-dashboard"
npm install
copy .env.example .env
npm run dev
```

Open `http://localhost:5173` and sign in with an account whose `users/{uid}` document has `role: "ADMIN"` and `accountStatus: "ACTIVE"`.
