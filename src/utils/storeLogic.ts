import type {
  AdminRoleType,
  AppView,
  CartItem,
  CheckoutFormInput,
  DeliveryType,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  ProductCategory,
  ProductFilterOptions,
  RankedProduct,
  RegistrationFormInput,
  Review,
  StockTransferType,
  UserTasteProfile,
} from '../types/store';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export const FREE_SHIPPING_THRESHOLD = 5000;
export const EXPRESS_SHIPPING_FEE = 120;
export const STANDARD_SHIPPING_FEE = 60;

export const CATEGORY_LABELS: Record<ProductCategory | 'all', string> = {
  all: 'সব পার্টস',
  brake: 'ব্রেক সিস্টেম',
  chain: 'চেইন ও স্প্রকেট',
  engine: 'ইঞ্জিন ও ফিল্টার',
  lighting: 'লাইটিং ও মিটার',
  suspension: 'সাসপেনশন',
  tire: 'টায়ার ও হুইল',
};

export const BIKE_BRANDS = [
  'সব ব্র্যান্ড',
  'Yamaha',
  'Honda',
  'Suzuki',
  'Bajaj',
  'TVS',
  'Royal Enfield',
];

export const DISTRICTS_BN = [
  'ঢাকা',
  'চট্টগ্রাম',
  'গাজীপুর',
  'নারায়ণগঞ্জ',
  'সিলেট',
  'রাজশাহী',
  'খুলনা',
  'বরিশাল',
  'রংপুর',
  'ময়মনসিংহ',
  'কুমিল্লা',
];

export const ORDER_STATUS_FLOW: OrderStatus[] = [
  'confirmed',
  'packing',
  'shipped',
  'out_for_delivery',
  'delivered',
];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  confirmed: 'অর্ডার গৃহীত',
  packing: 'যাচাই ও প্যাকিং চলছে',
  shipped: 'কুরিয়ারে হস্তান্তরিত',
  out_for_delivery: 'ডেলিভারির পথে',
  delivered: 'সফলভাবে ডেলিভার্ড',
  cancelled: 'অর্ডার বাতিল',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  bkash: 'বিকাশ (bKash)',
  nagad: 'নগদ (Nagad)',
  rocket: 'রকেট (Rocket)',
  card: 'ভিসা / মাস্টারকার্ড (SSLCommerz)',
  cod: 'ক্যাশ অন ডেলিভারি (COD)',
};

export function toBengaliDigits(value: number | string): string {
  return String(value).replace(/\d/g, (digit) => BN_DIGITS[Number(digit)] ?? digit);
}

export function formatBDT(amount: number): string {
  const rounded = Math.round(amount);
  const formatted = rounded.toLocaleString('en-IN');
  return `৳ ${toBengaliDigits(formatted)}`;
}

export function maskPhone(phone: string): string {
  const clean = phone.trim();
  if (clean.length < 7) return clean;
  return `${clean.slice(0, 3)}****${clean.slice(-4)}`;
}

export function getStockStatus(
  stock: number,
  lowStockThreshold: number
): { code: 'in_stock' | 'low_stock' | 'out_of_stock'; labelBn: string } {
  if (stock <= 0) {
    return { code: 'out_of_stock', labelBn: 'স্টক শেষ' };
  }
  if (stock <= lowStockThreshold) {
    return {
      code: 'low_stock',
      labelBn: `সীমিত স্টক (${toBengaliDigits(stock)}টি বাকি)`,
    };
  }
  return {
    code: 'in_stock',
    labelBn: `স্টকে আছে (${toBengaliDigits(stock)}টি)`,
  };
}

export function calculateProductRating(
  reviews: Review[],
  productId: string
): {
  average: number;
  count: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
} {
  const matching = reviews.filter((r) => r.productId === productId);
  const distribution: Record<1 | 2 | 3 | 4 | 5, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  };

  if (matching.length === 0) {
    return { average: 0, count: 0, distribution };
  }

  let sum = 0;
  for (const rev of matching) {
    const clamped = Math.max(1, Math.min(5, Math.round(rev.rating))) as 1 | 2 | 3 | 4 | 5;
    sum += clamped;
    distribution[clamped] += 1;
  }

  return {
    average: Number((sum / matching.length).toFixed(1)),
    count: matching.length,
    distribution,
  };
}

