import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  MessageSquare,
  Package,
  Search,
  ShieldCheck,
  Truck,
  XCircle,
} from 'lucide-react';
import type { Order } from '../types/store';
import {
  ORDER_STATUS_FLOW,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  formatBDT,
  getOrderStepIndex,
  maskPhone,
  toBengaliDigits,
} from '../utils/storeLogic';

interface OrderTrackingViewProps {
  orders: Order[];
  initialOrderNumber?: string;
  onCancelOrder: (orderId: string) => Promise<void>;
  onContactSupportForOrder: (orderNumber: string) => void;
}

export function OrderTrackingView({
  orders,
  initialOrderNumber = '',
  onCancelOrder,
  onContactSupportForOrder,
}: OrderTrackingViewProps) {
  const [searchCode, setSearchCode] = useState(
    initialOrderNumber || orders[0]?.orderNumber || ''
  );
  const [selectedOrderNumber, setSelectedOrderNumber] = useState(
    initialOrderNumber || orders[0]?.orderNumber || ''
  );
  const [notFoundCode, setNotFoundCode] = useState('');

  useEffect(() => {
    if (initialOrderNumber) {
      setSearchCode(initialOrderNumber);
      setSelectedOrderNumber(initialOrderNumber);
      setNotFoundCode('');
    }
  }, [initialOrderNumber]);

  const activeOrder = orders.find(
    (o) => o.orderNumber.toUpperCase() === selectedOrderNumber.toUpperCase()
  );

  const handleTrackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchCode.trim().toUpperCase();
    if (!trimmed) return;
    const match = orders.find((o) => o.orderNumber.toUpperCase() === trimmed);
    if (match) {
      setSelectedOrderNumber(match.orderNumber);
      setNotFoundCode('');
    } else {
      setNotFoundCode(trimmed);
    }
  };

  const stepIndex = activeOrder ? getOrderStepIndex(activeOrder.status) : -1;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="max-w-2xl mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#141619] tracking-tight">
          লাইভ অর্ডার ট্র্যাকিং
        </h1>
        <p className="mt-2 text-sm sm:text-base text-neutral-600 leading-relaxed">
          আপনার অর্ডার নম্বর দিয়ে পার্টসের বর্তমান অবস্থান, কুরিয়ার তথ্য এবং সম্ভাব্য হোম ডেলিভারির সময় তাৎক্ষণিকভাবে জানুন।
        </p>
      </div>

      {/* Search Bar */}
      <form
        onSubmit={handleTrackSubmit}
        className="bg-white border border-neutral-200 rounded-xl p-4 sm:p-5 mb-8 flex flex-col sm:flex-row gap-3"
      >
        <div className="flex-1 relative">
          <label htmlFor="track-order-input" className="sr-only">
            অর্ডার নম্বর লিখুন
          </label>
          <Search
            className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            id="track-order-input"
            type="text"
            value={searchCode}
            onChange={(e) => setSearchCode(e.target.value)}
            placeholder="অর্ডার নম্বর লিখুন (যেমন: GG-2026-4810)"
            className="w-full pl-10 pr-4 py-2.5 text-sm font-mono border border-neutral-300 rounded-lg focus:outline-none focus:border-[#141619]"
          />
        </div>
        <button
          type="submit"
          className="px-6 py-2.5 bg-[#C81E1E] text-white text-sm font-semibold rounded-lg hover:bg-[#9B1C1C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          অর্ডার খুঁজুন
        </button>
      </form>

      {notFoundCode && (
        <div className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-[#B91C1C]">
          <span className="font-mono font-semibold">{notFoundCode}</span> নম্বরের কোনো অর্ডার পাওয়া যায়নি। নিচের তালিকা থেকে আপনার অর্ডার নির্বাচন করুন অথবা সাপোর্টে যোগাযোগ করুন।
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Recent Orders Selector */}
        <div className="lg:col-span-4 space-y-3">
          <h2 className="text-xs font-semibold text-neutral-500">
            আপনার সাম্প্রতিক অর্ডারসমূহ ({toBengaliDigits(orders.length)})
          </h2>
          {orders.map((order) => {
            const isSelected = activeOrder?.id === order.id;
            return (
              <button
                key={order.id}
                type="button"
                onClick={() => {
                  setSelectedOrderNumber(order.orderNumber);
                  setSearchCode(order.orderNumber);
                  setNotFoundCode('');
                }}
                className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-white border-[#141619]'
                    : 'bg-white border-neutral-200 hover:border-neutral-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-bold text-[#141619]">
                    {order.orderNumber}
                  </span>
                  <span className="text-sm font-bold text-[#141619] tabular-nums">
                    {formatBDT(order.totalAmount)}
                  </span>
                </div>
                <p className="text-xs text-neutral-600 mt-1">
                  {order.customerName} · {order.district}
                </p>
                <p
                  className={`text-xs font-medium mt-2 ${
                    order.status === 'delivered'
                      ? 'text-[#15803D]'
                      : order.status === 'cancelled'
                      ? 'text-[#B91C1C]'
                      : 'text-[#B45309]'
                  }`}
                >
                  অবস্থা: {ORDER_STATUS_LABELS[order.status]}
                </p>
              </button>
            );
          })}
        </div>

        {/* Right: Active Order Timeline & Receipt */}
        <div className="lg:col-span-8">
          {activeOrder ? (
            <div className="bg-white border border-neutral-200 rounded-xl p-6 sm:p-8 space-y-8">
              {/* Top Summary */}
              <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-neutral-200">
                <div>
                  <p className="text-xs text-neutral-500">অর্ডার নম্বর</p>
                  <h2 className="font-mono text-2xl font-bold text-[#141619] mt-0.5">
                    {activeOrder.orderNumber}
                  </h2>
                  <p className="text-xs text-neutral-600 mt-1.5">
                    পেমেন্ট: {PAYMENT_METHOD_LABELS[activeOrder.paymentMethod]} ·{' '}
                    {activeOrder.paymentStatus === 'paid'
                      ? 'পরিশোধিত'
                      : activeOrder.paymentStatus === 'refunded'
                      ? 'রিফান্ড সম্পন্ন'
                      : 'হাতে পেয়ে পরিশোধ'}
                  </p>
                </div>

                <div className="text-left sm:text-right">
                  <p className="text-xs text-neutral-500">বর্তমান অবস্থা</p>
                  <p
                    className={`text-base font-bold mt-0.5 ${
                      activeOrder.status === 'delivered'
                        ? 'text-[#15803D]'
                        : activeOrder.status === 'cancelled'
                        ? 'text-[#B91C1C]'
                        : 'text-[#C81E1E]'
                    }`}
                  >
                    {ORDER_STATUS_LABELS[activeOrder.status]}
                  </p>
                  {activeOrder.estimatedDeliveryBn &&
                    activeOrder.status !== 'cancelled' && (
                      <p className="text-xs text-neutral-600 mt-1">
                        সম্ভাব্য ডেলিভারি: {activeOrder.estimatedDeliveryBn}
                      </p>
                    )}
                </div>
              </div>

              {/* 5-Step Progress Timeline */}
              {activeOrder.status === 'cancelled' ? (
                <div className="p-4 rounded-lg bg-red-50 border border-red-200 flex items-center gap-3 text-sm text-[#B91C1C]">
                  <XCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>এই অর্ডারটি বাতিল করা হয়েছে। অগ্রিম পেমেন্ট থাকলে ৩ কর্মদিবসের মধ্যে রিফান্ড করা হবে।</span>
                </div>
              ) : (
                <div>
                  <h3 className="text-xs font-semibold text-neutral-500 mb-4">
                    ডেলিভারি ধাপসমূহ
                  </h3>
                  <ol className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                    {ORDER_STATUS_FLOW.map((statusKey, idx) => {
                      const isDone = idx <= stepIndex;
                      const isCurrent = idx === stepIndex;
                      return (
                        <li
                          key={statusKey}
                          className={`p-3.5 rounded-lg border transition-colors ${
                            isCurrent
                              ? 'border-[#C81E1E] bg-red-50/40'
                              : isDone
                              ? 'border-emerald-200 bg-emerald-50/40'
                              : 'border-neutral-200 bg-[#F8F9FA]'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-mono text-xs text-neutral-500">
                              ০{toBengaliDigits(idx + 1)}
                            </span>
                            {isDone ? (
                              <CheckCircle2
                                className={`w-4 h-4 ${
                                  isCurrent ? 'text-[#C81E1E]' : 'text-[#15803D]'
                                }`}
                                aria-hidden="true"
                              />
                            ) : (
                              <Package
                                className="w-4 h-4 text-neutral-300"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                          <p
                            className={`text-xs font-semibold leading-snug ${
                              isDone ? 'text-[#141619]' : 'text-neutral-400'
                            }`}
                          >
                            {ORDER_STATUS_LABELS[statusKey]}
                          </p>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              )}

              {/* Delivery & Privacy Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="p-4 rounded-lg bg-[#F8F9FA] border border-neutral-200 text-sm">
                  <p className="text-xs font-semibold text-neutral-500 mb-1.5 flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5" aria-hidden="true" />
                    ডেলিভারি ঠিকানা ও প্রাপক
                  </p>
                  <p className="font-semibold text-[#141619]">
                    {activeOrder.customerName}
                  </p>
                  <p className="text-xs text-neutral-600 font-mono mt-0.5">
                    ফোন: {maskPhone(activeOrder.phone)}
                  </p>
                  <p className="text-xs text-neutral-600 mt-1">
                    {activeOrder.address}, {activeOrder.district}
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-[#F8F9FA] border border-neutral-200 text-sm">
                  <p className="text-xs font-semibold text-neutral-500 mb-1.5 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                    কুরিয়ার ও পেমেন্ট রেফারেন্স
                  </p>
                  <p className="font-semibold text-[#141619]">
                    {activeOrder.courierName || 'গতি এক্সপ্রেস হোম ডেলিভারি'}
                  </p>
                  <p className="text-xs text-neutral-600 font-mono mt-1">
                    রেফারেন্স: {activeOrder.paymentRef}
                  </p>
                  <p className="text-xs text-neutral-500 mt-1">
                    ডেলিভারি ধরন:{' '}
                    {activeOrder.deliveryType === 'express'
                      ? 'এক্সপ্রেস (২৪ ঘণ্টায়)'
                      : 'স্ট্যান্ডার্ড (২–৩ দিন)'}
                  </p>
                </div>
              </div>

              {/* Ordered Items */}
              <div>
                <h3 className="text-xs font-semibold text-neutral-500 mb-3">
                  অর্ডারকৃত পার্টসের তালিকা
                </h3>
                <div className="border border-neutral-200 rounded-lg divide-y divide-neutral-200">
                  {activeOrder.items.map((item) => (
                    <div
                      key={`${activeOrder.id}-${item.productId}`}
                      className="px-4 py-3 flex items-center justify-between gap-4 text-sm"
                    >
                      <div>
                        <p className="font-medium text-[#141619]">{item.nameBn}</p>
                        <p className="text-xs text-neutral-500 font-mono">
                          {item.sku} · {toBengaliDigits(item.quantity)} ×{' '}
                          {formatBDT(item.price)}
                        </p>
                      </div>
                      <span className="font-semibold text-[#141619] tabular-nums shrink-0">
                        {formatBDT(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                  <div className="px-4 py-3 bg-[#F8F9FA] flex items-center justify-between text-sm font-bold text-[#141619]">
                    <span>
                      সর্বমোট (ডেলিভারি চার্জ{' '}
                      {activeOrder.shippingFee === 0
                        ? 'ফ্রি'
                        : formatBDT(activeOrder.shippingFee)}{' '}
                      সহ)
                    </span>
                    <span className="tabular-nums">
                      {formatBDT(activeOrder.totalAmount)}
                    </span>
                  </div>
                </div>
              </div>

              {/* After-Sales Actions */}
              <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onContactSupportForOrder(activeOrder.orderNumber)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#141619] text-white text-sm font-medium rounded-lg hover:bg-[#C81E1E] transition-colors cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4" aria-hidden="true" />
                  <span>এই অর্ডার নিয়ে সাপোর্টে চ্যাট করুন</span>
                </button>

                {activeOrder.status === 'confirmed' && (
                  <button
                    type="button"
                    onClick={() => void onCancelOrder(activeOrder.id)}
                    className="px-4 py-2.5 border border-red-200 text-[#B91C1C] text-sm font-medium rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    অর্ডার বাতিল করুন
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white border border-neutral-200 rounded-xl p-10 text-center text-neutral-600 text-sm">
              ট্র্যাকিং তথ্য দেখতে উপরের সার্চ বক্সে অর্ডার নম্বর লিখুন।
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
