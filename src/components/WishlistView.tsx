import { Heart, Lock, ShoppingBag, Star } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { Product, Review } from '../types/store';
import {
  CATEGORY_LABELS,
  calculateProductRating,
  formatBDT,
  getStockStatus,
  toBengaliDigits,
} from '../utils/storeLogic';
import { PartVisual } from './PartVisual';

interface WishlistViewProps {
  user: User | null;
  products: Product[];
  reviews: Review[];
  onSignIn: () => void;
  onToggleWishlist: (product: Product) => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onBrowseShop: () => void;
}

export function WishlistView({
  user,
  products,
  reviews,
  onSignIn,
  onToggleWishlist,
  onSelectProduct,
  onAddToCart,
  onBrowseShop,
}: WishlistViewProps) {
  const inStockProducts = products.filter((p) => p.stock > 0);

  const handleAddAllToCart = () => {
    for (const product of inStockProducts) {
      onAddToCart(product, 1);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#141619] tracking-tight">
            আমার পছন্দের তালিকা
          </h1>
          <p className="mt-2 text-sm sm:text-base text-neutral-600 leading-relaxed">
            {user
              ? `আপনার অ্যাকাউন্টে মোট ${toBengaliDigits(products.length)}টি মোটরসাইকেল পার্টস সংরক্ষিত আছে।`
              : 'পরবর্তীতে সহজে কেনার জন্য আপনার পছন্দের মোটরসাইকেল পার্টসগুলো এখানে সংরক্ষণ করে রাখুন।'}
          </p>
        </div>

        {user && inStockProducts.length > 0 && (
          <button
            type="button"
            onClick={handleAddAllToCart}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#C81E1E] text-white text-sm font-semibold rounded-lg hover:bg-[#9B1C1C] transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span>সবগুলো ব্যাগে যোগ করুন ({toBengaliDigits(inStockProducts.length)})</span>
          </button>
        )}
      </div>

      {/* Logged-out Gate */}
      {!user ? (
        <div className="bg-white border border-neutral-200 rounded-xl p-8 sm:p-12 max-w-2xl">
          <div className="w-11 h-11 rounded-lg bg-[#F8F9FA] border border-neutral-200 flex items-center justify-center mb-5">
            <Lock className="w-5 h-5 text-[#C81E1E]" aria-hidden="true" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#141619]">
            পছন্দের তালিকা দেখতে লগইন করুন
          </h2>
          <p className="mt-2 text-sm text-neutral-600 leading-relaxed">
            আপনার সংরক্ষিত পার্টসগুলো নিরাপদে ক্লাউড অ্যাকাউন্টে জমা রাখতে এবং যেকোনো ডিভাইস থেকে দেখতে অনুগ্রহ করে গুগল অ্যাকাউন্টে লগইন করুন।
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onSignIn}
              className="px-6 py-2.5 bg-[#C81E1E] text-white text-sm font-semibold rounded-lg hover:bg-[#9B1C1C] transition-colors cursor-pointer"
            >
              গুগল দিয়ে লগইন করুন
            </button>
            <button
              type="button"
              onClick={onBrowseShop}
              className="px-5 py-2.5 border border-neutral-300 text-neutral-700 text-sm font-medium rounded-lg hover:bg-neutral-50 transition-colors cursor-pointer"
            >
              পার্টস শপে ফিরে যান
            </button>
          </div>
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white border border-neutral-200 rounded-xl p-10 sm:p-14 text-center">
          <Heart
            className="w-10 h-10 mx-auto text-neutral-300 mb-3"
            aria-hidden="true"
          />
          <h2 className="font-display text-lg font-bold text-[#141619]">
            আপনার পছন্দের তালিকা এখনো খালি
          </h2>
          <p className="mt-1.5 text-sm text-neutral-500 max-w-md mx-auto">
            পার্টস ক্যাটালগ থেকে যেকোনো পণ্যের উপরের হার্ট আইকনে ক্লিক করে আপনার পছন্দের তালিকায় সংরক্ষণ করুন।
          </p>
          <button
            type="button"
            onClick={onBrowseShop}
            className="mt-6 px-6 py-2.5 bg-[#141619] text-white text-sm font-semibold rounded-lg hover:bg-[#C81E1E] transition-colors cursor-pointer"
          >
            পার্টস ব্রাউজ করুন
          </button>
        </div>
      ) : (
        <div
          data-testid="wishlist-grid"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {products.map((product) => {
            const rating = calculateProductRating(reviews, product.id);
            const stockInfo = getStockStatus(
              product.stock,
              product.lowStockThreshold
            );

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
                    aria-pressed="true"
                    aria-label={`${product.nameBn} পছন্দের তালিকা থেকে সরান`}
                    onClick={() => onToggleWishlist(product)}
                    className="absolute top-3 right-3 w-10 h-10 rounded-full bg-white/95 border border-neutral-200 text-[#C81E1E] flex items-center justify-center shadow-xs hover:bg-red-50 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C81E1E]"
                  >
                    <Heart className="w-4 h-4 fill-[#C81E1E]" aria-hidden="true" />
                  </button>
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2 text-xs text-neutral-500">
                    <span className="truncate">
                      {product.brand} · {CATEGORY_LABELS[product.category]}
                    </span>
                    <span className="font-mono text-[11px] text-neutral-400 shrink-0">
                      {product.sku}
                    </span>
                  </div>

                  <h2 className="mt-2 font-display text-base font-semibold text-[#141619] leading-snug">
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      className="text-left hover:text-[#C81E1E] transition-colors cursor-pointer"
                    >
                      {product.nameBn}
                    </button>
                  </h2>

                  <p className="mt-1.5 text-xs text-neutral-500 truncate">
                    উপযুক্ত: {product.compatibleBikes.join(', ')}
                  </p>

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
  );
}
