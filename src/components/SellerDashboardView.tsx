import React, { useState } from 'react';
import {
  AlertTriangle,
  Box,
  CheckCircle2,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Plus,
  Search,
  Send,
  ShieldCheck,
  ShoppingCart,
  Store,
  Users,
  Warehouse,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  AdminRecord,
  AdminRoleType,
  AppView,
  Order,
  OrderStatus,
  Product,
  ProductCategory,
  SupportChat,
} from '../types/store';
import {
  ADMIN_ROLE_LABELS,
  CATEGORY_LABELS,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  calculateDualStockSummary,
  formatBDT,
  getStockStatus,
  toBengaliDigits,
  validateNewProductForm,
} from '../utils/storeLogic';

interface SellerDashboardViewProps {
  products: Product[];
  orders: Order[];
  chats: SupportChat[];
  adminRecords: AdminRecord[];
  user: User | null;
  isSiteAdmin: boolean;
  isBootstrappedOwner: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onNavigate: (view: AppView) => void;
  onUpdateShopStock: (
    productId: string,
    newShopStock: number,
    newPrice?: number
  ) => Promise<void>;
  onAddProduct: (product: Omit<Product, 'id' | 'updatedAt'>) => Promise<void>;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  onReplyToChat: (chatId: string, text: string) => Promise<void>;
  onAssignAdminRole: (input: {
    uid: string;
    email: string;
    role: AdminRoleType;
    displayName?: string;
  }) => Promise<void>;
  onRemoveAdminRole: (uid: string) => Promise<void>;
}

type DashboardTab = 'overview' | 'inventory' | 'orders' | 'chats' | 'admins';

