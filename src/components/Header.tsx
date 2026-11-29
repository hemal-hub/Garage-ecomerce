import { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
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
}

const CUSTOMER_NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'shop', label: 'পার্টস শপ' },
  { id: 'wishlist', label: 'পছন্দের তালিকা' },
  { id: 'track', label: 'অর্ডার ট্র্যাকিং' },
  { id: 'chat', label: 'চ্যাট সাপোর্ট' },
];

export function Header({
  activeView,
  onNavigate,
  cartCount,
  wishlistCount,
  onOpenCart,
  user,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const accountLabel = user
    ? `অ্যাকাউন্ট (${user.displayName?.split(' ')[0] || 'আমার'})`
    : 'লগইন / রেজিস্টার';

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-neutral-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('shop');
            setMobileMenuOpen(false);
          }}
          className="font-display text-xl font-bold tracking-tight text-[#141619] hover:text-[#C81E1E] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C81E1E]"
        >
          গতি গ্যারেজ
        </a>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="প্রধান নেভিগেশন"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-neutral-600"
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
                    ? 'text-[#141619] border-[#C81E1E] font-semibold'
                    : 'border-transparent hover:text-[#141619] hover:border-neutral-300'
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
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
              activeView === 'account'
                ? 'text-[#141619] border-[#C81E1E] font-semibold'
                : 'border-transparent hover:text-[#141619] hover:border-neutral-300'
            }`}
          >
            {accountLabel}
          </a>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`শপিং ব্যাগ খুলুন, ${toBengaliDigits(cartCount)}টি পণ্য`}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#141619] text-white text-sm font-medium rounded-lg hover:bg-[#C81E1E] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C81E1E]"
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span>ব্যাগ</span>
            <span className="tabular-nums font-mono text-xs bg-white/15 px-1.5 py-0.5 rounded">
              {toBengaliDigits(cartCount)}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'মেনু বন্ধ করুন' : 'মেনু খুলুন'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden p-2.5 text-neutral-700 hover:text-[#141619] rounded-lg border border-neutral-200 cursor-pointer"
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
        <div className="md:hidden border-t border-neutral-200 bg-white px-4 py-3 space-y-1">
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
                className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-neutral-100 text-[#C81E1E] font-semibold'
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
            className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              activeView === 'account'
                ? 'bg-neutral-100 text-[#C81E1E] font-semibold'
                : 'text-[#C81E1E] hover:bg-neutral-50'
            }`}
          >
            {accountLabel}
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
              className="block w-full text-left px-3 py-2 rounded-lg text-xs text-neutral-600 hover:bg-neutral-50"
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
              className="block w-full text-left px-3 py-2 rounded-lg text-xs text-neutral-600 hover:bg-neutral-50"
            >
              গোডাউন এডমিন প্যানেল (/godown-admin)
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