export function filterProducts(
  products: Product[],
  filters: ProductFilterOptions,
  reviews: Review[] = []
): Product[] {
  const query = filters.searchQuery.trim().toLowerCase();

  const filtered = products.filter((product) => {
    if (!product.isActive) return false;
    if (filters.inStockOnly && product.stock <= 0) return false;
    if (filters.category !== 'all' && product.category !== filters.category) {
      return false;
    }
    if (filters.bikeBrand && filters.bikeBrand !== 'সব ব্র্যান্ড') {
      const brandLower = filters.bikeBrand.toLowerCase();
      const matchesCompatible = product.compatibleBikes.some((bike) =>
        bike.toLowerCase().includes(brandLower)
      );
      const matchesBrand = product.brand.toLowerCase().includes(brandLower);
      if (!matchesCompatible && !matchesBrand) return false;
    }

    if (query) {
      const haystack = [
        product.nameBn,
        product.brand,
        product.sku,
        product.descriptionBn,
        CATEGORY_LABELS[product.category],
        ...product.compatibleBikes,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });

  const sorted = [...filtered];
  if (filters.sortBy === 'price_asc') {
    sorted.sort((a, b) => a.price - b.price);
  } else if (filters.sortBy === 'price_desc') {
    sorted.sort((a, b) => b.price - a.price);
  } else if (filters.sortBy === 'rating_desc') {
    sorted.sort((a, b) => {
      const ra = calculateProductRating(reviews, a.id).average;
      const rb = calculateProductRating(reviews, b.id).average;
      return rb - ra;
    });
  }
  return sorted;
}

export function calculateCartTotals(
  items: CartItem[],
  deliveryType: DeliveryType
): {
  itemCount: number;
  subtotal: number;
  shippingFee: number;
  totalAmount: number;
  freeShippingRemaining: number;
} {
  const itemCount = items.reduce((sum, item) => sum + Math.max(0, item.quantity), 0);
  const subtotal = items.reduce(
    (sum, item) => sum + item.product.price * Math.max(0, item.quantity),
    0
  );

  if (subtotal <= 0) {
    return {
      itemCount: 0,
      subtotal: 0,
      shippingFee: 0,
      totalAmount: 0,
      freeShippingRemaining: FREE_SHIPPING_THRESHOLD,
    };
  }

  const qualifiesFreeStandard = subtotal >= FREE_SHIPPING_THRESHOLD;
  let shippingFee =
    deliveryType === 'express' ? EXPRESS_SHIPPING_FEE : STANDARD_SHIPPING_FEE;

  if (qualifiesFreeStandard && deliveryType === 'standard') {
    shippingFee = 0;
  }

  return {
    itemCount,
    subtotal,
    shippingFee,
    totalAmount: subtotal + shippingFee,
    freeShippingRemaining: Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal),
  };
}

export function validateCheckoutForm(
  form: CheckoutFormInput
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (!form.customerName || form.customerName.trim().length < 2) {
    errors.customerName = 'অনুগ্রহ করে আপনার পূর্ণ নাম লিখুন (কমপক্ষে ২ অক্ষর)।';
  }

  const cleanPhone = (form.phone || '').replace(/[\s-]/g, '');
  if (!/^01[3-9]\d{8}$/.test(cleanPhone)) {
    errors.phone = 'সঠিক ১১ ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 01712345678)।';
  }

  if (!form.district || form.district.trim().length < 2) {
    errors.district = 'অনুগ্রহ করে আপনার জেলা নির্বাচন করুন।';
  }

  if (!form.address || form.address.trim().length < 6) {
    errors.address = 'ডেলিভারির জন্য বাসা, রোড ও এলাকার পূর্ণ ঠিকানা লিখুন।';
  }

  if (
    (form.paymentMethod === 'bkash' ||
      form.paymentMethod === 'nagad' ||
      form.paymentMethod === 'rocket') &&
    form.paymentAccount !== undefined &&
    form.paymentAccount.trim().length > 0 &&
    !/^01[3-9]\d{8}$/.test(form.paymentAccount.replace(/[\s-]/g, ''))
  ) {
    errors.paymentAccount = 'সঠিক ১১ ডিজিটের মোবাইল ব্যাংকিং নম্বর দিন।';
  }

  return errors;
}

export function validateReviewForm(input: {
  userName: string;
  bikeModel: string;
  rating: number;
  comment: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.userName || input.userName.trim().length < 2) {
    errors.userName = 'আপনার নাম লিখুন।';
  }
  if (!input.bikeModel || input.bikeModel.trim().length < 2) {
    errors.bikeModel = 'আপনার মোটরসাইকেলের মডেল লিখুন।';
  }
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
    errors.rating = '১ থেকে ৫ এর মধ্যে রেটিং নির্বাচন করুন।';
  }
  if (!input.comment || input.comment.trim().length < 5) {
    errors.comment = 'পার্টস সম্পর্কে কমপক্ষে ৫ অক্ষরের মতামত লিখুন।';
  }
  return errors;
}

