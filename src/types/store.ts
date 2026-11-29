export type ProductCategory =
  | 'engine'
  | 'brake'
  | 'chain'
  | 'lighting'
  | 'suspension'
  | 'tire';

export type OrderStatus =
  | 'confirmed'
  | 'packing'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export type DeliveryType = 'express' | 'standard';

export type PaymentMethod = 'bkash' | 'nagad' | 'rocket' | 'card' | 'cod';

export type PaymentStatus = 'paid' | 'cod_pending' | 'refunded';

export type AppView =
  | 'shop'
  | 'wishlist'
  | 'track'
  | 'chat'
  | 'account'
  | 'site_admin'
  | 'godown_admin';

export type AdminRoleType = 'site_admin' | 'godown_admin' | 'super_admin';

export type StockTransferType =
  | 'godown_to_shop'
  | 'godown_restock'
  | 'shop_adjustment';

export type SvgVariant = 'spark_plug' | 'clutch_kit' | 'radial_tire' | 'digital_meter';

export interface Product {
  id: string;
  sku: string;
  nameBn: string;
  brand: string;
  category: ProductCategory;
  compatibleBikes: string[];
  price: number;
  originalPrice?: number;
  /** দোকানের স্টক (Shop retail stock available for customer orders) */
  stock: number;
  /** গোডাউন স্টক (Warehouse reserve stock managed in Godown Admin) */
  godownStock: number;
  lowStockThreshold: number;
  godownLowStockThreshold: number;
  rackLocation?: string;
  warrantyBn: string;
  originBn: string;
  descriptionBn: string;
  imageUrl?: string;
  svgVariant?: SvgVariant;
  isActive: boolean;
  updatedAt: string;
}

export interface UserTasteProfile {
  preferredCategories: ProductCategory[];
  preferredBrands: string[];
  categoryScores: Partial<Record<ProductCategory, number>>;
  brandScores: Record<string, number>;
  viewedProductIds: string[];
  recentSearches: string[];
}

export interface RankedProduct {
  product: Product;
  score: number;
  reasonBn: string;
  discountPercent: number;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  district: string;
  address: string;
  bikeModel?: string;
  preferredCategories?: ProductCategory[];
  preferredBrands?: string[];
  recentViewedIds?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface AdminRecord {
  uid: string;
  email: string;
  role: AdminRoleType;
  displayName?: string;
  grantedAt: string;
}

export interface StockTransfer {
  id: string;
  productId: string;
  sku: string;
  productNameBn: string;
  type: StockTransferType;
  quantity: number;
  previousShopStock: number;
  newShopStock: number;
  previousGodownStock: number;
  newGodownStock: number;
  note?: string;
  performedBy: string;
  performedByName: string;
  createdAt: string;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  bikeModel: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  sku: string;
  nameBn: string;
  brand: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  phone: string;
  district: string;
  address: string;
  deliveryType: DeliveryType;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentRef: string;
  subtotal: number;
  shippingFee: number;
  totalAmount: number;
  status: OrderStatus;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
  courierName?: string;
  estimatedDeliveryBn?: string;
}

export interface ChatMessage {
  id: string;
  chatId: string;
  senderId: string;
  senderRole: 'customer' | 'seller';
  senderName: string;
  text: string;
  createdAt: string;
}

export interface SupportChat {
  id: string;
  userId: string;
  customerName: string;
  topic: string;
  orderNumber?: string;
  status: 'open' | 'resolved';
  lastMessage: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface ProductFilterOptions {
  searchQuery: string;
  category: ProductCategory | 'all';
  bikeBrand: string;
  sortBy: 'personalized' | 'featured' | 'price_asc' | 'price_desc' | 'rating_desc';
  inStockOnly?: boolean;
}

export interface CheckoutFormInput {
  customerName: string;
  phone: string;
  district: string;
  address: string;
  deliveryType: DeliveryType;
  paymentMethod: PaymentMethod;
  paymentAccount?: string;
}

export interface RegistrationFormInput {
  displayName: string;
  email: string;
  password: string;
  confirmPassword: string;
  phone: string;
  district: string;
  address: string;
  bikeModel?: string;
}
