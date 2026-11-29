import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  LogOut,
  Mail,
  Package,
  RefreshCw,
  ShieldCheck,
  User as UserIcon,
  UserPlus,
  Warehouse,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  AppView,
  Order,
  RegistrationFormInput,
  UserProfile,
} from '../types/store';
import {
  DISTRICTS_BN,
  ORDER_STATUS_LABELS,
  formatBDT,
  toBengaliDigits,
  validateLoginForm,
  validateRegistrationForm,
} from '../utils/storeLogic';

interface AccountAuthViewProps {
  user: User | null;
  userProfile: UserProfile | null;
  userOrders: Order[];
  isSiteAdmin: boolean;
  isGodownAdmin: boolean;
  initialMode?: 'register' | 'login';
  onRegisterWithEmail: (input: RegistrationFormInput) => Promise<{ ok: boolean; errorBn?: string }>;
  onLoginWithEmail: (email: string, password: string) => Promise<{ ok: boolean; errorBn?: string }>;
  onSignInWithGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onResendVerification: () => Promise<void>;
  onRefreshVerification: () => Promise<void>;
  onSaveProfile: (profile: {
    displayName: string;
    phone: string;
    district: string;
    address: string;
    bikeModel: string;
  }) => Promise<void>;
  onTrackOrder: (orderNumber: string) => void;
  onNavigate: (view: AppView) => void;
}