export function validateNewProductForm(input: {
  sku: string;
  nameBn: string;
  brand: string;
  price: number;
  stock: number;
  compatibleBikesText: string;
  descriptionBn: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!/^[A-Z0-9-]{3,32}$/.test(input.sku.trim().toUpperCase())) {
    errors.sku = 'সঠিক পার্টস কোড দিন (ইংরেজি বড় হাতের অক্ষর, সংখ্যা বা হাইফেন)।';
  }
  if (!input.nameBn || input.nameBn.trim().length < 3) {
    errors.nameBn = 'পার্টসের নাম কমপক্ষে ৩ অক্ষরের হতে হবে।';
  }
  if (!input.brand || input.brand.trim().length < 2) {
    errors.brand = 'ব্র্যান্ডের নাম লিখুন।';
  }
  if (!Number.isFinite(input.price) || input.price <= 0) {
    errors.price = 'সঠিক মূল্য (০ এর বেশি) লিখুন।';
  }
  if (!Number.isInteger(input.stock) || input.stock < 0) {
    errors.stock = 'স্টক সংখ্যা ০ বা তার বেশি হতে হবে।';
  }
  const bikes = input.compatibleBikesText
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (bikes.length === 0) {
    errors.compatibleBikesText = 'কমপক্ষে একটি উপযুক্ত বাইকের মডেল লিখুন (কমা দিয়ে)।';
  }
  if (!input.descriptionBn || input.descriptionBn.trim().length < 10) {
    errors.descriptionBn = 'পার্টসের বিবরণ কমপক্ষে ১০ অক্ষরের হতে হবে।';
  }
  return errors;
}

export function getOrderStepIndex(status: OrderStatus): number {
  if (status === 'cancelled') return -1;
  return ORDER_STATUS_FLOW.indexOf(status);
}

export function generateOrderNumber(seedNum?: number): string {
  const suffix =
    seedNum !== undefined
      ? String(Math.abs(seedNum) % 10000).padStart(4, '0')
      : String(1000 + Math.floor(Math.random() * 9000));
  return `GG-2026-${suffix}`;
}

export function buildWishlistDocId(userId: string, productId: string): string {
  return `${userId}_${productId}`;
}

export function toggleWishlistProductIds(
  currentIds: string[],
  productId: string
): { nextIds: string[]; added: boolean } {
  if (currentIds.includes(productId)) {
    return {
      nextIds: currentIds.filter((id) => id !== productId),
      added: false,
    };
  }
  return {
    nextIds: [productId, ...currentIds],
    added: true,
  };
}

export function getWishlistedProducts(
  products: Product[],
  wishlistedIds: string[]
): Product[] {
  const idSet = new Set(wishlistedIds);
  const byId = new Map(products.map((p) => [p.id, p]));
  const ordered: Product[] = [];
  for (const id of wishlistedIds) {
    const prod = byId.get(id);
    if (prod && prod.isActive && idSet.has(id)) {
      ordered.push(prod);
    }
  }
  return ordered;
}