export function SellerDashboardView({
  products,
  orders,
  chats,
  adminRecords,
  user,
  isSiteAdmin,
  isBootstrappedOwner,
  onSignIn,
  onSignOut,
  onNavigate,
  onUpdateShopStock,
  onAddProduct,
  onUpdateOrderStatus,
  onReplyToChat,
  onAssignAdminRole,
  onRemoveAdminRole,
}: SellerDashboardViewProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>('inventory');
  const [inventoryQuery, setInventoryQuery] = useState('');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all');
  const [draftStocks, setDraftStocks] = useState<Record<string, number>>({});
  const [draftPrices, setDraftPrices] = useState<Record<string, number>>({});
  const [savedProductId, setSavedProductId] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // Add Product Form State (with Dual Stock: Shop + Godown)
  const [newSku, setNewSku] = useState('');
  const [newNameBn, setNewNameBn] = useState('');
  const [newBrand, setNewBrand] = useState('');
  const [newCategory, setNewCategory] = useState<ProductCategory>('engine');
  const [newPrice, setNewPrice] = useState('');
  const [newShopStock, setNewShopStock] = useState('10');
  const [newGodownStock, setNewGodownStock] = useState('40');
  const [newRackLocation, setNewRackLocation] = useState('র‍্যাক A-08');
  const [newBikes, setNewBikes] = useState('');
  const [newWarranty, setNewWarranty] = useState('৬ মাসের রিপ্লেসমেন্ট ওয়ারেন্টি');
  const [newOrigin, setNewOrigin] = useState('জাপান / অরিজিনাল');
  const [newDescription, setNewDescription] = useState('');
  const [newProductErrors, setNewProductErrors] = useState<Record<string, string>>({});

  // Seller Chat Reply State
  const [selectedChatId, setSelectedChatId] = useState(chats[0]?.id || '');
  const [replyText, setReplyText] = useState('');

  // Role Assignment Form State
  const [roleUid, setRoleUid] = useState('');
  const [roleEmail, setRoleEmail] = useState('');
  const [roleName, setRoleName] = useState('');
  const [roleType, setRoleType] = useState<AdminRoleType>('godown_admin');

  const summary = calculateDualStockSummary(products);
  const totalRevenue = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + o.totalAmount, 0);
  const activeOrdersCount = orders.filter(
    (o) => o.status !== 'delivered' && o.status !== 'cancelled'
  ).length;
  const lowShopProducts = products.filter((p) => p.stock <= p.lowStockThreshold);
  const openChatsCount = chats.filter((c) => c.status === 'open').length;

  const filteredInventory = products.filter((p) => {
    if (stockFilter === 'low' && (p.stock > p.lowStockThreshold || p.stock === 0)) {
      return false;
    }
    if (stockFilter === 'out' && p.stock > 0) {
      return false;
    }
    const q = inventoryQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      p.nameBn.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q)
    );
  });

  const handleSaveRow = async (product: Product) => {
    const nextStock =
      draftStocks[product.id] !== undefined ? draftStocks[product.id] : product.stock;
    const nextPrice =
      draftPrices[product.id] !== undefined ? draftPrices[product.id] : product.price;
    await onUpdateShopStock(product.id, Math.max(0, nextStock), Math.max(1, nextPrice));
    setSavedProductId(product.id);
    window.setTimeout(() => {
      setSavedProductId((prev) => (prev === product.id ? null : prev));
    }, 2000);
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedPrice = Number(newPrice);
    const parsedShopStock = Number(newShopStock);
    const parsedGodownStock = Math.max(0, Math.floor(Number(newGodownStock) || 0));
    const errors = validateNewProductForm({
      sku: newSku,
      nameBn: newNameBn,
      brand: newBrand,
      price: parsedPrice,
      stock: parsedShopStock,
      compatibleBikesText: newBikes,
      descriptionBn: newDescription,
    });
    setNewProductErrors(errors);
    if (Object.keys(errors).length > 0) return;

    await onAddProduct({
      sku: newSku.trim().toUpperCase(),
      nameBn: newNameBn.trim(),
      brand: newBrand.trim(),
      category: newCategory,
      compatibleBikes: newBikes
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 8),
      price: parsedPrice,
      stock: parsedShopStock,
      godownStock: parsedGodownStock,
      lowStockThreshold: 5,
      godownLowStockThreshold: 15,
      rackLocation: newRackLocation.trim() || 'র‍্যাক A-08',
      warrantyBn: newWarranty.trim() || '৬ মাসের ওয়ারেন্টি',
      originBn: newOrigin.trim() || 'অরিজিনাল পার্টস',
      descriptionBn: newDescription.trim(),
      svgVariant: 'spark_plug',
      isActive: true,
    });

    setNewSku('');
    setNewNameBn('');
    setNewBrand('');
    setNewPrice('');
    setNewShopStock('10');
    setNewGodownStock('40');
    setNewBikes('');
    setNewDescription('');
    setNewProductErrors({});
    setShowAddModal(false);
  };

  const activeChat = chats.find((c) => c.id === selectedChatId) || chats[0];

  const handleSendSellerReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChat || !replyText.trim()) return;
    await onReplyToChat(activeChat.id, replyText.trim());
    setReplyText('');
  };

  const handleRoleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleUid.trim() || !roleEmail.trim()) return;
    await onAssignAdminRole({
      uid: roleUid.trim(),
      email: roleEmail.trim(),
      role: roleType,
      displayName: roleName.trim() || undefined,
    });
    setRoleUid('');
    setRoleEmail('');
    setRoleName('');
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col">
      {/* Dedicated Site Admin Portal Header */}
      <header className="sticky top-0 z-40 bg-[#141619] text-white border-b border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Store className="w-5 h-5 text-[#EF4444] shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <span className="font-display text-base sm:text-lg font-bold tracking-tight whitespace-nowrap">
                  সাইট এডমিন প্যানেল
                </span>
                <span className="hidden sm:inline-block font-mono text-[11px] text-red-300 bg-white/10 px-2 py-0.5 rounded">
                  /site-admin
                </span>
              </div>
              <p className="text-[11px] text-neutral-400 hidden sm:block">
                গতি গ্যারেজ · দোকানের স্টক, অর্ডার, মূল্য ও গ্রাহক সাপোর্ট নিয়ন্ত্রণ
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <a
              href="/godown-admin"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('godown_admin');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-neutral-200 border border-neutral-700 rounded-lg hover:bg-neutral-800 transition-colors whitespace-nowrap"
            >
              <Warehouse className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              <span className="hidden md:inline">গোডাউন এডমিন</span>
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
          {/* Left Sidebar Navigation */}
          <aside className="lg:col-span-3 bg-white border border-neutral-200 rounded-xl p-4 space-y-1">
            <div className="px-3 py-2 mb-2 border-b border-neutral-100">
              <p className="font-display text-base font-bold text-[#141619]">
                সাইট এডমিন মেনু
              </p>
              <p className="text-xs text-neutral-500 mt-0.5">
                দোকানের স্টক, অর্ডার ও সাপোর্ট
              </p>
            </div>

            {(
              [
                { id: 'overview', label: 'ওভারভিউ', icon: LayoutDashboard },
                { id: 'inventory', label: 'দোকানের স্টক হিসাব', icon: Box },
                { id: 'orders', label: 'অর্ডার ম্যানেজমেন্ট', icon: ShoppingCart },
                { id: 'chats', label: 'গ্রাহক চ্যাট ইনবক্স', icon: MessageSquare },
                { id: 'admins', label: 'অ্যাডমিন ও রোল', icon: Users },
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
                  {id === 'inventory' && lowShopProducts.length > 0 && (
                    <span
                      className={`text-xs font-mono tabular-nums ${
                        active ? 'text-amber-300' : 'text-[#B45309]'
                      }`}
                    >
                      {toBengaliDigits(lowShopProducts.length)}
                    </span>
                  )}
                  {id === 'orders' && activeOrdersCount > 0 && (
                    <span
                      className={`text-xs font-mono tabular-nums ${
                        active ? 'text-neutral-300' : 'text-neutral-500'
                      }`}
                    >
                      {toBengaliDigits(activeOrdersCount)}
                    </span>
                  )}
                </button>
              );
            })}

            {/* Security Status Box */}
            <div className="mt-4 pt-4 border-t border-neutral-100 px-2">
              <div className="p-3 rounded-lg bg-[#F8F9FA] border border-neutral-200 text-xs space-y-2">
                <div className="flex items-center gap-1.5 font-semibold text-[#141619]">
                  <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                  <span>
                    {isSiteAdmin ? 'ভেরিফায়েড সাইট এডমিন' : 'সাইট এডমিন প্রিভিউ'}
                  </span>
                </div>
                <p className="text-neutral-600 leading-relaxed">
                  {isSiteAdmin
                    ? 'দোকানের স্টক, মূল্য ও অর্ডার পরিবর্তন সরাসরি ক্লাউড ডেটাবেসে সংরক্ষিত হচ্ছে।'
                    : 'ডেমো মোডে সব টুল পরীক্ষা করুন। ক্লাউডে স্থায়ীভাবে সেভ করতে সাইট এডমিন অ্যাকাউন্টে লগইন করুন।'}
                </p>
                {!user && (
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="w-full py-2 px-3 bg-white border border-neutral-300 text-[#141619] font-medium rounded-md hover:bg-neutral-50 cursor-pointer"
                  >
                    সাইট এডমিন লগইন
                  </button>
                )}
              </div>
            </div>
          </aside>

          {/* Main Workspace Viewport */}
          <div className="lg:col-span-9 space-y-6">
            {/* Top Breadcrumb & Primary Action Bar */}
            <div className="bg-white border border-neutral-200 rounded-xl px-6 py-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs text-neutral-500">
                  গতি গ্যারেজ / সাইট এডমিন (<span className="font-mono">/site-admin</span>) /{' '}
                  {activeTab === 'overview' && 'ওভারভিউ'}
                  {activeTab === 'inventory' && 'দোকানের স্টক হিসাব'}
                  {activeTab === 'orders' && 'অর্ডার ম্যানেজমেন্ট'}
                  {activeTab === 'chats' && 'গ্রাহক চ্যাট ইনবক্স'}
                  {activeTab === 'admins' && 'অ্যাডমিন ও রোল'}
                </p>
                <h1 className="font-display text-xl font-bold text-[#141619] mt-0.5">
                  {activeTab === 'overview' && 'সাইট ও দোকানের ব্যবসায়িক সারসংক্ষেপ'}
                  {activeTab === 'inventory' && 'দোকানের স্টক ও মূল্য ম্যানেজমেন্ট'}
                  {activeTab === 'orders' && 'গ্রাহক অর্ডার ও ডেলিভারি নিয়ন্ত্রণ'}
                  {activeTab === 'chats' && 'গ্রাহক চ্যাট সাপোর্ট ইনবক্স'}
                  {activeTab === 'admins' && 'সাইট ও গোডাউন এডমিন রোল ম্যানেজমেন্ট'}
                </h1>
              </div>

              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#C81E1E] text-white text-sm font-semibold rounded-lg hover:bg-[#9B1C1C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>নতুন পার্টস যোগ করুন</span>
              </button>
            </div>

            {/* KPI Summary Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-neutral-200 rounded-xl p-4">
                <p className="text-xs text-neutral-500">মোট বিক্রি</p>
                <p className="text-xl font-bold text-[#141619] tabular-nums mt-1">
                  {formatBDT(totalRevenue)}
                </p>
              </div>
              <div className="bg-white border border-neutral-200 rounded-xl p-4">
                <p className="text-xs text-neutral-500">দোকানের মোট স্টক</p>
                <p className="text-xl font-bold text-[#141619] tabular-nums mt-1">
                  {toBengaliDigits(summary.totalShopUnits)}টি
                </p>
              </div>
              <div className="bg-white border border-neutral-200 rounded-xl p-4">
                <p className="text-xs text-neutral-500">কম দোকানের স্টক</p>
                <p className="text-xl font-bold text-[#B45309] tabular-nums mt-1">
                  {toBengaliDigits(lowShopProducts.length)}টি পার্টস
                </p>
              </div>
              <div className="bg-white border border-neutral-200 rounded-xl p-4">
                <p className="text-xs text-neutral-500">সক্রিয় অর্ডার / চ্যাট</p>
                <p className="text-xl font-bold text-[#141619] tabular-nums mt-1">
                  {toBengaliDigits(activeOrdersCount)} / {toBengaliDigits(openChatsCount)}
                </p>
              </div>
            </div>

            {/* OVERVIEW TAB */}
            {activeTab === 'overview' && (
              <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display text-base font-bold text-[#141619] flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-[#B45309]" aria-hidden="true" />
                    দোকানে দ্রুত স্টক রিফিল প্রয়োজন
                  </h2>
                  <button
                    type="button"
                    onClick={() => onNavigate('godown_admin')}
                    className="text-xs font-semibold text-[#C81E1E] hover:underline cursor-pointer"
                  >
                    গোডাউন প্যানেল থেকে রিফিল করুন (/godown-admin) →
                  </button>
                </div>
                {lowShopProducts.length === 0 ? (
                  <p className="text-sm text-neutral-600">
                    দোকানে সব পার্টসের পর্যাপ্ত স্টক রয়েছে।
                  </p>
                ) : (
                  <div className="divide-y divide-neutral-200">
                    {lowShopProducts.map((p) => (
                      <div
                        key={p.id}
                        className="py-3 flex flex-wrap items-center justify-between gap-4 text-sm"
                      >
                        <div>
                          <p className="font-semibold text-[#141619]">{p.nameBn}</p>
                          <p className="text-xs text-neutral-500 font-mono">
                            {p.sku} · গোডাউনে মজুত আছে: {toBengaliDigits(p.godownStock)}টি
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-semibold text-[#B45309] tabular-nums">
                            দোকানে বাকি: {toBengaliDigits(p.stock)}টি
                          </span>
                          <button
                            type="button"
                            onClick={() => void onUpdateShopStock(p.id, p.stock + 10)}
                            className="px-3 py-1.5 bg-[#141619] text-white text-xs font-medium rounded-lg hover:bg-[#C81E1E] transition-colors cursor-pointer"
                          >
                            +১০ দোকানের স্টক
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* SHOP INVENTORY MANAGEMENT TAB */}
            {activeTab === 'inventory' && (
              <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
                <div className="p-4 border-b border-neutral-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-md">
                    <Search
                      className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={inventoryQuery}
                      onChange={(e) => setInventoryQuery(e.target.value)}
                      placeholder="পার্টসের নাম, SKU বা ব্র্যান্ড খুঁজুন..."
                      aria-label="দোকানের ইনভেন্টরি সার্চ করুন"
                      className="w-full pl-9 pr-3 py-2 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#141619]"
                    />
                  </div>

                  <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-lg self-start">
                    {(
                      [
                        { id: 'all', label: 'সব পণ্য' },
                        { id: 'low', label: 'কম দোকানের স্টক' },
                        { id: 'out', label: 'স্টক শেষ' },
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
                        <th className="py-3 px-4 text-right">মূল্য (৳)</th>
                        <th className="py-3 px-4 text-center">দোকানের স্টক</th>
                        <th className="py-3 px-4 text-center">গোডাউন মজুত</th>
                        <th className="py-3 px-4">দোকানের অবস্থা</th>
                        <th className="py-3 px-4 text-right">অ্যাকশন</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200 text-sm">
                      {filteredInventory.map((product) => {
                        const currentStock =
                          draftStocks[product.id] !== undefined
                            ? draftStocks[product.id]
                            : product.stock;
                        const currentPrice =
                          draftPrices[product.id] !== undefined
                            ? draftPrices[product.id]
                            : product.price;
                        const stockMeta = getStockStatus(
                          currentStock,
                          product.lowStockThreshold
                        );
                        const isDirty =
                          currentStock !== product.stock ||
                          currentPrice !== product.price;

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
                            <td className="py-3.5 px-4 text-right">
                              <input
                                type="number"
                                min={1}
                                aria-label={`${product.nameBn} এর মূল্য`}
                                value={currentPrice}
                                onChange={(e) =>
                                  setDraftPrices((prev) => ({
                                    ...prev,
                                    [product.id]: Math.max(1, Number(e.target.value) || 0),
                                  }))
                                }
                                className="w-24 px-2 py-1.5 text-right font-mono text-xs border border-neutral-300 rounded-md tabular-nums focus:outline-none focus:border-[#141619]"
                              />
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  type="button"
                                  aria-label={`${product.nameBn} দোকানের স্টক কমান`}
                                  onClick={() =>
                                    setDraftStocks((prev) => ({
                                      ...prev,
                                      [product.id]: Math.max(0, currentStock - 1),
                                    }))
                                  }
                                  className="w-7 h-7 flex items-center justify-center border border-neutral-300 rounded-md hover:bg-neutral-100 cursor-pointer"
                                >
                                  −
                                </button>
                                <input
                                  type="number"
                                  min={0}
                                  aria-label={`${product.nameBn} দোকানের স্টক সংখ্যা`}
                                  value={currentStock}
                                  onChange={(e) =>
                                    setDraftStocks((prev) => ({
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
                                  aria-label={`${product.nameBn} দোকানের স্টক বাড়ান`}
                                  onClick={() =>
                                    setDraftStocks((prev) => ({
                                      ...prev,
                                      [product.id]: currentStock + 1,
                                    }))
                                  }
                                  className="w-7 h-7 flex items-center justify-center border border-neutral-300 rounded-md hover:bg-neutral-100 cursor-pointer"
                                >
                                  +
                                </button>
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-center whitespace-nowrap">
                              <span className="text-xs font-mono font-semibold text-neutral-600 tabular-nums">
                                {toBengaliDigits(product.godownStock)}টি
                              </span>
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap text-xs font-medium">
                              <span
                                className={
                                  stockMeta.code === 'out_of_stock'
                                    ? 'text-[#B91C1C]'
                                    : stockMeta.code === 'low_stock'
                                    ? 'text-[#B45309]'
                                    : 'text-[#15803D]'
                                }
                              >
                                {stockMeta.labelBn}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              {savedProductId === product.id ? (
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D]">
                                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  সংরক্ষিত
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => void handleSaveRow(product)}
                                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                                    isDirty
                                      ? 'bg-[#C81E1E] text-white hover:bg-[#9B1C1C]'
                                      : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                                  }`}
                                >
                                  দোকানের স্টক আপডেট
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ORDERS MANAGEMENT TAB */}
            {activeTab === 'orders' && (
              <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-neutral-200 bg-[#F8F9FA] text-xs font-semibold text-neutral-600">
                        <th className="py-3 px-4">অর্ডার নম্বর</th>
                        <th className="py-3 px-4">গ্রাহক ও জেলা</th>
                        <th className="py-3 px-4">পেমেন্ট</th>
                        <th className="py-3 px-4 text-right">মোট মূল্য</th>
                        <th className="py-3 px-4">অর্ডার স্ট্যাটাস আপডেট</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200 text-sm">
                      {orders.map((order) => (
                        <tr key={order.id} className="hover:bg-neutral-50/70">
                          <td className="py-3.5 px-4 font-mono text-xs font-bold text-[#141619] whitespace-nowrap">
                            {order.orderNumber}
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="font-medium text-[#141619]">{order.customerName}</p>
                            <p className="text-xs text-neutral-500">
                              {order.district} · {order.phone}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-neutral-600">
                            <p>{PAYMENT_METHOD_LABELS[order.paymentMethod]}</p>
                            <p className="text-neutral-500 mt-0.5">
                              {order.paymentStatus === 'paid' ? 'পরিশোধিত' : 'ক্যাশ অন ডেলিভারি'}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 text-right font-semibold text-[#141619] tabular-nums whitespace-nowrap">
                            {formatBDT(order.totalAmount)}
                          </td>
                          <td className="py-3.5 px-4">
                            <select
                              aria-label={`${order.orderNumber} এর স্ট্যাটাস`}
                              value={order.status}
                              onChange={(e) =>
                                void onUpdateOrderStatus(
                                  order.id,
                                  e.target.value as OrderStatus
                                )
                              }
                              className="px-3 py-1.5 text-xs font-medium border border-neutral-300 rounded-md bg-white focus:outline-none focus:border-[#141619]"
                            >
                              {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map(
                                (statusKey) => (
                                  <option key={statusKey} value={statusKey}>
                                    {ORDER_STATUS_LABELS[statusKey]}
                                  </option>
                                )
                              )}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* SELLER CHAT INBOX TAB */}
            {activeTab === 'chats' && (
              <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[480px]">
                <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-neutral-200 divide-y divide-neutral-100">
                  {chats.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedChatId(c.id)}
                      className={`w-full text-left p-4 transition-colors cursor-pointer ${
                        activeChat?.id === c.id ? 'bg-neutral-100' : 'hover:bg-neutral-50'
                      }`}
                    >
                      <p className="text-sm font-semibold text-[#141619]">
                        {c.customerName}
                      </p>
                      <p className="text-xs text-neutral-500 truncate mt-0.5">
                        {c.lastMessage}
                      </p>
                    </button>
                  ))}
                </div>

                <div className="md:col-span-8 flex flex-col">
                  {activeChat ? (
                    <>
                      <div className="px-5 py-3.5 border-b border-neutral-200">
                        <p className="text-sm font-bold text-[#141619]">
                          {activeChat.customerName}
                        </p>
                        <p className="text-xs text-neutral-500">{activeChat.topic}</p>
                      </div>
                      <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[340px] bg-[#F8F9FA]">
                        {activeChat.messages.map((m) => (
                          <div
                            key={m.id}
                            className={`flex flex-col ${
                              m.senderRole === 'seller' ? 'items-end' : 'items-start'
                            }`}
                          >
                            <span className="text-[11px] text-neutral-500 mb-0.5">
                              {m.senderName}
                            </span>
                            <div
                              className={`max-w-[85%] px-3.5 py-2.5 rounded-lg text-sm ${
                                m.senderRole === 'seller'
                                  ? 'bg-[#141619] text-white'
                                  : 'bg-white border border-neutral-200 text-[#141619]'
                              }`}
                            >
                              {m.text}
                            </div>
                          </div>
                        ))}
                      </div>
                      <form
                        onSubmit={handleSendSellerReply}
                        className="p-3.5 border-t border-neutral-200 flex items-center gap-2.5"
                      >
                        <input
                          type="text"
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          aria-label="গ্রাহককে উত্তর লিখুন"
                          placeholder="গ্রাহকের মেসেজের উত্তর লিখুন..."
                          className="flex-1 px-3.5 py-2 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#141619]"
                        />
                        <button
                          type="submit"
                          disabled={!replyText.trim()}
                          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#C81E1E] text-white text-sm font-medium rounded-lg hover:bg-[#9B1C1C] disabled:opacity-45 cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>উত্তর পাঠান</span>
                        </button>
                      </form>
                    </>
                  ) : (
                    <div className="p-8 text-sm text-neutral-500">
                      কোনো গ্রাহক চ্যাট নির্বাচিত নেই।
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ADMIN ROLES MANAGEMENT TAB */}
            {activeTab === 'admins' && (
              <div className="space-y-6">
                <div className="bg-white border border-neutral-200 rounded-xl p-6">
                  <h2 className="font-display text-base font-bold text-[#141619]">
                    আলাদা অ্যাডমিন প্যানেল ও অ্যাক্সেস লিংক
                  </h2>
                  <p className="text-xs text-neutral-600 mt-1 mb-4">
                    সাইট এডমিন এবং গোডাউন এডমিন সম্পূর্ণ আলাদা URL এবং আলাদা স্টক নিয়ন্ত্রণে পরিচালিত হয়।
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    <div className="p-4 rounded-lg bg-[#F8F9FA] border border-neutral-200">
                      <p className="font-semibold text-[#141619]">সাইট এডমিন প্যানেল</p>
                      <p className="font-mono text-xs text-[#C81E1E] mt-1">/site-admin</p>
                      <p className="text-xs text-neutral-600 mt-1.5">
                        দোকানের স্টক হিসাব, মূল্য, নতুন পণ্য, অর্ডার ও গ্রাহক সাপোর্ট নিয়ন্ত্রণ।
                      </p>
                    </div>
                    <div className="p-4 rounded-lg bg-[#F8F9FA] border border-neutral-200">
                      <p className="font-semibold text-[#141619]">গোডাউন এডমিন প্যানেল</p>
                      <p className="font-mono text-xs text-[#B45309] mt-1">/godown-admin</p>
                      <p className="text-xs text-neutral-600 mt-1.5">
                        কেন্দ্রীয় গোডাউনের স্টক হিসাব, র‍্যাক লোকেশন এবং দোকানে স্টক ট্রান্সফার।
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-5">
                  <div>
                    <h2 className="font-display text-base font-bold text-[#141619]">
                      নতুন সাইট বা গোডাউন এডমিন যুক্ত করুন
                    </h2>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      শুধুমাত্র স্টোর মালিক (সুপার অ্যাডমিন) নতুন সাইট এডমিন বা গোডাউন এডমিন রোল অনুমোদন করতে পারবেন।
                    </p>
                  </div>

                  <form onSubmit={handleRoleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <input
                      type="text"
                      value={roleUid}
                      onChange={(e) => setRoleUid(e.target.value)}
                      placeholder="ব্যবহারকারীর Firebase UID"
                      aria-label="অ্যাডমিন UID"
                      className="px-3.5 py-2 text-sm font-mono border border-neutral-300 rounded-lg"
                    />
                    <input
                      type="email"
                      value={roleEmail}
                      onChange={(e) => setRoleEmail(e.target.value)}
                      placeholder="অ্যাডমিনের ইমেইল ঠিকানা"
                      aria-label="অ্যাডমিন ইমেইল"
                      className="px-3.5 py-2 text-sm border border-neutral-300 rounded-lg"
                    />
                    <input
                      type="text"
                      value={roleName}
                      onChange={(e) => setRoleName(e.target.value)}
                      placeholder="নাম (যেমন: মো. হাসান - গোডাউন ম্যানেজার)"
                      aria-label="অ্যাডমিন নাম"
                      className="px-3.5 py-2 text-sm border border-neutral-300 rounded-lg"
                    />
                    <select
                      value={roleType}
                      onChange={(e) => setRoleType(e.target.value as AdminRoleType)}
                      aria-label="অ্যাডমিন রোল"
                      className="px-3.5 py-2 text-sm border border-neutral-300 rounded-lg bg-white"
                    >
                      <option value="site_admin">{ADMIN_ROLE_LABELS.site_admin}</option>
                      <option value="godown_admin">{ADMIN_ROLE_LABELS.godown_admin}</option>
                      <option value="super_admin">{ADMIN_ROLE_LABELS.super_admin}</option>
                    </select>
                    <div className="sm:col-span-2">
                      <button
                        type="submit"
                        disabled={!roleUid.trim() || !roleEmail.trim()}
                        className="px-4 py-2.5 bg-[#141619] text-white text-xs font-semibold rounded-lg hover:bg-[#C81E1E] disabled:opacity-45 cursor-pointer"
                      >
                        অ্যাডমিন রোল সংরক্ষণ করুন
                      </button>
                      {!isBootstrappedOwner && (
                        <p className="text-[11px] text-neutral-500 mt-1.5">
                          স্থায়ী ক্লাউড রোল পরিবর্তনের জন্য স্টোর মালিকের ভেরিফায়েড অ্যাকাউন্টে লগইন প্রয়োজন।
                        </p>
                      )}
                    </div>
                  </form>

                  <div className="pt-4 border-t border-neutral-200 divide-y divide-neutral-200 text-sm">
                    {adminRecords.map((rec) => (
                      <div
                        key={rec.uid}
                        className="py-3 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div>
                          <p className="font-semibold text-[#141619]">
                            {rec.displayName || rec.email}
                          </p>
                          <p className="text-xs text-neutral-500 font-mono">
                            {rec.email} · {ADMIN_ROLE_LABELS[rec.role]}
                          </p>
                        </div>
                        {rec.uid !== 'bootstrapped-owner' && (
                          <button
                            type="button"
                            onClick={() => void onRemoveAdminRole(rec.uid)}
                            className="text-xs text-[#B91C1C] hover:underline cursor-pointer"
                          >
                            রোল বাতিল করুন
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add New Part Modal (Initializes both Shop Stock and Godown Stock) */}
      {showAddModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-part-title"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="bg-white w-full max-w-xl rounded-xl border border-neutral-200 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
              <h2
                id="add-part-title"
                className="font-display text-lg font-bold text-[#141619]"
              >
                নতুন মোটরসাইকেল পার্টস যুক্ত করুন
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="মডাল বন্ধ করুন"
                className="p-1.5 text-neutral-500 hover:text-[#141619] rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={handleCreateProduct}
              className="p-6 space-y-4 max-h-[80vh] overflow-y-auto"
              noValidate
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="np-sku"
                    className="block text-xs font-medium text-neutral-700 mb-1"
                  >
                    পার্টস কোড (SKU) *
                  </label>
                  <input
                    id="np-sku"
                    type="text"
                    value={newSku}
                    onChange={(e) => setNewSku(e.target.value)}
                    placeholder="GG-BRK-550"
                    className="w-full px-3 py-2 text-sm font-mono border border-neutral-300 rounded-lg"
                  />
                  {newProductErrors.sku && (
                    <p className="mt-1 text-xs text-[#B91C1C]">{newProductErrors.sku}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="np-cat"
                    className="block text-xs font-medium text-neutral-700 mb-1"
                  >
                    ক্যাটাগরি *
                  </label>
                  <select
                    id="np-cat"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as ProductCategory)}
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg bg-white"
                  >
                    {(Object.keys(CATEGORY_LABELS) as (ProductCategory | 'all')[])
                      .filter((k) => k !== 'all')
                      .map((key) => (
                        <option key={key} value={key}>
                          {CATEGORY_LABELS[key]}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="np-name"
                  className="block text-xs font-medium text-neutral-700 mb-1"
                >
                  পার্টসের নাম (বাংলায়) *
                </label>
                <input
                  id="np-name"
                  type="text"
                  value={newNameBn}
                  onChange={(e) => setNewNameBn(e.target.value)}
                  placeholder="যেমন: অরিজিনাল হাইড্রোলিক রিয়ার ব্রেক মাস্টার সিলিন্ডার"
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                />
                {newProductErrors.nameBn && (
                  <p className="mt-1 text-xs text-[#B91C1C]">{newProductErrors.nameBn}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="np-brand"
                    className="block text-xs font-medium text-neutral-700 mb-1"
                  >
                    ব্র্যান্ড *
                  </label>
                  <input
                    id="np-brand"
                    type="text"
                    value={newBrand}
                    onChange={(e) => setNewBrand(e.target.value)}
                    placeholder="Yamaha OEM"
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                  />
                  {newProductErrors.brand && (
                    <p className="mt-1 text-xs text-[#B91C1C]">{newProductErrors.brand}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="np-price"
                    className="block text-xs font-medium text-neutral-700 mb-1"
                  >
                    বিক্রয় মূল্য (৳) *
                  </label>
                  <input
                    id="np-price"
                    type="number"
                    min={1}
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    placeholder="1850"
                    className="w-full px-3 py-2 text-sm font-mono border border-neutral-300 rounded-lg"
                  />
                  {newProductErrors.price && (
                    <p className="mt-1 text-xs text-[#B91C1C]">{newProductErrors.price}</p>
                  )}
                </div>
              </div>

              {/* Dual Stock Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label
                    htmlFor="np-shop-stock"
                    className="block text-xs font-medium text-neutral-700 mb-1"
                  >
                    দোকানের প্রাথমিক স্টক *
                  </label>
                  <input
                    id="np-shop-stock"
                    type="number"
                    min={0}
                    value={newShopStock}
                    onChange={(e) => setNewShopStock(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-neutral-300 rounded-lg"
                  />
                  {newProductErrors.stock && (
                    <p className="mt-1 text-xs text-[#B91C1C]">{newProductErrors.stock}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="np-godown-stock"
                    className="block text-xs font-medium text-neutral-700 mb-1"
                  >
                    গোডাউনের প্রাথমিক স্টক
                  </label>
                  <input
                    id="np-godown-stock"
                    type="number"
                    min={0}
                    value={newGodownStock}
                    onChange={(e) => setNewGodownStock(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-neutral-300 rounded-lg"
                  />
                </div>

                <div>
                  <label
                    htmlFor="np-rack"
                    className="block text-xs font-medium text-neutral-700 mb-1"
                  >
                    গোডাউন র‍্যাক নম্বর
                  </label>
                  <input
                    id="np-rack"
                    type="text"
                    value={newRackLocation}
                    onChange={(e) => setNewRackLocation(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="np-bikes"
                  className="block text-xs font-medium text-neutral-700 mb-1"
                >
                  উপযুক্ত বাইক মডেল (কমা দিয়ে লিখুন) *
                </label>
                <input
                  id="np-bikes"
                  type="text"
                  value={newBikes}
                  onChange={(e) => setNewBikes(e.target.value)}
                  placeholder="Yamaha R15 V4, Yamaha MT-15, Suzuki Gixxer"
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                />
                {newProductErrors.compatibleBikesText && (
                  <p className="mt-1 text-xs text-[#B91C1C]">
                    {newProductErrors.compatibleBikesText}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="np-warranty"
                    className="block text-xs font-medium text-neutral-700 mb-1"
                  >
                    ওয়ারেন্টি
                  </label>
                  <input
                    id="np-warranty"
                    type="text"
                    value={newWarranty}
                    onChange={(e) => setNewWarranty(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                  />
                </div>
                <div>
                  <label
                    htmlFor="np-origin"
                    className="block text-xs font-medium text-neutral-700 mb-1"
                  >
                    উৎস
                  </label>
                  <input
                    id="np-origin"
                    type="text"
                    value={newOrigin}
                    onChange={(e) => setNewOrigin(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="np-desc"
                  className="block text-xs font-medium text-neutral-700 mb-1"
                >
                  পার্টসের বিবরণ *
                </label>
                <textarea
                  id="np-desc"
                  rows={3}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="পার্টসটির কারিগরি বৈশিষ্ট্য ও সুবিধা লিখুন..."
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                />
                {newProductErrors.descriptionBn && (
                  <p className="mt-1 text-xs text-[#B91C1C]">
                    {newProductErrors.descriptionBn}
                  </p>
                )}
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2.5 text-sm font-medium text-neutral-700 border border-neutral-300 rounded-lg hover:bg-neutral-50 cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#C81E1E] text-white text-sm font-semibold rounded-lg hover:bg-[#9B1C1C] transition-colors cursor-pointer"
                >
                  ক্যাটালগে যুক্ত করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
