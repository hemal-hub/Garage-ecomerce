import React, { useState } from 'react';
import {
  CheckCircle2,
  Heart,
  MessageSquare,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  X,
} from 'lucide-react';
import type { Product, Review } from '../types/store';
import {
  CATEGORY_LABELS,
  calculateProductRating,
  formatBDT,
  getStockStatus,
  toBengaliDigits,
  validateReviewForm,
} from '../utils/storeLogic';
import { PartVisual } from './PartVisual';

interface ProductDetailModalProps {
  product: Product;
  reviews: Review[];
  isWishlisted: boolean;
  defaultUserName: string;
  onClose: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onToggleWishlist: (product: Product) => void;
  onSubmitReview: (review: {
    productId: string;
    userName: string;
    bikeModel: string;
    rating: number;
    comment: string;
  }) => Promise<void>;
  onAskSupport: (product: Product) => void;
}

export function ProductDetailModal({
  product,
  reviews,
  isWishlisted,
  defaultUserName,
  onClose,
  onAddToCart,
  onToggleWishlist,
  onSubmitReview,
  onAskSupport,
}: ProductDetailModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [userName, setUserName] = useState(defaultUserName);
  const [bikeModel, setBikeModel] = useState(product.compatibleBikes[0] || '');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);

  const productReviews = reviews.filter((r) => r.productId === product.id);
  const ratingSummary = calculateProductRating(reviews, product.id);
  const stockInfo = getStockStatus(product.stock, product.lowStockThreshold);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors = validateReviewForm({ userName, bikeModel, rating, comment });
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      await onSubmitReview({
        productId: product.id,
        userName: userName.trim(),
        bikeModel: bikeModel.trim(),
        rating,
        comment: comment.trim(),
      });
      setComment('');
      setReviewSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
    >
      <div className="bg-white w-full max-w-5xl rounded-xl border border-neutral-200 max-h-[92vh] overflow-y-auto shadow-2xl">
        {/* Sticky modal header */}
        <div className="sticky top-0 z-10 bg-white border-b border-neutral-200 px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-neutral-500 min-w-0">
            <span>{CATEGORY_LABELS[product.category]}</span>
            <span aria-hidden="true">·</span>
            <span>{product.brand}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-neutral-700">{product.sku}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="পণ্যের বিবরণ বন্ধ করুন"
            className="p-2 text-neutral-500 hover:text-[#141619] rounded-lg hover:bg-neutral-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Main Contiguous Purchase Module */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 p-6 sm:p-8 border-b border-neutral-200">
          <div className="lg:col-span-6">
            <PartVisual
              product={product}
              className="aspect-[4/3] w-full rounded-lg border border-neutral-200"
            />
            <div className="mt-5 grid grid-cols-2 gap-4 text-xs text-neutral-600">
              <div className="p-3.5 bg-[#F8F9FA] rounded-lg border border-neutral-200">
                <p className="text-neutral-500 mb-1">ওয়ারেন্টি</p>
                <p className="font-semibold text-[#141619]">{product.warrantyBn}</p>
              </div>
              <div className="p-3.5 bg-[#F8F9FA] rounded-lg border border-neutral-200">
                <p className="text-neutral-500 mb-1">উৎস ও মান</p>
                <p className="font-semibold text-[#141619]">{product.originBn}</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col">
            <h2
              id="pdp-title"
              className="font-display text-2xl sm:text-3xl font-bold text-[#141619] leading-snug"
            >
              {product.nameBn}
            </h2>

            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-neutral-600">
              <span className="inline-flex items-center gap-1 font-medium text-[#141619] tabular-nums">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" aria-hidden="true" />
                {ratingSummary.count > 0
                  ? `${toBengaliDigits(ratingSummary.average)} (${toBengaliDigits(ratingSummary.count)}টি রিভিউ)`
                  : 'নতুন পণ্য'}
              </span>
              <span aria-hidden="true" className="text-neutral-300">·</span>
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

            <div className="mt-5 pb-5 border-b border-neutral-200 flex items-baseline gap-3">
              <span className="text-3xl font-bold text-[#141619] tabular-nums">
                {formatBDT(product.price)}
              </span>
              {product.originalPrice && product.originalPrice > product.price && (
                <span className="text-base text-neutral-400 line-through tabular-nums">
                  {formatBDT(product.originalPrice)}
                </span>
              )}
            </div>

            <p className="mt-5 text-sm sm:text-base text-neutral-700 leading-relaxed">
              {product.descriptionBn}
            </p>

            {/* Compatible Bikes */}
            <div className="mt-5">
              <h3 className="text-xs font-semibold text-neutral-500 mb-2">
                উপযুক্ত মোটরসাইকেল মডেলসমূহ
              </h3>
              <p className="text-sm text-[#141619] font-medium">
                {product.compatibleBikes.join('  ·  ')}
              </p>
            </div>

            {/* Quantity & Primary Purchase Actions */}
            <div className="mt-6 pt-5 border-t border-neutral-200 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="inline-flex items-center border border-neutral-300 rounded-lg self-start">
                <button
                  type="button"
                  aria-label="পরিমাণ কমান"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-3.5 py-2.5 text-base font-medium text-neutral-700 hover:bg-neutral-100 rounded-l-lg cursor-pointer"
                >
                  −
                </button>
                <span className="px-4 py-2.5 text-sm font-semibold tabular-nums min-w-[3rem] text-center">
                  {toBengaliDigits(quantity)}
                </span>
                <button
                  type="button"
                  aria-label="পরিমাণ বাড়ান"
                  disabled={quantity >= product.stock}
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  className="px-3.5 py-2.5 text-base font-medium text-neutral-700 hover:bg-neutral-100 rounded-r-lg disabled:opacity-40 cursor-pointer"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={() => {
                  onAddToCart(product, quantity);
                  onClose();
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#C81E1E] text-white text-sm font-semibold rounded-lg hover:bg-[#9B1C1C] transition-colors disabled:bg-neutral-300 disabled:cursor-not-allowed cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                <span>
                  {product.stock > 0 ? 'ব্যাগে যোগ করুন' : 'বর্তমানে স্টক শেষ'}
                </span>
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
                className={`inline-flex items-center justify-center gap-2 px-4 py-3 border rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isWishlisted
                    ? 'border-red-200 bg-red-50 text-[#C81E1E]'
                    : 'border-neutral-300 bg-white text-neutral-700 hover:border-neutral-400 hover:text-[#C81E1E]'
                }`}
              >
                <Heart
                  className={`w-4 h-4 ${isWishlisted ? 'fill-[#C81E1E]' : ''}`}
                  aria-hidden="true"
                />
                <span>{isWishlisted ? 'সংরক্ষিত' : 'পছন্দ'}</span>
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-neutral-600">
              <span className="inline-flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-neutral-500" aria-hidden="true" />
                ঢাকায় ২৪ ঘণ্টায় এক্সপ্রেস হোম ডেলিভারি
              </span>
              <button
                type="button"
                onClick={() => {
                  onAskSupport(product);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 text-[#C81E1E] font-medium hover:underline cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                ফিটমেন্ট নিয়ে সাপোর্টে জিজ্ঞাসা করুন
              </button>
            </div>
          </div>
        </div>

        {/* Reviews & Ratings Section */}
        <div className="p-6 sm:p-8 bg-[#F8F9FA]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left: Rating Breakdown & Verified Reviews List */}
            <div className="lg:col-span-7">
              <div className="flex items-baseline justify-between mb-5">
                <h3 className="font-display text-lg font-bold text-[#141619]">
                  গ্রাহক রিভিউ ও মান যাচাই ({toBengaliDigits(productReviews.length)})
                </h3>
                {ratingSummary.count > 0 && (
                  <span className="text-sm font-semibold text-[#141619] tabular-nums">
                    গড় রেটিং {toBengaliDigits(ratingSummary.average)} / ৫
                  </span>
                )}
              </div>

              {ratingSummary.count > 0 && (
                <div className="mb-6 bg-white p-4 rounded-lg border border-neutral-200 space-y-2">
                  {([5, 4, 3, 2, 1] as const).map((star) => {
                    const count = ratingSummary.distribution[star];
                    const pct = Math.round((count / ratingSummary.count) * 100);
                    return (
                      <div key={star} className="flex items-center gap-3 text-xs">
                        <span className="w-12 text-neutral-600 tabular-nums">
                          {toBengaliDigits(star)} স্টার
                        </span>
                        <div className="flex-1 h-2 bg-neutral-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-amber-400 rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-8 text-right text-neutral-500 tabular-nums">
                          {toBengaliDigits(count)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              {productReviews.length === 0 ? (
                <div className="bg-white border border-neutral-200 rounded-lg p-6 text-sm text-neutral-600">
                  এই পার্টসটির এখনো কোনো রিভিউ নেই। আপনি প্রথম রিভিউ দিয়ে অন্য বাইকারদের সাহায্য করুন।
                </div>
              ) : (
                <div className="space-y-4">
                  {productReviews.map((rev) => (
                    <article
                      key={rev.id}
                      className="bg-white border border-neutral-200 rounded-lg p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-[#141619]">
                            {rev.userName}
                          </p>
                          <p className="text-xs text-neutral-500 mt-0.5">
                            বাইক: {rev.bikeModel}
                            {rev.verifiedPurchase ? '  ·  যাচাইকৃত ক্রেতা' : ''}
                          </p>
                        </div>
                        <div
                          className="flex items-center gap-0.5 shrink-0"
                          aria-label={`${toBengaliDigits(rev.rating)} স্টার রেটিং`}
                        >
                          {Array.from({ length: 5 }).map((_, idx) => (
                            <Star
                              key={idx}
                              className={`w-3.5 h-3.5 ${
                                idx < rev.rating
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-neutral-200'
                              }`}
                              aria-hidden="true"
                            />
                          ))}
                        </div>
                      </div>
                      <p className="mt-3 text-sm text-neutral-700 leading-relaxed">
                        {rev.comment}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </div>

            {/* Right: Submit New Review Form */}
            <div className="lg:col-span-5">
              <div className="bg-white border border-neutral-200 rounded-lg p-5">
                <h4 className="font-display text-base font-bold text-[#141619] mb-1">
                  আপনার রিভিউ লিখুন
                </h4>
                <p className="text-xs text-neutral-500 mb-4">
                  পার্টসের ফিটমেন্ট ও মান সম্পর্কে আপনার অভিজ্ঞতা শেয়ার করুন।
                </p>

                {reviewSubmitted && (
                  <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>আপনার রিভিউ সফলভাবে যুক্ত হয়েছে!</span>
                  </div>
                )}

                <form onSubmit={handleReviewSubmit} className="space-y-3.5" noValidate>
                  <div>
                    <label
                      htmlFor="rev-name"
                      className="block text-xs font-medium text-neutral-700 mb-1"
                    >
                      আপনার নাম
                    </label>
                    <input
                      id="rev-name"
                      type="text"
                      value={userName}
                      onChange={(e) => setUserName(e.target.value)}
                      placeholder="যেমন: তানভীর আহমেদ"
                      className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#141619]"
                    />
                    {formErrors.userName && (
                      <p className="mt-1 text-xs text-[#B91C1C]">{formErrors.userName}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="rev-bike"
                      className="block text-xs font-medium text-neutral-700 mb-1"
                    >
                      আপনার বাইকের মডেল
                    </label>
                    <input
                      id="rev-bike"
                      type="text"
                      value={bikeModel}
                      onChange={(e) => setBikeModel(e.target.value)}
                      placeholder="যেমন: Yamaha R15 V4"
                      className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#141619]"
                    />
                    {formErrors.bikeModel && (
                      <p className="mt-1 text-xs text-[#B91C1C]">{formErrors.bikeModel}</p>
                    )}
                  </div>

                  <div>
                    <span className="block text-xs font-medium text-neutral-700 mb-1.5">
                      রেটিং নির্বাচন করুন
                    </span>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          aria-label={`${toBengaliDigits(star)} স্টার দিন`}
                          className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
                            rating >= star
                              ? 'border-amber-300 bg-amber-50'
                              : 'border-neutral-200 bg-white'
                          }`}
                        >
                          <Star
                            className={`w-4 h-4 ${
                              rating >= star
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-neutral-300'
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                      ))}
                      <span className="ml-2 text-xs text-neutral-600 tabular-nums">
                        {toBengaliDigits(rating)} / ৫
                      </span>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="rev-comment"
                      className="block text-xs font-medium text-neutral-700 mb-1"
                    >
                      মতামত
                    </label>
                    <textarea
                      id="rev-comment"
                      rows={3}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="পার্টসটির মান, প্যাকেজিং ও ফিটমেন্ট কেমন লেগেছে লিখুন..."
                      className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#141619]"
                    />
                    {formErrors.comment && (
                      <p className="mt-1 text-xs text-[#B91C1C]">{formErrors.comment}</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 px-4 bg-[#141619] text-white text-sm font-medium rounded-lg hover:bg-[#C81E1E] transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {submitting ? 'জমা দেওয়া হচ্ছে...' : 'রিভিউ জমা দিন'}
                  </button>

                  <p className="text-[11px] text-neutral-500 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
                    সব রিভিউ যাচাই ও সুরক্ষিত ডেটাবেসে সংরক্ষিত হয়।
                  </p>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
