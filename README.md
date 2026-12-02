# Califnco Water Purifier E-Commerce Ecosystem

Complete full-stack e-commerce, wholesale dealer, admin console, and AI social automation solution for **Califnco Water Purifiers** (Round 1 Technical Assignment).

## Architecture Overview

| Module | Directory | Tech Stack | Purpose |
| --- | --- | --- | --- |
| Mobile App (Customer + Dealer) | `WaterPurifierApp/` | React Native, Expo 58, TypeScript, React Navigation, Firebase JS SDK, AsyncStorage | Customer shopping, cart, checkout, OpenStreetMap address picker, Razorpay WebView, service booking, notifications, dealer wholesale portal |
| Admin Dashboard | `admin-dashboard/` | React 19, Vite 6, TypeScript, Plain CSS, Firebase Web SDK | Real-time KPIs, 11 admin modules, product/category CRUD, order status management, dealer approvals, service & payment tracking |
| Trusted Backend API | `backend/` | Node.js, Express, TypeScript, Firebase Admin SDK | Server-side Firestore price validation, Razorpay order creation & HMAC-SHA256 verification, EmailJS / TextBee / Expo Push dispatch |
| AI Automation | `automation/` | n8n, Google Sheets, Gemini API, Hugging Face FLUX.1, Cloudinary, Instagram Graph API, WAHA | Daily automated Instagram product post publishing + bonus WhatsApp Status workflow |
| Helper Scripts | `scripts/` | Node.js | Bulk product PNG upload to Cloudinary |

## Documentation Index

- [SETUP_GUIDE.md](SETUP_GUIDE.md) — Local environment setup & running Mobile, Backend, and Admin Dashboard
- [FIREBASE_SETUP.md](FIREBASE_SETUP.md) — Firestore collections, indexes, security rules, and Admin user provisioning
- [API_CONFIGURATION.md](API_CONFIGURATION.md) — Razorpay Test Mode, Cloudinary, EmailJS, TextBee, OpenStreetMap, Gemini/HF/Meta keys
- [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) — Vercel deployment for `admin-dashboard/` & `backend/`, plus Expo Go / EAS build instructions
- [TESTING_REPORT.md](TESTING_REPORT.md) — Executed TypeScript checks, production builds, and live Android Emulator verification
- [FINAL_GAP_ANALYSIS.md](FINAL_GAP_ANALYSIS.md) — Completed, partially completed, and credential-blocked items
