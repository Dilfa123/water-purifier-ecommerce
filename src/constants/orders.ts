import { OrderStatus, PaymentStatus, ServiceRequestStatus } from '../types';

export const ORDER_STATUSES: ReadonlyArray<OrderStatus> = [
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
];

export const PAYMENT_STATUSES: ReadonlyArray<PaymentStatus> = [
  'PENDING',
  'COD_PENDING',
  'PAID',
  'FAILED',
  'REFUNDED',
];

export const SERVICE_STATUSES: ReadonlyArray<ServiceRequestStatus> = [
  'PENDING',
  'SCHEDULED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
];

export const DELIVERY_FEE_RULES = {
  RETAIL_FREE_THRESHOLD: 5000,
  RETAIL_FEE: 199,
  WHOLESALE_FREE_THRESHOLD: 15000,
  WHOLESALE_FEE: 399,
} as const;

export function calculateDeliveryCharge(
  subtotal: number,
  isWholesale: boolean
): number {
  if (subtotal <= 0) {
    return 0;
  }
  if (isWholesale) {
    return subtotal >= DELIVERY_FEE_RULES.WHOLESALE_FREE_THRESHOLD
      ? 0
      : DELIVERY_FEE_RULES.WHOLESALE_FEE;
  }
  return subtotal >= DELIVERY_FEE_RULES.RETAIL_FREE_THRESHOLD
    ? 0
    : DELIVERY_FEE_RULES.RETAIL_FEE;
}

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}
