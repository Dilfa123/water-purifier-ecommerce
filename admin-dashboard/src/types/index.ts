import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'CUSTOMER' | 'DEALER' | 'ADMIN';
export type CategorySlug = string;
export type ProductImageKey = string;
export type AccountStatus = 'ACTIVE' | 'PENDING' | 'REJECTED' | 'SUSPENDED';
export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED';
export type ServiceStatus =
  | 'PENDING'
  | 'SCHEDULED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED';

export interface UserRecord {
  uid: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  accountStatus: AccountStatus;
  createdAt?: Timestamp | string | null;
}

export interface DealerApplication {
  userId: string;
  businessName: string;
  phone: string;
  email: string;
  approvalStatus: ApprovalStatus;
  createdAt?: Timestamp | string | null;
}

export interface Category {
  id: string;
  name: string;
  description: string;
  icon: string;
  sortOrder: number;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  category: string;
  categoryName: string;
  imageKey: string;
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

export interface OrderItem {
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  orderType: 'RETAIL' | 'WHOLESALE';
  items: OrderItem[];
  subtotal: number;
  deliveryCharge: number;
  total: number;
  paymentMethod: 'RAZORPAY' | 'COD';
  paymentStatus: string;
  orderStatus: OrderStatus;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  deliveryAddress: {
    name: string;
    phone: string;
    addressLine: string;
    city: string;
    state: string;
    postalCode: string;
    instructions?: string;
  };
  createdAt?: Timestamp | string | null;
}

export interface ServiceRequestRecord {
  id: string;
  userId: string;
  customerName: string;
  phone: string;
  serviceType: string;
  productName: string;
  preferredDate: string;
  preferredSlot: string;
  addressText: string;
  notes: string;
  status: ServiceStatus;
  technicianName?: string;
  createdAt?: Timestamp | string | null;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  orderNumber: string;
  userId: string;
  amount: number;
  currency: string;
  method: string;
  status: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  createdAt?: Timestamp | string | null;
}

export interface StoreSettings {
  storeName: string;
  supportEmail: string;
  supportPhone: string;
  retailDeliveryFee: number;
  retailFreeThreshold: number;
  wholesaleDeliveryFee: number;
  wholesaleFreeThreshold: number;
}
