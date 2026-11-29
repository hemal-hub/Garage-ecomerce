import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from './firebase';
import {
  INITIAL_CHATS,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_REVIEWS,
  INITIAL_STOCK_TRANSFERS,
} from './data/seedData';
import type {
  AdminRecord,
  AdminRoleType,
  AppView,
  CartItem,
  DeliveryType,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  ProductCategory,
  ProductFilterOptions,
  RegistrationFormInput,
  Review,
  StockTransfer,
  SupportChat,
  UserProfile,
  UserTasteProfile,
} from './types/store';
import {
  buildWishlistDocId,
  calculateCartTotals,
  createEmptyTasteProfile,
  filterProducts,
  generateOrderNumber,
  getPathnameForView,
  getWishlistedProducts,
  parseRouteFromPathname,
  rankProductsByTaste,
  recordTasteSignal,
  togglePreferredBrand,
  togglePreferredCategory,
  toggleWishlistProductIds,
  transferGodownToShop,
} from './utils/storeLogic';
import { Header } from './components/Header';
import { StorefrontView } from './components/StorefrontView';
import { WishlistView } from './components/WishlistView';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { OrderTrackingView } from './components/OrderTrackingView';
import { ChatSupportView } from './components/ChatSupportView';
import { AccountAuthView } from './components/AccountAuthView';
import { SellerDashboardView } from './components/SellerDashboardView';
import { GodownAdminView } from './components/GodownAdminView';

