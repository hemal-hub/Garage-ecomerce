import React, { useState } from 'react';
import { Menu, Search, ShoppingBag, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AppView } from '../types/store';
import { getPathnameForView, toBengaliDigits } from '../utils/storeLogic';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  cartCount: number;
  wishlistCount: number;
  onOpenCart: () => void;
  user: User | null;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: (value: string) => void;
}

const CUSTOMER_NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'shop', label: 'হোম শপ' },
  { id: 'wishlist', label: 'পছন্দ' },
  { id: 'track', label: 'ট্র্যাকিং' },
  { id: 'chat', label: 'চ্যাট' },
];

export function Header({
  activeView,
  onNavigate,
  cartCount,
  wishlistCount,
  onOpenCart,
  user,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const accountLabel = user
    ? user.displayName?.split(' ')[0] || 'অ্যাকাউন্ট'
    : 'লগইন';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit(searchQuery);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F85606] text-white shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 lg:gap-6">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('shop');
            setMobileMenuOpen(false);
          }}
          className="font-display text-xl font-bold tracking-tight text-white hover:text-orange-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          গতি গ্যারেজ
        </a>

        {/* Daraz-Style Central Search Bar (Desktop & Tablet) */}
        <form
          onSubmit={handleSubmit}
          role="search"
          aria-label="মোটরসাইকেল পার্টস সার্চ"
          className="hidden sm:flex flex-1 max-w-md items-center bg-white rounded-md overflow-hidden shadow-xs"
        >
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="গতি গ্যারেজে পার্টস খুঁজুন (ব্রেক, চেইন, R15...)"
            aria-label="পার্টস সার্চ করুন"
            className="w-full px-3.5 py-2 text-sm text-[#212121] placeholder:text-neutral-400 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="সার্চ মুছুন"
              className="p-2 text-neutral-400 hover:text-neutral-700 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
          <button
            type="submit"
            aria-label="সার্চ করুন"
            className="px-3.5 py-2.5 bg-[#FFE1D2] text-[#D9480F] hover:bg-orange-200 transition-colors cursor-pointer shrink-0"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
          </button>
        </form>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav
          aria-label="প্রধান নেভিগেশন"
          className="hidden lg:flex items-center gap-5 text-sm font-medium text-white/95"
        >
          {CUSTOMER_NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            const showCount = item.id === 'wishlist' && user && wishlistCount > 0;
            return (
              <a
                key={item.id}
                href={getPathnameForView(item.id)}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.id);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                  isActive
                    ? 'text-white border-white font-semibold'
                    : 'border-transparent hover:text-orange-100 hover:border-orange-200'
                }`}
              >
                {item.label}
                {showCount ? ` (${toBengaliDigits(wishlistCount)})` : ''}
              </a>
            );
          })}

          <a
            href="/account"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('account');
            }}
            aria-current={activeView === 'account' ? 'page' : undefined}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 max-w-[130px] truncate ${
              activeView === 'account'
                ? 'text-white border-white font-semibold'
                : 'border-transparent hover:text-orange-100 hover:border-orange-200'
            }`}
          >
            {accountLabel}
          </a>
        </nav>

        {/* Zone 3: Primary Cart CTA + Mobile Menu Trigger */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`শপিং ব্যাগ খুলুন, ${toBengaliDigits(cartCount)}টি পণ্য`}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#141619] text-white text-sm font-semibold rounded-md hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span>ব্যাগ</span>
            <span className="tabular-nums font-mono text-xs bg-[#F85606] text-white px-1.5 py-0.5 rounded">
              {toBengaliDigits(cartCount)}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'মেনু বন্ধ করুন' : 'মেনু খুলুন'}
            aria-expanded={mobileMenuOpen}
            className="lg:hidden p-2 text-white hover:bg-white/15 rounded-md border border-white/25 cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-orange-500/40 bg-white text-[#212121] px-4 py-3 space-y-2 shadow-lg">
          <form
            onSubmit={handleSubmit}
            className="sm:hidden flex items-center border border-neutral-300 rounded-md overflow-hidden mb-2"
          >
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="পার্টস বা বাইকের মডেল খুঁজুন..."
              className="w-full px-3 py-2 text-sm text-[#212121] focus:outline-none"
            />
            <button
              type="submit"
              aria-label="সার্চ করুন"
              className="px-3 py-2 bg-[#F85606] text-white"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>

          {CUSTOMER_NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            const showCount = item.id === 'wishlist' && user && wishlistCount > 0;
            return (
              <a
                key={item.id}
                href={getPathnameForView(item.id)}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`block w-full text-left px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-orange-50 text-[#D9480F] font-semibold'
                    : 'text-neutral-700 hover:bg-neutral-50'
                }`}
              >
                {item.label}
                {showCount ? ` (${toBengaliDigits(wishlistCount)})` : ''}
              </a>
            );
          })}

          <a
            href="/account"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('account');
              setMobileMenuOpen(false);
            }}
            className={`block w-full text-left px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
              activeView === 'account'
                ? 'bg-orange-50 text-[#D9480F] font-semibold'
                : 'text-[#D9480F] hover:bg-neutral-50'
            }`}
          >
            {user ? `আমার অ্যাকাউন্ট (${accountLabel})` : 'লগইন / রেজিস্টার'}
          </a>

          <div className="pt-2 mt-2 border-t border-neutral-100 space-y-1">
            <p className="px-3 py-1 text-[11px] font-semibold text-neutral-400">
              অ্যাডমিন পোর্টাল
            </p>
            <a
              href="/site-admin"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('site_admin');
                setMobileMenuOpen(false);
              }}
              className="block w-full text-left px-3 py-2 rounded-md text-xs text-neutral-600 hover:bg-neutral-50"
            >
              সাইট এডমিন প্যানেল (/site-admin)
            </a>
            <a
              href="/godown-admin"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('godown_admin');
                setMobileMenuOpen(false);
              }}
              className="block w-full text-left px-3 py-2 rounded-md text-xs text-neutral-600 hover:bg-neutral-50"
            >
              গোডাউন এডমিন প্যানেল (/godown-admin)
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
