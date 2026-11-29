import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Heart,
  Lock,
  MessageSquare,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Star,
  Truck,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { HERO_IMAGE_URL } from '../data/seedData';
import type {
  AppView,
  Product,
  ProductCategory,
  ProductFilterOptions,
  RankedProduct,
  Review,
  UserProfile,
  UserTasteProfile,
} from '../types/store';
import {
  BIKE_BRANDS,
  CATEGORY_LABELS,
  calculateDiscountPercent,
  calculateProductRating,
  formatBDT,
  getStockStatus,
  hasActiveTasteSignals,
  toBengaliDigits,
} from '../utils/storeLogic';
import { PartVisual } from './PartVisual';

interface StorefrontViewProps {
  rankedProducts: RankedProduct[];
  allProducts: Product[];
  reviews: Review[];
  wishlistedIds: string[];
  filters: ProductFilterOptions;
  taste: UserTasteProfile;
  user: User | null;
  userProfile: UserProfile | null;
  embeddedInAccount?: boolean;
  onChangeFilters: (next: ProductFilterOptions) => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onToggleWishlist: (product: Product) => void;
  onCategorySelect: (category: ProductCategory | 'all') => void;
  onTogglePreferredCategory: (category: ProductCategory) => void;
  onTogglePreferredBrand: (brand: string) => void;
  onResetTaste: () => void;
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

const PURE_CATEGORIES: ProductCategory[] = [
  'brake',
  'chain',
  'engine',
  'lighting',
  'suspension',
  'tire',
];

const SELECTABLE_BIKE_BRANDS = BIKE_BRANDS.filter((b) => b !== 'সব ব্র্যান্ড');

const HERO_SLIDES = [
  {
    id: 'oem-main',
    kicker: 'গতি গ্যারেজ মার্কেটপ্লেস · ৬৪ জেলায় হোম ডেলিভারি',
    title: 'অরিজিনাল মোটরসাইকেল পার্টস — দারাজ স্টাইলে দ্রুত শপিং',
    subtitle:
      'ইয়ামাহা, হোন্ডা, সুজুকি, বাজাজ ও টিভিএস বাইকের যাচাইকৃত স্পেয়ার পার্টস। নিরাপদ অনলাইন পেমেন্ট ও ২৪ ঘণ্টায় ঢাকা এক্সপ্রেস ডেলিভারি।',
    ctaLabel: 'বিশেষ বাছাই দেখুন',
    action: 'scroll_feed' as const,
  },
  {
    id: 'deals-banner',
    kicker: 'আজকের বিশেষ অফার · সরাসরি ইমপোর্টার মূল্য',
    title: 'ব্রেক ডিস্ক, গোল্ড চেইন ও মনোশকে সর্বোচ্চ ১৮% পর্যন্ত ছাড়',
    subtitle:
      'প্রতিটি পার্টসে অফিসিয়াল ওয়ারেন্টি ও কিউসি গ্যারান্টি। বিকাশ, নগদ, কার্ড কিংবা ক্যাশ অন ডেলিভারিতে অর্ডার করুন।',
    ctaLabel: 'সেরা ডিল দেখুন',
    action: 'scroll_deals' as const,
  },
  {
    id: 'taste-banner',
    kicker: 'পার্সোনালাইজড শপিং ফিড · আপনার রুচি অনুযায়ী',
    title: 'আপনার বাইক ও পছন্দ অনুযায়ী সেরা পার্টস সবার আগে দেখুন',
    subtitle:
      'একবার আপনার বাইকের ব্র্যান্ড ও পছন্দের ক্যাটাগরি বেছে নিলে হোম পেইজ এবং আপনার অ্যাকাউন্ট—দুই জায়গাতেই আপনার পছন্দের পার্টস সামনে থাকবে।',
    ctaLabel: 'আমার রুচি সেট করুন',
    action: 'scroll_taste' as const,
  },
];

export function StorefrontView({
  rankedProducts,
  allProducts,
  reviews,
  wishlistedIds,
  filters,
  taste,
  user,
  userProfile,
  embeddedInAccount = false,
  onChangeFilters,
  onSelectProduct,
  onAddToCart,
  onToggleWishlist,
  onCategorySelect,
  onTogglePreferredCategory,
  onTogglePreferredBrand,
  onResetTaste,
  onNavigate,
}: StorefrontViewProps) {
  const [activeSlide, setActiveSlide] = useState(0);

  // Subtle auto-advance for hero campaign banner (respects prefers-reduced-motion)
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, []);

