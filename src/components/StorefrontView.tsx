import {
  ArrowRight,
  Heart,
  Lock,
  MessageSquare,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
} from 'lucide-react';
import { HERO_IMAGE_URL } from '../data/seedData';
import type {
  AppView,
  Product,
  ProductCategory,
  ProductFilterOptions,
  Review,
} from '../types/store';
import {
  BIKE_BRANDS,
  CATEGORY_LABELS,
  calculateProductRating,
  formatBDT,
  getStockStatus,
  toBengaliDigits,
} from '../utils/storeLogic';
import { PartVisual } from './PartVisual';

interface StorefrontViewProps {
  products: Product[];
  allProductsCount: number;
  reviews: Review[];
  wishlistedIds: string[];
  filters: ProductFilterOptions;
  onChangeFilters: (next: ProductFilterOptions) => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onToggleWishlist: (product: Product) => void;
  onNavigate: (view: AppView) => void;
}

const CATEGORY_KEYS: (ProductCategory | 'all')[] = [
  'all',
  'brake',
  'chain',
  'engine',
  'lighting',
  'suspension',
  'tire',
];

export function StorefrontView({
  products,
  allProductsCount,
  reviews,
  wishlistedIds,
  filters,
  onChangeFilters,
  onSelectProduct,
  onAddToCart,
  onToggleWishlist,
  onNavigate,
}: StorefrontViewProps) {
  const scrollToCatalog = () => {
    const el = document.getElementById('parts-catalog');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div>
      {/* Section 1: Focal Split Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 pb-8">
        <div className="bg-[#141619] text-white rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch border border-neutral-800">
          <div className="lg:col-span-6 p-7 sm:p-10 lg:p-12 flex flex-col justify-center">
            <p className="text-xs font-medium text-neutral-400 tracking-wide mb-3">
              অরিজিনাল মোটরসাইকেল পার্টস · ৬৪ জেলায় হোম ডেলিভারি
            </p>
            <h1
              className="font-display font-bold text-white leading-[1.18] tracking-tight max-w-xl"
              style={{
                fontSize: 'clamp(2rem, 3.8vw, 3.25rem)',
                textWrap: 'balance',
              }}
            >
              আপনার বাইকের সঠিক অরিজিনাল পার্টস খুঁজে নিন মুহূর্তেই
            </h1>
            <p className="mt-4 text-sm sm:text-base text-neutral-300 leading-relaxed max-w-lg">
              ইয়ামাহা, হোন্ডা, সুজুকি, বাজাজ ও টিভিএস বাইকের যাচাইকৃত স্পেয়ার পার্টস। নিরাপদ অনলাইন পেমেন্ট, ২৪ ঘণ্টায় এক্সপ্রেস হোম ডেলিভারি এবং লাইভ অর্ডার ট্র্যাকিং।
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={scrollToCatalog}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#C81E1E] text-white text-sm font-semibold rounded-lg hover:bg-[#9B1C1C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>পার্টস ক্যাটালগ দেখুন</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('track')}
                className="px-5 py-3 text-sm font-medium text-neutral-200 border border-neutral-700 rounded-lg hover:border-neutral-500 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                অর্ডার ট্র্যাক করুন
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 relative min-h-[260px] lg:min-h-[390px] bg-neutral-900">
            <img
              src={HERO_IMAGE_URL}
              alt="প্রিসিশন মোটরসাইকেল ব্রেক ডিস্ক, গোল্ড চেইন, ক্যালিপার এবং মনোশক সাসপেনশন"
              referrerPolicy="no-referrer"
              className="w-full h-full lg:h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#141619]/75 via-transparent to-transparent lg:bg-gradient-to-r lg:from-[#141619]/70 lg:via-transparent lg:to-transparent" />
          </div>
        </div>

        {/* Full-width Bike Compatibility & Part Search Bar directly below hero split */}
        <div className="mt-5 bg-white border border-neutral-200 rounded-xl p-4 sm:p-5">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
            <div className="md:col-span-5">
              <label
                htmlFor="hero-search-input"
                className="block text-xs font-semibold text-neutral-600 mb-1.5"
              >
                পার্টসের নাম, বাইকের মডেল বা পার্টস কোড (SKU)
              </label>
              <div className="relative">
                <Search
                  className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="hero-search-input"
                  type="text"
                  value={filters.searchQuery}
                  onChange={(e) =>
                    onChangeFilters({ ...filters, searchQuery: e.target.value })
                  }
                  placeholder="যেমন: ব্রেক ডিস্ক, চেইন, R15, GG-BRK-320..."
                  className="w-full pl-10 pr-4 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#141619]"
                />
              </div>
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="bike-brand-select"
                className="block text-xs font-semibold text-neutral-600 mb-1.5"
              >
                বাইকের ব্র্যান্ড নির্বাচন
              </label>
              <select
                id="bike-brand-select"
                value={filters.bikeBrand}
                onChange={(e) =>
                  onChangeFilters({ ...filters, bikeBrand: e.target.value })
                }
                className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white focus:outline-none focus:border-[#141619]"
              >
                {BIKE_BRANDS.map((brand) => (
                  <option key={brand} value={brand}>
                    {brand}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="catalog-sort-select"
                className="block text-xs font-semibold text-neutral-600 mb-1.5"
              >
                সাজানোর ধরন
              </label>
              <select
                id="catalog-sort-select"
                value={filters.sortBy}
                onChange={(e) =>
                  onChangeFilters({
                    ...filters,
                    sortBy: e.target.value as ProductFilterOptions['sortBy'],
                  })
                }
                className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white focus:outline-none focus:border-[#141619]"
              >
                <option value="featured">জনপ্রিয় পার্টস</option>
                <option value="price_asc">কম দাম থেকে বেশি</option>
                <option value="price_desc">বেশি দাম থেকে কম</option>
                <option value="rating_desc">সর্বোচ্চ রিভিউ রেটিং</option>
              </select>
            </div>

            <div className="md:col-span-1">
              <button
                type="button"
                aria-label="সব ফিল্টার রিসেট করুন"
                onClick={() =>
                  onChangeFilters({
                    searchQuery: '',
                    category: 'all',
                    bikeBrand: 'সব ব্র্যান্ড',
                    sortBy: 'featured',
                  })
                }
                className="w-full py-2.5 px-3 border border-neutral-300 text-neutral-700 text-sm rounded-lg hover:bg-neutral-100 transition-colors flex items-center justify-center cursor-pointer"
                title="ফিল্টার রিসেট করুন"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Featured Parts Catalog */}
      <section
        id="parts-catalog"
        className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#141619] tracking-tight">
              মোটরসাইকেল স্পেয়ার পার্টস ক্যাটালগ
            </h2>
            <p className="text-sm text-neutral-600 mt-1 tabular-nums">
              মোট {toBengaliDigits(allProductsCount)}টির মধ্যে{' '}
              {toBengaliDigits(products.length)}টি পার্টস প্রদর্শিত হচ্ছে
            </p>
          </div>

          {/* Interactive Category Filter Segmented Controls */}
          <div
            role="tablist"
            aria-label="পার্টস ক্যাটাগরি ফিল্টার"
            className="flex flex-wrap items-center gap-1 p-1 bg-neutral-200/70 rounded-lg"
          >
            {CATEGORY_KEYS.map((cat) => {
              const active = filters.category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onChangeFilters({ ...filters, category: cat })}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-[#141619] shadow-xs font-semibold'
                      : 'text-neutral-600 hover:text-[#141619]'
                  }`}
                >
                  {CATEGORY_LABELS[cat]}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3-Column Uniform Product Grid */}
        {products.length === 0 ? (
          <div className="bg-white border border-neutral-200 rounded-xl p-12 text-center">
            <p className="text-base font-semibold text-[#141619]">
              আপনার সার্চ অনুযায়ী কোনো পার্টস পাওয়া যায়নি
            </p>
            <p className="text-sm text-neutral-500 mt-1 mb-5">
              অন্য কোনো পার্টসের নাম লিখুন অথবা সব ফিল্টার রিসেট করে আবার চেষ্টা করুন।
            </p>
            <button
              type="button"
              onClick={() =>
                onChangeFilters({
                  searchQuery: '',
                  category: 'all',
                  bikeBrand: 'সব ব্র্যান্ড',
                  sortBy: 'featured',
                })
              }
              className="px-5 py-2.5 bg-[#141619] text-white text-sm font-medium rounded-lg hover:bg-[#C81E1E] transition-colors cursor-pointer"
            >
              সব পার্টস দেখুন
            </button>
          </div>
        ) : (
          <div
            data-testid="product-grid"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {products.map((product) => {
              const rating = calculateProductRating(reviews, product.id);
              const stockInfo = getStockStatus(
                product.stock,
                product.lowStockThreshold
              );

              const isWishlisted = wishlistedIds.includes(product.id);

              return (
                <article
                  key={product.id}
                  className="group bg-white border border-neutral-200 rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:border-neutral-300"
                >
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      aria-label={`${product.nameBn} বিস্তারিত দেখুন`}
                      className="block w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#C81E1E]"
                    >
                      <PartVisual
                        product={product}
                        className="aspect-[4/3] w-full border-b border-neutral-100"
                      />
                    </button>
                    <button
                      type="button"
                      aria-pressed={isWishlisted}
                      aria-label={
                        isWishlisted
                          ? `${product.nameBn} পছন্দের তালিকা থেকে সরান`
                          : `${product.nameBn} পছন্দের তালিকায় যোগ করুন`
                      }
                      onClick={() => onToggleWishlist(product)}
                      className={`absolute top-3 right-3 w-10 h-10 rounded-full bg-white/95 border flex items-center justify-center shadow-xs transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C81E1E] ${
                        isWishlisted
                          ? 'border-red-200 text-[#C81E1E] hover:bg-red-50'
                          : 'border-neutral-200 text-neutral-600 hover:text-[#C81E1E] hover:border-neutral-300'
                      }`}
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          isWishlisted ? 'fill-[#C81E1E] text-[#C81E1E]' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  <div className="p-5 flex-1 flex flex-col">
                    {/* Quiet unboxed metadata line (Zero-Pill Discipline) */}
                    <div className="flex items-center justify-between gap-2 text-xs text-neutral-500">
                      <span className="truncate">
                        {product.brand} · {CATEGORY_LABELS[product.category]}
                      </span>
                      <span className="font-mono text-[11px] text-neutral-400 shrink-0">
                        {product.sku}
                      </span>
                    </div>

                    <h3 className="mt-2 font-display text-base font-semibold text-[#141619] leading-snug">
                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        className="text-left hover:text-[#C81E1E] transition-colors cursor-pointer"
                      >
                        {product.nameBn}
                      </button>
                    </h3>

                    <p className="mt-1.5 text-xs text-neutral-500 truncate">
                      উপযুক্ত: {product.compatibleBikes.join(', ')}
                    </p>

                    {/* Rating & Stock Quiet Inline Row */}
                    <div className="mt-3 flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1 text-neutral-700 tabular-nums">
                        <Star
                          className="w-3.5 h-3.5 fill-amber-400 text-amber-400"
                          aria-hidden="true"
                        />
                        {rating.count > 0
                          ? `${toBengaliDigits(rating.average)} (${toBengaliDigits(rating.count)})`
                          : 'নতুন'}
                      </span>

                      <span
                        className={
                          stockInfo.code === 'out_of_stock'
                            ? 'text-[#B91C1C] font-medium'
                            : stockInfo.code === 'low_stock'
                            ? 'text-[#B45309] font-medium'
                            : 'text-[#15803D] font-medium'
                        }
                      >
                        {stockInfo.labelBn}
                      </span>
                    </div>

                    {/* Price & Actions aligned cleanly at bottom */}
                    <div className="mt-auto pt-4 border-t border-neutral-100 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-lg font-bold text-[#141619] tabular-nums">
                          {formatBDT(product.price)}
                        </p>
                        {product.originalPrice &&
                          product.originalPrice > product.price && (
                            <p className="text-xs text-neutral-400 line-through tabular-nums">
                              {formatBDT(product.originalPrice)}
                            </p>
                          )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectProduct(product)}
                          className="px-3 py-2 text-xs font-medium text-neutral-700 border border-neutral-300 rounded-lg hover:bg-neutral-100 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          রিভিউ ও তথ্য
                        </button>
                        <button
                          type="button"
                          disabled={product.stock <= 0}
                          onClick={() => onAddToCart(product, 1)}
                          aria-label={`${product.nameBn} ব্যাগে যোগ করুন`}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#141619] text-white text-xs font-semibold rounded-lg hover:bg-[#C81E1E] transition-colors disabled:bg-neutral-300 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>কিনুন</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 3: Trust, Security & After-Sales Proof Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 border-t border-neutral-200">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="space-y-1.5">
            <ShieldCheck className="w-5 h-5 text-[#C81E1E]" aria-hidden="true" />
            <h3 className="font-display text-base font-bold text-[#141619]">
              ১০০% যাচাইকৃত অরিজিনাল পার্টস
            </h3>
            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
              প্রতিটি পার্টস কিউসি চেকড এবং সরাসরি ইমপোর্টার ও অফিসিয়াল ওয়ারেন্টিসহ সরবরাহ করা হয়।
            </p>
          </div>

          <div className="space-y-1.5">
            <Truck className="w-5 h-5 text-[#C81E1E]" aria-hidden="true" />
            <h3 className="font-display text-base font-bold text-[#141619]">
              দ্রুত হোম ডেলিভারি ও ট্র্যাকিং
            </h3>
            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
              ঢাকায় ২৪ ঘণ্টায় এক্সপ্রেস এবং ৬৪ জেলায় ২–৩ দিনে হোম ডেলিভারি ও লাইভ অর্ডার ট্র্যাকিং।
            </p>
          </div>

          <div className="space-y-1.5">
            <Lock className="w-5 h-5 text-[#C81E1E]" aria-hidden="true" />
            <h3 className="font-display text-base font-bold text-[#141619]">
              সুরক্ষিত পেমেন্ট ও ডেটা প্রাইভেসি
            </h3>
            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
              বিকাশ, নগদ, রকেট, কার্ড ও ক্যাশ অন ডেলিভারি। গ্রাহকের ব্যক্তিগত তথ্য সর্বোচ্চ নিরাপত্তায় সুরক্ষিত।
            </p>
          </div>

          <div className="space-y-1.5">
            <MessageSquare className="w-5 h-5 text-[#C81E1E]" aria-hidden="true" />
            <h3 className="font-display text-base font-bold text-[#141619]">
              তাৎক্ষণিক ইন-অ্যাপ চ্যাট সাপোর্ট
            </h3>
            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
              পার্টস ফিটমেন্ট ও বিক্রয়োত্তর সেবার জন্য অভিজ্ঞ মেকানিক টিমের সাথে সরাসরি চ্যাট করুন।
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
