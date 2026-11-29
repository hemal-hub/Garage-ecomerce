import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  Boxes,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  LogOut,
  PackagePlus,
  Search,
  ShieldCheck,
  Store,
  Warehouse,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AppView, Product, StockTransfer } from '../types/store';
import {
  CATEGORY_LABELS,
  TRANSFER_TYPE_LABELS,
  calculateDualStockSummary,
  formatBDT,
  getStockStatus,
  toBengaliDigits,
} from '../utils/storeLogic';

interface GodownAdminViewProps {
  products: Product[];
  transfers: StockTransfer[];
  user: User | null;
  isGodownAdmin: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onNavigate: (view: AppView) => void;
  onUpdateGodownStock: (
    productId: string,
    newGodownStock: number,
    rackLocation?: string,
    note?: string
  ) => Promise<void>;
  onTransferToShop: (
    productId: string,
    quantity: number,
    note?: string
  ) => Promise<{ ok: boolean; errorBn?: string }>;
}

type GodownTab = 'overview' | 'godown_inventory' | 'transfer' | 'history';

export function GodownAdminView({
  products,
  transfers,
  user,
  isGodownAdmin,
  onSignIn,
  onSignOut,
  onNavigate,
  onUpdateGodownStock,
  onTransferToShop,
}: GodownAdminViewProps) {
  const [activeTab, setActiveTab] = useState<GodownTab>('godown_inventory');
  const [searchQuery, setSearchQuery] = useState('');
  const [stockFilter, setStockFilter] = useState<'all' | 'low_godown' | 'low_shop'>('all');

  // Inline Godown Stock & Rack Draft State
  const [draftGodown, setDraftGodown] = useState<Record<string, number>>({});
  const [draftRacks, setDraftRacks] = useState<Record<string, string>>({});
  const [savedId, setSavedId] = useState<string | null>(null);

  // Godown -> Shop Transfer Form State
  const [selectedProductId, setSelectedProductId] = useState(
    products.find((p) => p.stock <= p.lowStockThreshold)?.id || products[0]?.id || ''
  );
  const [transferQty, setTransferQty] = useState('5');
  const [transferNote, setTransferNote] = useState('');
  const [transferError, setTransferError] = useState<string | null>(null);
  const [transferSuccess, setTransferSuccess] = useState<string | null>(null);
  const [transferring, setTransferring] = useState(false);

  const summary = calculateDualStockSummary(products);
  const lowGodownProducts = products.filter(
    (p) => p.godownStock <= p.godownLowStockThreshold
  );
  const lowShopNeedsRefill = products.filter(
    (p) => p.stock <= p.lowStockThreshold && p.godownStock > 0
  );

  const filteredProducts = products.filter((p) => {
    if (stockFilter === 'low_godown' && p.godownStock > p.godownLowStockThreshold) {
      return false;
    }
    if (stockFilter === 'low_shop' && p.stock > p.lowStockThreshold) {
      return false;
    }
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      p.nameBn.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q) ||
      (p.rackLocation || '').toLowerCase().includes(q)
    );
  });

  const selectedTransferProduct =
    products.find((p) => p.id === selectedProductId) || products[0];

  const handleSaveGodownRow = async (product: Product) => {
    const nextGodown =
      draftGodown[product.id] !== undefined
        ? draftGodown[product.id]
        : product.godownStock;
    const nextRack =
      draftRacks[product.id] !== undefined
        ? draftRacks[product.id]
        : product.rackLocation || '';
    await onUpdateGodownStock(
      product.id,
      Math.max(0, nextGodown),
      nextRack.trim() || undefined
    );
    setSavedId(product.id);
    window.setTimeout(() => {
      setSavedId((prev) => (prev === product.id ? null : prev));
    }, 2000);
  };

  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTransferError(null);
    setTransferSuccess(null);
    if (!selectedTransferProduct) return;

    const qty = Number(transferQty);
    setTransferring(true);
    try {
      const res = await onTransferToShop(
        selectedTransferProduct.id,
        qty,
        transferNote.trim() || undefined
      );
      if (!res.ok) {
        setTransferError(res.errorBn || 'স্টক স্থানান্তর সম্পন্ন করা যায়নি।');
      } else {
        setTransferSuccess(
          `"${selectedTransferProduct.nameBn}" এর ${toBengaliDigits(qty)}টি পার্টস গোডাউন থেকে দোকানের স্টকে স্থানান্তর হয়েছে।`
        );
        setTransferNote('');
      }
    } finally {
      setTransferring(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col">
      {/* Dedicated Godown Admin Portal Header */}
      <header className="sticky top-0 z-40 bg-[#141619] text-white border-b border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Warehouse className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <span className="font-display text-base sm:text-lg font-bold tracking-tight whitespace-nowrap">
                  গোডাউন এডমিন প্যানেল
                </span>
                <span className="hidden sm:inline-block font-mono text-[11px] text-amber-300 bg-white/10 px-2 py-0.5 rounded">
                  /godown-admin
                </span>
              </div>
              <p className="text-[11px] text-neutral-400 hidden sm:block">
                গতি গ্যারেজ · কেন্দ্রীয় গুদাম স্টক ও দোকানে সরবরাহ নিয়ন্ত্রণ
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <a
              href="/site-admin"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('site_admin');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-neutral-200 border border-neutral-700 rounded-lg hover:bg-neutral-800 transition-colors whitespace-nowrap"
            >
              <Store className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden md:inline">সাইট এডমিন</span>
            </a>
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('shop');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-neutral-200 border border-neutral-700 rounded-lg hover:bg-neutral-800 transition-colors whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              <span>পার্টস শপ</span>
            </a>
            {user ? (
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-neutral-800 text-neutral-200 rounded-lg hover:bg-[#C81E1E] hover:text-white transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">লগআউট</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="px-3 py-1.5 text-xs font-semibold bg-[#C81E1E] text-white rounded-lg hover:bg-[#9B1C1C] transition-colors cursor-pointer"
              >
                অ্যাডমিন লগইন
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 flex-1">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Sidebar */}
          <aside className="lg:col-span-3 bg-white border border-neutral-200 rounded-xl p-4 space-y-1">
            <div className="px-3 py-2 mb-2 border-b border-neutral-100">
              <p className="font-display text-base font-bold text-[#141619]">
                গোডাউন কন্ট্রোল
              </p>
              <p className="text-xs text-neutral-500 mt-0.5">
                শুধুমাত্র গোডাউন স্টক ও রিফিল
              </p>
            </div>

            {(
              [
                { id: 'overview', label: 'গোডাউন ওভারভিউ', icon: Warehouse },
                { id: 'godown_inventory', label: 'গোডাউন স্টক হিসাব', icon: Boxes },
                { id: 'transfer', label: 'দোকানে স্টক ট্রান্সফার', icon: ArrowRightLeft },
                { id: 'history', label: 'স্টক মুভমেন্ট লগ', icon: ClipboardList },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#141619] text-white'
                      : 'text-neutral-700 hover:bg-neutral-100'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                    <span>{label}</span>
                  </span>
                  {id === 'godown_inventory' && lowGodownProducts.length > 0 && (
                    <span
                      className={`text-xs font-mono tabular-nums ${
                        active ? 'text-amber-300' : 'text-[#B45309]'
                      }`}
                    >
                      {toBengaliDigits(lowGodownProducts.length)}
                    </span>
                  )}
                  {id === 'transfer' && lowShopNeedsRefill.length > 0 && (
                    <span
                      className={`text-xs font-mono tabular-nums ${
                        active ? 'text-amber-300' : 'text-[#C81E1E]'
                      }`}
                    >
                      {toBengaliDigits(lowShopNeedsRefill.length)}
                    </span>
                  )}
                </button>
              );
            })}

            {/* Role & Cloud Sync Box */}
            <div className="mt-4 pt-4 border-t border-neutral-100 px-2">
              <div className="p-3 rounded-lg bg-[#F8F9FA] border border-neutral-200 text-xs space-y-2">
                <div className="flex items-center gap-1.5 font-semibold text-[#141619]">
                  <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                  <span>
                    {isGodownAdmin ? 'ভেরিফায়েড গোডাউন এডমিন' : 'গোডাউন প্যানেল প্রিভিউ'}
                  </span>
                </div>
                <p className="text-neutral-600 leading-relaxed">
                  {isGodownAdmin
                    ? 'আপনার গোডাউন স্টক আপডেট এবং দোকানে স্টক ট্রান্সফার সরাসরি সুরক্ষিত ক্লাউড ডেটাবেসে সংরক্ষিত হচ্ছে।'
                    : 'ডেমো মোডে গোডাউন স্টক ও ট্রান্সফার পরীক্ষা করুন। ক্লাউডে স্থায়ীভাবে সেভ করতে গোডাউন এডমিন অ্যাকাউন্টে লগইন করুন।'}
                </p>
                {!user && (
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="w-full py-2 px-3 bg-white border border-neutral-300 text-[#141619] font-medium rounded-md hover:bg-neutral-50 cursor-pointer"
                  >
                    গোডাউন এডমিন লগইন
                  </button>
                )}
              </div>
            </div>
          </aside>

          {/* Main Workspace */}
          <div className="lg:col-span-9 space-y-6">
            {/* Breadcrumb & Primary Action */}
            <div className="bg-white border border-neutral-200 rounded-xl px-6 py-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs text-neutral-500">
                  গতি গ্যারেজ / গোডাউন এডমিন (<span className="font-mono">/godown-admin</span>) /{' '}
                  {activeTab === 'overview' && 'ওভারভিউ'}
                  {activeTab === 'godown_inventory' && 'গোডাউন স্টক হিসাব'}
                  {activeTab === 'transfer' && 'দোকানে স্টক ট্রান্সফার'}
                  {activeTab === 'history' && 'স্টক মুভমেন্ট লগ'}
                </p>
                <h1 className="font-display text-xl font-bold text-[#141619] mt-0.5">
                  {activeTab === 'overview' && 'কেন্দ্রীয় গোডাউন স্টক সারসংক্ষেপ'}
                  {activeTab === 'godown_inventory' && 'গোডাউন ইনভেন্টরি ও র‍্যাক হিসাব'}
                  {activeTab === 'transfer' && 'গোডাউন থেকে দোকানে স্টক স্থানান্তর'}
                  {activeTab === 'history' && 'গোডাউন স্টক মুভমেন্ট ও ট্রান্সফার লগ'}
                </h1>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('transfer')}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#C81E1E] text-white text-sm font-semibold rounded-lg hover:bg-[#9B1C1C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowRightLeft className="w-4 h-4" aria-hidden="true" />
                <span>দোকানে স্টক পাঠান</span>
              </button>
            </div>

            {/* KPI Summary Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-neutral-200 rounded-xl p-4">
                <p className="text-xs text-neutral-500">মোট গোডাউন স্টক</p>
                <p className="text-xl font-bold text-[#141619] tabular-nums mt-1">
                  {toBengaliDigits(summary.totalGodownUnits)}টি
                </p>
              </div>
              <div className="bg-white border border-neutral-200 rounded-xl p-4">
                <p className="text-xs text-neutral-500">গোডাউন স্টক মূল্য</p>
                <p className="text-xl font-bold text-[#141619] tabular-nums mt-1">
                  {formatBDT(summary.godownStockValue)}
                </p>
              </div>
              <div className="bg-white border border-neutral-200 rounded-xl p-4">
                <p className="text-xs text-neutral-500">দোকানের বর্তমান স্টক</p>
                <p className="text-xl font-bold text-neutral-700 tabular-nums mt-1">
                  {toBengaliDigits(summary.totalShopUnits)}টি
                </p>
              </div>
              <div className="bg-white border border-neutral-200 rounded-xl p-4">
                <p className="text-xs text-neutral-500">কম গোডাউন স্টক</p>
                <p className="text-xl font-bold text-[#B45309] tabular-nums mt-1">
                  {toBengaliDigits(summary.lowGodownStockCount)}টি পার্টস
                </p>
              </div>
            </div>

            {/* OVERVIEW TAB */}
            {activeTab === 'overview' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-4">
                  <h2 className="font-display text-base font-bold text-[#141619] flex items-center gap-2">
                    <Store className="w-4 h-4 text-[#C81E1E]" aria-hidden="true" />
                    দোকানে রিফিল প্রয়োজন (গোডাউনে মজুত আছে)
                  </h2>
                  {lowShopNeedsRefill.length === 0 ? (
                    <p className="text-sm text-neutral-600">
                      দোকানের সব পার্টসের পর্যাপ্ত স্টক রয়েছে।
                    </p>
                  ) : (
                    <div className="divide-y divide-neutral-200">
                      {lowShopNeedsRefill.map((p) => (
                        <div
                          key={p.id}
                          className="py-3 flex items-center justify-between gap-3 text-sm"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-[#141619] truncate">
                              {p.nameBn}
                            </p>
                            <p className="text-xs text-neutral-500 mt-0.5">
                              দোকান: <strong className="text-[#C81E1E]">{toBengaliDigits(p.stock)}টি</strong> · গোডাউন:{' '}
                              <strong>{toBengaliDigits(p.godownStock)}টি</strong>
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedProductId(p.id);
                              setTransferQty(String(Math.min(10, p.godownStock)));
                              setActiveTab('transfer');
                            }}
                            className="px-3 py-1.5 bg-[#141619] text-white text-xs font-medium rounded-lg hover:bg-[#C81E1E] whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            দোকানে পাঠান
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-4">
                  <h2 className="font-display text-base font-bold text-[#141619] flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-[#B45309]" aria-hidden="true" />
                    গোডাউনে নতুন শিপমেন্ট প্রয়োজন
                  </h2>
                  {lowGodownProducts.length === 0 ? (
                    <p className="text-sm text-neutral-600">
                      গোডাউনের সব পণ্যে পর্যাপ্ত রিজার্ভ রয়েছে।
                    </p>
                  ) : (
                    <div className="divide-y divide-neutral-200">
                      {lowGodownProducts.map((p) => (
                        <div
                          key={p.id}
                          className="py-3 flex items-center justify-between gap-3 text-sm"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-[#141619] truncate">
                              {p.nameBn}
                            </p>
                            <p className="text-xs text-neutral-500 font-mono mt-0.5">
                              {p.sku} · {p.rackLocation || 'র‍্যাক নির্ধারিত নয়'} · বাকি {toBengaliDigits(p.godownStock)}টি
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              void onUpdateGodownStock(
                                p.id,
                                p.godownStock + 25,
                                p.rackLocation,
                                'দ্রুত গোডাউন রিস্টক (+২৫)'
                              )
                            }
                            className="px-3 py-1.5 bg-neutral-100 border border-neutral-300 text-[#141619] text-xs font-semibold rounded-lg hover:bg-neutral-200 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            +২৫ রিস্টক
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* GODOWN INVENTORY TABLE TAB */}
            {activeTab === 'godown_inventory' && (
              <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
                <div className="p-4 border-b border-neutral-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-md">
                    <Search
                      className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="পার্টস, SKU বা র‍্যাক নম্বর খুঁজুন..."
                      aria-label="গোডাউন ইনভেন্টরি সার্চ"
                      className="w-full pl-9 pr-3 py-2 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#141619]"
                    />
                  </div>

                  <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-lg self-start">
                    {(
                      [
                        { id: 'all', label: 'সব পণ্য' },
                        { id: 'low_godown', label: 'কম গোডাউন স্টক' },
                        { id: 'low_shop', label: 'দোকানে রিফিল দরকার' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setStockFilter(f.id)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          stockFilter === f.id
                            ? 'bg-white text-[#141619] shadow-xs'
                            : 'text-neutral-600 hover:text-[#141619]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-neutral-200 bg-[#F8F9FA] text-xs font-semibold text-neutral-600">
                        <th className="py-3 px-4">পার্টস ও SKU</th>
                        <th className="py-3 px-4">র‍্যাক লোকেশন</th>
                        <th className="py-3 px-4 text-center">দোকানের স্টক</th>
                        <th className="py-3 px-4 text-center">গোডাউন স্টক হিসাব</th>
                        <th className="py-3 px-4">গোডাউন অবস্থা</th>
                        <th className="py-3 px-4 text-right">অ্যাকশন</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200 text-sm">
                      {filteredProducts.map((product) => {
                        const currentGodown =
                          draftGodown[product.id] !== undefined
                            ? draftGodown[product.id]
                            : product.godownStock;
                        const currentRack =
                          draftRacks[product.id] !== undefined
                            ? draftRacks[product.id]
                            : product.rackLocation || '';
                        const godownMeta = getStockStatus(
                          currentGodown,
                          product.godownLowStockThreshold
                        );
                        const shopLow = product.stock <= product.lowStockThreshold;
                        const isDirty =
                          currentGodown !== product.godownStock ||
                          currentRack !== (product.rackLocation || '');

                        return (
                          <tr key={product.id} className="hover:bg-neutral-50/70">
                            <td className="py-3.5 px-4">
                              <p className="font-semibold text-[#141619] leading-snug">
                                {product.nameBn}
                              </p>
                              <p className="text-xs text-neutral-500 font-mono mt-0.5">
                                {product.sku} · {CATEGORY_LABELS[product.category]}
                              </p>
                            </td>
                            <td className="py-3.5 px-4">
                              <input
                                type="text"
                                aria-label={`${product.nameBn} র‍্যাক লোকেশন`}
                                value={currentRack}
                                onChange={(e) =>
                                  setDraftRacks((prev) => ({
                                    ...prev,
                                    [product.id]: e.target.value,
                                  }))
                                }
                                placeholder="র‍্যাক A-01"
                                className="w-24 px-2 py-1 text-xs border border-neutral-300 rounded-md focus:outline-none focus:border-[#141619]"
                              />
                            </td>
                            <td className="py-3.5 px-4 text-center whitespace-nowrap">
                              <span
                                className={`text-xs font-semibold tabular-nums ${
                                  shopLow ? 'text-[#C81E1E]' : 'text-neutral-700'
                                }`}
                              >
                                {toBengaliDigits(product.stock)}টি
                              </span>
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  type="button"
                                  aria-label={`${product.nameBn} গোডাউন স্টক কমান`}
                                  onClick={() =>
                                    setDraftGodown((prev) => ({
                                      ...prev,
                                      [product.id]: Math.max(0, currentGodown - 1),
                                    }))
                                  }
                                  className="w-7 h-7 flex items-center justify-center border border-neutral-300 rounded-md hover:bg-neutral-100 cursor-pointer"
                                >
                                  −
                                </button>
                                <input
                                  type="number"
                                  min={0}
                                  aria-label={`${product.nameBn} গোডাউন স্টক সংখ্যা`}
                                  value={currentGodown}
                                  onChange={(e) =>
                                    setDraftGodown((prev) => ({
                                      ...prev,
                                      [product.id]: Math.max(
                                        0,
                                        parseInt(e.target.value, 10) || 0
                                      ),
                                    }))
                                  }
                                  className="w-16 px-2 py-1 text-center font-mono text-xs border border-neutral-300 rounded-md tabular-nums focus:outline-none focus:border-[#141619]"
                                />
                                <button
                                  type="button"
                                  aria-label={`${product.nameBn} গোডাউন স্টক বাড়ান`}
                                  onClick={() =>
                                    setDraftGodown((prev) => ({
                                      ...prev,
                                      [product.id]: currentGodown + 1,
                                    }))
                                  }
                                  className="w-7 h-7 flex items-center justify-center border border-neutral-300 rounded-md hover:bg-neutral-100 cursor-pointer"
                                >
                                  +
                                </button>
                                <button
                                  type="button"
                                  title="দ্রুত +১০ যোগ করুন"
                                  onClick={() =>
                                    setDraftGodown((prev) => ({
                                      ...prev,
                                      [product.id]: currentGodown + 10,
                                    }))
                                  }
                                  className="px-2 h-7 text-[11px] font-semibold border border-neutral-300 rounded-md hover:bg-neutral-100 cursor-pointer"
                                >
                                  +১০
                                </button>
                              </div>
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap text-xs font-medium">
                              <span
                                className={
                                  godownMeta.code === 'out_of_stock'
                                    ? 'text-[#B91C1C]'
                                    : godownMeta.code === 'low_stock'
                                    ? 'text-[#B45309]'
                                    : 'text-[#15803D]'
                                }
                              >
                                {godownMeta.labelBn}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-2">
                                {savedId === product.id ? (
                                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D]">
                                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                    আপডেট হয়েছে
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => void handleSaveGodownRow(product)}
                                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                                      isDirty
                                        ? 'bg-[#C81E1E] text-white hover:bg-[#9B1C1C]'
                                        : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                                    }`}
                                  >
                                    সংরক্ষণ
                                  </button>
                                )}
                                <button
                                  type="button"
                                  disabled={product.godownStock <= 0}
                                  onClick={() => {
                                    setSelectedProductId(product.id);
                                    setTransferQty(String(Math.min(5, product.godownStock)));
                                    setTransferError(null);
                                    setTransferSuccess(null);
                                    setActiveTab('transfer');
                                  }}
                                  className="px-2.5 py-1.5 text-xs font-medium border border-neutral-300 text-[#141619] rounded-md hover:bg-neutral-50 disabled:opacity-40 cursor-pointer"
                                >
                                  ট্রান্সফার
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* GODOWN -> SHOP STOCK TRANSFER TAB */}
            {activeTab === 'transfer' && (
              <div className="bg-white border border-neutral-200 rounded-xl p-6 max-w-2xl">
                <div className="flex items-center gap-2.5 mb-2">
                  <PackagePlus className="w-5 h-5 text-[#C81E1E]" aria-hidden="true" />
                  <h2 className="font-display text-lg font-bold text-[#141619]">
                    গোডাউন থেকে দোকানের স্টকে স্থানান্তর
                  </h2>
                </div>
                <p className="text-xs text-neutral-600 mb-6">
                  এখান থেকে যেকোনো পার্টস স্থানান্তর করলে গোডাউনের স্টক কমে যাবে এবং ঠিক সমপরিমাণ স্টক দোকানের বিক্রয় স্টকে যুক্ত হবে।
                </p>

                {transferError && (
                  <div
                    role="alert"
                    className="mb-4 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-[#B91C1C]"
                  >
                    {transferError}
                  </div>
                )}

                {transferSuccess && (
                  <div
                    role="status"
                    className="mb-4 p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{transferSuccess}</span>
                  </div>
                )}

                <form onSubmit={handleTransferSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="tr-product"
                      className="block text-xs font-medium text-neutral-700 mb-1"
                    >
                      পার্টস নির্বাচন করুন *
                    </label>
                    <select
                      id="tr-product"
                      value={selectedProductId}
                      onChange={(e) => {
                        setSelectedProductId(e.target.value);
                        setTransferError(null);
                      }}
                      className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white focus:outline-none focus:border-[#141619]"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nameBn} ({p.sku}) — গোডাউন: {toBengaliDigits(p.godownStock)}টি · দোকান:{' '}
                          {toBengaliDigits(p.stock)}টি
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedTransferProduct && (
                    <div className="grid grid-cols-2 gap-4 p-4 rounded-lg bg-[#F8F9FA] border border-neutral-200">
                      <div>
                        <p className="text-xs text-neutral-500">বর্তমান গোডাউন স্টক</p>
                        <p className="text-lg font-bold text-[#141619] tabular-nums mt-0.5">
                          {toBengaliDigits(selectedTransferProduct.godownStock)}টি
                        </p>
                        <p className="text-[11px] text-neutral-500 mt-0.5">
                          {selectedTransferProduct.rackLocation || 'র‍্যাক নির্ধারিত নয়'}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-neutral-500">বর্তমান দোকানের স্টক</p>
                        <p className="text-lg font-bold text-[#C81E1E] tabular-nums mt-0.5">
                          {toBengaliDigits(selectedTransferProduct.stock)}টি
                        </p>
                        <p className="text-[11px] text-neutral-500 mt-0.5">
                          সতর্কতা সীমা: {toBengaliDigits(selectedTransferProduct.lowStockThreshold)}টি
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="tr-qty"
                        className="block text-xs font-medium text-neutral-700 mb-1"
                      >
                        স্থানান্তরের পরিমাণ (টি) *
                      </label>
                      <input
                        id="tr-qty"
                        type="number"
                        min={1}
                        max={selectedTransferProduct?.godownStock || 1}
                        value={transferQty}
                        onChange={(e) => setTransferQty(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm font-mono border border-neutral-300 rounded-lg focus:outline-none focus:border-[#141619]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="tr-note"
                        className="block text-xs font-medium text-neutral-700 mb-1"
                      >
                        চালান নম্বর / নোট (ঐচ্ছিক)
                      </label>
                      <input
                        id="tr-note"
                        type="text"
                        value={transferNote}
                        onChange={(e) => setTransferNote(e.target.value)}
                        placeholder="যেমন: চালান #GD-415, সকালের ডিসপ্যাচ"
                        className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#141619]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={transferring || !selectedTransferProduct}
                    className="w-full py-3 px-4 bg-[#C81E1E] text-white text-sm font-semibold rounded-lg hover:bg-[#9B1C1C] transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {transferring
                      ? 'স্থানান্তর প্রক্রিয়াকরণ হচ্ছে...'
                      : 'দোকানের স্টকে স্থানান্তর নিশ্চিত করুন'}
                  </button>
                </form>
              </div>
            )}

            {/* STOCK MOVEMENT HISTORY TAB */}
            {activeTab === 'history' && (
              <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-neutral-200 bg-[#F8F9FA] text-xs font-semibold text-neutral-600">
                        <th className="py-3 px-4">পার্টস ও SKU</th>
                        <th className="py-3 px-4">কার্যক্রমের ধরন</th>
                        <th className="py-3 px-4 text-center">পরিমাণ</th>
                        <th className="py-3 px-4">গোডাউন পরিবর্তন</th>
                        <th className="py-3 px-4">দোকান পরিবর্তন</th>
                        <th className="py-3 px-4">নোট ও দায়িত্বপ্রাপ্ত</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200 text-sm">
                      {transfers.map((tr) => (
                        <tr key={tr.id} className="hover:bg-neutral-50/70">
                          <td className="py-3.5 px-4">
                            <p className="font-semibold text-[#141619]">
                              {tr.productNameBn}
                            </p>
                            <p className="text-xs font-mono text-neutral-500">{tr.sku}</p>
                          </td>
                          <td className="py-3.5 px-4 text-xs font-medium text-neutral-700 whitespace-nowrap">
                            {TRANSFER_TYPE_LABELS[tr.type]}
                          </td>
                          <td className="py-3.5 px-4 text-center font-mono text-xs font-bold text-[#141619] tabular-nums">
                            {toBengaliDigits(tr.quantity)}টি
                          </td>
                          <td className="py-3.5 px-4 text-xs font-mono text-neutral-600 tabular-nums whitespace-nowrap">
                            {toBengaliDigits(tr.previousGodownStock)} →{' '}
                            <strong className="text-[#141619]">
                              {toBengaliDigits(tr.newGodownStock)}
                            </strong>
                          </td>
                          <td className="py-3.5 px-4 text-xs font-mono text-neutral-600 tabular-nums whitespace-nowrap">
                            {toBengaliDigits(tr.previousShopStock)} →{' '}
                            <strong className="text-[#15803D]">
                              {toBengaliDigits(tr.newShopStock)}
                            </strong>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-neutral-600">
                            <p>{tr.note || '—'}</p>
                            <p className="text-[11px] text-neutral-400 mt-0.5">
                              {tr.performedByName}
                            </p>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
