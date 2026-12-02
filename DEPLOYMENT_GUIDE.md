# Deployment Guide

## 1. Deploy Admin Dashboard (`admin-dashboard/`) to Vercel

`admin-dashboard/vercel.json` is configured with SPA rewrites.

```powershell
cd admin-dashboard
npm run build
npx vercel --prod
```

In Vercel Project Settings -> **Environment Variables**, add:
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_CLOUDINARY_CLOUD_NAME`
- `VITE_CLOUDINARY_UPLOAD_PRESET`

## 2. Deploy Trusted Backend API (`backend/`) to Vercel

`backend/vercel.json` routes all `/api/*` requests to `dist/server.js`.

```powershell
cd backend
npm run build
npx vercel --prod
```

In Vercel Backend Project Settings -> **Environment Variables**, add:
- `FIREBASE_PROJECT_ID=water-purifier-ecommerce-da98e`
- `FIREBASE_SERVICE_ACCOUNT_JSON` (minified JSON of your Firebase service account)
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`
- `EMAILJS_*`, `TEXTBEE_*`

Update `WaterPurifierApp/.env` `EXPO_PUBLIC_API_BASE_URL` to your deployed Vercel backend URL.

## 3. Mobile Application (`WaterPurifierApp/`)

- **Development / Demo (Expo Go)**:
  ```powershell
  cd WaterPurifierApp
  npx expo start --android --max-workers 1 --localhost
  ```
- **Production Android APK / AAB (EAS Build)**:
  ```powershell
  npx eas-cli@latest build --platform android --profile preview
  ```
