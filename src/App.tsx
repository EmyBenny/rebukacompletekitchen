import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  Search,
  ShoppingCart,
  Heart,
  Bell,
  User as UserIcon,
  ArrowRight,
  ShieldCheck,
  Truck,
  Headphones,
  Flame,
  LayoutGrid,
  Zap,
  UtensilsCrossed,
  Crown,
  Star,
  Tag,
  LogOut,
  CheckCircle2,
  Package,
  Menu,
} from 'lucide-react';
import {
  onAuthStateChanged,
  sendEmailVerification,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  testConnection,
} from './lib/firebase';
import {
  ADMIN_EMAIL,
  CATEGORIES,
  HERO_BANNER_IMAGE,
  PRODUCTS,
  SEEDED_REVIEWS,
  STORE_NAME,
  STORE_PHONE_DISPLAY,
  formatPrice,
  getDiscountPct,
} from './data/catalog';
import {
  AppNotification,
  CartItem,
  CategoryId,
  CurrencyCode,
  DeliverySlot,
  MainSection,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  Product,
  ProductReview,
  ProductVariant,
  UserProfile,
} from './types';
import { BrandLogo } from './components/BrandLogo';
import { ProductVisual } from './components/ProductVisual';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { OrderTrackingView } from './components/OrderTrackingView';
import { LoyaltyRewardsView } from './components/LoyaltyRewardsView';
import { NotificationsDrawer } from './components/NotificationsDrawer';
import { SupportWidget } from './components/SupportWidget';
import { AdminPortalView, AdminTab } from './components/AdminPortalView';
import { AuthModal } from './components/AuthModal';
import { Sidebar } from './components/Sidebar';

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

function isInventoryPortalPath(pathname: string): boolean {
  const clean = pathname.replace(/\/+$/, '').toLowerCase();
  return clean === '/inventoryportal' || clean.startsWith('/inventoryportal/');
}

function getInitialAdminTabFromPath(pathname: string): AdminTab {
  const clean = pathname.replace(/\/+$/, '').toLowerCase();
  if (clean.endsWith('/pos')) return 'pos';
  if (clean.endsWith('/orders')) return 'orders';
  if (clean.endsWith('/ledger') || clean.endsWith('/receipts')) return 'ledger';
  return 'inventory';
}

