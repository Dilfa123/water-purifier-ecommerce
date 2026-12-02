import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'CUSTOMER' | 'DEALER' | 'ADMIN';
export type AccountStatus = 'ACTIVE' | 'PENDING' | 'REJECTED' | 'SUSPENDED';
export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type CategorySlug =
  | 'water-purifiers'
  | 'water-dispensers'
  | 'water-pumps'
  | 'water-filters'
  | 'spare-parts';

export type ProductImageKey =
  | 'ro-wall-white'
  | 'ro-alkaline'
  | 'ro-undersink'
  | 'ro-commercial'
  | 'dispenser-floor'
  | 'dispenser-tabletop'
  | 'dispenser-cooler'
  | 'pump-booster-75'
  | 'pump-booster-300'
  | 'filter-sediment'
  | 'filter-carbon'
  | 'filter-membrane'
  | 'filter-alkaline'
  | 'filter-uv'
  | 'spare-smps'
  | 'spare-valve'
  | 'spare-tubing';

export interface Category {
  id: CategorySlug;
  name: string;
  description: string;
  icon: string;
  sortOrder: number;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  category: CategorySlug;
  categoryName: string;
  imageKey: ProductImageKey;
  imageUrl: string;
  customerPrice: number;
  dealerPrice: number;
  minDealerQty: number;
  stock: number;
  sku: string;
  isAvailable: boolean;
  isBestSeller?: boolean;
  isRecommended?: boolean;
  isFeatured?: boolean;
  isSpecialOffer?: boolean;
  discountPercent?: number;
  specs?: string[];
  createdAt: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  productName: string;
  sku: string;
  imageKey: ProductImageKey;
  imageUrl: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED';

export type PaymentStatus =
  | 'PENDING'
  | 'COD_PENDING'
  | 'PAID'
  | 'FAILED'
  | 'REFUNDED';

export type PaymentMethod = 'RAZORPAY' | 'COD';
export type OrderType = 'RETAIL' | 'WHOLESALE';

export interface DeliveryAddressSnapshot {
  name: string;
  phone: string;
  addressLine: string;
  city: string;
  state: string;
  postalCode: string;
  instructions?: string;
  latitude?: number;
  longitude?: number;
}

export interface Address extends DeliveryAddressSnapshot {
  id: string;
  userId: string;
  label: string;
  isDefault: boolean;
  createdAt: Timestamp | string | null;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  orderType: OrderType;
  items: OrderItem[];
  subtotal: number;
  deliveryCharge: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  deliveryAddress: DeliveryAddressSnapshot;
  createdAt: Timestamp | string | null;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  orderNumber: string;
  userId: string;
  amount: number;
  currency: 'INR';
  method: PaymentMethod;
  status: 'CREATED' | 'COD_PENDING' | 'PAID' | 'FAILED';
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  createdAt: Timestamp | string | null;
}

export type ServiceType =
  | 'INSTALLATION'
  | 'FILTER_REPLACEMENT'
  | 'REPAIR'
  | 'AMC_PLAN'
  | 'TDS_CHECK';

export type ServiceRequestStatus =
  | 'PENDING'
  | 'SCHEDULED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED';

export interface ServiceRequest {
  id: string;
  userId: string;
  customerName: string;
  phone: string;
  serviceType: ServiceType;
  productName: string;
  preferredDate: string;
  preferredSlot: string;
  addressText: string;
  notes: string;
  status: ServiceRequestStatus;
  technicianName?: string;
  createdAt: Timestamp | string | null;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: 'ORDER' | 'PAYMENT' | 'SERVICE' | 'SYSTEM';
  isRead: boolean;
  relatedId?: string;
  createdAt: Timestamp | string | null;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  accountStatus: AccountStatus;
  referralCode?: string;
  expoPushToken?: string;
  createdAt: Timestamp | null;
}

export interface DealerApplication {
  userId: string;
  businessName: string;
  phone: string;
  email: string;
  approvalStatus: ApprovalStatus;
  createdAt: Timestamp | null;
}

export interface CustomerRegistrationInput {
  name: string;
  email: string;
  phone: string;
  password: string;
}

export interface DealerRegistrationInput {
  businessName: string;
  phone: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface ProfileUpdateInput {
  name: string;
  phone: string;
}

export interface AppUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  role: UserRole;
  createdAt?: string;
}

export type ServiceConnectionState = 'connected' | 'needs_configuration' | 'error';

export interface ServiceProbeResult {
  state: ServiceConnectionState;
  detail: string;
  code?: string;
}

export interface FirebaseStatus {
  isConfigured: boolean;
  isAppInitialized: boolean;
  isAuthInitialized: boolean;
  isFirestoreInitialized: boolean;
  isAsyncStorageAvailable: boolean;
  missingEnvKeys: string[];
  appName: string | null;
  projectId: string | null;
  errorMessage: string | null;
  checkedAt: string | null;
  authProbe: ServiceProbeResult;
  firestoreProbe: ServiceProbeResult;
}