function mapFirebaseAuthErrorBn(code?: string): string {
  switch (code) {
    case 'auth/email-already-in-use':
      return 'এই ইমেইল ঠিকানা দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট তৈরি করা আছে। অনুগ্রহ করে লগইন করুন।';
    case 'auth/invalid-email':
      return 'ইমেইল ঠিকানাটি সঠিক নয়।';
    case 'auth/weak-password':
      return 'পাসওয়ার্ডটি খুবই দুর্বল। কমপক্ষে ৬ অক্ষরের শক্তিশালী পাসওয়ার্ড দিন।';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়। পুনরায় যাচাই করুন।';
    case 'auth/operation-not-allowed':
      return 'এই প্রজেক্টে ইমেইল/পাসওয়ার্ড লগইন এখনো চালু করা হয়নি। Firebase Console → Authentication → Sign-in method থেকে Email/Password চালু করুন, অথবা নিচের গুগল বাটন দিয়ে এক ক্লিকে রেজিস্টার করুন।';
    case 'auth/too-many-requests':
      return 'অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।';
    default:
      return 'অ্যাকাউন্ট প্রক্রিয়া সম্পন্ন হয়নি। অনুগ্রহ করে আবার চেষ্টা করুন।';
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>(() =>
    parseRouteFromPathname(window.location.pathname, window.location.hash)
  );
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [assignedRole, setAssignedRole] = useState<AdminRoleType | null>(null);
  const [adminRecords, setAdminRecords] = useState<AdminRecord[]>([
    {
      uid: 'bootstrapped-owner',
      email: BOOTSTRAPPED_ADMIN_EMAIL,
      role: 'super_admin',
      displayName: 'স্টোর মালিক (সুপার এডমিন)',
      grantedAt: '2026-11-26T08:00:00Z',
    },
  ]);

  // Core Domain State (hydrated with deterministic seed data + live Firestore sync)
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [firestoreProductIds, setFirestoreProductIds] = useState<Set<string>>(
    new Set()
  );
  const [reviews, setReviews] = useState<Review[]>(INITIAL_REVIEWS);
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
  const [chats, setChats] = useState<SupportChat[]>(INITIAL_CHATS);
  const [stockTransfers, setStockTransfers] = useState<StockTransfer[]>(
    INITIAL_STOCK_TRANSFERS
  );
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlistedIds, setWishlistedIds] = useState<string[]>([]);
  const [authPromptToast, setAuthPromptToast] = useState(false);

  // Personalized User Taste Profile (persisted in localStorage + synced to Firestore /users/{uid})
  const [tasteProfile, setTasteProfile] = useState<UserTasteProfile>(() => {
    try {
      const raw = window.localStorage.getItem('goti_garage_taste_v1');
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<UserTasteProfile>;
        return {
          ...createEmptyTasteProfile(),
          ...parsed,
          preferredCategories: Array.isArray(parsed.preferredCategories)
            ? parsed.preferredCategories.slice(0, 6)
            : [],
          preferredBrands: Array.isArray(parsed.preferredBrands)
            ? parsed.preferredBrands.slice(0, 6)
            : [],
          viewedProductIds: Array.isArray(parsed.viewedProductIds)
            ? parsed.viewedProductIds.slice(0, 12)
            : [],
          recentSearches: Array.isArray(parsed.recentSearches)
            ? parsed.recentSearches.slice(0, 8)
            : [],
        };
      }
    } catch {
      // Ignore storage errors
    }
    return createEmptyTasteProfile();
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(
        'goti_garage_taste_v1',
        JSON.stringify(tasteProfile)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [tasteProfile]);

  // UI Control State
  const [filters, setFilters] = useState<ProductFilterOptions>({
    searchQuery: '',
    category: 'all',
    bikeBrand: 'সব ব্র্যান্ড',
    sortBy: 'personalized',
  });
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [trackedOrderNumber, setTrackedOrderNumber] = useState('');
  const [chatPrefill, setChatPrefill] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const isBootstrappedOwner = Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
  );

  const isSiteAdmin =
    isBootstrappedOwner ||
    assignedRole === 'site_admin' ||
    assignedRole === 'super_admin';

  const isGodownAdmin =
    isBootstrappedOwner ||
    assignedRole === 'godown_admin' ||
    assignedRole === 'super_admin';

  const navigateToView = useCallback((nextView: AppView) => {
    setActiveView(nextView);
    const nextPath = getPathnameForView(nextView);
    if (window.location.pathname !== nextPath) {
      window.history.pushState({ view: nextView }, '', nextPath);
    }
  }, []);

  // Sync browser back/forward and hash URL navigation
  useEffect(() => {
    const handleLocationChange = () => {
      setActiveView(
        parseRouteFromPathname(window.location.pathname, window.location.hash)
      );
    };
    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3400);
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeView]);

  // 1. Firebase Auth Listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (!currentUser) {
        setUserProfile(null);
        setAssignedRole(null);
      }
    });
    return () => unsub();
  }, []);

  // 1b. Fetch Authenticated User's Profile & Assigned Admin Role from Firestore
  useEffect(() => {
    if (!authReady || !user) return;
    let active = true;

    const loadUserMeta = async () => {
      try {
        const profSnap = await getDoc(doc(db, 'users', user.uid));
        if (active && profSnap.exists()) {
          const d = profSnap.data();
          const preferredCategories = Array.isArray(d.preferredCategories)
            ? (d.preferredCategories.filter((c: unknown) =>
                ['engine', 'brake', 'chain', 'lighting', 'suspension', 'tire'].includes(
                  String(c)
                )
              ) as ProductCategory[])
            : [];
          const preferredBrands = Array.isArray(d.preferredBrands)
            ? d.preferredBrands.map((b: unknown) => String(b)).slice(0, 6)
            : [];
          const recentViewedIds = Array.isArray(d.recentViewedIds)
            ? d.recentViewedIds.map((id: unknown) => String(id)).slice(0, 12)
            : [];

          setUserProfile({
            uid: user.uid,
            displayName: String(d.displayName || user.displayName || ''),
            email: String(d.email || user.email || ''),
            phone: String(d.phone || ''),
            district: String(d.district || 'ঢাকা'),
            address: String(d.address || ''),
            bikeModel: d.bikeModel ? String(d.bikeModel) : '',
            preferredCategories,
            preferredBrands,
            recentViewedIds,
            createdAt: d.createdAt?.toDate
              ? d.createdAt.toDate().toISOString()
              : new Date().toISOString(),
            updatedAt: d.updatedAt?.toDate
              ? d.updatedAt.toDate().toISOString()
              : new Date().toISOString(),
          });

          // Hydrate cloud-synced taste preferences into active taste engine
          if (
            preferredCategories.length > 0 ||
            preferredBrands.length > 0 ||
            recentViewedIds.length > 0
          ) {
            setTasteProfile((prev) => ({
              ...prev,
              preferredCategories:
                preferredCategories.length > 0
                  ? preferredCategories
                  : prev.preferredCategories,
              preferredBrands:
                preferredBrands.length > 0 ? preferredBrands : prev.preferredBrands,
              viewedProductIds:
                recentViewedIds.length > 0
                  ? Array.from(
                      new Set([...recentViewedIds, ...prev.viewedProductIds])
                    ).slice(0, 12)
                  : prev.viewedProductIds,
            }));
          }
        }
      } catch (err) {
        console.warn('Could not fetch user profile:', err);
      }

      try {
        const roleSnap = await getDoc(doc(db, 'admins', user.uid));
        if (active && roleSnap.exists()) {
          const role = roleSnap.data().role;
          if (
            role === 'site_admin' ||
            role === 'godown_admin' ||
            role === 'super_admin'
          ) {
            setAssignedRole(role);
          }
        } else if (active) {
          setAssignedRole(null);
        }
      } catch {
        if (active) setAssignedRole(null);
      }
    };

    void loadUserMeta();
    return () => {
      active = false;
    };
  }, [authReady, user]);

  // 1c. Sync Admin Allowlist for Bootstrapped Owner
  useEffect(() => {
    if (!authReady || !isBootstrappedOwner) return;
    const unsub = onSnapshot(
      collection(db, 'admins'),
      (snap) => {
        const liveAdmins: AdminRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            uid: d.id,
            email: String(data.email || ''),
            role: (data.role || 'site_admin') as AdminRoleType,
            displayName: data.displayName ? String(data.displayName) : undefined,
            grantedAt: data.grantedAt?.toDate
              ? data.grantedAt.toDate().toISOString()
              : new Date().toISOString(),
          };
        });
        setAdminRecords([
          {
            uid: 'bootstrapped-owner',
            email: BOOTSTRAPPED_ADMIN_EMAIL,
            role: 'super_admin',
            displayName: 'স্টোর মালিক (সুপার এডমিন)',
            grantedAt: '2026-11-26T08:00:00Z',
          },
          ...liveAdmins,
        ]);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'admins');
      }
    );
    return () => unsub();
  }, [authReady, isBootstrappedOwner]);

  // 2. Sync Public Products Catalog (Dual Stock: Shop + Godown) & Auto-Seed when Verified Site Admin Logs In
  useEffect(() => {
    const productsQuery = isBootstrappedOwner
      ? collection(db, 'products')
      : query(collection(db, 'products'), where('isActive', '==', true));

    const unsub = onSnapshot(
      productsQuery,
      (snapshot) => {
        if (snapshot.empty) {
          if (isSiteAdmin) {
            void seedInitialProductsToFirestore();
          }
          return;
        }
        const liveIds = new Set<string>();
        const seedById = new Map(INITIAL_PRODUCTS.map((p) => [p.id, p]));
        const liveProducts: Product[] = snapshot.docs.map((d) => {
          liveIds.add(d.id);
          const data = d.data();
          const seedFallback = seedById.get(d.id);
          return {
            id: d.id,
            sku: String(data.sku || ''),
            nameBn: String(data.nameBn || ''),
            brand: String(data.brand || ''),
            category: data.category || 'engine',
            compatibleBikes: Array.isArray(data.compatibleBikes)
              ? data.compatibleBikes
              : [],
            price: Number(data.price || 0),
            originalPrice: data.originalPrice
              ? Number(data.originalPrice)
              : undefined,
            stock: Number(data.stock ?? 0),
            godownStock:
              data.godownStock !== undefined
                ? Number(data.godownStock)
                : seedFallback?.godownStock ?? 30,
            lowStockThreshold: Number(data.lowStockThreshold ?? 5),
            godownLowStockThreshold: Number(
              data.godownLowStockThreshold ?? seedFallback?.godownLowStockThreshold ?? 15
            ),
            rackLocation: data.rackLocation
              ? String(data.rackLocation)
              : seedFallback?.rackLocation || 'র‍্যাক A-01',
            warrantyBn: String(data.warrantyBn || ''),
            originBn: String(data.originBn || ''),
            descriptionBn: String(data.descriptionBn || ''),
            imageUrl: data.imageUrl ? String(data.imageUrl) : undefined,
            svgVariant: data.svgVariant || undefined,
            isActive: Boolean(data.isActive),
            updatedAt: data.updatedAt?.toDate
              ? data.updatedAt.toDate().toISOString()
              : new Date().toISOString(),
          };
        });
        setFirestoreProductIds(liveIds);
        setProducts(liveProducts);
      },
      (error) => {
        console.warn('Products snapshot fallback to seed catalog:', error.message);
      }
    );

    return () => unsub();
  }, [isBootstrappedOwner, isSiteAdmin]);

  async function seedInitialProductsToFirestore() {
    for (const item of INITIAL_PRODUCTS) {
      const payload: Record<string, unknown> = {
        sku: item.sku,
        nameBn: item.nameBn,
        brand: item.brand,
        category: item.category,
        compatibleBikes: item.compatibleBikes,
        price: item.price,
        stock: item.stock,
        godownStock: item.godownStock,
        lowStockThreshold: item.lowStockThreshold,
        godownLowStockThreshold: item.godownLowStockThreshold,
        rackLocation: item.rackLocation || 'র‍্যাক A-01',
        warrantyBn: item.warrantyBn,
        originBn: item.originBn,
        descriptionBn: item.descriptionBn,
        isActive: item.isActive,
        updatedAt: serverTimestamp(),
      };
      if (item.originalPrice) payload.originalPrice = item.originalPrice;
      if (item.imageUrl) payload.imageUrl = item.imageUrl;
      if (item.svgVariant) payload.svgVariant = item.svgVariant;

      try {
        await setDoc(doc(db, 'products', item.id), payload);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `products/${item.id}`);
      }
    }
  }

  // 3. Sync Product Reviews
  useEffect(() => {
    const reviewsQuery = query(
      collection(db, 'reviews'),
      where('rating', '>=', 1),
      where('rating', '<=', 5)
    );
    const unsub = onSnapshot(
      reviewsQuery,
      (snapshot) => {
        if (snapshot.empty) return;
        const liveReviews: Review[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            productId: String(data.productId || ''),
            userId: String(data.userId || ''),
            userName: String(data.userName || ''),
            bikeModel: String(data.bikeModel || ''),
            rating: Number(data.rating || 5),
            comment: String(data.comment || ''),
            verifiedPurchase: Boolean(data.verifiedPurchase),
            createdAt: data.createdAt?.toDate
              ? data.createdAt.toDate().toISOString()
              : new Date().toISOString(),
          };
        });
        setReviews([...liveReviews, ...INITIAL_REVIEWS]);
      },
      (error) => {
        console.warn('Reviews listener fallback:', error.message);
      }
    );
    return () => unsub();
  }, []);

  // 4. Sync Authenticated User Orders (or All Orders for Bootstrapped Owner)
  useEffect(() => {
    if (!authReady || !user) return;

    const ordersQuery = isBootstrappedOwner
      ? collection(db, 'orders')
      : query(collection(db, 'orders'), where('userId', '==', user.uid));

    const unsub = onSnapshot(
      ordersQuery,
      (snapshot) => {
        const liveOrders: Order[] = snapshot.docs.map((d) => {
          const data = d.data();
          const deliveryType =
            data.deliveryType === 'standard' ? 'standard' : 'express';
          return {
            id: d.id,
            orderNumber: String(data.orderNumber || ''),
            userId: String(data.userId || ''),
            customerName: String(data.customerName || ''),
            phone: String(data.phone || ''),
            district: String(data.district || ''),
            address: String(data.address || ''),
            deliveryType,
            paymentMethod: data.paymentMethod || 'cod',
            paymentStatus: data.paymentStatus || 'cod_pending',
            paymentRef: String(data.paymentRef || ''),
            subtotal: Number(data.subtotal || 0),
            shippingFee: Number(data.shippingFee || 0),
            totalAmount: Number(data.totalAmount || 0),
            status: data.status || 'confirmed',
            items: Array.isArray(data.items) ? data.items : [],
            courierName:
              deliveryType === 'express'
                ? 'গতি এক্সপ্রেস রাইডার'
                : 'স্টেডফাস্ট পার্সেল সার্ভিস',
            estimatedDeliveryBn:
              deliveryType === 'express'
                ? '২৪ ঘণ্টার মধ্যে'
                : '২–৩ কর্মদিবসের মধ্যে',
            createdAt: data.createdAt?.toDate
              ? data.createdAt.toDate().toISOString()
              : new Date().toISOString(),
            updatedAt: data.updatedAt?.toDate
              ? data.updatedAt.toDate().toISOString()
              : new Date().toISOString(),
          };
        });
        setOrders([...liveOrders, ...INITIAL_ORDERS]);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'orders');
      }
    );

    return () => unsub();
  }, [authReady, user, isBootstrappedOwner]);

  // 5. Sync Authenticated Support Chats
  useEffect(() => {
    if (!authReady || !user) return;

    const chatsQuery = isBootstrappedOwner
      ? collection(db, 'supportChats')
      : query(collection(db, 'supportChats'), where('userId', '==', user.uid));

    const unsub = onSnapshot(
      chatsQuery,
      async (snapshot) => {
        if (snapshot.empty) return;
        const loadedChats: SupportChat[] = [];
        for (const chatDoc of snapshot.docs) {
          const cData = chatDoc.data();
          let messages = INITIAL_CHATS[0].messages;
          try {
            const msgQuery = isBootstrappedOwner
              ? collection(db, 'supportChats', chatDoc.id, 'messages')
              : query(
                  collection(db, 'supportChats', chatDoc.id, 'messages'),
                  where('chatId', '==', user.uid)
                );
            const msgSnap = await getDocs(msgQuery);
            if (!msgSnap.empty) {
              messages = msgSnap.docs
                .map((m) => {
                  const md = m.data();
                  return {
                    id: m.id,
                    chatId: String(md.chatId || chatDoc.id),
                    senderId: String(md.senderId || ''),
                    senderRole: (md.senderRole === 'seller'
                      ? 'seller'
                      : 'customer') as 'customer' | 'seller',
                    senderName: String(md.senderName || ''),
                    text: String(md.text || ''),
                    createdAt: md.createdAt?.toDate
                      ? md.createdAt.toDate().toISOString()
                      : new Date().toISOString(),
                  };
                })
                .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
            }
          } catch (err) {
            console.warn('Could not load chat messages:', err);
          }

          loadedChats.push({
            id: chatDoc.id,
            userId: String(cData.userId || ''),
            customerName: String(cData.customerName || 'গ্রাহক'),
            topic: String(cData.topic || 'সাধারণ সহায়তা'),
            orderNumber: cData.orderNumber ? String(cData.orderNumber) : undefined,
            status: cData.status === 'resolved' ? 'resolved' : 'open',
            lastMessage: String(cData.lastMessage || ''),
            createdAt: cData.createdAt?.toDate
              ? cData.createdAt.toDate().toISOString()
              : new Date().toISOString(),
            updatedAt: cData.updatedAt?.toDate
              ? cData.updatedAt.toDate().toISOString()
              : new Date().toISOString(),
            messages,
          });
        }
        setChats([...loadedChats, ...INITIAL_CHATS]);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'supportChats');
      }
    );

    return () => unsub();
  }, [authReady, user, isBootstrappedOwner]);

  // 6. Sync Authenticated User's Wishlist from Firestore
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setWishlistedIds([]);
      return;
    }

    const wishlistQuery = query(
      collection(db, 'wishlists'),
      where('userId', '==', user.uid)
    );

    const unsub = onSnapshot(
      wishlistQuery,
      (snapshot) => {
        const docs = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              productId: String(data.productId || ''),
              createdAtMs: data.createdAt?.toMillis
                ? data.createdAt.toMillis()
                : 0,
            };
          })
          .filter((item) => Boolean(item.productId))
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setWishlistedIds(docs.map((item) => item.productId));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'wishlists');
      }
    );

    return () => unsub();
  }, [authReady, user]);

  // 7. Sync Stock Transfers Ledger for Verified Admins
  useEffect(() => {
    if (!authReady || !user || (!isSiteAdmin && !isGodownAdmin)) return;

    const transfersQuery = isBootstrappedOwner
      ? collection(db, 'stockTransfers')
      : query(
          collection(db, 'stockTransfers'),
          where('performedBy', '==', user.uid)
        );

    const unsub = onSnapshot(
      transfersQuery,
      (snapshot) => {
        const liveTransfers: StockTransfer[] = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              productId: String(data.productId || ''),
              sku: String(data.sku || ''),
              productNameBn: String(data.productNameBn || ''),
              type: (data.type || 'godown_to_shop') as StockTransfer['type'],
              quantity: Number(data.quantity || 0),
              previousShopStock: Number(data.previousShopStock || 0),
              newShopStock: Number(data.newShopStock || 0),
              previousGodownStock: Number(data.previousGodownStock || 0),
              newGodownStock: Number(data.newGodownStock || 0),
              note: data.note ? String(data.note) : undefined,
              performedBy: String(data.performedBy || ''),
              performedByName: String(data.performedByName || 'অ্যাডমিন'),
              createdAt: data.createdAt?.toDate
                ? data.createdAt.toDate().toISOString()
                : new Date().toISOString(),
            };
          })
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

        setStockTransfers([...liveTransfers, ...INITIAL_STOCK_TRANSFERS]);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'stockTransfers');
      }
    );

    return () => unsub();
  }, [authReady, user, isSiteAdmin, isGodownAdmin, isBootstrappedOwner]);

  // Auth Actions (Email/Password Registration + Login + Google One-Click)
  const handleRegisterWithEmail = async (
    input: RegistrationFormInput
  ): Promise<{ ok: boolean; errorBn?: string }> => {
    try {
      const cred = await createUserWithEmailAndPassword(
        auth,
        input.email.trim(),
        input.password
      );
      await updateProfile(cred.user, { displayName: input.displayName.trim() });

      const cleanPhone = input.phone.replace(/[\s-]/g, '');
      const nowIso = new Date().toISOString();
      setUserProfile({
        uid: cred.user.uid,
        displayName: input.displayName.trim(),
        email: input.email.trim(),
        phone: cleanPhone,
        district: input.district,
        address: input.address.trim(),
        bikeModel: input.bikeModel?.trim() || '',
        createdAt: nowIso,
        updatedAt: nowIso,
      });

      try {
        await sendEmailVerification(cred.user);
      } catch (verifyErr) {
        console.warn('Could not send verification email:', verifyErr);
      }

      setAuthPromptToast(false);
      showToast('অ্যাকাউন্ট সফলভাবে রেজিস্টার হয়েছে! ভেরিফিকেশন ইমেইল পাঠানো হয়েছে।');
      return { ok: true };
    } catch (error: unknown) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: string }).code)
          : undefined;
      return { ok: false, errorBn: mapFirebaseAuthErrorBn(code) };
    }
  };

  const handleLoginWithEmail = async (
    email: string,
    password: string
  ): Promise<{ ok: boolean; errorBn?: string }> => {
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      setAuthPromptToast(false);
      showToast('অ্যাকাউন্টে সফলভাবে লগইন হয়েছে।');
      return { ok: true };
    } catch (error: unknown) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: string }).code)
          : undefined;
      return { ok: false, errorBn: mapFirebaseAuthErrorBn(code) };
    }
  };

  const handleSignInWithGoogle = async () => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      setAuthPromptToast(false);
      // Ensure baseline UserProfile document exists for verified Google users
      if (cred.user.emailVerified) {
        const ref = doc(db, 'users', cred.user.uid);
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          await setDoc(ref, {
            displayName: (cred.user.displayName || 'গ্রাহক').slice(0, 80),
            email: (cred.user.email || '').slice(0, 120),
            district: 'ঢাকা',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }
      showToast('গুগল অ্যাকাউন্টে সফলভাবে লগইন হয়েছে।');
    } catch (error) {
      console.error('Sign in cancelled or failed:', error);
      showToast('লগইন সম্পন্ন হয়নি। অনুগ্রহ করে আবার চেষ্টা করুন।');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setWishlistedIds([]);
    setUserProfile(null);
    setAssignedRole(null);
    showToast('সফলভাবে লগআউট করা হয়েছে।');
  };

  const handleResendVerification = async () => {
    if (!auth.currentUser) return;
    try {
      await sendEmailVerification(auth.currentUser);
      showToast('ভেরিফিকেশন ইমেইল পুনরায় পাঠানো হয়েছে।');
    } catch {
      showToast('কিছুক্ষণ পর আবার ভেরিফিকেশন ইমেইল পাঠানোর চেষ্টা করুন।');
    }
  };

  const handleRefreshVerification = async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    const refreshed = auth.currentUser;
    setUser(refreshed ? ({ ...refreshed } as User) : null);
    if (refreshed?.emailVerified) {
      // Persist pending local delivery profile into Firestore once email is verified
      if (userProfile) {
        await handleSaveUserProfile({
          displayName: userProfile.displayName,
          phone: userProfile.phone,
          district: userProfile.district,
          address: userProfile.address,
          bikeModel: userProfile.bikeModel || '',
        });
      }
      showToast('অভিনন্দন! আপনার ইমেইল ভেরিফায়েড হয়েছে।');
    } else {
      showToast('ইমেইল এখনো ভেরিফাই হয়নি। ইনবক্স বা স্প্যাম ফোল্ডার চেক করুন।');
    }
  };

  const handleSaveUserProfile = async (input: {
    displayName: string;
    phone: string;
    district: string;
    address: string;
    bikeModel: string;
  }) => {
    if (!user) return;
    const nowIso = new Date().toISOString();
    const nextProfile: UserProfile = {
      uid: user.uid,
      displayName: input.displayName.slice(0, 80),
      email: (user.email || '').slice(0, 120),
      phone: input.phone.slice(0, 15),
      district: input.district.slice(0, 50),
      address: input.address.slice(0, 250),
      bikeModel: input.bikeModel.slice(0, 60),
      createdAt: userProfile?.createdAt || nowIso,
      updatedAt: nowIso,
    };
    setUserProfile(nextProfile);

    if (user.emailVerified) {
      try {
        const ref = doc(db, 'users', user.uid);
        const existingSnap = await getDoc(ref);
        if (existingSnap.exists()) {
          await updateDoc(ref, {
            displayName: nextProfile.displayName,
            email: nextProfile.email,
            phone: nextProfile.phone,
            district: nextProfile.district,
            address: nextProfile.address,
            bikeModel: nextProfile.bikeModel || '',
            preferredCategories: tasteProfile.preferredCategories.slice(0, 6),
            preferredBrands: tasteProfile.preferredBrands.slice(0, 6),
            recentViewedIds: tasteProfile.viewedProductIds.slice(0, 12),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            displayName: nextProfile.displayName,
            email: nextProfile.email,
            phone: nextProfile.phone,
            district: nextProfile.district,
            address: nextProfile.address,
            bikeModel: nextProfile.bikeModel || '',
            preferredCategories: tasteProfile.preferredCategories.slice(0, 6),
            preferredBrands: tasteProfile.preferredBrands.slice(0, 6),
            recentViewedIds: tasteProfile.viewedProductIds.slice(0, 12),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
      }
    }

    showToast('আপনার ডেলিভারি প্রোফাইল সংরক্ষিত হয়েছে।');
  };

  // Sync bounded taste preferences to Firestore for verified logged-in users
  const persistTasteToCloud = useCallback(
    async (nextTaste: UserTasteProfile) => {
      if (!user || !user.emailVerified) return;
      try {
        const ref = doc(db, 'users', user.uid);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          await updateDoc(ref, {
            preferredCategories: nextTaste.preferredCategories.slice(0, 6),
            preferredBrands: nextTaste.preferredBrands.slice(0, 6),
            recentViewedIds: nextTaste.viewedProductIds.slice(0, 12),
            updatedAt: serverTimestamp(),
          });
        }
      } catch {
        // Non-blocking background sync; local taste profile remains active
      }
    },
    [user]
  );

  const handleSelectProduct = (product: Product) => {
    setSelectedProductId(product.id);
    setTasteProfile((prev) => {
      const next = recordTasteSignal(prev, { type: 'view', product });
      void persistTasteToCloud(next);
      return next;
    });
  };

  const handleCategorySelect = (category: ProductCategory | 'all') => {
    setFilters((prev) => ({ ...prev, category }));
    if (category !== 'all') {
      setTasteProfile((prev) =>
        recordTasteSignal(prev, { type: 'category', category })
      );
    }
  };

  const handleTogglePreferredCategory = (category: ProductCategory) => {
    setTasteProfile((prev) => {
      const next = togglePreferredCategory(prev, category);
      void persistTasteToCloud(next);
      return next;
    });
    setFilters((prev) => ({ ...prev, sortBy: 'personalized' }));
  };

  const handleTogglePreferredBrand = (brand: string) => {
    setTasteProfile((prev) => {
      const next = togglePreferredBrand(prev, brand);
      void persistTasteToCloud(next);
      return next;
    });
    setFilters((prev) => ({ ...prev, sortBy: 'personalized' }));
  };

  const handleResetTaste = () => {
    const empty = createEmptyTasteProfile();
    setTasteProfile(empty);
    void persistTasteToCloud(empty);
    showToast('আপনার রুচি ও পছন্দ রিসেট করা হয়েছে।');
  };

  const handleHeaderSearchChange = (value: string) => {
    setFilters((prev) => ({ ...prev, searchQuery: value }));
  };

  const handleHeaderSearchSubmit = (value: string) => {
    const trimmed = value.trim();
    setFilters((prev) => ({ ...prev, searchQuery: value }));
    if (trimmed.length >= 2) {
      setTasteProfile((prev) =>
        recordTasteSignal(prev, { type: 'search', query: trimmed })
      );
    }
    if (activeView !== 'shop' && activeView !== 'account') {
      navigateToView('shop');
    }
    window.setTimeout(() => {
      const el = document.getElementById('parts-catalog');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  // Wishlist Toggle Action (Logged-in Users Only, Persisted to Firestore)
  const handleToggleWishlist = async (product: Product) => {
    if (!user) {
      setAuthPromptToast(true);
      showToast('পছন্দের তালিকায় পার্টস সংরক্ষণ করতে অনুগ্রহ করে লগইন করুন।');
      return;
    }

    const { nextIds, added } = toggleWishlistProductIds(wishlistedIds, product.id);
    const wishlistDocId = buildWishlistDocId(user.uid, product.id);
    setWishlistedIds(nextIds);

    if (added) {
      setTasteProfile((prev) =>
        recordTasteSignal(prev, { type: 'wishlist', product })
      );
    }

    if (user.emailVerified) {
      try {
        if (added) {
          await setDoc(doc(db, 'wishlists', wishlistDocId), {
            userId: user.uid,
            productId: product.id,
            createdAt: serverTimestamp(),
          });
        } else {
          await deleteDoc(doc(db, 'wishlists', wishlistDocId));
        }
      } catch (error) {
        setWishlistedIds(wishlistedIds);
        handleFirestoreError(
          error,
          added ? OperationType.CREATE : OperationType.DELETE,
          `wishlists/${wishlistDocId}`
        );
      }
    }

    showToast(
      added
        ? `"${product.nameBn}" পছন্দের তালিকায় সংরক্ষিত হয়েছে।`
        : `"${product.nameBn}" পছন্দের তালিকা থেকে সরানো হয়েছে।`
    );
  };

  // Cart Actions (strictly bounded by Shop Stock)
  const handleAddToCart = (product: Product, quantity: number) => {
    if (product.stock <= 0) return;
    setTasteProfile((prev) => recordTasteSignal(prev, { type: 'cart', product }));
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? {
                ...item,
                product,
                quantity: Math.min(product.stock, item.quantity + quantity),
              }
            : item
        );
      }
      return [...prev, { product, quantity: Math.min(product.stock, quantity) }];
    });
    showToast(`"${product.nameBn}" আপনার ব্যাগে যোগ হয়েছে।`);
  };

  const handleUpdateCartQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((item) => item.product.id !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId
          ? { ...item, quantity: Math.min(item.product.stock, quantity) }
          : item
      )
    );
  };

  const handleRemoveCartItem = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  // Place Order Action (Customer Account Linked + Deducts from Shop Stock)
  const handlePlaceOrder = async (payload: {
    customerName: string;
    phone: string;
    district: string;
    address: string;
    deliveryType: DeliveryType;
    paymentMethod: PaymentMethod;
    paymentRef: string;
  }): Promise<Order> => {
    const totals = calculateCartTotals(cart, payload.deliveryType);
    const orderNumber = generateOrderNumber();
    const orderId = `ord-${Date.now()}`;
    const nowIso = new Date().toISOString();
    const paymentStatus =
      payload.paymentMethod === 'cod' ? 'cod_pending' : 'paid';

    const orderItems = cart.map((item) => ({
      productId: item.product.id,
      sku: item.product.sku,
      nameBn: item.product.nameBn,
      brand: item.product.brand,
      price: item.product.price,
      quantity: item.quantity,
    }));

    const newOrder: Order = {
      id: orderId,
      orderNumber,
      userId: user?.uid || 'demo-guest',
      customerName: payload.customerName,
      phone: payload.phone,
      district: payload.district,
      address: payload.address,
      deliveryType: payload.deliveryType,
      paymentMethod: payload.paymentMethod,
      paymentStatus,
      paymentRef: payload.paymentRef,
      subtotal: totals.subtotal,
      shippingFee: totals.shippingFee,
      totalAmount: totals.totalAmount,
      status: 'confirmed',
      items: orderItems,
      courierName:
        payload.deliveryType === 'express'
          ? 'গতি এক্সপ্রেস রাইডার'
          : 'স্টেডফাস্ট পার্সেল সার্ভিস',
      estimatedDeliveryBn:
        payload.deliveryType === 'express'
          ? '২৪ ঘণ্টার মধ্যে'
          : '২–৩ কর্মদিবসের মধ্যে',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    if (user && user.emailVerified) {
      try {
        await setDoc(doc(db, 'orders', orderId), {
          orderNumber: newOrder.orderNumber,
          userId: user.uid,
          customerName: newOrder.customerName,
          phone: newOrder.phone,
          district: newOrder.district,
          address: newOrder.address,
          deliveryType: newOrder.deliveryType,
          paymentMethod: newOrder.paymentMethod,
          paymentStatus: newOrder.paymentStatus,
          paymentRef: newOrder.paymentRef,
          subtotal: newOrder.subtotal,
          shippingFee: newOrder.shippingFee,
          totalAmount: newOrder.totalAmount,
          status: 'confirmed',
          items: orderItems,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
      }
    }

    setOrders((prev) => [
      newOrder,
      ...prev.filter((o) => o.id !== newOrder.id),
    ]);
    // Deduct ordered quantity strictly from Shop Stock (godownStock remains untouched)
    setProducts((prev) =>
      prev.map((p) => {
        const bought = cart.find((c) => c.product.id === p.id);
        if (!bought) return p;
        return { ...p, stock: Math.max(0, p.stock - bought.quantity) };
      })
    );
    setTasteProfile((prev) =>
      cart.reduce(
        (acc, item) =>
          recordTasteSignal(acc, { type: 'purchase', product: item.product }),
        prev
      )
    );
    setCart([]);
    setTrackedOrderNumber(orderNumber);
    return newOrder;
  };

  // Review Submission Action
  const handleSubmitReview = async (input: {
    productId: string;
    userName: string;
    bikeModel: string;
    rating: number;
    comment: string;
  }) => {
    const reviewId = `rev-${Date.now()}`;
    const newReview: Review = {
      id: reviewId,
      productId: input.productId,
      userId: user?.uid || 'demo-guest',
      userName: input.userName,
      bikeModel: input.bikeModel,
      rating: input.rating,
      comment: input.comment,
      verifiedPurchase: true,
      createdAt: new Date().toISOString(),
    };

    if (user && user.emailVerified && firestoreProductIds.has(input.productId)) {
      try {
        await setDoc(doc(db, 'reviews', reviewId), {
          productId: newReview.productId,
          userId: user.uid,
          userName: newReview.userName,
          bikeModel: newReview.bikeModel,
          rating: newReview.rating,
          comment: newReview.comment,
          verifiedPurchase: true,
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `reviews/${reviewId}`);
      }
    }

    setReviews((prev) => [newReview, ...prev.filter((r) => r.id !== reviewId)]);
    showToast('আপনার রিভিউ যুক্ত হয়েছে। ধন্যবাদ!');
  };

  // Cancel Order Action (allowed while confirmed)
  const handleCancelOrder = async (orderId: string) => {
    if (user && user.emailVerified && !orderId.startsWith('ord-demo-')) {
      try {
        await updateDoc(doc(db, 'orders', orderId), {
          status: 'cancelled',
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
      }
    }
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? { ...o, status: 'cancelled', updatedAt: new Date().toISOString() }
          : o
      )
    );
    showToast('অর্ডারটি বাতিল করা হয়েছে।');
  };

  // Customer Send Chat Support Message
  const handleSendCustomerMessage = async (text: string, topic?: string) => {
    const chatId = user?.uid || 'chat-demo-guest';
    const msgId = `msg-${Date.now()}`;
    const nowIso = new Date().toISOString();
    const senderName = userProfile?.displayName || user?.displayName || 'তানভীর আহমেদ';

    const newMsg = {
      id: msgId,
      chatId,
      senderId: user?.uid || 'demo-guest',
      senderRole: 'customer' as const,
      senderName,
      text,
      createdAt: nowIso,
    };

    if (user && user.emailVerified) {
      const existingChat = chats.find((c) => c.id === chatId);
      try {
        if (!existingChat) {
          await setDoc(doc(db, 'supportChats', chatId), {
            userId: user.uid,
            customerName: senderName.slice(0, 80),
            topic: (topic || 'পার্টস ও অর্ডার সহায়তা').slice(0, 120),
            status: 'open',
            lastMessage: text.slice(0, 300),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(doc(db, 'supportChats', chatId), {
            lastMessage: text.slice(0, 300),
            updatedAt: serverTimestamp(),
          });
        }
        await setDoc(doc(db, 'supportChats', chatId, 'messages', msgId), {
          chatId,
          senderId: user.uid,
          senderRole: 'customer',
          senderName: senderName.slice(0, 80),
          text: text.slice(0, 1000),
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.WRITE,
          `supportChats/${chatId}/messages/${msgId}`
        );
      }
    }

    setChats((prev) => {
      const exists = prev.some((c) => c.id === chatId);
      if (!exists) {
        return [
          {
            id: chatId,
            userId: user?.uid || 'demo-guest',
            customerName: senderName,
            topic: topic || 'পার্টস ও অর্ডার সহায়তা',
            status: 'open',
            lastMessage: text,
            createdAt: nowIso,
            updatedAt: nowIso,
            messages: [newMsg],
          },
          ...prev,
        ];
      }
      return prev.map((c) =>
        c.id === chatId
          ? {
              ...c,
              lastMessage: text,
              updatedAt: nowIso,
              messages: [...c.messages, newMsg],
            }
          : c
      );
    });
  };

  // SITE ADMIN Actions (/site-admin — Shop Stock, Catalog, Orders, Chats, Roles)
  const handleSiteAdminUpdateShopStock = async (
    productId: string,
    newShopStock: number,
    newPrice?: number
  ) => {
    const target = products.find((p) => p.id === productId);
    if (!target) return;

    if (isSiteAdmin && firestoreProductIds.has(productId)) {
      try {
        await updateDoc(doc(db, 'products', productId), {
          stock: newShopStock,
          price: newPrice ?? target.price,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `products/${productId}`);
      }
    }

    setProducts((prev) =>
      prev.map((p) =>
        p.id === productId
          ? {
              ...p,
              stock: newShopStock,
              price: newPrice ?? p.price,
              updatedAt: new Date().toISOString(),
            }
          : p
      )
    );
    showToast(`"${target.nameBn}" এর দোকানের স্টক আপডেট হয়েছে।`);
  };

  const handleSiteAdminAddProduct = async (
    productInput: Omit<Product, 'id' | 'updatedAt'>
  ) => {
    const newId = `part-${Date.now()}`;
    const newProduct: Product = {
      ...productInput,
      id: newId,
      updatedAt: new Date().toISOString(),
    };

    if (isSiteAdmin) {
      const payload: Record<string, unknown> = {
        sku: newProduct.sku,
        nameBn: newProduct.nameBn,
        brand: newProduct.brand,
        category: newProduct.category,
        compatibleBikes: newProduct.compatibleBikes,
        price: newProduct.price,
        stock: newProduct.stock,
        godownStock: newProduct.godownStock,
        lowStockThreshold: newProduct.lowStockThreshold,
        godownLowStockThreshold: newProduct.godownLowStockThreshold,
        rackLocation: newProduct.rackLocation || 'র‍্যাক A-08',
        warrantyBn: newProduct.warrantyBn,
        originBn: newProduct.originBn,
        descriptionBn: newProduct.descriptionBn,
        isActive: newProduct.isActive,
        updatedAt: serverTimestamp(),
      };
      if (newProduct.svgVariant) payload.svgVariant = newProduct.svgVariant;
      try {
        await setDoc(doc(db, 'products', newId), payload);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `products/${newId}`);
      }
    }

    setProducts((prev) => [newProduct, ...prev]);
    showToast(`নতুন পার্টস "${newProduct.nameBn}" ক্যাটালগে যুক্ত হয়েছে।`);
  };

  const handleSiteAdminUpdateOrderStatus = async (
    orderId: string,
    status: OrderStatus
  ) => {
    if (isSiteAdmin && !orderId.startsWith('ord-demo-')) {
      try {
        await updateDoc(doc(db, 'orders', orderId), {
          status,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
      }
    }

    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? { ...o, status, updatedAt: new Date().toISOString() }
          : o
      )
    );
    showToast('অর্ডার স্ট্যাটাস সফলভাবে আপডেট হয়েছে।');
  };

  const handleSiteAdminReplyToChat = async (chatId: string, text: string) => {
    const msgId = `msg-${Date.now()}`;
    const nowIso = new Date().toISOString();
    const replyMsg = {
      id: msgId,
      chatId,
      senderId: user?.uid || 'seller-support',
      senderRole: 'seller' as const,
      senderName: 'গতি গ্যারেজ সাপোর্ট টিম',
      text,
      createdAt: nowIso,
    };

    if (isSiteAdmin && !chatId.startsWith('chat-demo-')) {
      try {
        await setDoc(doc(db, 'supportChats', chatId, 'messages', msgId), {
          chatId,
          senderId: user!.uid,
          senderRole: 'seller',
          senderName: 'গতি গ্যারেজ সাপোর্ট টিম',
          text: text.slice(0, 1000),
          createdAt: serverTimestamp(),
        });
        await updateDoc(doc(db, 'supportChats', chatId), {
          lastMessage: text.slice(0, 300),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.WRITE,
          `supportChats/${chatId}/messages/${msgId}`
        );
      }
    }

    setChats((prev) =>
      prev.map((c) =>
        c.id === chatId
          ? {
              ...c,
              lastMessage: text,
              updatedAt: nowIso,
              messages: [...c.messages, replyMsg],
            }
          : c
      )
    );
    showToast('গ্রাহকের চ্যাটে উত্তর পাঠানো হয়েছে।');
  };

  const handleAssignAdminRole = async (input: {
    uid: string;
    email: string;
    role: AdminRoleType;
    displayName?: string;
  }) => {
    const newRec: AdminRecord = {
      uid: input.uid,
      email: input.email,
      role: input.role,
      displayName: input.displayName,
      grantedAt: new Date().toISOString(),
    };

    if (isBootstrappedOwner) {
      const payload: Record<string, unknown> = {
        email: input.email.slice(0, 120),
        role: input.role,
        grantedAt: serverTimestamp(),
      };
      if (input.displayName) {
        payload.displayName = input.displayName.slice(0, 80);
      }
      try {
        await setDoc(doc(db, 'admins', input.uid), payload);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `admins/${input.uid}`);
      }
    }

    setAdminRecords((prev) => [
      ...prev.filter((r) => r.uid !== input.uid),
      newRec,
    ]);
    showToast('নতুন অ্যাডমিন রোল সফলভাবে সংরক্ষিত হয়েছে।');
  };

  const handleRemoveAdminRole = async (uid: string) => {
    if (isBootstrappedOwner) {
      try {
        await deleteDoc(doc(db, 'admins', uid));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `admins/${uid}`);
      }
    }
    setAdminRecords((prev) => prev.filter((r) => r.uid !== uid));
    showToast('অ্যাডমিন রোল বাতিল করা হয়েছে।');
  };

  // GODOWN ADMIN Actions (/godown-admin — Warehouse Stock & Godown -> Shop Transfers)
  const handleGodownUpdateStock = async (
    productId: string,
    newGodownStock: number,
    rackLocation?: string,
    note?: string
  ) => {
    const target = products.find((p) => p.id === productId);
    if (!target) return;

    const delta = Math.abs(newGodownStock - target.godownStock);
    const transferId = `tr-${Date.now()}`;
    const nowIso = new Date().toISOString();
    const actorName = user?.displayName || 'গোডাউন এডমিন';

    if (isGodownAdmin && firestoreProductIds.has(productId)) {
      const updatePayload: Record<string, unknown> = {
        godownStock: newGodownStock,
        updatedAt: serverTimestamp(),
      };
      if (rackLocation !== undefined) {
        updatePayload.rackLocation = rackLocation.slice(0, 40);
      }
      try {
        await updateDoc(doc(db, 'products', productId), updatePayload);
        if (delta > 0 && user) {
          await setDoc(doc(db, 'stockTransfers', transferId), {
            productId: target.id,
            sku: target.sku,
            productNameBn: target.nameBn.slice(0, 140),
            type: 'godown_restock',
            quantity: delta,
            previousShopStock: target.stock,
            newShopStock: target.stock,
            previousGodownStock: target.godownStock,
            newGodownStock,
            note: (note || 'গোডাউন স্টক আপডেট').slice(0, 200),
            performedBy: user.uid,
            performedByName: actorName.slice(0, 80),
            createdAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `products/${productId}`);
      }
    }

    setProducts((prev) =>
      prev.map((p) =>
        p.id === productId
          ? {
              ...p,
              godownStock: newGodownStock,
              rackLocation: rackLocation ?? p.rackLocation,
              updatedAt: nowIso,
            }
          : p
      )
    );

    if (delta > 0) {
      setStockTransfers((prev) => [
        {
          id: transferId,
          productId: target.id,
          sku: target.sku,
          productNameBn: target.nameBn,
          type: 'godown_restock',
          quantity: delta,
          previousShopStock: target.stock,
          newShopStock: target.stock,
          previousGodownStock: target.godownStock,
          newGodownStock,
          note: note || 'গোডাউন স্টক আপডেট',
          performedBy: user?.uid || 'godown-demo',
          performedByName: actorName,
          createdAt: nowIso,
        },
        ...prev.filter((t) => t.id !== transferId),
      ]);
    }

    showToast(`"${target.nameBn}" এর গোডাউন স্টক আপডেট হয়েছে।`);
  };

  const handleTransferGodownToShop = async (
    productId: string,
    quantity: number,
    note?: string
  ): Promise<{ ok: boolean; errorBn?: string }> => {
    const target = products.find((p) => p.id === productId);
    if (!target) {
      return { ok: false, errorBn: 'পার্টসটি খুঁজে পাওয়া যায়নি।' };
    }

    const result = transferGodownToShop(target, quantity);
    if (!result.ok) {
      return result;
    }

    const transferId = `tr-${Date.now()}`;
    const nowIso = new Date().toISOString();
    const actorName = user?.displayName || 'গোডাউন এডমিন';

    if (isGodownAdmin && firestoreProductIds.has(productId)) {
      try {
        await updateDoc(doc(db, 'products', productId), {
          stock: result.nextShopStock,
          godownStock: result.nextGodownStock,
          updatedAt: serverTimestamp(),
        });
        if (user) {
          await setDoc(doc(db, 'stockTransfers', transferId), {
            productId: target.id,
            sku: target.sku,
            productNameBn: target.nameBn.slice(0, 140),
            type: 'godown_to_shop',
            quantity: result.moved,
            previousShopStock: target.stock,
            newShopStock: result.nextShopStock,
            previousGodownStock: target.godownStock,
            newGodownStock: result.nextGodownStock,
            note: (note || 'গোডাউন থেকে দোকানে স্টক রিফিল').slice(0, 200),
            performedBy: user.uid,
            performedByName: actorName.slice(0, 80),
            createdAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `products/${productId}`);
      }
    }

    setProducts((prev) =>
      prev.map((p) =>
        p.id === productId
          ? {
              ...p,
              stock: result.nextShopStock,
              godownStock: result.nextGodownStock,
              updatedAt: nowIso,
            }
          : p
      )
    );

    setStockTransfers((prev) => [
      {
        id: transferId,
        productId: target.id,
        sku: target.sku,
        productNameBn: target.nameBn,
        type: 'godown_to_shop',
        quantity: result.moved,
        previousShopStock: target.stock,
        newShopStock: result.nextShopStock,
        previousGodownStock: target.godownStock,
        newGodownStock: result.nextGodownStock,
        note: note || 'গোডাউন থেকে দোকানে স্টক রিফিল',
        performedBy: user?.uid || 'godown-demo',
        performedByName: actorName,
        createdAt: nowIso,
      },
      ...prev.filter((t) => t.id !== transferId),
    ]);

    showToast(`গোডাউন থেকে দোকানে স্টক স্থানান্তর সফল হয়েছে।`);
    return { ok: true };
  };

  // Derived View State
  const userOrders = useMemo(() => {
    if (!user) return [];
    return orders.filter((o) => o.userId === user.uid);
  }, [orders, user]);

  const rankedVisibleProducts = useMemo(() => {
    const filtered = filterProducts(products, filters, reviews);
    const ranked = rankProductsByTaste(filtered, {
      taste: tasteProfile,
      reviews,
      wishlistedIds,
      userOrders,
      bikeModel: userProfile?.bikeModel,
    });
    if (filters.sortBy === 'personalized') {
      return ranked;
    }
    const byId = new Map(ranked.map((r) => [r.product.id, r]));
    return filtered.map((p) => byId.get(p.id)!).filter(Boolean);
  }, [products, filters, reviews, tasteProfile, wishlistedIds, userOrders, userProfile?.bikeModel]);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) || null,
    [products, selectedProductId]
  );

  const activeCustomerChat = useMemo(() => {
    const targetId = user?.uid || 'chat-demo-guest';
    return chats.find((c) => c.id === targetId) || chats[0];
  }, [chats, user]);

  const wishlistedProducts = useMemo(
    () => getWishlistedProducts(products, wishlistedIds),
    [products, wishlistedIds]
  );

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Separate Admin Portal Routes (/site-admin and /godown-admin)
  if (activeView === 'site_admin') {
    return (
      <>
        <SellerDashboardView
          products={products}
          orders={orders}
          chats={chats}
          adminRecords={adminRecords}
          user={user}
          isSiteAdmin={isSiteAdmin}
          isBootstrappedOwner={isBootstrappedOwner}
          onSignIn={() => void handleSignInWithGoogle()}
          onSignOut={() => void handleSignOut()}
          onNavigate={navigateToView}
          onUpdateShopStock={handleSiteAdminUpdateShopStock}
          onAddProduct={handleSiteAdminAddProduct}
          onUpdateOrderStatus={handleSiteAdminUpdateOrderStatus}
          onReplyToChat={handleSiteAdminReplyToChat}
          onAssignAdminRole={handleAssignAdminRole}
          onRemoveAdminRole={handleRemoveAdminRole}
        />
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 right-5 z-50 bg-[#141619] text-white text-xs sm:text-sm font-medium px-4 py-3 rounded-lg shadow-lg border border-neutral-700"
          >
            {toastMessage}
          </div>
        )}
      </>
    );
  }

  if (activeView === 'godown_admin') {
    return (
      <>
        <GodownAdminView
          products={products}
          transfers={stockTransfers}
          user={user}
          isGodownAdmin={isGodownAdmin}
          onSignIn={() => void handleSignInWithGoogle()}
          onSignOut={() => void handleSignOut()}
          onNavigate={navigateToView}
          onUpdateGodownStock={handleGodownUpdateStock}
          onTransferToShop={handleTransferGodownToShop}
        />
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 right-5 z-50 bg-[#141619] text-white text-xs sm:text-sm font-medium px-4 py-3 rounded-lg shadow-lg border border-neutral-700"
          >
            {toastMessage}
          </div>
        )}
      </>
    );
  }

  // Standard Daraz-Style Customer Storefront Shell
  return (
    <div className="min-h-screen flex flex-col bg-[#F5F5F5] text-[#212121]">
      <Header
        activeView={activeView}
        onNavigate={navigateToView}
        cartCount={cartCount}
        wishlistCount={wishlistedProducts.length}
        onOpenCart={() => setCartOpen(true)}
        user={user}
        searchQuery={filters.searchQuery}
        onSearchChange={handleHeaderSearchChange}
        onSearchSubmit={handleHeaderSearchSubmit}
      />

      <main className="flex-1">
        {activeView === 'shop' && (
          <StorefrontView
            rankedProducts={rankedVisibleProducts}
            allProducts={products}
            reviews={reviews}
            wishlistedIds={wishlistedIds}
            filters={filters}
            taste={tasteProfile}
            user={user}
            userProfile={userProfile}
            onChangeFilters={setFilters}
            onSelectProduct={handleSelectProduct}
            onAddToCart={handleAddToCart}
            onToggleWishlist={(p) => void handleToggleWishlist(p)}
            onCategorySelect={handleCategorySelect}
            onTogglePreferredCategory={handleTogglePreferredCategory}
            onTogglePreferredBrand={handleTogglePreferredBrand}
            onResetTaste={handleResetTaste}
            onNavigate={navigateToView}
          />
        )}

        {activeView === 'wishlist' && (
          <WishlistView
            user={user}
            products={wishlistedProducts}
            reviews={reviews}
            onSignIn={() => navigateToView('account')}
            onToggleWishlist={(p) => void handleToggleWishlist(p)}
            onSelectProduct={handleSelectProduct}
            onAddToCart={handleAddToCart}
            onBrowseShop={() => navigateToView('shop')}
          />
        )}

        {activeView === 'account' && (
          <AccountAuthView
            user={user}
            userProfile={userProfile}
            userOrders={userOrders}
            wishlistedProducts={wishlistedProducts}
            rankedProducts={rankedVisibleProducts}
            allProducts={products}
            reviews={reviews}
            wishlistedIds={wishlistedIds}
            filters={filters}
            taste={tasteProfile}
            isSiteAdmin={isSiteAdmin}
            isGodownAdmin={isGodownAdmin}
            onRegisterWithEmail={handleRegisterWithEmail}
            onLoginWithEmail={handleLoginWithEmail}
            onSignInWithGoogle={handleSignInWithGoogle}
            onSignOut={handleSignOut}
            onResendVerification={handleResendVerification}
            onRefreshVerification={handleRefreshVerification}
            onSaveProfile={handleSaveUserProfile}
            onTrackOrder={(orderNum) => {
              setTrackedOrderNumber(orderNum);
              navigateToView('track');
            }}
            onChangeFilters={setFilters}
            onSelectProduct={handleSelectProduct}
            onAddToCart={handleAddToCart}
            onToggleWishlist={(p) => void handleToggleWishlist(p)}
            onCategorySelect={handleCategorySelect}
            onTogglePreferredCategory={handleTogglePreferredCategory}
            onTogglePreferredBrand={handleTogglePreferredBrand}
            onResetTaste={handleResetTaste}
            onNavigate={navigateToView}
          />
        )}

        {activeView === 'track' && (
          <OrderTrackingView
            orders={orders}
            initialOrderNumber={trackedOrderNumber}
            onCancelOrder={handleCancelOrder}
            onContactSupportForOrder={(orderNum) => {
              setChatPrefill(`আমার অর্ডার নম্বর ${orderNum} এর ডেলিভারি সম্পর্কে জানতে চাই।`);
              navigateToView('chat');
            }}
          />
        )}

        {activeView === 'chat' && activeCustomerChat && (
          <ChatSupportView
            chat={activeCustomerChat}
            prefilledPrompt={chatPrefill}
            onClearPrefill={() => setChatPrefill('')}
            onSendMessage={handleSendCustomerMessage}
          />
        )}
      </main>

      {/* Clean Quiet Footer with Separate Admin Portal URLs */}
      <footer className="bg-white border-t border-neutral-200 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 text-xs text-neutral-500">
          <div>
            <p className="font-display text-sm font-bold text-[#141619]">
              গতি গ্যারেজ বাংলাদেশ
            </p>
            <p className="mt-1">
              © ২০২৬ গতি গ্যারেজ। অরিজিনাল মোটরসাইকেল পার্টস · নিরাপদ পেমেন্ট ও এনক্রিপ্টেড গ্রাহক ডেটা সুরক্ষা।
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigateToView('shop');
              }}
              className="hover:text-[#141619]"
            >
              পার্টস শপ
            </a>
            <a
              href="/wishlist"
              onClick={(e) => {
                e.preventDefault();
                navigateToView('wishlist');
              }}
              className="hover:text-[#141619]"
            >
              পছন্দের তালিকা
            </a>
            <a
              href="/account"
              onClick={(e) => {
                e.preventDefault();
                navigateToView('account');
              }}
              className="hover:text-[#141619]"
            >
              গ্রাহক অ্যাকাউন্ট
            </a>
            <a
              href="/track"
              onClick={(e) => {
                e.preventDefault();
                navigateToView('track');
              }}
              className="hover:text-[#141619]"
            >
              অর্ডার ট্র্যাকিং
            </a>
            <a
              href="/chat"
              onClick={(e) => {
                e.preventDefault();
                navigateToView('chat');
              }}
              className="hover:text-[#141619]"
            >
              চ্যাট সাপোর্ট
            </a>
            <span className="text-neutral-300" aria-hidden="true">|</span>
            <a
              href="/site-admin"
              onClick={(e) => {
                e.preventDefault();
                navigateToView('site_admin');
              }}
              className="font-medium text-neutral-700 hover:text-[#C81E1E]"
            >
              সাইট এডমিন (/site-admin)
            </a>
            <a
              href="/godown-admin"
              onClick={(e) => {
                e.preventDefault();
                navigateToView('godown_admin');
              }}
              className="font-medium text-neutral-700 hover:text-[#B45309]"
            >
              গোডাউন এডমিন (/godown-admin)
            </a>
          </div>
        </div>
      </footer>

      {/* Product Detail + Reviews Modal */}
      {selectedProduct && (
        <ProductDetailModal
          product={selectedProduct}
          reviews={reviews}
          isWishlisted={wishlistedIds.includes(selectedProduct.id)}
          defaultUserName={userProfile?.displayName || user?.displayName || ''}
          onClose={() => setSelectedProductId(null)}
          onAddToCart={handleAddToCart}
          onToggleWishlist={(p) => void handleToggleWishlist(p)}
          onSubmitReview={handleSubmitReview}
          onAskSupport={(p) => {
            setChatPrefill(`"${p.nameBn}" (${p.sku}) পার্টসটির কম্প্যাটিবিলিটি সম্পর্কে জানতে চাই।`);
            navigateToView('chat');
          }}
        />
      )}

      {/* Slide-Over Cart & Secure Checkout Payment Drawer */}
      <CartCheckoutDrawer
        isOpen={cartOpen}
        items={cart}
        user={user}
        userProfile={userProfile}
        defaultCustomerName={userProfile?.displayName || user?.displayName || ''}
        onClose={() => setCartOpen(false)}
        onOpenAccount={() => navigateToView('account')}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveCartItem}
        onPlaceOrder={handlePlaceOrder}
        onGoToTracking={(orderNum) => {
          setTrackedOrderNumber(orderNum);
          navigateToView('track');
        }}
      />

      {/* Lightweight Feedback Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-[#141619] text-white text-xs sm:text-sm font-medium px-4 py-3 rounded-lg shadow-lg border border-neutral-700 flex items-center gap-3"
        >
          <span>{toastMessage}</span>
          {authPromptToast && !user && (
            <button
              type="button"
              onClick={() => navigateToView('account')}
              className="px-2.5 py-1 bg-[#C81E1E] text-white text-xs font-semibold rounded hover:bg-[#9B1C1C] transition-colors whitespace-nowrap cursor-pointer"
            >
              লগইন / রেজিস্টার
            </button>
          )}
        </div>
      )}
    </div>
  );
}
