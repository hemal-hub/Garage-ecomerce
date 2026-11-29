import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWishlistDocId,
  calculateCartTotals,
  calculateDiscountPercent,
  calculateDualStockSummary,
  calculateProductRating,
  createEmptyTasteProfile,
  filterProducts,
  formatBDT,
  generateOrderNumber,
  getOrderStepIndex,
  getPathnameForView,
  getStockStatus,
  getWishlistedProducts,
  maskPhone,
  parseRouteFromPathname,
  rankProductsByTaste,
  recordTasteSignal,
  toBengaliDigits,
  togglePreferredBrand,
  togglePreferredCategory,
  toggleWishlistProductIds,
  transferGodownToShop,
  validateCheckoutForm,
  validateLoginForm,
  validateNewProductForm,
  validateRegistrationForm,
  validateReviewForm,
} from './storeLogic';
import { INITIAL_PRODUCTS, INITIAL_REVIEWS } from '../data/seedData';

test('toBengaliDigits and formatBDT convert numerals accurately', () => {
  assert.equal(toBengaliDigits(2026), '২০২৬');
  assert.equal(formatBDT(3850), '৳ ৩,৮৫০');
  assert.equal(formatBDT(12500), '৳ ১২,৫০০');
});

test('filterProducts filters by category, bike brand, search query, and sorting', () => {
  const brakeParts = filterProducts(INITIAL_PRODUCTS, {
    searchQuery: '',
    category: 'brake',
    bikeBrand: 'সব ব্র্যান্ড',
    sortBy: 'featured',
  });
  assert.ok(brakeParts.length >= 1);
  assert.ok(brakeParts.every((p) => p.category === 'brake'));

  const yamahaParts = filterProducts(INITIAL_PRODUCTS, {
    searchQuery: '',
    category: 'all',
    bikeBrand: 'Yamaha',
    sortBy: 'price_asc',
  });
  assert.ok(yamahaParts.length >= 3);
  for (let i = 1; i < yamahaParts.length; i++) {
    assert.ok(yamahaParts[i].price >= yamahaParts[i - 1].price);
  }

  const bySku = filterProducts(INITIAL_PRODUCTS, {
    searchQuery: 'GG-CHN-428',
    category: 'all',
    bikeBrand: 'সব ব্র্যান্ড',
    sortBy: 'featured',
  });
  assert.equal(bySku.length, 1);
  assert.equal(bySku[0].sku, 'GG-CHN-428');
});

test('calculateCartTotals applies standard, express, and free shipping thresholds', () => {
  const itemLow = [{ product: INITIAL_PRODUCTS[2], quantity: 1 }]; // ৳ 1650
  const standardLow = calculateCartTotals(itemLow, 'standard');
  assert.equal(standardLow.subtotal, INITIAL_PRODUCTS[2].price);
  assert.equal(standardLow.shippingFee, 60);
  assert.equal(standardLow.totalAmount, INITIAL_PRODUCTS[2].price + 60);
  assert.equal(standardLow.freeShippingRemaining, 5000 - INITIAL_PRODUCTS[2].price);

  const expressLow = calculateCartTotals(itemLow, 'express');
  assert.equal(expressLow.shippingFee, 120);

  const itemHigh = [{ product: INITIAL_PRODUCTS[4], quantity: 1 }]; // Monoshock >= 5000
  const standardHigh = calculateCartTotals(itemHigh, 'standard');
  assert.equal(standardHigh.shippingFee, 0);
  assert.equal(standardHigh.freeShippingRemaining, 0);
});

test('validateCheckoutForm rejects invalid BD phone and missing fields, accepts valid input', () => {
  const badErrors = validateCheckoutForm({
    customerName: 'ক',
    phone: '012345',
    district: '',
    address: 'ঢাকা',
    deliveryType: 'express',
    paymentMethod: 'bkash',
  });
  assert.ok(badErrors.customerName);
  assert.ok(badErrors.phone);
  assert.ok(badErrors.district);
  assert.ok(badErrors.address);

  const goodErrors = validateCheckoutForm({
    customerName: 'তানভীর আহমেদ',
    phone: '01712345678',
    district: 'ঢাকা',
    address: 'বাড়ি ১২, রোড ৫, ধানমন্ডি, ঢাকা',
    deliveryType: 'express',
    paymentMethod: 'bkash',
    paymentAccount: '01712345678',
  });
  assert.deepEqual(goodErrors, {});
});