export default function App() {
  const [section, setSection] = useState<MainSection>(() =>
    typeof window !== 'undefined' && isInventoryPortalPath(window.location.pathname)
      ? 'admin'
      : 'home'
  );
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>('NGN');

  // Auth & Profile state
  const [authReady, setAuthReady] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  // Storefront data state
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('rebuke_cart_v1');
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [liveReviews, setLiveReviews] = useState<ProductReview[]>([]);
  const [cloudProducts, setCloudProducts] = useState<Product[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  // UI Overlays & feedback
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [adminInitialTab, setAdminInitialTab] = useState<AdminTab>(() =>
    typeof window !== 'undefined' ? getInitialAdminTabFromPath(window.location.pathname) : 'inventory'
  );
  const [pendingOrdersCount, setPendingOrdersCount] = useState(0);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [redeemPoints, setRedeemPoints] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [browserPushGranted, setBrowserPushGranted] = useState<boolean>(
    typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted'
  );

  // Persist cart locally
  useEffect(() => {
    try {
      localStorage.setItem('rebuke_cart_v1', JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  const showToast = (message: string) => {
    setToastMsg(message);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === message ? null : prev));
    }, 3500);
  };

  const triggerBrowserPush = (title: string, body: string) => {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(title, { body });
      } catch {
        // Ignore browser notification restrictions in iframes
      }
    }
  };

  // Validate Firestore connectivity once on boot
  useEffect(() => {
    testConnection();
  }, []);

  // Sync URL pathname between "/" (Front Store) and "/inventoryportal" (Inventory Portal)
  const navigateToSection = (nextSection: MainSection) => {
    setSection(nextSection);
    if (typeof window !== 'undefined') {
      const targetPath = nextSection === 'admin' ? '/inventoryportal' : '/';
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      if (isInventoryPortalPath(window.location.pathname)) {
        setAdminInitialTab(getInitialAdminTabFromPath(window.location.pathname));
        setSection('admin');
      } else {
        setSection((prev) => (prev === 'admin' ? 'home' : prev));
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title =
        section === 'admin'
          ? 'Inventory Portal — R. Ebuka Complete Kitchen'
          : 'R. Ebuka Complete Kitchen — Appliances, Cylinders & Burners';
    }
  }, [section]);

  // Auth listener & user profile bootstrap
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);

      if (!firebaseUser) {
        setProfile(null);
        setOrders([]);
        setWishlistIds([]);
        setNotifications([]);
        return;
      }

      const userRef = doc(db, 'users', firebaseUser.uid);
      try {
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          const initialProfile = {
            uid: firebaseUser.uid,
            displayName: (firebaseUser.displayName || 'Kitchen Shopper').slice(0, 100),
            email: (firebaseUser.email || 'customer@rebukekitchen.com').slice(0, 160),
            phone: '',
            defaultAddress: '',
            loyaltyPoints: 150,
            totalOrders: 0,
            notificationsEnabled: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userRef, initialProfile);
          setProfile({
            uid: initialProfile.uid,
            displayName: initialProfile.displayName,
            email: initialProfile.email,
            phone: '',
            defaultAddress: '',
            loyaltyPoints: 150,
            totalOrders: 0,
            notificationsEnabled: true,
          });
        } else {
          const d = snap.data();
          setProfile({
            uid: String(d.uid),
            displayName: String(d.displayName || 'Customer'),
            email: String(d.email || ''),
            phone: String(d.phone || ''),
            defaultAddress: String(d.defaultAddress || ''),
            loyaltyPoints: Number(d.loyaltyPoints || 0),
            totalOrders: Number(d.totalOrders || 0),
            notificationsEnabled: Boolean(d.notificationsEnabled ?? true),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${firebaseUser.uid}`);
      }
    });
    return unsub;
  }, []);

  // Public Reviews Loader (one-time bounded getDocs)
  const loadPublicReviews = async () => {
    const reviewsQuery = query(collection(db, 'reviews'), limit(50));
    try {
      const snapshot = await getDocs(reviewsQuery);
      const items: ProductReview[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          productId: String(data.productId),
          userId: String(data.userId),
          authorName: String(data.authorName),
          rating: Number(data.rating),
          title: String(data.title),
          comment: String(data.comment),
          verifiedPurchase: Boolean(data.verifiedPurchase),
          createdAtMs: toMillis(data.createdAt),
        };
      });
      items.sort((a, b) => b.createdAtMs - a.createdAtMs);
      setLiveReviews(items);
    } catch (error) {
      if (error instanceof Error && error.message.includes('offline')) {
        console.warn('Reviews will sync once Firestore connection is restored.');
        return;
      }
      handleFirestoreError(error, OperationType.LIST, 'reviews');
    }
  };

  // Live Inventory Loader (one-time bounded getDocs, synced on admin edits)
  const loadInventory = async () => {
    const invQuery = query(collection(db, 'inventory'), limit(60));
    try {
      const snapshot = await getDocs(invQuery);
      const items: Product[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: String(data.id || d.id),
          name: String(data.name || ''),
          brand: String(data.brand || 'R. Ebuka'),
          category: (data.category as Product['category']) || 'appliances',
          categoryLabel: String(data.categoryLabel || 'Kitchen Gear'),
          shortSpec: String(data.shortSpec || ''),
          description: String(data.description || ''),
          image: data.image ? String(data.image) : undefined,
          visualType: data.visualType ? (data.visualType as Product['visualType']) : undefined,
          isDailyDeal: Boolean(data.isDailyDeal),
          isBestSeller: Boolean(data.isBestSeller),
          rating: Number(data.rating || 4.8),
          reviewCount: Number(data.reviewCount || 0),
          variantGroupLabel: String(data.variantGroupLabel || 'Option'),
          variants: Array.isArray(data.variants) ? data.variants : [],
          highlights: Array.isArray(data.highlights) ? data.highlights : [],
        };
      });
      setCloudProducts(items.filter((p) => p.variants.length > 0));
    } catch (error) {
      if (error instanceof Error && error.message.includes('offline')) {
        console.warn('Inventory will sync once Firestore connection is restored.');
        return;
      }
      handleFirestoreError(error, OperationType.LIST, 'inventory');
    }
  };

  useEffect(() => {
    loadPublicReviews();
    loadInventory();
  }, []);

  // Authenticated User Profile, Orders, Wishlist, and Notifications Real-Time Listeners
  const uid = user?.uid;
  useEffect(() => {
    if (!authReady || !uid) return;

    const profileUnsub = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setProfile({
            uid: String(d.uid),
            displayName: String(d.displayName || 'Customer'),
            email: String(d.email || ''),
            phone: String(d.phone || ''),
            defaultAddress: String(d.defaultAddress || ''),
            loyaltyPoints: Number(d.loyaltyPoints || 0),
            totalOrders: Number(d.totalOrders || 0),
            notificationsEnabled: Boolean(d.notificationsEnabled ?? true),
          });
        }
      },
      (error) => handleFirestoreError(error, OperationType.GET, `users/${uid}`)
    );

    const wishlistUnsub = onSnapshot(
      query(collection(db, 'users', uid, 'wishlist'), limit(50)),
      (snap) => {
        setWishlistIds(snap.docs.map((d) => d.id));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/wishlist`)
    );

    const ordersUnsub = onSnapshot(
      query(collection(db, 'orders'), where('userId', '==', uid), limit(30)),
      (snap) => {
        const list: OrderRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            orderCode: String(data.orderCode),
            userId: String(data.userId),
            customerName: String(data.customerName),
            customerPhone: String(data.customerPhone),
            deliveryAddress: String(data.deliveryAddress),
            deliverySlot: data.deliverySlot as DeliverySlot,
            paymentMethod: data.paymentMethod as PaymentMethod,
            paymentLast4: data.paymentLast4 ? String(data.paymentLast4) : undefined,
            items: Array.isArray(data.items) ? data.items : [],
            subtotal: Number(data.subtotal || 0),
            discount: Number(data.discount || 0),
            deliveryFee: Number(data.deliveryFee || 0),
            total: Number(data.total || 0),
            pointsEarned: Number(data.pointsEarned || 0),
            pointsRedeemed: Number(data.pointsRedeemed || 0),
            status: data.status as OrderStatus,
            statusNote: String(data.statusNote || ''),
            createdAtMs: toMillis(data.createdAt),
            updatedAtMs: toMillis(data.updatedAt),
          };
        });
        list.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setOrders(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'orders')
    );

    const notifUnsub = onSnapshot(
      query(collection(db, 'notifications'), where('userId', '==', uid), limit(30)),
      (snap) => {
        const list: AppNotification[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: String(data.userId),
            orderId: data.orderId ? String(data.orderId) : undefined,
            title: String(data.title),
            body: String(data.body),
            type: (data.type as AppNotification['type']) || 'order',
            read: Boolean(data.read),
            createdAtMs: toMillis(data.createdAt),
          };
        });
        list.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setNotifications(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'notifications')
    );

    return () => {
      profileUnsub();
      wishlistUnsub();
      ordersUnsub();
      notifUnsub();
    };
  }, [authReady, uid]);

  const handleSignIn = () => {
    setAuthModalOpen(true);
  };

  const handleResendVerification = async () => {
    if (!user) return;
    try {
      await sendEmailVerification(user);
      showToast(`Verification link sent to ${user.email}`);
    } catch {
      showToast('Verification email recently sent. Check your inbox or sign in with Google.');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    showToast('Signed out');
  };

  const handleToggleWishlist = async (productId: string) => {
    if (!user) {
      handleSignIn();
      return;
    }
    const path = `users/${user.uid}/wishlist/${productId}`;
    const itemRef = doc(db, 'users', user.uid, 'wishlist', productId);
    try {
      if (wishlistIds.includes(productId)) {
        await deleteDoc(itemRef);
        showToast('Removed from wishlist');
      } else {
        await setDoc(itemRef, {
          productId,
          userId: user.uid,
          addedAt: serverTimestamp(),
        });
        showToast('Saved to your wishlist');
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  };

  const handleAddToCart = (product: Product, variant: ProductVariant, quantity: number) => {
    setCart((prev) => {
      const existing = prev.find(
        (i) => i.productId === product.id && i.variantId === variant.id
      );
      if (existing) {
        return prev.map((i) =>
          i.productId === product.id && i.variantId === variant.id
            ? { ...i, quantity: Math.min(20, i.quantity + quantity) }
            : i
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          variantId: variant.id,
          productName: product.name,
          variantLabel: variant.label,
          unitPriceNgn: variant.priceNgn,
          image: product.image,
          visualType: product.visualType,
          quantity,
        },
      ];
    });
    showToast(`Added ${product.name} (${variant.label}) to cart`);
  };

  const handleUpdateCartQty = (productId: string, variantId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) =>
          i.productId === productId && i.variantId === variantId
            ? { ...i, quantity: i.quantity + delta }
            : i
        )
        .filter((i) => i.quantity > 0)
    );
  };

  const handleRemoveCartItem = (productId: string, variantId: string) => {
    setCart((prev) =>
      prev.filter((i) => !(i.productId === productId && i.variantId === variantId))
    );
  };

  const createPushNotification = async (
    userId: string,
    title: string,
    body: string,
    type: AppNotification['type'],
    orderId?: string
  ) => {
    const notifId = `ntf_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    try {
      await setDoc(doc(db, 'notifications', notifId), {
        userId,
        ...(orderId ? { orderId } : {}),
        title: title.slice(0, 120),
        body: body.slice(0, 300),
        type,
        read: false,
        createdAt: serverTimestamp(),
      });
      triggerBrowserPush(title, body);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `notifications/${notifId}`);
    }
  };

  const handlePlaceOrder = async (payload: {
    customerName: string;
    customerPhone: string;
    deliveryAddress: string;
    deliverySlot: DeliverySlot;
    paymentMethod: PaymentMethod;
    paymentLast4?: string;
  }) => {
    if (!user || cart.length === 0) return;

    const subtotal = cart.reduce((sum, item) => sum + item.unitPriceNgn * item.quantity, 0);
    const pointsAvailable = profile?.loyaltyPoints ?? 0;
    const discount = redeemPoints ? Math.min(Math.floor(subtotal * 0.25), pointsAvailable * 10) : 0;
    const pointsRedeemed = redeemPoints ? Math.ceil(discount / 10) : 0;
    const deliveryFee =
      payload.deliverySlot === 'pickup'
        ? 0
        : payload.deliverySlot === 'express'
          ? subtotal >= 150000
            ? 0
            : 6500
          : subtotal >= 150000
            ? 0
            : 4500;
    const total = Math.max(0, subtotal - discount + deliveryFee);
    const pointsEarned = Math.max(10, Math.floor(total / 500));

    const orderId = `ord_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const orderCode = `REK-${Math.floor(1000 + Math.random() * 9000)}`;

    const orderPayload: Record<string, unknown> = {
      orderCode,
      userId: user.uid,
      customerName: payload.customerName,
      customerPhone: payload.customerPhone,
      deliveryAddress: payload.deliveryAddress,
      deliverySlot: payload.deliverySlot,
      paymentMethod: payload.paymentMethod,
      items: cart.slice(0, 20).map((item) => ({
        productId: item.productId,
        variantId: item.variantId,
        productName: item.productName,
        variantLabel: item.variantLabel,
        unitPriceNgn: item.unitPriceNgn,
        quantity: item.quantity,
      })),
      subtotal,
      discount,
      deliveryFee,
      total,
      pointsEarned,
      pointsRedeemed,
      status: 'confirmed',
      statusNote: 'Order received by R. Ebuka Complete Kitchen dispatch desk.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (payload.paymentLast4) {
      orderPayload.paymentLast4 = payload.paymentLast4;
    }

    try {
      await setDoc(doc(db, 'orders', orderId), orderPayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
    }

    // Update user's loyalty points & saved delivery details
    const nextPoints = Math.max(0, pointsAvailable - pointsRedeemed + pointsEarned);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        displayName: payload.customerName.slice(0, 100),
        phone: payload.customerPhone.slice(0, 30),
        defaultAddress: payload.deliveryAddress.slice(0, 300),
        loyaltyPoints: nextPoints,
        totalOrders: (profile?.totalOrders ?? 0) + 1,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }

    await createPushNotification(
      user.uid,
      `Order #${orderCode} Confirmed`,
      `Your kitchen order (${formatPrice(total, currency)}) is confirmed. You earned +${pointsEarned} Lilac points!`,
      'order',
      orderId
    );

    setCart([]);
    setRedeemPoints(false);
    setCheckoutOpen(false);
    setCartOpen(false);
    setSection('tracking');
    showToast(`Order #${orderCode} confirmed! Live tracking opened.`);
  };

  const handleAdvanceOrderStatus = async (order: OrderRecord) => {
    if (!user) return;
    const transitions: Record<OrderStatus, { next: OrderStatus; note: string } | null> = {
      confirmed: {
        next: 'preparing',
        note: 'Cylinder valve & appliance safety check passed. Packed for courier.',
      },
      preparing: {
        next: 'dispatched',
        note: 'Dispatch rider is on the road with your kitchen order.',
      },
      dispatched: {
        next: 'delivered',
        note: 'Delivered safely and signed at customer address.',
      },
      delivered: null,
    };

    const step = transitions[order.status];
    if (!step) return;

    try {
      await updateDoc(doc(db, 'orders', order.id), {
        status: step.next,
        statusNote: step.note,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
    }

    await createPushNotification(
      user.uid,
      `Order #${order.orderCode} — ${step.next.toUpperCase()}`,
      step.note,
      'order',
      order.id
    );
    showToast(`Order #${order.orderCode} updated to ${step.next}`);
  };

  const handleSubmitReview = async (
    productId: string,
    rating: number,
    title: string,
    comment: string
  ) => {
    if (!user) return;
    const reviewId = `rev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    try {
      await setDoc(doc(db, 'reviews', reviewId), {
        productId,
        userId: user.uid,
        authorName: (profile?.displayName || user.displayName || 'Verified Shopper').slice(0, 80),
        rating: Math.round(rating),
        title: title.slice(0, 120),
        comment: comment.slice(0, 800),
        verifiedPurchase: orders.length > 0,
        createdAt: serverTimestamp(),
      });
      await loadPublicReviews();
      showToast('Thank you! Your review is now live.');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `reviews/${reviewId}`);
    }
  };

  const handleClaimBonusPoints = async () => {
    if (!user || !profile) return;
    const nextPoints = profile.loyaltyPoints + 50;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        loyaltyPoints: nextPoints,
        updatedAt: serverTimestamp(),
      });
      await createPushNotification(
        user.uid,
        '+50 Lilac Loyalty Points Added',
        'Your daily kitchen check-in bonus is ready to spend in your cart.',
        'loyalty'
      );
      showToast('+50 Lilac points credited to your balance!');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const handleRequestBrowserPush = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      showToast('Browser notifications are active inside your in-app alert center.');
      return;
    }
    const perm = await Notification.requestPermission();
    setBrowserPushGranted(perm === 'granted');
    showToast(
      perm === 'granted'
        ? 'Push notifications enabled for order updates!'
        : 'Notifications remain active in your top alert bell.'
    );
  };

  const handleMarkAllNotifsRead = async () => {
    const unread = notifications.filter((n) => !n.read);
    await Promise.all(
      unread.map(async (n) => {
        try {
          await updateDoc(doc(db, 'notifications', n.id), { read: true });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `notifications/${n.id}`);
        }
      })
    );
  };

  const isAdmin = Boolean(user && user.email === ADMIN_EMAIL && user.emailVerified);

  const cloudProductIds = useMemo(
    () => cloudProducts.map((p) => p.id),
    [cloudProducts]
  );

  const products = useMemo(() => {
    const cloudMap = new Map(cloudProducts.map((p) => [p.id, p]));
    const mergedDefaults = PRODUCTS.map((p) => cloudMap.get(p.id) ?? p);
    const defaultIds = new Set(PRODUCTS.map((p) => p.id));
    const customAdded = cloudProducts.filter((p) => !defaultIds.has(p.id));
    return [...customAdded, ...mergedDefaults];
  }, [cloudProducts]);

  const allReviews = useMemo(() => [...liveReviews, ...SEEDED_REVIEWS], [liveReviews]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCat = selectedCategory === 'all' || p.category === selectedCategory;
      const matchesSection = section === 'deals' ? Boolean(p.isDailyDeal) : true;
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q) ||
        p.shortSpec.toLowerCase().includes(q) ||
        p.variants.some((v) => v.label.toLowerCase().includes(q));
      return matchesCat && matchesSection && matchesQuery;
    });
  }, [products, selectedCategory, searchQuery, section]);

  const dailyDeals = useMemo(() => products.filter((p) => p.isDailyDeal), [products]);
  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const unreadNotifCount = notifications.filter((n) => !n.read).length;

  const getCategoryIcon = (id: CategoryId) => {
    switch (id) {
      case 'cylinders':
        return Package;
      case 'burners':
        return Flame;
      case 'appliances':
        return Zap;
      case 'cookware':
        return UtensilsCrossed;
      case 'safety':
        return ShieldCheck;
      default:
        return LayoutGrid;
    }
  };

  const renderProductCard = (product: Product, index = 0) => {
    const defaultVariant = product.variants[0];
    const discountPct = getDiscountPct(defaultVariant.priceNgn, defaultVariant.originalPriceNgn);
    const isWishlisted = wishlistIds.includes(product.id);

    return (
      <motion.article
        key={product.id}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: 0.28,
          delay: Math.min(index * 0.035, 0.22),
          ease: [0.16, 1, 0.3, 1],
        }}
        whileHover={{ y: -5, transition: { duration: 0.18, ease: [0.16, 1, 0.3, 1] } }}
        className="group rounded-[24px] bg-white border border-[#EAE1D3] p-3 flex flex-col justify-between transition-shadow duration-200 hover:shadow-lg"
      >
        <div>
          {/* Card Image Frame matching Screen 2 */}
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[18px] bg-[#FAF6F0]">
            <button
              type="button"
              onClick={() => setActiveProduct(product)}
              className="w-full h-full block text-left focus:outline-none"
              aria-label={`Inspect ${product.name}`}
            >
              <ProductVisual
                image={product.image}
                visualType={product.visualType}
                alt={product.name}
                className="transition-transform duration-300 group-hover:scale-[1.05]"
              />
            </button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.8 }}
              whileHover={{ scale: 1.08 }}
              onClick={() => handleToggleWishlist(product.id)}
              aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
              className={`absolute top-2.5 right-2.5 h-8 w-8 rounded-full flex items-center justify-center transition-colors shadow-xs ${
                isWishlisted
                  ? 'bg-[#EA580C] text-white'
                  : 'bg-white/90 text-[#1F1915] hover:bg-white'
              }`}
            >
              <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
            </motion.button>
          </div>

          {/* Unboxed Metadata + Title matching Screen 2 */}
          <button
            type="button"
            onClick={() => setActiveProduct(product)}
            className="mt-3 block w-full text-left"
          >
            <p className="text-[11px] font-medium text-[#63584E] truncate">
              {product.categoryLabel} · {product.variants.length} sizes
            </p>
            <h3 className="mt-0.5 font-display text-sm sm:text-[15px] font-bold text-[#1F1915] leading-snug line-clamp-2 min-h-[2.4rem]">
              {product.name}
            </h3>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-[#63584E]">
              <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" />
              <span className="font-semibold text-[#1F1915] tabular-nums">{product.rating}</span>
              <span>({product.reviewCount})</span>
              {discountPct > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[#EA580C]">-{discountPct}%</span>
                </>
              )}
            </div>
          </button>
        </div>

        {/* Price + Circular Add to Cart Button matching Screen 2 */}
        <div className="mt-3 pt-2 flex items-center justify-between gap-2">
          <div>
            <p className="font-display text-base font-extrabold text-[#1F1915] tabular-nums">
              {formatPrice(defaultVariant.priceNgn, currency)}
            </p>
            {defaultVariant.originalPriceNgn > defaultVariant.priceNgn && (
              <p className="text-[11px] text-[#8C7F72] line-through tabular-nums">
                {formatPrice(defaultVariant.originalPriceNgn, currency)}
              </p>
            )}
          </div>
          <motion.button
            type="button"
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.88 }}
            onClick={() => handleAddToCart(product, defaultVariant, 1)}
            aria-label={`Quick add ${product.name} to cart`}
            className="h-10 w-10 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-white flex items-center justify-center shrink-0 shadow-xs transition-colors"
          >
            <ShoppingCart className="h-4 w-4" />
          </motion.button>
        </div>
      </motion.article>
    );
  };

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen bg-[#FAF6F0] text-[#1F1915] pb-16 md:pb-0 flex flex-col">
      {/* Top Bar (Orange Header with prominent smart Logo & Store Name) */}
      <header className="sticky top-0 z-30 bg-gradient-to-r from-[#EA580C] via-[#EA580C] to-[#F97316] border-b border-[#C2410C] shadow-sm no-print">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Left: Brand Logo & Name Only */}
          <BrandLogo
            variant="onOrange"
            onClick={() => {
              navigateToSection('home');
              setSelectedCategory('all');
            }}
          />

          {/* Right: Notification Bell, Cart, and Collapsible Sidebar Trigger on far right */}
          <div className="flex items-center gap-2 shrink-0">
            <motion.button
              type="button"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.92 }}
              onClick={() => setNotificationsOpen(true)}
              aria-label="Open push notifications"
              className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white/15 hover:bg-white/25 border border-white/30 text-white transition-colors"
            >
              <Bell className="h-4 w-4" />
              {unreadNotifCount > 0 && (
                <motion.span
                  key={unreadNotifCount}
                  initial={{ scale: 1.35 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-[#1D4ED8] text-white text-[10px] font-bold flex items-center justify-center tabular-nums"
                >
                  {unreadNotifCount}
                </motion.span>
              )}
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setCartOpen(true)}
              aria-label="Open shopping cart"
              className="relative flex h-10 items-center gap-1.5 rounded-full bg-[#FAF6F0] hover:bg-white text-[#1D4ED8] px-3.5 text-xs font-bold transition-colors whitespace-nowrap shadow-xs"
            >
              <ShoppingCart className="h-4 w-4" />
              <span className="hidden sm:inline">Cart</span>
              <motion.span
                key={cartCount}
                initial={{ scale: 1.35 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 450, damping: 22 }}
                className="h-5 min-w-[20px] px-1.5 rounded-full bg-[#EA580C] text-white text-[11px] font-bold flex items-center justify-center tabular-nums"
              >
                {cartCount}
              </motion.span>
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.92 }}
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation sidebar"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 hover:bg-white/25 border border-white/30 text-white transition-colors shrink-0"
            >
              <Menu className="h-5 w-5" />
            </motion.button>
          </div>
        </div>
      </header>

      {/* Collapsible Blue Sidebar Drawer (Desktop & Mobile) */}
      <Sidebar
        open={sidebarOpen}
        section={section}
        adminTab={adminInitialTab}
        pendingOrdersCount={pendingOrdersCount}
        selectedCategory={selectedCategory}
        currency={currency}
        isSignedIn={Boolean(user)}
        profile={profile}
        onClose={() => setSidebarOpen(false)}
        onSelectSection={(nextSection) => {
          if (nextSection === 'admin') {
            setAdminInitialTab('inventory');
          }
          navigateToSection(nextSection);
        }}
        onSelectAdminTab={(tab) => {
          setAdminInitialTab(tab);
          navigateToSection('admin');
        }}
        onSelectCategory={(categoryId) => {
          setSelectedCategory(categoryId);
          if (section !== 'home' && section !== 'catalog') {
            setSection('catalog');
          }
        }}
        onToggleCurrency={() => setCurrency((c) => (c === 'NGN' ? 'USD' : 'NGN'))}
        onRequireSignIn={handleSignIn}
      />

      {/* Main Content */}
      <main className="flex-1">
        {/* Search & Quick Category Strip matching Screen 2 (hidden in Admin Portal) */}
        {section !== 'admin' && (
          <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-4 pb-2">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSection('catalog')}
                aria-label="Browse all categories"
                className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white border border-[#EAE1D3] text-[#1F1915] hover:border-[#EA580C] shrink-0 transition-colors"
              >
                <LayoutGrid className="h-5 w-5" />
              </button>
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-[#8C7F72] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (section !== 'home' && section !== 'catalog' && section !== 'deals') {
                      setSection('catalog');
                    }
                  }}
                  placeholder="Search cylinders (3kg–50kg), burners, air fryers, cookware..."
                  className="w-full rounded-full bg-white border border-[#EAE1D3] pl-11 pr-4 py-2.5 text-sm text-[#1F1915] placeholder:text-[#8C7F72] focus:outline-none focus:border-[#EA580C]"
                />
              </div>
              <button
                type="button"
                onClick={() => setSection('rewards')}
                className="hidden md:flex items-center gap-2 rounded-full bg-[#F3E8FF] border border-[#E9D5FF] px-4 py-2.5 text-xs font-bold text-[#6B21A8] whitespace-nowrap shrink-0 hover:bg-[#E9D5FF] transition-colors"
              >
                <Crown className="h-4 w-4 text-[#9333EA]" />
                {profile ? `${profile.loyaltyPoints.toLocaleString()} Lilac pts` : 'Lilac Rewards'}
              </button>
            </div>
          </div>
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={section}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          >
        {section === 'admin' ? (
          <AdminPortalView
            user={user}
            isAdmin={isAdmin}
            products={products}
            cloudProductIds={cloudProductIds}
            currency={currency}
            activeTab={adminInitialTab}
            onPendingOrdersCountChange={setPendingOrdersCount}
            onRequireSignIn={handleSignIn}
            onReloadInventory={loadInventory}
            onNotifyToast={showToast}
            onExitPortal={() => navigateToSection('home')}
          />
        ) : section === 'tracking' ? (
          <OrderTrackingView
            orders={orders}
            currency={currency}
            isSignedIn={Boolean(user)}
            onRequireSignIn={handleSignIn}
            onAdvanceOrderStatus={handleAdvanceOrderStatus}
            onShopNow={() => setSection('catalog')}
          />
        ) : section === 'rewards' ? (
          <LoyaltyRewardsView
            profile={profile}
            currency={currency}
            isSignedIn={Boolean(user)}
            onRequireSignIn={handleSignIn}
            onClaimBonusPoints={handleClaimBonusPoints}
            onShopNow={() => setSection('catalog')}
          />
        ) : section === 'profile' ? (
          <section className="mx-auto max-w-5xl px-4 sm:px-6 py-8 space-y-6">
            <div className="rounded-3xl bg-white border border-[#EAE1D3] p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#9333EA]">
                  Customer Account
                </p>
                <h2 className="font-display text-2xl font-bold text-[#1F1915] mt-1">
                  {user ? profile?.displayName || user.displayName : 'Guest Shopper'}
                </h2>
                <p className="text-sm text-[#63584E]">
                  {user
                    ? `${user.email} · ${profile?.totalOrders ?? 0} orders · ${profile?.loyaltyPoints ?? 0} Lilac Points`
                    : 'Sign in with email & password or Google to save your wishlist, track orders, and earn Lilac rewards.'}
                </p>
                {user && !user.emailVerified && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#9333EA]">
                    <span>Email verification pending.</span>
                    <button
                      type="button"
                      onClick={handleResendVerification}
                      className="font-bold underline hover:text-[#6B21A8]"
                    >
                      Resend verification email
                    </button>
                  </div>
                )}
              </div>
              {user ? (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-2 rounded-full bg-[#F3ECE1] hover:bg-[#E7DDD0] text-[#1F1915] text-xs font-semibold px-5 py-2.5 transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSignIn}
                  className="rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold px-5 py-2.5 transition-colors"
                >
                  Sign In / Create Account
                </button>
              )}
            </div>

            <div>
              <h3 className="font-display text-lg font-bold text-[#1F1915] mb-4">
                Saved Kitchen Wishlist ({wishlistIds.length})
              </h3>
              {wishlistIds.length === 0 ? (
                <div className="rounded-3xl bg-white border border-[#EAE1D3] p-8 text-center text-sm text-[#63584E]">
                  Tap the heart icon on any cylinder, burner, or appliance to save it here.
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {products.filter((p) => wishlistIds.includes(p.id)).map(renderProductCard)}
                </div>
              )}
            </div>
          </section>
        ) : (
          <>
            {/* Homepage Hero + Trust Strip (shown on 'home') */}
            {section === 'home' && !searchQuery.trim() && (
              <section className="mx-auto max-w-7xl px-4 sm:px-6 pt-4 pb-6 space-y-5">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                  {/* Left: Editorial Hero matching Screen 1 */}
                  <motion.div
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
                    className="lg:col-span-5 rounded-[28px] bg-white border border-[#EAE1D3] p-6 sm:p-8 flex flex-col justify-between"
                  >
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-[#EA580C]">
                        {STORE_NAME}
                      </p>
                      <h1 className="mt-2 font-display text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight text-[#1F1915] leading-[1.1] text-balance">
                        Complete Kitchen Appliances, Cylinders &amp; Burners.
                      </h1>
                      <p className="mt-3 text-sm sm:text-base text-[#574D44] leading-relaxed">
                        Every LPG cylinder size from 3kg to 50kg, domestic &amp; commercial gas burners, air fryers, and heritage cookware—tested for safety and delivered fast.
                      </p>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center gap-3">
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.03, y: -1 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => setSection('catalog')}
                        className="inline-flex items-center gap-2 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-white font-semibold px-6 py-3.5 text-sm transition-colors shadow-xs whitespace-nowrap"
                      >
                        Shop Now
                        <ArrowRight className="h-4 w-4" />
                      </motion.button>
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.03, y: -1 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => setSection('deals')}
                        className="inline-flex items-center gap-2 rounded-full bg-[#FAF6F0] hover:bg-[#F3ECE1] border border-[#DFD5C7] text-[#1F1915] font-semibold px-5 py-3.5 text-sm transition-colors whitespace-nowrap"
                      >
                        <Tag className="h-4 w-4 text-[#9333EA]" />
                        Daily Deals
                      </motion.button>
                    </div>
                  </motion.div>

                  {/* Right: Promo Banner Card matching Screen 2's Special Offer Banner */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.42, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
                    className="group lg:col-span-7 relative rounded-[28px] overflow-hidden border border-[#EAE1D3] min-h-[260px] sm:min-h-[320px]"
                  >
                    <img
                      src={HERO_BANNER_IMAGE}
                      alt="R. Ebuka Complete Kitchen appliances, 4-burner gas stove, LPG cylinder, and digital air fryer"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover lg:h-full transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#1F1915]/85 via-[#1F1915]/45 to-transparent flex flex-col justify-between p-6 sm:p-8 text-white">
                      <div>
                        <span className="inline-block rounded-full bg-[#EA580C] px-3.5 py-1 text-xs font-bold tracking-wide">
                          Daily Kitchen Deal
                        </span>
                        <h2 className="mt-3 font-display text-2xl sm:text-3xl font-extrabold max-w-sm text-balance">
                          Up to 20% OFF Cylinders, Burners &amp; Appliances
                        </h2>
                        <p className="mt-1.5 text-xs sm:text-sm text-[#FAF6F0]/90 max-w-xs">
                          Earn Lilac Rewards on every purchase + same-day express dispatch.
                        </p>
                      </div>

                      <div>
                        <motion.button
                          type="button"
                          whileHover={{ scale: 1.03, x: 2 }}
                          whileTap={{ scale: 0.97 }}
                          onClick={() => setSection('deals')}
                          className="inline-flex items-center gap-2 rounded-full bg-white text-[#1F1915] hover:bg-[#FAF6F0] font-semibold px-5 py-2.5 text-xs sm:text-sm transition-colors"
                        >
                          Explore Daily Deals
                          <ArrowRight className="h-4 w-4" />
                        </motion.button>
                      </div>
                    </div>
                  </motion.div>
                </div>

                {/* 3-Column Trust Strip matching Screen 1 */}
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
                  className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-2xl bg-white border border-[#EAE1D3] p-4"
                >
                  <div className="flex items-center gap-3 px-2">
                    <div className="h-10 w-10 rounded-xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
                      <ShieldCheck className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#1F1915]">100% Genuine &amp; Valve Tested</p>
                      <p className="text-[11px] text-[#63584E]">Hydrostatic &amp; brass seal verified</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 px-2 sm:border-x border-[#EAE1D3]">
                    <div className="h-10 w-10 rounded-xl bg-[#EA580C]/10 text-[#EA580C] flex items-center justify-center shrink-0">
                      <Truck className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#1F1915]">Fast Express Delivery</p>
                      <p className="text-[11px] text-[#63584E]">Live tracking &amp; free over {formatPrice(150000, currency)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 px-2">
                    <div className="h-10 w-10 rounded-xl bg-[#F3E8FF] text-[#9333EA] flex items-center justify-center shrink-0">
                      <Headphones className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#1F1915]">
                        WhatsApp &amp; Desk: {STORE_PHONE_DISPLAY}
                      </p>
                      <p className="text-[11px] text-[#63584E]">
                        24/7 AI &amp; human cylinder safety advice
                      </p>
                    </div>
                  </div>
                </motion.div>
              </section>
            )}

            {/* Shop by Category Horizontal Tiles matching Screen 2 ("Popular Brands") */}
            <section className="mx-auto max-w-7xl px-4 sm:px-6 py-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-display text-lg font-bold text-[#1F1915]">
                  Shop by Kitchen Category
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('all');
                    setSection('catalog');
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline"
                >
                  View All <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pb-1">
                {CATEGORIES.map((cat) => {
                  const Icon = getCategoryIcon(cat.id);
                  const active = selectedCategory === cat.id;
                  return (
                    <motion.button
                      key={cat.id}
                      type="button"
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => {
                        setSelectedCategory(cat.id);
                        if (section === 'deals') setSection('catalog');
                      }}
                      className={`shrink-0 flex items-center gap-3 rounded-2xl px-4 py-3 border transition-colors text-left ${
                        active
                          ? 'bg-[#1F1915] text-white border-[#1F1915] shadow-xs'
                          : 'bg-white text-[#1F1915] border-[#EAE1D3] hover:border-[#EA580C]'
                      }`}
                    >
                      <div
                        className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                          active ? 'bg-[#EA580C] text-white' : 'bg-[#FAF6F0] text-[#EA580C]'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold whitespace-nowrap">{cat.shortLabel}</p>
                        <p
                          className={`text-[11px] whitespace-nowrap ${
                            active ? 'text-[#FAF6F0]/80' : 'text-[#63584E]'
                          }`}
                        >
                          {cat.tagline}
                        </p>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </section>

            {/* Daily Kitchen Deals Strip (shown on Home when no search filter is active) */}
            {section === 'home' && !searchQuery.trim() && selectedCategory === 'all' && (
              <section className="mx-auto max-w-7xl px-4 sm:px-6 py-4">
                <div className="rounded-[28px] bg-[#F3ECE1] border border-[#E5DAC9] p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-[#9333EA]">
                        Limited Today · Save up to 20%
                      </p>
                      <h2 className="font-display text-xl font-bold text-[#1F1915]">
                        Daily Kitchen Deals
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSection('deals')}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#EA580C] hover:underline"
                    >
                      See All Deals <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
                    {dailyDeals.slice(0, 4).map(renderProductCard)}
                  </div>
                </div>
              </section>
            )}

            {/* Best Sellers & Catalog Grid matching Screen 2 */}
            <section className="mx-auto max-w-7xl px-4 sm:px-6 py-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#1F1915]">
                    {section === 'deals'
                      ? 'Today’s Daily Kitchen Deals'
                      : selectedCategory === 'all'
                        ? 'Best Sellers & Complete Kitchen Gear'
                        : CATEGORIES.find((c) => c.id === selectedCategory)?.label}
                  </h2>
                  <p className="text-xs text-[#63584E]">
                    Showing {filteredProducts.length} items · Tap any card to pick cylinder size or burner count
                  </p>
                </div>
                {(selectedCategory !== 'all' || searchQuery.trim() || section === 'deals') && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('all');
                      setSearchQuery('');
                      setSection('home');
                    }}
                    className="text-xs font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap"
                  >
                    Reset Filters
                  </button>
                )}
              </div>

              {filteredProducts.length === 0 ? (
                <div className="rounded-3xl bg-white border border-[#EAE1D3] p-10 text-center">
                  <p className="font-display text-lg font-bold text-[#1F1915]">
                    No matching kitchen gear found
                  </p>
                  <p className="mt-1 text-sm text-[#63584E]">
                    Try searching “12.5kg”, “3-burner”, “cast iron”, or “air fryer”.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
                  {filteredProducts.map(renderProductCard)}
                </div>
              )}
            </section>
          </>
        )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Orange Footer Bar */}
      <footer className="mt-10 bg-gradient-to-r from-[#EA580C] via-[#EA580C] to-[#F97316] border-t border-[#C2410C] py-4 px-4 sm:px-6 text-white no-print">
        <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-medium text-[#FAF6F0]">
            Genuine Cylinders, Burners &amp; Appliances · WhatsApp &amp; Call:{' '}
            <span className="font-mono font-bold">{STORE_PHONE_DISPLAY}</span>
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <motion.button
              type="button"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="rounded-full bg-white/15 hover:bg-white/25 border border-white/30 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors whitespace-nowrap"
            >
              Back to Top
            </motion.button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar matching Screen 2 (<= 15% viewport height, storefront only) */}
      {section !== 'admin' && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#EAE1D3] px-2 py-1.5 grid grid-cols-5 items-center no-print"
        >
          {[
            { id: 'home' as const, label: 'Home', icon: LayoutGrid },
            { id: 'deals' as const, label: 'Deals', icon: Tag },
            { id: 'tracking' as const, label: 'Track', icon: Truck },
            { id: 'rewards' as const, label: 'Rewards', icon: Crown },
            { id: 'profile' as const, label: 'Profile', icon: UserIcon },
          ].map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateToSection(item.id)}
                className={`flex flex-col items-center justify-center py-1 rounded-xl transition-colors ${
                  active ? 'text-[#EA580C]' : 'text-[#63584E]'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="mt-0.5 text-[10px] font-semibold">{item.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Modals & Drawers */}
      {activeProduct && (
        <ProductDetailModal
          product={activeProduct}
          currency={currency}
          isWishlisted={wishlistIds.includes(activeProduct.id)}
          reviews={allReviews}
          isSignedIn={Boolean(user)}
          onClose={() => setActiveProduct(null)}
          onToggleWishlist={handleToggleWishlist}
          onAddToCart={handleAddToCart}
          onSubmitReview={handleSubmitReview}
          onRequireSignIn={handleSignIn}
          onShareToast={showToast}
        />
      )}

      <CartDrawer
        open={cartOpen}
        items={cart}
        currency={currency}
        loyaltyPoints={profile?.loyaltyPoints ?? 0}
        redeemPoints={redeemPoints}
        onToggleRedeemPoints={() => setRedeemPoints((r) => !r)}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onProceedCheckout={() => {
          setCartOpen(false);
          setCheckoutOpen(true);
        }}
      />

      <CheckoutModal
        open={checkoutOpen}
        items={cart}
        currency={currency}
        profile={profile}
        redeemPoints={redeemPoints}
        isSignedIn={Boolean(user)}
        onClose={() => setCheckoutOpen(false)}
        onRequireSignIn={handleSignIn}
        onPlaceOrder={handlePlaceOrder}
      />

      <NotificationsDrawer
        open={notificationsOpen}
        notifications={notifications}
        browserPushGranted={browserPushGranted}
        onRequestBrowserPush={handleRequestBrowserPush}
        onMarkAllRead={handleMarkAllNotifsRead}
        onClose={() => setNotificationsOpen(false)}
      />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={showToast}
      />

      {/* AI Chatbot + WhatsApp Live Chat (front store) */}
      {section !== 'admin' && <SupportWidget />}

      {/* Toast Feedback */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            key={toastMsg}
            role="status"
            initial={{ opacity: 0, y: -18, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            className="fixed top-20 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full bg-[#1F1915] text-white px-5 py-2.5 text-xs font-semibold shadow-xl"
          >
            <CheckCircle2 className="h-4 w-4 text-[#F97316] shrink-0" />
            <span>{toastMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
    </MotionConfig>
  );
}
