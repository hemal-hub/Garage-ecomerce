import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Lock,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
  UserPlus,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  CartItem,
  DeliveryType,
  Order,
  PaymentMethod,
  UserProfile,
} from '../types/store';
import {
  DISTRICTS_BN,
  EXPRESS_SHIPPING_FEE,
  FREE_SHIPPING_THRESHOLD,
  PAYMENT_METHOD_LABELS,
  STANDARD_SHIPPING_FEE,
  calculateCartTotals,
  formatBDT,
  toBengaliDigits,
  validateCheckoutForm,
} from '../utils/storeLogic';
import { PartVisual } from './PartVisual';

interface CartCheckoutDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  user: User | null;
  userProfile: UserProfile | null;
  defaultCustomerName: string;
  onClose: () => void;
  onOpenAccount: () => void;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onPlaceOrder: (payload: {
    customerName: string;
    phone: string;
    district: string;
    address: string;
    deliveryType: DeliveryType;
    paymentMethod: PaymentMethod;
    paymentRef: string;
  }) => Promise<Order>;
  onGoToTracking: (orderNumber: string) => void;
}

type DrawerStep = 'cart' | 'checkout' | 'gateway' | 'confirmed';

export function CartCheckoutDrawer({
  isOpen,
  items,
  user,
  userProfile,
  defaultCustomerName,
  onClose,
  onOpenAccount,
  onUpdateQuantity,
  onRemoveItem,
  onPlaceOrder,
  onGoToTracking,
}: CartCheckoutDrawerProps) {
  const [step, setStep] = useState<DrawerStep>('cart');
  const [deliveryType, setDeliveryType] = useState<DeliveryType>('express');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bkash');
  const [customerName, setCustomerName] = useState(
    userProfile?.displayName || defaultCustomerName
  );
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [district, setDistrict] = useState(userProfile?.district || 'ঢাকা');
  const [address, setAddress] = useState(userProfile?.address || '');
  const [paymentAccount, setPaymentAccount] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpError, setOtpError] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (userProfile) {
      if (userProfile.displayName) setCustomerName(userProfile.displayName);
      if (userProfile.phone) setPhone(userProfile.phone);
      if (userProfile.district) setDistrict(userProfile.district);
      if (userProfile.address) setAddress(userProfile.address);
    } else if (defaultCustomerName && !customerName) {
      setCustomerName(defaultCustomerName);
    }
  }, [userProfile, defaultCustomerName]);

  if (!isOpen) return null;

  const totals = calculateCartTotals(items, deliveryType);

  const handleClose = () => {
    if (step === 'confirmed') {
      setStep('cart');
      setConfirmedOrder(null);
    }
    onClose();
  };

  const handleContinueToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateCheckoutForm({
      customerName,
      phone,
      district,
      address,
      deliveryType,
      paymentMethod,
      paymentAccount,
    });
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    if (paymentMethod === 'cod') {
      void finalizeOrder(`COD-${Date.now().toString().slice(-6)}`);
    } else {
      setOtpCode('');
      setOtpError('');
      setStep('gateway');
    }
  };

  const finalizeOrder = async (paymentRef: string) => {
    setSubmitting(true);
    try {
      const order = await onPlaceOrder({
        customerName: customerName.trim(),
        phone: phone.replace(/[\s-]/g, ''),
        district,
        address: address.trim(),
        deliveryType,
        paymentMethod,
        paymentRef,
      });
      setConfirmedOrder(order);
      setStep('confirmed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyGateway = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4,6}$/.test(otpCode.trim())) {
      setOtpError('পেমেন্ট নিশ্চিত করতে ৪ থেকে ৬ ডিজিটের ভেরিফিকেশন কোড দিন (ডেমো: 123456)।');
      return;
    }
    setOtpError('');
    const prefix =
      paymentMethod === 'bkash'
        ? 'BKX'
        : paymentMethod === 'nagad'
        ? 'NGD'
        : paymentMethod === 'rocket'
        ? 'RKT'
        : 'SSL';
    void finalizeOrder(`${prefix}-${Date.now().toString().slice(-7)}`);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[2px]"
    >
      <div className="bg-white w-full max-w-lg h-full flex flex-col border-l border-neutral-200 shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#141619]" aria-hidden="true" />
            <h2
              id="cart-drawer-title"
              className="font-display text-lg font-bold text-[#141619]"
            >
              {step === 'cart' && `আপনার ব্যাগ (${toBengaliDigits(totals.itemCount)})`}
              {step === 'checkout' && 'ডেলিভারি ও পেমেন্ট তথ্য'}
              {step === 'gateway' && 'নিরাপদ পেমেন্ট গেটওয়ে'}
              {step === 'confirmed' && 'অর্ডার সফলভাবে নিশ্চিত হয়েছে'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="ব্যাগ বন্ধ করুন"
            className="p-2 text-neutral-500 hover:text-[#141619] rounded-lg hover:bg-neutral-100 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {step === 'cart' && (
            <>
              {items.length === 0 ? (
                <div className="py-16 text-center">
                  <ShoppingBag
                    className="w-10 h-10 mx-auto text-neutral-300 mb-3"
                    aria-hidden="true"
                  />
                  <p className="text-base font-semibold text-[#141619]">
                    আপনার ব্যাগে কোনো পার্টস নেই
                  </p>
                  <p className="text-sm text-neutral-500 mt-1 mb-6">
                    আপনার মোটরসাইকেলের প্রয়োজনীয় অরিজিনাল পার্টস খুঁজে ব্যাগে যোগ করুন।
                  </p>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="px-5 py-2.5 bg-[#141619] text-white text-sm font-medium rounded-lg hover:bg-[#C81E1E] transition-colors cursor-pointer"
                  >
                    পার্টস ব্রাউজ করুন
                  </button>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Free shipping indicator */}
                  <div className="p-3.5 rounded-lg bg-[#F8F9FA] border border-neutral-200 text-xs text-neutral-700">
                    {totals.freeShippingRemaining > 0 ? (
                      <p>
                        আরো{' '}
                        <strong className="text-[#141619] tabular-nums">
                          {formatBDT(totals.freeShippingRemaining)}
                        </strong>{' '}
                        যোগ করলে স্ট্যান্ডার্ড হোম ডেলিভারি সম্পূর্ণ ফ্রি!
                      </p>
                    ) : (
                      <p className="text-[#15803D] font-medium">
                        অভিনন্দন! {formatBDT(FREE_SHIPPING_THRESHOLD)}+ অর্ডারে স্ট্যান্ডার্ড হোম ডেলিভারি ফ্রি পাচ্ছেন।
                      </p>
                    )}
                  </div>

                  {/* Items */}
                  <div className="divide-y divide-neutral-200">
                    {items.map(({ product, quantity }) => (
                      <div key={product.id} className="py-4 first:pt-0 flex gap-4">
                        <PartVisual
                          product={product}
                          className="w-20 h-16 rounded-md border border-neutral-200 shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-sm font-semibold text-[#141619] leading-snug">
                              {product.nameBn}
                            </h3>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(product.id)}
                              aria-label={`${product.nameBn} মুছে ফেলুন`}
                              className="p-1 text-neutral-400 hover:text-[#B91C1C] cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                          <p className="text-xs text-neutral-500 mt-0.5 font-mono">
                            {product.sku} · {formatBDT(product.price)}
                          </p>
                          <div className="mt-2.5 flex items-center justify-between">
                            <div className="inline-flex items-center border border-neutral-300 rounded-md">
                              <button
                                type="button"
                                aria-label={`${product.nameBn} পরিমাণ কমান`}
                                onClick={() => onUpdateQuantity(product.id, quantity - 1)}
                                className="px-2.5 py-1 text-sm text-neutral-700 hover:bg-neutral-100 cursor-pointer"
                              >
                                −
                              </button>
                              <span className="px-3 py-1 text-xs font-semibold tabular-nums">
                                {toBengaliDigits(quantity)}
                              </span>
                              <button
                                type="button"
                                aria-label={`${product.nameBn} পরিমাণ বাড়ান`}
                                disabled={quantity >= product.stock}
                                onClick={() => onUpdateQuantity(product.id, quantity + 1)}
                                className="px-2.5 py-1 text-sm text-neutral-700 hover:bg-neutral-100 disabled:opacity-40 cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                            <span className="text-sm font-bold text-[#141619] tabular-nums">
                              {formatBDT(product.price * quantity)}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Delivery Speed Choice */}
                  <div className="pt-4 border-t border-neutral-200">
                    <h3 className="text-xs font-semibold text-neutral-600 mb-2.5">
                      হোম ডেলিভারি মাধ্যম নির্বাচন করুন
                    </h3>
                    <div className="grid grid-cols-1 gap-2.5">
                      <label
                        className={`flex items-start justify-between p-3.5 rounded-lg border cursor-pointer transition-colors ${
                          deliveryType === 'express'
                            ? 'border-[#141619] bg-neutral-50'
                            : 'border-neutral-200 hover:border-neutral-300'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <input
                            type="radio"
                            name="deliveryType"
                            checked={deliveryType === 'express'}
                            onChange={() => setDeliveryType('express')}
                            className="mt-1 accent-[#C81E1E]"
                          />
                          <div>
                            <p className="text-sm font-semibold text-[#141619]">
                              এক্সপ্রেস হোম ডেলিভারি (২৪ ঘণ্টায়)
                            </p>
                            <p className="text-xs text-neutral-500 mt-0.5">
                              ঢাকা ও বিভাগীয় শহরে অগ্রাধিকারমূলক দ্রুত ডেলিভারি
                            </p>
                          </div>
                        </div>
                        <span className="text-sm font-semibold text-[#141619] tabular-nums shrink-0">
                          {formatBDT(EXPRESS_SHIPPING_FEE)}
                        </span>
                      </label>

                      <label
                        className={`flex items-start justify-between p-3.5 rounded-lg border cursor-pointer transition-colors ${
                          deliveryType === 'standard'
                            ? 'border-[#141619] bg-neutral-50'
                            : 'border-neutral-200 hover:border-neutral-300'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <input
                            type="radio"
                            name="deliveryType"
                            checked={deliveryType === 'standard'}
                            onChange={() => setDeliveryType('standard')}
                            className="mt-1 accent-[#C81E1E]"
                          />
                          <div>
                            <p className="text-sm font-semibold text-[#141619]">
                              স্ট্যান্ডার্ড হোম ডেলিভারি (২–৩ কর্মদিবস)
                            </p>
                            <p className="text-xs text-neutral-500 mt-0.5">
                              সারাদেশের ৬৪ জেলায় নিরাপদ হোম ডেলিভারি
                            </p>
                          </div>
                        </div>
                        <span className="text-sm font-semibold text-[#141619] tabular-nums shrink-0">
                          {totals.subtotal >= FREE_SHIPPING_THRESHOLD
                            ? 'ফ্রি'
                            : formatBDT(STANDARD_SHIPPING_FEE)}
                        </span>
                      </label>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {step === 'checkout' && !user && (
            <div className="py-8 space-y-5">
              <div className="p-6 rounded-xl bg-[#F8F9FA] border border-neutral-200 space-y-3">
                <div className="w-11 h-11 rounded-lg bg-white border border-neutral-200 flex items-center justify-center">
                  <UserPlus className="w-5 h-5 text-[#C81E1E]" aria-hidden="true" />
                </div>
                <h3 className="font-display text-lg font-bold text-[#141619]">
                  নিজ অ্যাকাউন্ট থেকে অর্ডার করুন
                </h3>
                <p className="text-sm text-neutral-600 leading-relaxed">
                  নিরাপদে অর্ডার সম্পন্ন করতে, ডেলিভারি ঠিকানা সংরক্ষণ রাখতে এবং পরবর্তীতে সব অর্ডার ট্র্যাক করতে প্রথমে আপনার অ্যাকাউন্ট রেজিস্টার অথবা লগইন করুন।
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAccount();
                  }}
                  className="w-full py-3 px-4 bg-[#C81E1E] text-white text-sm font-semibold rounded-lg hover:bg-[#9B1C1C] transition-colors cursor-pointer"
                >
                  রেজিস্টার / লগইন করুন
                </button>
              </div>
            </div>
          )}

          {step === 'checkout' && user && (
            <form
              id="checkout-shipping-form"
              onSubmit={handleContinueToPayment}
              className="space-y-4"
              noValidate
            >
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between gap-2">
                <span>
                  অ্যাকাউন্ট: <strong>{user.email || user.displayName}</strong>
                </span>
                <span className="font-medium text-emerald-700">লগইন করা আছে</span>
              </div>
              <div>
                <label
                  htmlFor="chk-name"
                  className="block text-xs font-medium text-neutral-700 mb-1"
                >
                  গ্রাহকের পূর্ণ নাম *
                </label>
                <input
                  id="chk-name"
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="যেমন: তানভীর আহমেদ"
                  className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#141619]"
                />
                {errors.customerName && (
                  <p className="mt-1 text-xs text-[#B91C1C]">{errors.customerName}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="chk-phone"
                    className="block text-xs font-medium text-neutral-700 mb-1"
                  >
                    মোবাইল নম্বর *
                  </label>
                  <input
                    id="chk-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01712345678"
                    className="w-full px-3.5 py-2.5 text-sm font-mono border border-neutral-300 rounded-lg focus:outline-none focus:border-[#141619]"
                  />
                  {errors.phone && (
                    <p className="mt-1 text-xs text-[#B91C1C]">{errors.phone}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="chk-district"
                    className="block text-xs font-medium text-neutral-700 mb-1"
                  >
                    জেলা নির্বাচন *
                  </label>
                  <select
                    id="chk-district"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white focus:outline-none focus:border-[#141619]"
                  >
                    {DISTRICTS_BN.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                  {errors.district && (
                    <p className="mt-1 text-xs text-[#B91C1C]">{errors.district}</p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="chk-address"
                  className="block text-xs font-medium text-neutral-700 mb-1"
                >
                  হোম ডেলিভারির পূর্ণ ঠিকানা *
                </label>
                <textarea
                  id="chk-address"
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="বাসা/ফ্ল্যাট নং, রোড নং, থানা ও এলাকার নাম লিখুন"
                  className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#141619]"
                />
                {errors.address && (
                  <p className="mt-1 text-xs text-[#B91C1C]">{errors.address}</p>
                )}
              </div>

              {/* Secure Payment Gateway Selector */}
              <div className="pt-3 border-t border-neutral-200">
                <h3 className="text-xs font-semibold text-neutral-700 mb-2.5 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  নিরাপদ পেমেন্ট মাধ্যম নির্বাচন করুন
                </h3>
                <div className="space-y-2">
                  {(
                    ['bkash', 'nagad', 'rocket', 'card', 'cod'] as PaymentMethod[]
                  ).map((method) => (
                    <label
                      key={method}
                      className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors ${
                        paymentMethod === method
                          ? 'border-[#141619] bg-neutral-50'
                          : 'border-neutral-200 hover:border-neutral-300'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="radio"
                          name="paymentMethod"
                          checked={paymentMethod === method}
                          onChange={() => setPaymentMethod(method)}
                          className="accent-[#C81E1E]"
                        />
                        <span className="text-sm font-medium text-[#141619]">
                          {PAYMENT_METHOD_LABELS[method]}
                        </span>
                      </div>
                      <span className="text-[11px] text-neutral-500">
                        {method === 'cod' ? 'পণ্য হাতে পেয়ে' : 'তাৎক্ষণিক ভেরিফায়েড'}
                      </span>
                    </label>
                  ))}
                </div>

                {(paymentMethod === 'bkash' ||
                  paymentMethod === 'nagad' ||
                  paymentMethod === 'rocket') && (
                  <div className="mt-3">
                    <label
                      htmlFor="chk-wallet"
                      className="block text-xs font-medium text-neutral-700 mb-1"
                    >
                      {PAYMENT_METHOD_LABELS[paymentMethod]} অ্যাকাউন্ট নম্বর (ঐচ্ছিক)
                    </label>
                    <input
                      id="chk-wallet"
                      type="tel"
                      value={paymentAccount}
                      onChange={(e) => setPaymentAccount(e.target.value)}
                      placeholder="017XXXXXXXX"
                      className="w-full px-3.5 py-2 text-sm font-mono border border-neutral-300 rounded-lg focus:outline-none focus:border-[#141619]"
                    />
                    {errors.paymentAccount && (
                      <p className="mt-1 text-xs text-[#B91C1C]">
                        {errors.paymentAccount}
                      </p>
                    )}
                  </div>
                )}

                <div className="mt-4 p-3 rounded-lg bg-[#F8F9FA] border border-neutral-200 text-xs text-neutral-600 flex items-start gap-2">
                  <ShieldCheck
                    className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    ২৫৬-বিট TLS এনক্রিপ্টেড চেকআউট। আপনার কোনো পিন বা কার্ডের গোপন সিভিভি নম্বর আমাদের সার্ভারে সংরক্ষণ করা হয় না।
                  </span>
                </div>
              </div>
            </form>
          )}

          {step === 'gateway' && (
            <form
              id="gateway-verify-form"
              onSubmit={handleVerifyGateway}
              className="space-y-5"
            >
              <div className="p-4 rounded-xl bg-[#141619] text-white">
                <div className="flex items-center justify-between text-xs text-neutral-300 mb-2">
                  <span className="inline-flex items-center gap-1.5">
                    <CreditCard className="w-3.5 h-3.5" aria-hidden="true" />
                    {PAYMENT_METHOD_LABELS[paymentMethod]}
                  </span>
                  <span className="font-mono">SSL-256 SECURE</span>
                </div>
                <p className="text-xs text-neutral-400">পরিশোধযোগ্য মোট অর্থ</p>
                <p className="text-2xl font-bold tabular-nums mt-0.5">
                  {formatBDT(totals.totalAmount)}
                </p>
                <p className="text-xs text-neutral-400 mt-2">
                  মার্চেন্ট: গতি গ্যারেজ বাংলাদেশ · গ্রাহক: {customerName}
                </p>
              </div>

              <div>
                <label
                  htmlFor="gateway-otp"
                  className="block text-xs font-medium text-neutral-700 mb-1.5"
                >
                  নিরাপত্তা ভেরিফিকেশন কোড (OTP) লিখুন *
                </label>
                <input
                  id="gateway-otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="ডেমো কোড: 123456"
                  className="w-full px-4 py-3 text-base font-mono tracking-widest border border-neutral-300 rounded-lg focus:outline-none focus:border-[#141619]"
                />
                <p className="mt-1.5 text-xs text-neutral-500">
                  টেস্টিং ও ডেমো পেমেন্ট নিশ্চিত করতে যেকোনো ৬ ডিজিট (যেমন: <span className="font-mono font-semibold text-neutral-800">123456</span>) লিখুন।
                </p>
                {otpError && (
                  <p className="mt-1.5 text-xs text-[#B91C1C]">{otpError}</p>
                )}
              </div>
            </form>
          )}

          {step === 'confirmed' && confirmedOrder && (
            <div className="py-6 space-y-5">
              <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="flex items-center gap-2.5 text-emerald-800 mb-2">
                  <CheckCircle2 className="w-6 h-6 shrink-0" aria-hidden="true" />
                  <h3 className="font-display text-lg font-bold">
                    আপনার অর্ডার সফলভাবে গৃহীত হয়েছে!
                  </h3>
                </div>
                <p className="text-sm text-emerald-900">
                  অর্ডার নম্বর:{' '}
                  <strong className="font-mono text-base">
                    {confirmedOrder.orderNumber}
                  </strong>
                </p>
                <p className="text-xs text-emerald-800 mt-1">
                  পেমেন্ট রেফারেন্স: <span className="font-mono">{confirmedOrder.paymentRef}</span> · মোট:{' '}
                  <strong className="tabular-nums">{formatBDT(confirmedOrder.totalAmount)}</strong>
                </p>
              </div>

              <div className="bg-[#F8F9FA] border border-neutral-200 rounded-lg p-4 text-sm space-y-2">
                <div className="flex items-center gap-2 font-semibold text-[#141619]">
                  <Truck className="w-4 h-4 text-[#C81E1E]" aria-hidden="true" />
                  <span>ডেলিভারি বিবরণ</span>
                </div>
                <p className="text-neutral-700">
                  প্রাপক: {confirmedOrder.customerName} ({confirmedOrder.phone})
                </p>
                <p className="text-neutral-700">
                  ঠিকানা: {confirmedOrder.address}, {confirmedOrder.district}
                </p>
                <p className="text-xs text-neutral-500">
                  সম্ভাব্য ডেলিভারি: {confirmedOrder.estimatedDeliveryBn}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  const num = confirmedOrder.orderNumber;
                  setStep('cart');
                  setConfirmedOrder(null);
                  onClose();
                  onGoToTracking(num);
                }}
                className="w-full py-3 px-4 bg-[#C81E1E] text-white text-sm font-semibold rounded-lg hover:bg-[#9B1C1C] transition-colors cursor-pointer"
              >
                লাইভ অর্ডার ট্র্যাক করুন ({confirmedOrder.orderNumber})
              </button>
            </div>
          )}
        </div>

        {/* Footer Totals & Actions */}
        {step !== 'confirmed' && items.length > 0 && (
          <div className="px-6 py-4 border-t border-neutral-200 bg-[#F8F9FA] space-y-3">
            <div className="space-y-1 text-sm">
              <div className="flex justify-between text-neutral-600">
                <span>পণ্যের মূল্য</span>
                <span className="tabular-nums">{formatBDT(totals.subtotal)}</span>
              </div>
              <div className="flex justify-between text-neutral-600">
                <span>হোম ডেলিভারি চার্জ</span>
                <span className="tabular-nums">
                  {totals.shippingFee === 0 ? 'ফ্রি' : formatBDT(totals.shippingFee)}
                </span>
              </div>
              <div className="flex justify-between font-bold text-[#141619] pt-2 border-t border-neutral-200 text-base">
                <span>সর্বমোট</span>
                <span className="tabular-nums">{formatBDT(totals.totalAmount)}</span>
              </div>
            </div>

            {step === 'cart' && (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full py-3 px-4 bg-[#C81E1E] text-white text-sm font-semibold rounded-lg hover:bg-[#9B1C1C] transition-colors cursor-pointer"
              >
                চেকআউটে এগিয়ে যান
              </button>
            )}

            {step === 'checkout' && (
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="px-4 py-3 border border-neutral-300 bg-white text-neutral-700 text-sm font-medium rounded-lg hover:bg-neutral-50 cursor-pointer"
                >
                  পেছনে যান
                </button>
                {user ? (
                  <button
                    type="submit"
                    form="checkout-shipping-form"
                    disabled={submitting}
                    className="flex-1 py-3 px-4 bg-[#C81E1E] text-white text-sm font-semibold rounded-lg hover:bg-[#9B1C1C] transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {paymentMethod === 'cod'
                      ? submitting
                        ? 'অর্ডার প্রক্রিয়াকরণ হচ্ছে...'
                        : 'অর্ডার নিশ্চিত করুন'
                      : 'নিরাপদ পেমেন্টে যান'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAccount();
                    }}
                    className="flex-1 py-3 px-4 bg-[#C81E1E] text-white text-sm font-semibold rounded-lg hover:bg-[#9B1C1C] transition-colors cursor-pointer"
                  >
                    রেজিস্টার / লগইন করুন
                  </button>
                )}
              </div>
            )}

            {step === 'gateway' && (
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setStep('checkout')}
                  className="px-4 py-3 border border-neutral-300 bg-white text-neutral-700 text-sm font-medium rounded-lg hover:bg-neutral-50 cursor-pointer"
                >
                  ফিরে যান
                </button>
                <button
                  type="submit"
                  form="gateway-verify-form"
                  disabled={submitting}
                  className="flex-1 py-3 px-4 bg-[#15803D] text-white text-sm font-semibold rounded-lg hover:bg-emerald-800 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'যাচাই করা হচ্ছে...' : 'পেমেন্ট নিশ্চিত করুন'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