test('validateReviewForm and calculateProductRating compute accurate review averages', () => {
  const err = validateReviewForm({
    userName: '',
    bikeModel: '',
    rating: 0,
    comment: 'ভাল',
  });
  assert.ok(err.userName && err.bikeModel && err.rating && err.comment);

  const rating = calculateProductRating(INITIAL_REVIEWS, INITIAL_PRODUCTS[0].id);
  assert.ok(rating.count >= 2);
  assert.ok(rating.average >= 4 && rating.average <= 5);
});

test('getStockStatus, maskPhone, getOrderStepIndex, generateOrderNumber, and validateNewProductForm', () => {
  assert.equal(getStockStatus(0, 5).code, 'out_of_stock');
  assert.equal(getStockStatus(3, 5).code, 'low_stock');
  assert.equal(getStockStatus(18, 5).code, 'in_stock');

  assert.equal(maskPhone('01712345678'), '017****5678');
  assert.equal(getOrderStepIndex('confirmed'), 0);
  assert.equal(getOrderStepIndex('delivered'), 4);
  assert.equal(getOrderStepIndex('cancelled'), -1);
  assert.match(generateOrderNumber(42), /^GG-2026-0042$/);

  const productErrors = validateNewProductForm({
    sku: 'GG-TEST-99',
    nameBn: 'নতুন ব্রেক লিভার',
    brand: 'Yamaha',
    price: 950,
    stock: 15,
    compatibleBikesText: 'Yamaha R15 V4, Yamaha MT-15',
    descriptionBn: 'অরিজিনাল অ্যালুমিনিয়াম ফ্রন্ট ব্রেক লিভার।',
  });
  assert.deepEqual(productErrors, {});
});

test('wishlist helpers construct composite IDs, toggle items, and return active saved products', () => {
  assert.equal(buildWishlistDocId('user123', 'part-brake-rotor'), 'user123_part-brake-rotor');

  const addedRes = toggleWishlistProductIds([], 'part-brake-rotor');
  assert.equal(addedRes.added, true);
  assert.deepEqual(addedRes.nextIds, ['part-brake-rotor']);

  const addedSecond = toggleWishlistProductIds(addedRes.nextIds, 'part-chain-sprocket');
  assert.equal(addedSecond.added, true);
  assert.deepEqual(addedSecond.nextIds, ['part-chain-sprocket', 'part-brake-rotor']);

  const removedRes = toggleWishlistProductIds(addedSecond.nextIds, 'part-brake-rotor');
  assert.equal(removedRes.added, false);
  assert.deepEqual(removedRes.nextIds, ['part-chain-sprocket']);

  const savedProducts = getWishlistedProducts(INITIAL_PRODUCTS, [
    'part-chain-sprocket',
    'non-existent-id',
    'part-brake-rotor',
  ]);
  assert.equal(savedProducts.length, 2);
  assert.equal(savedProducts[0].id, 'part-chain-sprocket');
  assert.equal(savedProducts[1].id, 'part-brake-rotor');
});

test('URL route parsing resolves separate site-admin, godown-admin, account, and hash fallback paths', () => {
  assert.equal(parseRouteFromPathname('/site-admin'), 'site_admin');
  assert.equal(parseRouteFromPathname('/site-admin/'), 'site_admin');
  assert.equal(parseRouteFromPathname('/site-admin/orders'), 'site_admin');
  assert.equal(parseRouteFromPathname('/', '#/site-admin'), 'site_admin');
  assert.equal(parseRouteFromPathname('/godown-admin'), 'godown_admin');
  assert.equal(parseRouteFromPathname('/', '#/godown-admin'), 'godown_admin');
  assert.equal(parseRouteFromPathname('/account'), 'account');
  assert.equal(parseRouteFromPathname('/register'), 'account');
  assert.equal(parseRouteFromPathname('/wishlist'), 'wishlist');
  assert.equal(parseRouteFromPathname('/'), 'shop');

  assert.equal(getPathnameForView('site_admin'), '/site-admin');
  assert.equal(getPathnameForView('godown_admin'), '/godown-admin');
  assert.equal(getPathnameForView('account'), '/account');
  assert.equal(getPathnameForView('shop'), '/');
});

