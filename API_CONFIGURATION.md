# API & External Integrations Configuration

All private credentials must be stored strictly in server/automation environment variables (`backend/.env` or n8n variables) and **never** in React Native or Vite frontend bundles.

## 1. Razorpay (Test Mode Only)

- Dashboard: `https://dashboard.razorpay.com/` -> Switch to **Test Mode** -> **Account & Settings -> API Keys -> Generate Test Key**.
- **Backend (`backend/.env`)**:
  - `RAZORPAY_KEY_ID=rzp_test_...`
  - `RAZORPAY_KEY_SECRET=...` (server-only for order creation & HMAC-SHA256 verification)
- **Mobile (`WaterPurifierApp/.env`)**:
  - `EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:4000` (Android emulator -> host `localhost:4000`, or deployed Vercel backend URL)
  - `EXPO_PUBLIC_RAZORPAY_KEY_ID=rzp_test_...` (public key ID only)

## 2. Cloudinary (Product Images & AI Automation)

- Create an **unsigned upload preset** in Cloudinary Settings -> Upload -> Upload presets.
- **Mobile (`WaterPurifierApp/.env`)**: `EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME`, `EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET`
- **Admin (`admin-dashboard/.env`)**: `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET`
- To bulk-upload the 17 generated PNG assets in `WaterPurifierApp/assets/products/` to Cloudinary:
  ```powershell
  $env:CLOUDINARY_CLOUD_NAME="your_cloud_name"
  $env:CLOUDINARY_UPLOAD_PRESET="your_unsigned_preset"
  node scripts/uploadCatalogToCloudinary.mjs
  ```

## 3. Maps (OpenStreetMap + Nominatim)

- Free, zero-API-key integration via Leaflet tiles (`tile.openstreetmap.org`) and Nominatim reverse geocoding (`nominatim.openstreetmap.org`) inside `AddressManagementScreen.tsx`.

## 4. EmailJS & TextBee SMS (`backend/.env`)

- **EmailJS**: `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`, `EMAILJS_PUBLIC_KEY`, `EMAILJS_PRIVATE_KEY`
- **TextBee SMS**: `TEXTBEE_API_KEY`, `TEXTBEE_DEVICE_ID`

## 5. Expo Push Notifications

- Uses `expo-notifications` + `expo-device`.
- Note: On Expo Go Android SDK 53+, remote push tokens require a development build (`eas build --profile development`) and an EAS `projectId`, while local in-app and scheduled notifications work directly inside Expo Go.

## 6. n8n AI Instagram Automation (`automation/n8n-instagram-workflow.json`)

Configure these n8n Variables & Credentials before activating:
- `GOOGLE_SHEET_ID` + Google Sheets OAuth2 credential (sheet tab named `Products`, columns from `automation/google-sheets-template.csv`)
- `GEMINI_API_KEY` (Google AI Studio)
- `HF_API_TOKEN` (Hugging Face Inference token for `FLUX.1-schnell`)
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_UPLOAD_PRESET`
- `IG_USER_ID` (Instagram Business/Creator Account ID linked to a Facebook Page)
- `IG_ACCESS_TOKEN` (Meta Graph API token with `instagram_basic` & `instagram_content_publish` permissions)
- Bonus WAHA workflow (`automation/n8n-whatsapp-waha-bonus.json`): `WAHA_BASE_URL`, `WAHA_API_KEY`