export const ADMIN_ROLE_LABELS: Record<AdminRoleType, string> = {
  site_admin: 'সাইট এডমিন (দোকান ও অর্ডার)',
  godown_admin: 'গোডাউন এডমিন (গুদাম স্টক)',
  super_admin: 'সুপার এডমিন (উভয় প্যানেল)',
};

export const TRANSFER_TYPE_LABELS: Record<StockTransferType, string> = {
  godown_to_shop: 'গোডাউন → দোকান ট্রান্সফার',
  godown_restock: 'গোডাউনে নতুন স্টক জমা',
  shop_adjustment: 'দোকানের স্টক সমন্বয়',
};

export function parseRouteFromPathname(pathname: string, hash = ''): AppView {
  const resolveSegment = (raw: string): AppView | null => {
    const normalized = raw
      .trim()
      .toLowerCase()
      .replace(/^#/, '')
      .replace(/\/+$/, '');
    const withLeadingSlash = normalized.startsWith('/')
      ? normalized
      : normalized
        ? `/${normalized}`
        : '/';

    if (
      withLeadingSlash === '/site-admin' ||
      withLeadingSlash.startsWith('/site-admin/') ||
      withLeadingSlash === '/seller'
    ) {
      return 'site_admin';
    }
    if (
      withLeadingSlash === '/godown-admin' ||
      withLeadingSlash.startsWith('/godown-admin/')
    ) {
      return 'godown_admin';
    }
    if (
      withLeadingSlash === '/account' ||
      withLeadingSlash === '/register' ||
      withLeadingSlash === '/login'
    ) {
      return 'account';
    }
    if (withLeadingSlash === '/wishlist') return 'wishlist';
    if (withLeadingSlash === '/track') return 'track';
    if (withLeadingSlash === '/chat') return 'chat';
    return null;
  };

  const fromPath = resolveSegment(pathname);
  if (fromPath) return fromPath;

  if (hash) {
    const fromHash = resolveSegment(hash);
    if (fromHash) return fromHash;
  }

  return 'shop';
}

export function getPathnameForView(view: AppView): string {
  switch (view) {
    case 'site_admin':
      return '/site-admin';
    case 'godown_admin':
      return '/godown-admin';
    case 'account':
      return '/account';
    case 'wishlist':
      return '/wishlist';
    case 'track':
      return '/track';
    case 'chat':
      return '/chat';
    case 'shop':
    default:
      return '/';
  }
}

export function validateRegistrationForm(
  input: RegistrationFormInput
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (!input.displayName || input.displayName.trim().length < 2) {
    errors.displayName = 'অনুগ্রহ করে আপনার পূর্ণ নাম লিখুন (কমপক্ষে ২ অক্ষর)।';
  }

  const email = (input.email || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'সঠিক ইমেইল ঠিকানা লিখুন (যেমন: rahim@example.com)।';
  }

  if (!input.password || input.password.length < 6) {
    errors.password = 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।';
  }

  if (input.password !== input.confirmPassword) {
    errors.confirmPassword = 'পাসওয়ার্ড দুটি মেলেনি। পুনরায় যাচাই করুন।';
  }

  const cleanPhone = (input.phone || '').replace(/[\s-]/g, '');
  if (!/^01[3-9]\d{8}$/.test(cleanPhone)) {
    errors.phone = 'সঠিক ১১ ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 01712345678)।';
  }

  if (!input.district || input.district.trim().length < 2) {
    errors.district = 'আপনার জেলা নির্বাচন করুন।';
  }

  if (!input.address || input.address.trim().length < 6) {
    errors.address = 'বাসা, রোড ও এলাকার পূর্ণ ঠিকানা লিখুন।';
  }

  return errors;
}

export function validateLoginForm(input: {
  email: string;
  password: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((input.email || '').trim())) {
    errors.email = 'সঠিক ইমেইল ঠিকানা লিখুন।';
  }
  if (!input.password || input.password.length < 6) {
    errors.password = 'সঠিক পাসওয়ার্ড লিখুন (কমপক্ষে ৬ অক্ষর)।';
  }
  return errors;
}

export function transferGodownToShop(
  product: Pick<Product, 'stock' | 'godownStock'>,
  quantity: number
):
  | { ok: true; nextShopStock: number; nextGodownStock: number; moved: number }
  | { ok: false; errorBn: string } {
  const qty = Math.floor(quantity);
  if (!Number.isFinite(qty) || qty <= 0) {
    return { ok: false, errorBn: 'স্থানান্তরের পরিমাণ কমপক্ষে ১টি হতে হবে।' };
  }
  if (qty > product.godownStock) {
    return {
      ok: false,
      errorBn: `গোডাউনে পর্যাপ্ত স্টক নেই (সর্বোচ্চ ${toBengaliDigits(product.godownStock)}টি স্থানান্তর করা যাবে)।`,
    };
  }
  return {
    ok: true,
    nextShopStock: product.stock + qty,
    nextGodownStock: product.godownStock - qty,
    moved: qty,
  };
}

export function calculateDualStockSummary(products: Product[]): {
  totalShopUnits: number;
  totalGodownUnits: number;
  totalCombinedUnits: number;
  shopStockValue: number;
  godownStockValue: number;
  lowShopStockCount: number;
  lowGodownStockCount: number;
} {
  let totalShopUnits = 0;
  let totalGodownUnits = 0;
  let shopStockValue = 0;
  let godownStockValue = 0;
  let lowShopStockCount = 0;
  let lowGodownStockCount = 0;

  for (const p of products) {
    totalShopUnits += p.stock;
    totalGodownUnits += p.godownStock;
    shopStockValue += p.stock * p.price;
    godownStockValue += p.godownStock * p.price;
    if (p.stock <= p.lowStockThreshold) lowShopStockCount += 1;
    if (p.godownStock <= p.godownLowStockThreshold) lowGodownStockCount += 1;
  }

  return {
    totalShopUnits,
    totalGodownUnits,
    totalCombinedUnits: totalShopUnits + totalGodownUnits,
    shopStockValue,
    godownStockValue,
    lowShopStockCount,
    lowGodownStockCount,
  };
}

export function createEmptyTasteProfile(): UserTasteProfile {
  return {
    preferredCategories: [],
    preferredBrands: [],
    categoryScores: {},
    brandScores: {},
    viewedProductIds: [],
    recentSearches: [],
  };
}

export function calculateDiscountPercent(
  price: number,
  originalPrice?: number
): number {
  if (!originalPrice || originalPrice <= price || price <= 0) return 0;
  return Math.round(((originalPrice - price) / originalPrice) * 100);
}

const KNOWN_BIKE_BRANDS = [
  'Yamaha',
  'Honda',
  'Suzuki',
  'Bajaj',
  'TVS',
  'Royal Enfield',
];

export function extractBikeBrandsFromText(text?: string): string[] {
  if (!text) return [];
  const lower = text.toLowerCase();
  return KNOWN_BIKE_BRANDS.filter((b) => lower.includes(b.toLowerCase()));
}

export function togglePreferredCategory(
  taste: UserTasteProfile,
  category: ProductCategory
): UserTasteProfile {
  const exists = taste.preferredCategories.includes(category);
  const preferredCategories = exists
    ? taste.preferredCategories.filter((c) => c !== category)
    : [category, ...taste.preferredCategories].slice(0, 6);
  return {
    ...taste,
    preferredCategories,
  };
}

export function togglePreferredBrand(
  taste: UserTasteProfile,
  brand: string
): UserTasteProfile {
  const clean = brand.trim();
  if (!clean || clean === 'সব ব্র্যান্ড') return taste;
  const exists = taste.preferredBrands.some(
    (b) => b.toLowerCase() === clean.toLowerCase()
  );
  const preferredBrands = exists
    ? taste.preferredBrands.filter((b) => b.toLowerCase() !== clean.toLowerCase())
    : [clean, ...taste.preferredBrands].slice(0, 6);
  return {
    ...taste,
    preferredBrands,
  };
}

export function recordTasteSignal(
  taste: UserTasteProfile,
  signal:
    | { type: 'view' | 'wishlist' | 'cart' | 'purchase'; product: Product }
    | { type: 'category'; category: ProductCategory }
    | { type: 'search'; query: string }
): UserTasteProfile {
  if (signal.type === 'category') {
    const prev = taste.categoryScores[signal.category] ?? 0;
    return {
      ...taste,
      categoryScores: {
        ...taste.categoryScores,
        [signal.category]: Math.min(100, prev + 2),
      },
    };
  }

  if (signal.type === 'search') {
    const q = signal.query.trim();
    if (q.length < 2) return taste;
    const recentSearches = [
      q,
      ...taste.recentSearches.filter((s) => s.toLowerCase() !== q.toLowerCase()),
    ].slice(0, 8);
    return {
      ...taste,
      recentSearches,
    };
  }

  const weights = {
    view: { cat: 3, brand: 2 },
    wishlist: { cat: 6, brand: 4 },
    cart: { cat: 8, brand: 5 },
    purchase: { cat: 12, brand: 8 },
  }[signal.type];

  const { product } = signal;
  const nextCategoryScores: Partial<Record<ProductCategory, number>> = {
    ...taste.categoryScores,
    [product.category]: Math.min(
      100,
      (taste.categoryScores[product.category] ?? 0) + weights.cat
    ),
  };

  const nextBrandScores: Record<string, number> = { ...taste.brandScores };
  const productBrands = new Set<string>([
    product.brand,
    ...extractBikeBrandsFromText(product.compatibleBikes.join(' ')),
  ]);
  for (const b of productBrands) {
    nextBrandScores[b] = Math.min(100, (nextBrandScores[b] ?? 0) + weights.brand);
  }

  const viewedProductIds =
    signal.type === 'view'
      ? [
          product.id,
          ...taste.viewedProductIds.filter((id) => id !== product.id),
        ].slice(0, 12)
      : taste.viewedProductIds;

  return {
    ...taste,
    categoryScores: nextCategoryScores,
    brandScores: nextBrandScores,
    viewedProductIds,
  };
}

export function hasActiveTasteSignals(
  taste: UserTasteProfile,
  bikeModel?: string,
  wishlistedIds: string[] = []
): boolean {
  return (
    taste.preferredCategories.length > 0 ||
    taste.preferredBrands.length > 0 ||
    Object.keys(taste.categoryScores).length > 0 ||
    Object.keys(taste.brandScores).length > 0 ||
    taste.viewedProductIds.length > 0 ||
    taste.recentSearches.length > 0 ||
    Boolean(bikeModel && bikeModel.trim().length > 1) ||
    wishlistedIds.length > 0
  );
}

export function rankProductsByTaste(
  products: Product[],
  options: {
    taste: UserTasteProfile;
    reviews: Review[];
    wishlistedIds?: string[];
    userOrders?: Order[];
    bikeModel?: string;
  }
): RankedProduct[] {
  const { taste, reviews, wishlistedIds = [], userOrders = [], bikeModel } = options;
  const bikeBrandsFromProfile = extractBikeBrandsFromText(bikeModel);
  const allExplicitBrands = Array.from(
    new Set([...taste.preferredBrands, ...bikeBrandsFromProfile])
  );

  // Build ordered product category/brand affinity from past orders
  const orderedProductIds = new Set<string>();
  const orderedBrands = new Set<string>();
  for (const ord of userOrders) {
    for (const item of ord.items) {
      orderedProductIds.add(item.productId);
      orderedBrands.add(item.brand.toLowerCase());
    }
  }

  const scored: RankedProduct[] = products.map((product, idx) => {
    let score = 0;
    let topReason = '';
    let topReasonWeight = -1;

    const considerReason = (weight: number, label: string) => {
      if (weight > topReasonWeight) {
        topReasonWeight = weight;
        topReason = label;
      }
    };

    const discountPercent = calculateDiscountPercent(
      product.price,
      product.originalPrice
    );
    const rating = calculateProductRating(reviews, product.id);
    const compatibleText = product.compatibleBikes.join(' ').toLowerCase();

    // 1. Explicit bike model / preferred bike brand match (strongest personal fit)
    for (const brand of allExplicitBrands) {
      const bLower = brand.toLowerCase();
      if (
        compatibleText.includes(bLower) ||
        product.brand.toLowerCase().includes(bLower)
      ) {
        const boost = bikeBrandsFromProfile.includes(brand) ? 32 : 26;
        score += boost;
        considerReason(boost, `আপনার ${brand} বাইকের জন্য উপযুক্ত`);
        break;
      }
    }

    // 2. Explicit preferred category match
    if (taste.preferredCategories.includes(product.category)) {
      const boost = 28;
      score += boost;
      considerReason(boost, `আপনার পছন্দের ${CATEGORY_LABELS[product.category]}`);
    }

    // 3. Implicit behavioral category affinity (views, clicks, wishlist, cart, orders)
    const catAffinity = taste.categoryScores[product.category] ?? 0;
    if (catAffinity > 0) {
      const boost = Math.min(30, catAffinity * 1.8);
      score += boost;
      considerReason(boost, `আপনার আগ্রহের ${CATEGORY_LABELS[product.category]}`);
    }

    // 4. Implicit brand affinity
    let bestBrandAffinity = 0;
    let bestBrandName = '';
    for (const [brandKey, val] of Object.entries(taste.brandScores)) {
      const bLower = brandKey.toLowerCase();
      if (
        val > bestBrandAffinity &&
        (compatibleText.includes(bLower) ||
          product.brand.toLowerCase().includes(bLower))
      ) {
        bestBrandAffinity = val;
        bestBrandName = brandKey;
      }
    }
    if (bestBrandAffinity > 0) {
      const boost = Math.min(20, bestBrandAffinity * 1.3);
      score += boost;
      considerReason(boost, `${bestBrandName} পার্টসে আপনার আগ্রহ`);
    }

    // 5. Wishlist signal
    if (wishlistedIds.includes(product.id)) {
      score += 14;
      considerReason(14, 'আপনার পছন্দের তালিকায় আছে');
    }

    // 6. Recently viewed recency boost
    const viewIndex = taste.viewedProductIds.indexOf(product.id);
    if (viewIndex !== -1) {
      const boost = Math.max(4, 15 - viewIndex);
      score += boost;
      considerReason(boost, 'সম্প্রতি আপনি দেখেছেন');
    }

    // 7. Recent search relevance
    const searchable = `${product.nameBn} ${product.brand} ${CATEGORY_LABELS[product.category]} ${compatibleText}`.toLowerCase();
    for (const q of taste.recentSearches) {
      if (searchable.includes(q.toLowerCase())) {
        score += 16;
        considerReason(16, `"${q}" সার্চ অনুযায়ী`);
        break;
      }
    }

    // 8. Past order brand familiarity
    if (
      !orderedProductIds.has(product.id) &&
      orderedBrands.has(product.brand.toLowerCase())
    ) {
      score += 10;
      considerReason(10, 'আপনার পূর্বের অর্ডার অনুযায়ী');
    }

    // 9. Quality, discount & in-stock baseline
    score += rating.average * 1.4;
    score += discountPercent * 0.15;
    if (product.stock <= 0) {
      score -= 40;
    }

    const reasonBn =
      topReason ||
      (discountPercent >= 12
        ? `${toBengaliDigits(discountPercent)}% বিশেষ ছাড়ে জনপ্রিয়`
        : rating.average >= 4.7
          ? 'গ্রাহকদের সর্বোচ্চ রেটিংপ্রাপ্ত'
          : 'গতি গ্যারেজ সেরা বাছাই');

    // Tiny deterministic tie-breaker preserving original order
    return {
      product,
      score: Number((score - idx * 0.001).toFixed(3)),
      reasonBn,
      discountPercent,
    };
  });

  return scored.sort((a, b) => b.score - a.score);
}