  const activeProducts = useMemo(
    () => allProducts.filter((p) => p.isActive),
    [allProducts]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: activeProducts.length };
    for (const p of activeProducts) {
      counts[p.category] = (counts[p.category] || 0) + 1;
    }
    return counts;
  }, [activeProducts]);

  // Top 4 discounted products for the Daraz "আজকের সেরা ডিল" strip
  const dealProducts = useMemo(() => {
    return [...activeProducts]
      .map((product) => ({
        product,
        discount: calculateDiscountPercent(product.price, product.originalPrice),
      }))
      .filter((item) => item.discount > 0 && item.product.stock > 0)
      .sort((a, b) => b.discount - a.discount)
      .slice(0, 4);
  }, [activeProducts]);

  // Recently viewed products from taste profile
  const recentlyViewedProducts = useMemo(() => {
    if (taste.viewedProductIds.length === 0) return [];
    const byId = new Map(activeProducts.map((p) => [p.id, p]));
    return taste.viewedProductIds
      .map((id) => byId.get(id))
      .filter((p): p is Product => Boolean(p))
      .slice(0, 4);
  }, [activeProducts, taste.viewedProductIds]);

  const tasteActive = hasActiveTasteSignals(
    taste,
    userProfile?.bikeModel,
    wishlistedIds
  );

  const isFilteringCatalog =
    filters.searchQuery.trim().length > 0 ||
    filters.category !== 'all' ||
    filters.bikeBrand !== 'সব ব্র্যান্ড';

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSlideCta = (action: (typeof HERO_SLIDES)[number]['action']) => {
    if (action === 'scroll_deals') {
      scrollToSection('daraz-deals');
    } else if (action === 'scroll_taste') {
      scrollToSection('taste-preference-bar');
    } else {
      scrollToSection('parts-catalog');
    }
  };

  const currentSlide = HERO_SLIDES[activeSlide] || HERO_SLIDES[0];

  const activeTasteSummary = useMemo(() => {
    const parts: string[] = [];
    if (userProfile?.bikeModel) {
      parts.push(userProfile.bikeModel);
    }
    if (taste.preferredBrands.length > 0) {
      parts.push(taste.preferredBrands.join(', '));
    }
    if (taste.preferredCategories.length > 0) {
      parts.push(
        taste.preferredCategories.map((c) => CATEGORY_LABELS[c]).join(', ')
      );
    }
    if (parts.length === 0 && taste.viewedProductIds.length > 0) {
      parts.push('আপনার সম্প্রতি দেখা পার্টস ও ব্রাউজিং ইতিহাস');
    }
    if (parts.length === 0 && wishlistedIds.length > 0) {
      parts.push('আপনার পছন্দের তালিকা');
    }
    return parts.join(' · ');
  }, [userProfile?.bikeModel, taste, wishlistedIds.length]);

  return (
    <div className="space-y-6">
      {/* Section 1: Daraz Marketplace Hero (Left Category Rail + Right Campaign Slider) */}
      <section className={embeddedInAccount ? '' : 'max-w-7xl mx-auto px-4 sm:px-6 pt-5'}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Left Category Menu Rail (Classic Daraz Desktop Navigation) */}
          <aside
            aria-label="পার্টস ক্যাটাগরি মেনু"
            className="hidden lg:flex lg:col-span-3 flex-col bg-white border border-neutral-200 rounded-xl overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-neutral-100 flex items-center justify-between">
              <span className="text-xs font-bold text-[#212121]">
                পার্টস ক্যাটাগরি
              </span>
              <span className="text-[11px] text-neutral-400 tabular-nums">
                {toBengaliDigits(activeProducts.length)}টি পণ্য
              </span>
            </div>
            <ul className="flex-1 divide-y divide-neutral-100">
              {CATEGORY_KEYS.map((cat) => {
                const active = filters.category === cat;
                return (
                  <li key={cat}>
                    <button
                      type="button"
                      onClick={() => {
                        onCategorySelect(cat);
                        scrollToSection('parts-catalog');
                      }}
                      className={`w-full px-4 py-2.5 text-left text-sm flex items-center justify-between transition-colors cursor-pointer ${
                        active
                          ? 'bg-orange-50 text-[#D9480F] font-semibold'
                          : 'text-neutral-700 hover:bg-neutral-50 hover:text-[#F85606]'
                      }`}
                    >
                      <span className="truncate">{CATEGORY_LABELS[cat]}</span>
                      <span className="flex items-center gap-1.5 shrink-0 text-xs text-neutral-400 tabular-nums">
                        <span>{toBengaliDigits(categoryCounts[cat] || 0)}</span>
                        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>

          {/* Right Main Campaign Carousel Banner */}
          <div className="lg:col-span-9 relative rounded-xl overflow-hidden bg-[#141619] border border-neutral-800 min-h-[270px] sm:min-h-[320px] flex flex-col justify-between">
            <img
              src={HERO_IMAGE_URL}
              alt="প্রিসিশন মোটরসাইকেল ব্রেক ডিস্ক, গোল্ড চেইন, ক্যালিপার এবং মনোশক সাসপেনশন"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-center opacity-50"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#141619]/95 via-[#141619]/75 to-[#141619]/25" />

            <div className="relative z-10 p-6 sm:p-9 lg:p-10 flex-1 flex flex-col justify-center max-w-2xl">
              <p className="text-xs font-medium text-orange-300 tracking-wide mb-2.5">
                {currentSlide.kicker}
              </p>

              {embeddedInAccount ? (
                <h2
                  className="font-display font-bold text-white leading-[1.2] tracking-tight"
                  style={{
                    fontSize: 'clamp(1.65rem, 3vw, 2.45rem)',
                    textWrap: 'balance',
                  }}
                >
                  {currentSlide.title}
                </h2>
              ) : (
                <h1
                  className="font-display font-bold text-white leading-[1.2] tracking-tight"
                  style={{
                    fontSize: 'clamp(1.75rem, 3.2vw, 2.65rem)',
                    textWrap: 'balance',
                  }}
                >
                  {currentSlide.title}
                </h1>
              )}

              <p className="mt-3 text-sm text-neutral-200 leading-relaxed max-w-xl">
                {currentSlide.subtitle}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleSlideCta(currentSlide.action)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#F85606] text-white text-sm font-semibold rounded-md hover:bg-[#D9480F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{currentSlide.ctaLabel}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('track')}
                  className="px-4 py-2.5 text-sm font-medium text-white border border-white/30 rounded-md hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  অর্ডার ট্র্যাক করুন
                </button>
              </div>
            </div>

            {/* Carousel Controls */}
            <div className="relative z-10 px-6 sm:px-9 pb-4 flex items-center justify-between">
              <div className="flex items-center gap-2" role="tablist" aria-label="ব্যানার স্লাইড">
                {HERO_SLIDES.map((slide, idx) => (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={activeSlide === idx}
                    aria-label={`স্লাইড ${toBengaliDigits(idx + 1)}`}
                    onClick={() => setActiveSlide(idx)}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      activeSlide === idx
                        ? 'w-7 bg-[#F85606]'
                        : 'w-2 bg-white/40 hover:bg-white/70'
                    }`}
                  />
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="পূর্ববর্তী ব্যানার"
                  onClick={() =>
                    setActiveSlide(
                      (prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length
                    )
                  }
                  className="w-8 h-8 rounded-full bg-black/45 text-white hover:bg-[#F85606] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="পরবর্তী ব্যানার"
                  onClick={() =>
                    setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length)
                  }
                  className="w-8 h-8 rounded-full bg-black/45 text-white hover:bg-[#F85606] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Taste & Bike Selector Bar ("আপনার রুচি অনুযায়ী") */}
        <div
          id="taste-preference-bar"
          className="mt-4 bg-white border border-neutral-200 rounded-xl p-4 sm:p-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-neutral-100">
            <div className="flex items-center gap-2">
              <SlidersHorizontal
                className="w-4 h-4 text-[#F85606] shrink-0"
                aria-hidden="true"
              />
              <div>
                <h2 className="font-display text-sm sm:text-base font-bold text-[#212121]">
                  আপনার রুচি ও পছন্দের বাইক নির্বাচন করুন
                </h2>
                <p className="text-xs text-neutral-500">
                  {tasteActive && activeTasteSummary
                    ? `সক্রিয় পছন্দ: ${activeTasteSummary} — নিচের ফিড আপনার রুচি অনুযায়ী সাজানো হয়েছে`
                    : 'আপনার বাইকের ব্র্যান্ড বা পছন্দের ক্যাটাগরিতে ক্লিক করলেই সংশ্লিষ্ট পার্টস সবার আগে দেখাবে'}
                </p>
              </div>
            </div>

            {tasteActive && (
              <button
                type="button"
                onClick={onResetTaste}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-neutral-600 border border-neutral-200 rounded-md hover:border-neutral-400 hover:text-[#212121] self-start sm:self-center whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>রুচি রিসেট</span>
              </button>
            )}
          </div>

          <div className="mt-3.5 grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Preferred Bike Brands */}
            <div>
              <p className="text-xs font-semibold text-neutral-600 mb-2">
                আমার বাইকের ব্র্যান্ড (একাধিক নির্বাচন করা যাবে)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {SELECTABLE_BIKE_BRANDS.map((brand) => {
                  const selected = taste.preferredBrands.some(
                    (b) => b.toLowerCase() === brand.toLowerCase()
                  );
                  return (
                    <button
                      key={brand}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onTogglePreferredBrand(brand)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                        selected
                          ? 'bg-[#F85606] text-white border-[#F85606]'
                          : 'bg-neutral-50 text-neutral-700 border-neutral-200 hover:border-[#F85606] hover:text-[#D9480F]'
                      }`}
                    >
                      {brand}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Preferred Part Categories */}
            <div>
              <p className="text-xs font-semibold text-neutral-600 mb-2">
                পছন্দের পার্টস ক্যাটাগরি
              </p>
              <div className="flex flex-wrap gap-1.5">
                {PURE_CATEGORIES.map((cat) => {
                  const selected = taste.preferredCategories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onTogglePreferredCategory(cat)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                        selected
                          ? 'bg-[#141619] text-white border-[#141619]'
                          : 'bg-neutral-50 text-neutral-700 border-neutral-200 hover:border-[#141619] hover:text-[#141619]'
                      }`}
                    >
                      {CATEGORY_LABELS[cat]}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Daraz Special Deals Row (hidden while user is actively narrowing a search) */}
      {!isFilteringCatalog && dealProducts.length > 0 && (
        <section
          id="daraz-deals"
          className={
            embeddedInAccount
              ? 'scroll-mt-20'
              : 'scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6'
          }
        >
          <div className="bg-white border border-neutral-200 rounded-xl p-5">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-neutral-100">
              <div>
                <h2 className="font-display text-lg sm:text-xl font-bold text-[#F85606]">
                  আজকের সেরা ডিল
                </h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  বিশেষ ছাড়ে সীমিত স্টকের জনপ্রিয় মোটরসাইকেল পার্টস
                </p>
              </div>
              <button
                type="button"
                onClick={() => scrollToSection('parts-catalog')}
                className="px-3.5 py-2 text-xs font-semibold text-[#D9480F] border border-[#F85606] rounded-md hover:bg-[#F85606] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                সব পার্টস দেখুন
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {dealProducts.map(({ product, discount }) => {
                const isWishlisted = wishlistedIds.includes(product.id);
                return (
                  <article
                    key={product.id}
                    className="group border border-neutral-200 rounded-lg overflow-hidden bg-white flex flex-col hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
                  >
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        aria-label={`${product.nameBn} বিস্তারিত দেখুন`}
                        className="block w-full text-left cursor-pointer"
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
                        className={`absolute top-2.5 right-2.5 w-9 h-9 rounded-full bg-white/95 border flex items-center justify-center transition-colors cursor-pointer ${
                          isWishlisted
                            ? 'border-orange-200 text-[#F85606]'
                            : 'border-neutral-200 text-neutral-600 hover:text-[#F85606]'
                        }`}
                      >
                        <Heart
                          className={`w-4 h-4 ${
                            isWishlisted ? 'fill-[#F85606] text-[#F85606]' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    </div>

                    <div className="p-3.5 flex-1 flex flex-col">
                      <h3 className="font-display text-sm font-semibold text-[#212121] line-clamp-2 leading-snug">
                        <button
                          type="button"
                          onClick={() => onSelectProduct(product)}
                          className="text-left hover:text-[#F85606] transition-colors cursor-pointer"
                        >
                          {product.nameBn}
                        </button>
                      </h3>

                      <div className="mt-2 flex items-baseline gap-2 flex-wrap">
                        <span className="text-base font-bold text-[#F85606] tabular-nums">
                          {formatBDT(product.price)}
                        </span>
                        {product.originalPrice && (
                          <span className="text-xs text-neutral-400 line-through tabular-nums">
                            {formatBDT(product.originalPrice)}
                          </span>
                        )}
                        <span className="text-xs font-semibold text-[#212121] tabular-nums">
                          -{toBengaliDigits(discount)}%
                        </span>
                      </div>

                      <div className="mt-auto pt-3 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-neutral-500 tabular-nums">
                          দোকানে বাকি {toBengaliDigits(product.stock)}টি
                        </span>
                        <button
                          type="button"
                          onClick={() => onAddToCart(product, 1)}
                          className="px-3 py-1.5 bg-[#F85606] text-white text-xs font-semibold rounded hover:bg-[#D9480F] transition-colors cursor-pointer"
                        >
                          কিনুন
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Section 3: Daraz "Just For You" Personalized Feed & Marketplace Catalog */}
      <section
        id="parts-catalog"
        className={
          embeddedInAccount
            ? 'scroll-mt-20'
            : 'scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6'
        }
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-4">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#212121] tracking-tight">
              {isFilteringCatalog
                ? 'সার্চ ও ফিল্টার ফলাফল'
                : user
                  ? `${userProfile?.displayName?.split(' ')[0] || user.displayName?.split(' ')[0] || 'আপনার'} জন্য বিশেষ বাছাই`
                  : 'আপনার রুচি অনুযায়ী বিশেষ বাছাই'}
            </h2>
            <p className="text-xs sm:text-sm text-neutral-600 mt-1 tabular-nums">
              {toBengaliDigits(rankedProducts.length)}টি পার্টস প্রদর্শিত হচ্ছে
              {filters.sortBy === 'personalized'
                ? ' · আপনার পছন্দ, দেখা পণ্য ও বাইকের মডেল অনুযায়ী সাজানো'
                : ''}
            </p>
          </div>

          {/* Filter & Sort Toolbar */}
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="বাইকের ব্র্যান্ড ফিল্টার"
              value={filters.bikeBrand}
              onChange={(e) =>
                onChangeFilters({ ...filters, bikeBrand: e.target.value })
              }
              className="px-3 py-2 text-xs sm:text-sm border border-neutral-300 rounded-md bg-white text-[#212121] focus:outline-none focus:border-[#F85606]"
            >
              {BIKE_BRANDS.map((brand) => (
                <option key={brand} value={brand}>
                  {brand}
                </option>
              ))}
            </select>

            <select
              aria-label="পণ্য সাজানোর ধরন"
              value={filters.sortBy}
              onChange={(e) =>
                onChangeFilters({
                  ...filters,
                  sortBy: e.target.value as ProductFilterOptions['sortBy'],
                })
              }
              className="px-3 py-2 text-xs sm:text-sm border border-neutral-300 rounded-md bg-white text-[#212121] focus:outline-none focus:border-[#F85606]"
            >
              <option value="personalized">আপনার রুচি অনুযায়ী</option>
              <option value="featured">জনপ্রিয় পার্টস</option>
              <option value="price_asc">কম দাম থেকে বেশি</option>
              <option value="price_desc">বেশি দাম থেকে কম</option>
              <option value="rating_desc">সর্বোচ্চ রিভিউ রেটিং</option>
            </select>

            {isFilteringCatalog && (
              <button
                type="button"
                onClick={() =>
                  onChangeFilters({
                    searchQuery: '',
                    category: 'all',
                    bikeBrand: 'সব ব্র্যান্ড',
                    sortBy: 'personalized',
                  })
                }
                className="px-3 py-2 text-xs font-semibold text-[#D9480F] bg-white border border-orange-200 rounded-md hover:bg-orange-50 cursor-pointer"
              >
                ফিল্টার মুছুন
              </button>
            )}
          </div>
        </div>

        {/* Mobile / Compact Category Tabs */}
        <div
          role="tablist"
          aria-label="পার্টস ক্যাটাগরি ফিল্টার"
          className="flex flex-wrap items-center gap-1.5 mb-5"
        >
          {CATEGORY_KEYS.map((cat) => {
            const active = filters.category === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onCategorySelect(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                  active
                    ? 'bg-[#F85606] text-white border-[#F85606] font-semibold'
                    : 'bg-white text-neutral-700 border-neutral-200 hover:border-[#F85606] hover:text-[#D9480F]'
                }`}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            );
          })}
        </div>

        {/* 4-Column Daraz-Style Product Grid */}
        {rankedProducts.length === 0 ? (
          <div className="bg-white border border-neutral-200 rounded-xl p-12 text-center">
            <p className="text-base font-semibold text-[#212121]">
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
                  sortBy: 'personalized',
                })
              }
              className="px-5 py-2.5 bg-[#F85606] text-white text-sm font-semibold rounded-md hover:bg-[#D9480F] transition-colors cursor-pointer"
            >
              সব পার্টস দেখুন
            </button>
          </div>
        ) : (
          <div
            data-testid="product-grid"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            {rankedProducts.map(({ product, reasonBn, discountPercent }) => {
              const rating = calculateProductRating(reviews, product.id);
              const stockInfo = getStockStatus(
                product.stock,
                product.lowStockThreshold
              );
              const isWishlisted = wishlistedIds.includes(product.id);

              return (
                <article
                  key={product.id}
                  data-product-id={product.id}
                  className="group bg-white border border-neutral-200 rounded-lg overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-neutral-300"
                >
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      aria-label={`${product.nameBn} বিস্তারিত দেখুন`}
                      className="block w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#F85606]"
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
                      className={`absolute top-2.5 right-2.5 w-9 h-9 rounded-full bg-white/95 border flex items-center justify-center shadow-xs transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F85606] ${
                        isWishlisted
                          ? 'border-orange-200 text-[#F85606] hover:bg-orange-50'
                          : 'border-neutral-200 text-neutral-600 hover:text-[#F85606] hover:border-neutral-300'
                      }`}
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          isWishlisted ? 'fill-[#F85606] text-[#F85606]' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  <div className="p-4 flex-1 flex flex-col">
                    {/* Clean Unboxed Personalization Reason Line */}
                    <p className="text-[11px] font-medium text-[#C2410C] truncate">
                      {reasonBn}
                    </p>

                    <h3 className="mt-1 font-display text-sm font-semibold text-[#212121] leading-snug line-clamp-2">
                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        className="text-left hover:text-[#F85606] transition-colors cursor-pointer"
                      >
                        {product.nameBn}
                      </button>
                    </h3>

                    <p className="mt-1 text-[11px] text-neutral-500 truncate">
                      {product.brand} · {product.compatibleBikes.slice(0, 2).join(', ')}
                    </p>

                    {/* Daraz-style Bold Orange Price Row */}
                    <div className="mt-2.5 flex items-baseline gap-2 flex-wrap">
                      <span className="text-lg font-bold text-[#F85606] tabular-nums">
                        {formatBDT(product.price)}
                      </span>
                      {product.originalPrice &&
                        product.originalPrice > product.price && (
                          <>
                            <span className="text-xs text-neutral-400 line-through tabular-nums">
                              {formatBDT(product.originalPrice)}
                            </span>
                            <span className="text-xs font-medium text-neutral-600 tabular-nums">
                              -{toBengaliDigits(discountPercent)}%
                            </span>
                          </>
                        )}
                    </div>

                    {/* Quiet Rating & Stock Row */}
                    <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 text-neutral-600 tabular-nums">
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
                            ? 'text-[#B91C1C] font-medium text-[11px]'
                            : stockInfo.code === 'low_stock'
                              ? 'text-[#B45309] font-medium text-[11px]'
                              : 'text-[#15803D] font-medium text-[11px]'
                        }
                      >
                        {stockInfo.labelBn}
                      </span>
                    </div>

                    {/* Action Row */}
                    <div className="mt-auto pt-3.5 flex items-center gap-2">
                      <button
                        type="button"
                        disabled={product.stock <= 0}
                        onClick={() => onAddToCart(product, 1)}
                        aria-label={`${product.nameBn} ব্যাগে যোগ করুন`}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-[#F85606] text-white text-xs font-semibold rounded-md hover:bg-[#D9480F] transition-colors disabled:bg-neutral-300 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>ব্যাগে যোগ করুন</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        className="px-2.5 py-2 text-xs font-medium text-neutral-700 border border-neutral-200 rounded-md hover:bg-neutral-50 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        বিস্তারিত
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Recently Viewed Strip (Appears once the user inspects products) */}
      {recentlyViewedProducts.length > 0 && (
        <section
          className={
            embeddedInAccount ? '' : 'max-w-7xl mx-auto px-4 sm:px-6'
          }
        >
          <div className="bg-white border border-neutral-200 rounded-xl p-5">
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="font-display text-base sm:text-lg font-bold text-[#212121]">
                সম্প্রতি আপনি যা দেখেছেন
              </h2>
              <span className="text-xs text-neutral-500">
                এর উপর ভিত্তি করে আপনার ফিড আরও উন্নত হচ্ছে
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {recentlyViewedProducts.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => onSelectProduct(product)}
                  className="flex items-center gap-3 p-2.5 rounded-lg border border-neutral-200 hover:border-[#F85606] text-left transition-colors cursor-pointer"
                >
                  <PartVisual
                    product={product}
                    className="w-16 h-16 rounded-md shrink-0 border border-neutral-100"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#212121] line-clamp-2">
                      {product.nameBn}
                    </p>
                    <p className="text-xs font-bold text-[#F85606] mt-1 tabular-nums">
                      {formatBDT(product.price)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Section 4: Marketplace Trust & Service Guarantee Strip */}
      <section
        className={
          embeddedInAccount
            ? 'pt-4 border-t border-neutral-200'
            : 'max-w-7xl mx-auto px-4 sm:px-6 py-8 border-t border-neutral-200'
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-white border border-neutral-200 rounded-xl p-4 space-y-1.5">
            <ShieldCheck className="w-5 h-5 text-[#F85606]" aria-hidden="true" />
            <h3 className="font-display text-sm font-bold text-[#212121]">
              ১০০% যাচাইকৃত অরিজিনাল পার্টস
            </h3>
            <p className="text-xs text-neutral-600 leading-relaxed">
              প্রতিটি পার্টস কিউসি চেকড এবং সরাসরি ইমপোর্টার ও অফিসিয়াল ওয়ারেন্টিসহ সরবরাহ করা হয়।
            </p>
          </div>

          <div className="bg-white border border-neutral-200 rounded-xl p-4 space-y-1.5">
            <Truck className="w-5 h-5 text-[#F85606]" aria-hidden="true" />
            <h3 className="font-display text-sm font-bold text-[#212121]">
              দ্রুত হোম ডেলিভারি ও ট্র্যাকিং
            </h3>
            <p className="text-xs text-neutral-600 leading-relaxed">
              ঢাকায় ২৪ ঘণ্টায় এক্সপ্রেস এবং ৬৪ জেলায় ২–৩ দিনে হোম ডেলিভারি ও লাইভ অর্ডার ট্র্যাকিং।
            </p>
          </div>

          <div className="bg-white border border-neutral-200 rounded-xl p-4 space-y-1.5">
            <Lock className="w-5 h-5 text-[#F85606]" aria-hidden="true" />
            <h3 className="font-display text-sm font-bold text-[#212121]">
              সুরক্ষিত পেমেন্ট ও ডেটা প্রাইভেসি
            </h3>
            <p className="text-xs text-neutral-600 leading-relaxed">
              বিকাশ, নগদ, রকেট, কার্ড ও ক্যাশ অন ডেলিভারি। গ্রাহকের ব্যক্তিগত তথ্য সর্বোচ্চ নিরাপত্তায় সুরক্ষিত।
            </p>
          </div>

          <div className="bg-white border border-neutral-200 rounded-xl p-4 space-y-1.5">
            <MessageSquare className="w-5 h-5 text-[#F85606]" aria-hidden="true" />
            <h3 className="font-display text-sm font-bold text-[#212121]">
              তাৎক্ষণিক ইন-অ্যাপ চ্যাট সাপোর্ট
            </h3>
            <p className="text-xs text-neutral-600 leading-relaxed">
              পার্টস ফিটমেন্ট ও বিক্রয়োত্তর সেবার জন্য অভিজ্ঞ মেকানিক টিমের সাথে সরাসরি চ্যাট করুন।
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
