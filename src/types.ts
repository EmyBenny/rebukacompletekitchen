export type CategoryId =
  | 'all'
  | 'cylinders'
  | 'burners'
  | 'appliances'
  | 'cookware'
  | 'safety';

export type CurrencyCode = 'NGN' | 'USD';

export type OrderStatus = 'confirmed' | 'preparing' | 'dispatched' | 'delivered';

export type DeliverySlot = 'express' | 'standard' | 'pickup';

export type PaymentMethod = 'card' | 'transfer' | 'ussd' | 'cod';

export type MainSection =
  | 'home'
  | 'catalog'
  | 'deals'
  | 'tracking'
  | 'rewards'
  | 'profile'
  | 'admin';

export interface ProductVariant {
  id: string;
  label: string;
  specDetail: string;
  priceNgn: number;
  originalPriceNgn: number;
  stockCount: number;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: Exclude<CategoryId, 'all'>;
  categoryLabel: string;
  shortSpec: string;
  description: string;
  image?: string;
  visualType?: 'kettle-micro' | 'regulator-kit' | 'gas-hose' | 'cylinder-3kg';
  isDailyDeal?: boolean;
  isBestSeller?: boolean;
  rating: number;
  reviewCount: number;
  variantGroupLabel: string;
  variants: ProductVariant[];
  highlights: string[];
}

export interface CartItem {
  productId: string;
  variantId: string;
  productName: string;
  variantLabel: string;
  unitPriceNgn: number;
  image?: string;
  visualType?: Product['visualType'];
  quantity: number;
}

export interface OrderItemSnapshot {
  productId: string;
  variantId: string;
  productName: string;
  variantLabel: string;
  unitPriceNgn: number;
  quantity: number;
}

export interface OrderRecord {
  id: string;
  orderCode: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  deliverySlot: DeliverySlot;
  paymentMethod: PaymentMethod;
  paymentLast4?: string;
  items: OrderItemSnapshot[];
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  pointsEarned: number;
  pointsRedeemed: number;
  status: OrderStatus;
  statusNote: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ProductReview {
  id: string;
  productId: string;
  userId: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  createdAtMs: number;
  isCommunityShowcase?: boolean;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  defaultAddress: string;
  loyaltyPoints: number;
  totalOrders: number;
  notificationsEnabled: boolean;
}

export interface AppNotification {
  id: string;
  userId: string;
  orderId?: string;
  title: string;
  body: string;
  type: 'order' | 'deal' | 'loyalty';
  read: boolean;
  createdAtMs: number;
}

export type PosPaymentMethod = 'cash' | 'pos_card' | 'transfer';

export interface PosCartItem {
  productId: string;
  variantId: string;
  productName: string;
  variantLabel: string;
  unitPriceNgn: number;
  quantity: number;
  availableStock: number;
}

export interface PosSaleRecord {
  id: string;
  receiptNumber: string;
  cashierUid: string;
  cashierName: string;
  customerName: string;
  customerPhone: string;
  paymentMethod: PosPaymentMethod;
  items: OrderItemSnapshot[];
  subtotal: number;
  discount: number;
  total: number;
  amountTendered?: number;
  changeDue?: number;
  note?: string;
  createdAtMs: number;
  updatedAtMs: number;
}