test('registration and login validation reject bad credentials and accept valid customer accounts', () => {
  const badReg = validateRegistrationForm({
    displayName: 'ক',
    email: 'invalid-email',
    password: '123',
    confirmPassword: '456',
    phone: '012000',
    district: '',
    address: 'ছোট',
  });
  assert.ok(badReg.displayName && badReg.email && badReg.password && badReg.confirmPassword);
  assert.ok(badReg.phone && badReg.district && badReg.address);

  const okReg = validateRegistrationForm({
    displayName: 'রাহুল ইসলাম',
    email: 'rahul@example.com',
    password: 'password123',
    confirmPassword: 'password123',
    phone: '01712345678',
    district: 'ঢাকা',
    address: 'বাড়ি ১০, রোড ৪, মিরপুর-১০, ঢাকা',
    bikeModel: 'Yamaha R15 V4',
  });
  assert.deepEqual(okReg, {});

  assert.ok(validateLoginForm({ email: 'bad', password: '12' }).email);
  assert.deepEqual(
    validateLoginForm({ email: 'rahul@example.com', password: 'password123' }),
    {}
  );
});

test('transferGodownToShop conserves total stock and calculateDualStockSummary aggregates shop vs godown', () => {
  const invalidZero = transferGodownToShop({ stock: 5, godownStock: 20 }, 0);
  assert.equal(invalidZero.ok, false);

  const invalidOverflow = transferGodownToShop({ stock: 5, godownStock: 20 }, 25);
  assert.equal(invalidOverflow.ok, false);

  const valid = transferGodownToShop({ stock: 5, godownStock: 20 }, 8);
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.nextShopStock, 13);
    assert.equal(valid.nextGodownStock, 12);
    assert.equal(valid.nextShopStock + valid.nextGodownStock, 25);
  }

  const summary = calculateDualStockSummary(INITIAL_PRODUCTS);
  assert.ok(summary.totalShopUnits > 0);
  assert.ok(summary.totalGodownUnits > summary.totalShopUnits);
  assert.equal(
    summary.totalCombinedUnits,
    summary.totalShopUnits + summary.totalGodownUnits
  );
  assert.ok(summary.lowShopStockCount >= 1);
  assert.ok(summary.lowGodownStockCount >= 1);
});

test('personalized taste engine boosts products matching user bike model, preferred categories, and behavioral views', () => {
  assert.equal(calculateDiscountPercent(3850, 4400), 13);
  assert.equal(calculateDiscountPercent(2000, 2000), 0);

  let taste = createEmptyTasteProfile();
  taste = togglePreferredCategory(taste, 'tire');
  taste = togglePreferredBrand(taste, 'Suzuki');

  const tireProduct = INITIAL_PRODUCTS.find((p) => p.category === 'tire')!;
  taste = recordTasteSignal(taste, { type: 'view', product: tireProduct });
  taste = recordTasteSignal(taste, { type: 'search', query: 'টায়ার' });

  const ranked = rankProductsByTaste(INITIAL_PRODUCTS, {
    taste,
    reviews: INITIAL_REVIEWS,
    bikeModel: 'Suzuki Gixxer SF',
  });

  assert.equal(ranked[0].product.id, tireProduct.id);
  assert.ok(ranked[0].score > ranked[ranked.length - 1].score);
  assert.ok(ranked[0].reasonBn.includes('Suzuki') || ranked[0].reasonBn.includes('টায়ার'));

  // Different user with lighting + Bajaj preference sees lighting first
  let userBTaste = createEmptyTasteProfile();
  userBTaste = togglePreferredCategory(userBTaste, 'lighting');
  userBTaste = togglePreferredBrand(userBTaste, 'Bajaj');
  const rankedB = rankProductsByTaste(INITIAL_PRODUCTS, {
    taste: userBTaste,
    reviews: INITIAL_REVIEWS,
    bikeModel: 'Bajaj Pulsar N160',
  });
  assert.equal(rankedB[0].product.category, 'lighting');
  assert.notEqual(rankedB[0].product.id, ranked[0].product.id);
});