export function AccountAuthView({
  user,
  userProfile,
  userOrders,
  isSiteAdmin,
  isGodownAdmin,
  initialMode = 'register',
  onRegisterWithEmail,
  onLoginWithEmail,
  onSignInWithGoogle,
  onSignOut,
  onResendVerification,
  onRefreshVerification,
  onSaveProfile,
  onTrackOrder,
  onNavigate,
}: AccountAuthViewProps) {
  const [authTab, setAuthTab] = useState<'register' | 'login'>(initialMode);
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Registration Form State
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regDistrict, setRegDistrict] = useState('ঢাকা');
  const [regAddress, setRegAddress] = useState('');
  const [regBikeModel, setRegBikeModel] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regErrors, setRegErrors] = useState<Record<string, string>>({});

  // Login Form State
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginErrors, setLoginErrors] = useState<Record<string, string>>({});

  // Logged-In Profile Editor State
  const [profName, setProfName] = useState(userProfile?.displayName || user?.displayName || '');
  const [profPhone, setProfPhone] = useState(userProfile?.phone || '');
  const [profDistrict, setProfDistrict] = useState(userProfile?.district || 'ঢাকা');
  const [profAddress, setProfAddress] = useState(userProfile?.address || '');
  const [profBikeModel, setProfBikeModel] = useState(userProfile?.bikeModel || '');
  const [profileSaved, setProfileSaved] = useState(false);

  useEffect(() => {
    if (userProfile) {
      setProfName(userProfile.displayName || user?.displayName || '');
      setProfPhone(userProfile.phone || '');
      setProfDistrict(userProfile.district || 'ঢাকা');
      setProfAddress(userProfile.address || '');
      setProfBikeModel(userProfile.bikeModel || '');
    } else if (user) {
      setProfName(user.displayName || '');
    }
  }, [userProfile, user]);

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const payload: RegistrationFormInput = {
      displayName: regName.trim(),
      email: regEmail.trim(),
      password: regPassword,
      confirmPassword: regConfirmPassword,
      phone: regPhone.trim(),
      district: regDistrict,
      address: regAddress.trim(),
      bikeModel: regBikeModel.trim(),
    };
    const errs = validateRegistrationForm(payload);
    setRegErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      const res = await onRegisterWithEmail(payload);
      if (!res.ok && res.errorBn) {
        setAuthError(res.errorBn);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const errs = validateLoginForm({ email: loginEmail, password: loginPassword });
    setLoginErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      const res = await onLoginWithEmail(loginEmail.trim(), loginPassword);
      if (!res.ok && res.errorBn) {
        setAuthError(res.errorBn);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSaveProfile({
        displayName: profName.trim(),
        phone: profPhone.replace(/[\s-]/g, ''),
        district: profDistrict,
        address: profAddress.trim(),
        bikeModel: profBikeModel.trim(),
      });
      setProfileSaved(true);
      window.setTimeout(() => setProfileSaved(false), 2500);
    } finally {
      setSubmitting(false);
    }
  };

  // LOGGED-OUT VIEW: Registration & Login Tabs
  if (!user) {
    return (
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <div className="mb-8">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#141619]">
            গ্রাহক অ্যাকাউন্ট রেজিস্ট্রেশন ও লগইন
          </h1>
          <p className="text-sm text-neutral-600 mt-1.5">
            নিজের অ্যাকাউন্ট তৈরি করে সরাসরি অর্ডার করুন, ডেলিভারি ঠিকানা সংরক্ষণ রাখুন এবং সব অর্ডার এক জায়গা থেকে ট্র্যাক করুন।
          </p>
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
          {/* Mode Switcher */}
          <div
            role="tablist"
            aria-label="অ্যাকাউন্ট মোড নির্বাচন"
            className="grid grid-cols-2 border-b border-neutral-200 bg-[#F8F9FA]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={authTab === 'register'}
              onClick={() => {
                setAuthTab('register');
                setAuthError(null);
              }}
              className={`py-3.5 px-4 text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer border-b-2 ${
                authTab === 'register'
                  ? 'bg-white text-[#141619] border-[#C81E1E]'
                  : 'text-neutral-500 border-transparent hover:text-[#141619]'
              }`}
            >
              <UserPlus className="w-4 h-4" aria-hidden="true" />
              <span>নতুন রেজিস্ট্রেশন</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={authTab === 'login'}
              onClick={() => {
                setAuthTab('login');
                setAuthError(null);
              }}
              className={`py-3.5 px-4 text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer border-b-2 ${
                authTab === 'login'
                  ? 'bg-white text-[#141619] border-[#C81E1E]'
                  : 'text-neutral-500 border-transparent hover:text-[#141619]'
              }`}
            >
              <UserIcon className="w-4 h-4" aria-hidden="true" />
              <span>অ্যাকাউন্ট লগইন</span>
            </button>
          </div>

          <div className="p-6 sm:p-8">
            {authError && (
              <div
                role="alert"
                className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 text-xs sm:text-sm text-[#B91C1C] flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{authError}</span>
              </div>
            )}

            {authTab === 'register' ? (
              <form onSubmit={handleRegisterSubmit} className="space-y-4" noValidate>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="reg-name"
                      className="block text-xs font-medium text-neutral-700 mb-1"
                    >
                      আপনার পূর্ণ নাম *
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="যেমন: তানভীর আহমেদ"
                      className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#141619]"
                    />
                    {regErrors.displayName && (
                      <p className="mt-1 text-xs text-[#B91C1C]">{regErrors.displayName}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="reg-phone"
                      className="block text-xs font-medium text-neutral-700 mb-1"
                    >
                      মোবাইল নম্বর (বাংলাদেশ) *
                    </label>
                    <input
                      id="reg-phone"
                      type="tel"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="01712345678"
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-neutral-300 rounded-lg focus:outline-none focus:border-[#141619]"
                    />
                    {regErrors.phone && (
                      <p className="mt-1 text-xs text-[#B91C1C]">{regErrors.phone}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="reg-email"
                      className="block text-xs font-medium text-neutral-700 mb-1"
                    >
                      ইমেইল ঠিকানা *
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#141619]"
                    />
                    {regErrors.email && (
                      <p className="mt-1 text-xs text-[#B91C1C]">{regErrors.email}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="reg-bike"
                      className="block text-xs font-medium text-neutral-700 mb-1"
                    >
                      আপনার মোটরসাইকেলের মডেল (ঐচ্ছিক)
                    </label>
                    <input
                      id="reg-bike"
                      type="text"
                      value={regBikeModel}
                      onChange={(e) => setRegBikeModel(e.target.value)}
                      placeholder="যেমন: Yamaha R15 V4"
                      className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#141619]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label
                      htmlFor="reg-district"
                      className="block text-xs font-medium text-neutral-700 mb-1"
                    >
                      জেলা *
                    </label>
                    <select
                      id="reg-district"
                      value={regDistrict}
                      onChange={(e) => setRegDistrict(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white focus:outline-none focus:border-[#141619]"
                    >
                      {DISTRICTS_BN.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                    {regErrors.district && (
                      <p className="mt-1 text-xs text-[#B91C1C]">{regErrors.district}</p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="reg-address"
                      className="block text-xs font-medium text-neutral-700 mb-1"
                    >
                      হোম ডেলিভারি ঠিকানা *
                    </label>
                    <input
                      id="reg-address"
                      type="text"
                      value={regAddress}
                      onChange={(e) => setRegAddress(e.target.value)}
                      placeholder="বাসা/ফ্ল্যাট নং, রোড নং, থানা ও এলাকা"
                      className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#141619]"
                    />
                    {regErrors.address && (
                      <p className="mt-1 text-xs text-[#B91C1C]">{regErrors.address}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="reg-password"
                      className="block text-xs font-medium text-neutral-700 mb-1"
                    >
                      পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর) *
                    </label>
                    <input
                      id="reg-password"
                      type="password"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#141619]"
                    />
                    {regErrors.password && (
                      <p className="mt-1 text-xs text-[#B91C1C]">{regErrors.password}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="reg-confirm-password"
                      className="block text-xs font-medium text-neutral-700 mb-1"
                    >
                      পাসওয়ার্ড নিশ্চিত করুন *
                    </label>
                    <input
                      id="reg-confirm-password"
                      type="password"
                      value={regConfirmPassword}
                      onChange={(e) => setRegConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#141619]"
                    />
                    {regErrors.confirmPassword && (
                      <p className="mt-1 text-xs text-[#B91C1C]">
                        {regErrors.confirmPassword}
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 px-4 bg-[#C81E1E] text-white text-sm font-semibold rounded-lg hover:bg-[#9B1C1C] transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'অ্যাকাউন্ট তৈরি হচ্ছে...' : 'অ্যাকাউন্ট রেজিস্টার করুন'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleLoginSubmit} className="space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-medium text-neutral-700 mb-1"
                  >
                    ইমেইল ঠিকানা *
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#141619]"
                  />
                  {loginErrors.email && (
                    <p className="mt-1 text-xs text-[#B91C1C]">{loginErrors.email}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-medium text-neutral-700 mb-1"
                  >
                    পাসওয়ার্ড *
                  </label>
                  <input
                    id="login-password"
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#141619]"
                  />
                  {loginErrors.password && (
                    <p className="mt-1 text-xs text-[#B91C1C]">{loginErrors.password}</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 px-4 bg-[#141619] text-white text-sm font-semibold rounded-lg hover:bg-[#C81E1E] transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'লগইন হচ্ছে...' : 'অ্যাকাউন্টে লগইন করুন'}
                </button>
              </form>
            )}

            {/* Divider & Google One-Click Auth */}
            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-neutral-200" />
              <span className="text-xs text-neutral-500">অথবা এক ক্লিকে</span>
              <div className="h-px flex-1 bg-neutral-200" />
            </div>

            <button
              type="button"
              onClick={() => void onSignInWithGoogle()}
              className="w-full py-3 px-4 bg-white border border-neutral-300 text-[#141619] text-sm font-semibold rounded-lg hover:bg-neutral-50 transition-colors cursor-pointer"
            >
              গুগল অ্যাকাউন্ট দিয়ে দ্রুত রেজিস্টার / লগইন করুন
            </button>
          </div>
        </div>
      </section>
    );
  }

  // LOGGED-IN VIEW: Customer Account, Saved Delivery Profile & Personal Orders
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Top Account Summary Bar */}
      <div className="bg-white border border-neutral-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-neutral-500">নিবন্ধিত গ্রাহক অ্যাকাউন্ট</p>
          <h1 className="font-display text-2xl font-bold text-[#141619] mt-0.5">
            {userProfile?.displayName || user.displayName || 'গ্রাহক'}
          </h1>
          <p className="text-xs text-neutral-600 mt-1 flex items-center gap-2 flex-wrap">
            <span>{user.email}</span>
            <span aria-hidden="true">·</span>
            <span
              className={
                user.emailVerified
                  ? 'text-[#15803D] font-medium'
                  : 'text-[#B45309] font-medium'
              }
            >
              {user.emailVerified ? 'ভেরিফায়েড অ্যাকাউন্ট' : 'ইমেইল ভেরিফিকেশন বাকি'}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isSiteAdmin && (
            <button
              type="button"
              onClick={() => onNavigate('site_admin')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#141619] text-white text-xs font-semibold rounded-lg hover:bg-[#C81E1E] transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>সাইট এডমিন (/site-admin)</span>
            </button>
          )}
          {isGodownAdmin && (
            <button
              type="button"
              onClick={() => onNavigate('godown_admin')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-neutral-100 border border-neutral-300 text-[#141619] text-xs font-semibold rounded-lg hover:bg-neutral-200 transition-colors cursor-pointer"
            >
              <Warehouse className="w-3.5 h-3.5" aria-hidden="true" />
              <span>গোডাউন এডমিন (/godown-admin)</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-neutral-300 text-neutral-700 text-xs font-semibold rounded-lg hover:text-[#B91C1C] hover:border-red-200 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>লগআউট</span>
          </button>
        </div>
      </div>

      {/* Email Verification Prompt for Newly Registered Email/Password Users */}
      {!user.emailVerified && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Mail className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-sm">
              <p className="font-semibold text-[#141619]">
                ক্লাউড সিঙ্কের জন্য আপনার ইমেইল ভেরিফাই করুন
              </p>
              <p className="text-xs text-neutral-700 mt-0.5">
                আপনার ইমেইলে (<span className="font-mono">{user.email}</span>) একটি ভেরিফিকেশন লিংক পাঠানো হয়েছে। লিংকে ক্লিক করে নিচের বাটনে চাপুন।
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void onResendVerification()}
              className="px-3 py-2 text-xs font-semibold bg-white border border-amber-300 text-[#141619] rounded-lg hover:bg-amber-100 cursor-pointer"
            >
              পুনরায় লিংক পাঠান
            </button>
            <button
              type="button"
              onClick={() => void onRefreshVerification()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#141619] text-white rounded-lg hover:bg-[#C81E1E] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>যাচাই চেক করুন</span>
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Saved Delivery Profile Form */}
        <div className="lg:col-span-5 bg-white border border-neutral-200 rounded-xl p-6">
          <h2 className="font-display text-lg font-bold text-[#141619]">
            সংরক্ষিত ডেলিভারি প্রোফাইল
          </h2>
          <p className="text-xs text-neutral-500 mt-1 mb-5">
            এই তথ্য আপনার প্রতিটি অর্ডারের চেকআউটে স্বয়ংক্রিয়ভাবে পূরণ হয়ে যাবে।
          </p>

          <form onSubmit={handleProfileSave} className="space-y-3.5">
            <div>
              <label htmlFor="prof-name" className="block text-xs font-medium text-neutral-700 mb-1">
                পূর্ণ নাম
              </label>
              <input
                id="prof-name"
                type="text"
                value={profName}
                onChange={(e) => setProfName(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#141619]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="prof-phone" className="block text-xs font-medium text-neutral-700 mb-1">
                  মোবাইল নম্বর
                </label>
                <input
                  id="prof-phone"
                  type="tel"
                  value={profPhone}
                  onChange={(e) => setProfPhone(e.target.value)}
                  placeholder="01712345678"
                  className="w-full px-3 py-2 text-sm font-mono border border-neutral-300 rounded-lg focus:outline-none focus:border-[#141619]"
                />
              </div>
              <div>
                <label htmlFor="prof-district" className="block text-xs font-medium text-neutral-700 mb-1">
                  জেলা
                </label>
                <select
                  id="prof-district"
                  value={profDistrict}
                  onChange={(e) => setProfDistrict(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg bg-white focus:outline-none focus:border-[#141619]"
                >
                  {DISTRICTS_BN.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="prof-address" className="block text-xs font-medium text-neutral-700 mb-1">
                ডেলিভারি ঠিকানা
              </label>
              <textarea
                id="prof-address"
                rows={2}
                value={profAddress}
                onChange={(e) => setProfAddress(e.target.value)}
                placeholder="বাসা নং, রোড নং, থানা ও এলাকা"
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#141619]"
              />
            </div>

            <div>
              <label htmlFor="prof-bike" className="block text-xs font-medium text-neutral-700 mb-1">
                আমার মোটরসাইকেল মডেল
              </label>
              <input
                id="prof-bike"
                type="text"
                value={profBikeModel}
                onChange={(e) => setProfBikeModel(e.target.value)}
                placeholder="যেমন: Yamaha R15 V4"
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#141619]"
              />
            </div>

            <div className="pt-2 flex items-center justify-between gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2.5 bg-[#141619] text-white text-xs font-semibold rounded-lg hover:bg-[#C81E1E] transition-colors cursor-pointer"
              >
                {submitting ? 'সংরক্ষণ হচ্ছে...' : 'প্রোফাইল সংরক্ষণ করুন'}
              </button>
              {profileSaved && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D]">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  সংরক্ষিত হয়েছে
                </span>
              )}
            </div>
          </form>
        </div>

        {/* Customer Personal Order History */}
        <div className="lg:col-span-7 bg-white border border-neutral-200 rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-lg font-bold text-[#141619]">
                আমার অর্ডারসমূহ ({toBengaliDigits(userOrders.length)})
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                আপনার অ্যাকাউন্ট থেকে করা প্রতিটি অর্ডারের বর্তমান অবস্থা।
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('shop')}
              className="px-3.5 py-2 bg-[#C81E1E] text-white text-xs font-semibold rounded-lg hover:bg-[#9B1C1C] transition-colors cursor-pointer"
            >
              নতুন অর্ডার করুন
            </button>
          </div>

          {userOrders.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-neutral-200 rounded-lg">
              <Package className="w-8 h-8 mx-auto text-neutral-300 mb-2" aria-hidden="true" />
              <p className="text-sm font-semibold text-[#141619]">
                এখনো কোনো অর্ডার করা হয়নি
              </p>
              <p className="text-xs text-neutral-500 mt-1">
                পার্টস শপ থেকে আপনার প্রয়োজনীয় পার্টস ব্যাগে যোগ করে সহজেই অর্ডার করুন।
              </p>
            </div>
          ) : (
            <div className="divide-y divide-neutral-200">
              {userOrders.map((order) => (
                <div
                  key={order.id}
                  className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-mono text-sm font-bold text-[#141619]">
                        {order.orderNumber}
                      </span>
                      <span className="text-xs font-medium text-neutral-600">
                        · {ORDER_STATUS_LABELS[order.status]}
                      </span>
                    </div>
                    <p className="text-xs text-neutral-500">
                      {order.items.map((it) => `${it.nameBn} × ${toBengaliDigits(it.quantity)}`).join(', ')}
                    </p>
                    <p className="text-xs text-neutral-500">
                      {order.district} · মোট:{' '}
                      <strong className="text-[#141619] tabular-nums">
                        {formatBDT(order.totalAmount)}
                      </strong>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onTrackOrder(order.orderNumber)}
                    className="px-3.5 py-2 text-xs font-semibold border border-neutral-300 text-[#141619] rounded-lg hover:bg-neutral-50 whitespace-nowrap self-start sm:self-center cursor-pointer"
                  >
                    অর্ডার ট্র্যাক করুন
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
