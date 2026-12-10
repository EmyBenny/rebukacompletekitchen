import React, { useEffect, useMemo, useState } from 'react';
import {
  Store,
  Package,
  Search,
  Plus,
  Minus,
  Trash2,
  Printer,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  ShieldCheck,
  Tag,
  Banknote,
  CreditCard,
  Building2,
  Save,
  ChevronRight,
  X,
  ArrowLeft,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  ADMIN_EMAIL,
  CATEGORIES,
  STORE_PHONE_DISPLAY,
  formatPrice,
} from '../data/catalog';
import {
  CategoryId,
  CurrencyCode,
  OrderRecord,
  OrderStatus,
  PosCartItem,
  PosPaymentMethod,
  PosSaleRecord,
  Product,
  ProductVariant,
} from '../types';
import { ReceiptModal } from './ReceiptModal';

export type AdminTab = 'pos' | 'inventory' | 'orders' | 'ledger';

interface AdminPortalViewProps {
  user: User | null;
  isAdmin: boolean;
  products: Product[];
  cloudProductIds: string[];
  currency: CurrencyCode;
  activeTab: AdminTab;
  onPendingOrdersCountChange?: (count: number) => void;
  onRequireSignIn: () => void;
  onReloadInventory: () => Promise<void>;
  onNotifyToast: (msg: string) => void;
  onExitPortal: () => void;
}

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

function buildProductPayload(product: Product, isNew: boolean) {
  const payload: Record<string, unknown> = {
    id: product.id,
    name: product.name.trim().slice(0, 140),
    brand: product.brand.trim().slice(0, 80),
    category: product.category,
    categoryLabel: product.categoryLabel.trim().slice(0, 60),
    shortSpec: product.shortSpec.trim().slice(0, 120),
    description: product.description.trim().slice(0, 1200),
    isDailyDeal: Boolean(product.isDailyDeal),
    isBestSeller: Boolean(product.isBestSeller),
    rating: Number(product.rating || 4.8),
    reviewCount: Math.max(0, Math.round(Number(product.reviewCount || 0))),
    variantGroupLabel: product.variantGroupLabel.trim().slice(0, 60),
    variants: product.variants.slice(0, 15).map((v) => ({
      id: v.id,
      label: v.label,
      specDetail: v.specDetail,
      priceNgn: Math.max(0, Math.round(Number(v.priceNgn))),
      originalPriceNgn: Math.max(0, Math.round(Number(v.originalPriceNgn))),
      stockCount: Math.max(0, Math.round(Number(v.stockCount))),
    })),
    highlights: product.highlights.slice(0, 15),
    updatedAt: serverTimestamp(),
  };

  if (product.image) {
    payload.image = product.image.slice(0, 300);
  }
  if (product.visualType) {
    payload.visualType = product.visualType.slice(0, 40);
  }
  if (isNew) {
    payload.createdAt = serverTimestamp();
  }
  return payload;
}

export const AdminPortalView: React.FC<AdminPortalViewProps> = ({
  user,
  isAdmin,
  products,
  cloudProductIds,
  currency,
  activeTab,
  onPendingOrdersCountChange,
  onRequireSignIn,
  onReloadInventory,
  onNotifyToast,
  onExitPortal,
}) => {

  const [previewMode, setPreviewMode] = useState(false);
  const [previewProductMap, setPreviewProductMap] = useState<Record<string, Product>>({});
  const [previewSales, setPreviewSales] = useState<PosSaleRecord[]>([]);

  // Admin real-time collections
  const [allOrders, setAllOrders] = useState<OrderRecord[]>([]);
  const [posSales, setPosSales] = useState<PosSaleRecord[]>([]);

  // POS Register state
  const [posSearch, setPosSearch] = useState('');
  const [posCategory, setPosCategory] = useState<CategoryId>('all');
  const [posCart, setPosCart] = useState<PosCartItem[]>([]);
  const [posCustomerName, setPosCustomerName] = useState('Walk-in Customer');
  const [posCustomerPhone, setPosCustomerPhone] = useState('');
  const [posDiscountNgn, setPosDiscountNgn] = useState<string>('0');
  const [posPaymentMethod, setPosPaymentMethod] = useState<PosPaymentMethod>('cash');
  const [posAmountTendered, setPosAmountTendered] = useState<string>('');
  const [posNote, setPosNote] = useState('');
  const [submittingSale, setSubmittingSale] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<PosSaleRecord | null>(null);

  // Inventory Manager state
  const [invSearch, setInvSearch] = useState('');
  const [syncingCatalog, setSyncingCatalog] = useState(false);
  const [savingVariantKey, setSavingVariantKey] = useState<string | null>(null);
  const [draftEdits, setDraftEdits] = useState<
    Record<string, { priceNgn: number; originalPriceNgn: number; stockCount: number }>
  >({});
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [newProdName, setNewProdName] = useState('');
  const [newProdBrand, setNewProdBrand] = useState('Ebuka Kitchen');
  const [newProdCategory, setNewProdCategory] =
    useState<Exclude<CategoryId, 'all'>>('appliances');
  const [newProdShortSpec, setNewProdShortSpec] = useState('');
  const [newProdDesc, setNewProdDesc] = useState('');
  const [newProdVariantLabel, setNewProdVariantLabel] = useState('Standard');
  const [newProdPrice, setNewProdPrice] = useState('45000');
  const [newProdStock, setNewProdStock] = useState('20');
  const [newProdDeal, setNewProdDeal] = useState(false);
  const [creatingProduct, setCreatingProduct] = useState(false);

  // Orders & Ledger Filters
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderStatus>('all');
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [ledgerSearch, setLedgerSearch] = useState('');

  // Attach real-time listeners only when verified admin is active
  const adminUid = user?.uid;
  useEffect(() => {
    if (!adminUid || !isAdmin) {
      setAllOrders([]);
      setPosSales([]);
      return;
    }

    const ordersUnsub = onSnapshot(
      query(collection(db, 'orders'), limit(50)),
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
            deliverySlot: data.deliverySlot,
            paymentMethod: data.paymentMethod,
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
        setAllOrders(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'orders')
    );

    const posUnsub = onSnapshot(
      query(collection(db, 'posSales'), limit(50)),
      (snap) => {
        const list: PosSaleRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            receiptNumber: String(data.receiptNumber),
            cashierUid: String(data.cashierUid),
            cashierName: String(data.cashierName),
            customerName: String(data.customerName),
            customerPhone: String(data.customerPhone || ''),
            paymentMethod: data.paymentMethod as PosPaymentMethod,
            items: Array.isArray(data.items) ? data.items : [],
            subtotal: Number(data.subtotal || 0),
            discount: Number(data.discount || 0),
            total: Number(data.total || 0),
            amountTendered:
              typeof data.amountTendered === 'number' ? data.amountTendered : undefined,
            changeDue: typeof data.changeDue === 'number' ? data.changeDue : undefined,
            note: data.note ? String(data.note) : undefined,
            createdAtMs: toMillis(data.createdAt),
            updatedAtMs: toMillis(data.updatedAt),
          };
        });
        list.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setPosSales(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'posSales')
    );

    return () => {
      ordersUnsub();
      posUnsub();
    };
  }, [adminUid, isAdmin]);

  const isCloudAdmin = Boolean(user && isAdmin);

  const effectiveProducts = useMemo(() => {
    if (isCloudAdmin) return products;
    const baseIds = new Set(products.map((p) => p.id));
    const merged = products.map((p) => previewProductMap[p.id] ?? p);
    const customLocal = Object.values(previewProductMap).filter((p) => !baseIds.has(p.id));
    return [...customLocal, ...merged];
  }, [isCloudAdmin, products, previewProductMap]);

  const effectiveSales = isCloudAdmin ? posSales : previewSales;

  // Computed Real Metrics
  const metrics = useMemo(() => {
    const posRevenue = effectiveSales.reduce((s, r) => s + r.total, 0);
    const onlineRevenue = allOrders.reduce((s, o) => s + o.total, 0);
    const pendingDispatch = allOrders.filter((o) => o.status !== 'delivered').length;
    let totalUnits = 0;
    let lowStockVariants = 0;
    effectiveProducts.forEach((p) => {
      p.variants.forEach((v) => {
        totalUnits += v.stockCount;
        if (v.stockCount <= 10) lowStockVariants += 1;
      });
    });
    return {
      posRevenue,
      posCount: effectiveSales.length,
      onlineRevenue,
      onlineCount: allOrders.length,
      pendingDispatch,
      totalUnits,
      lowStockVariants,
    };
  }, [effectiveSales, allOrders, effectiveProducts]);

  useEffect(() => {
    onPendingOrdersCountChange?.(metrics.pendingDispatch);
  }, [metrics.pendingDispatch, onPendingOrdersCountChange]);

  // Filtered Lists
  const posProducts = useMemo(() => {
    const q = posSearch.trim().toLowerCase();
    return effectiveProducts.filter((p) => {
      const catMatch = posCategory === 'all' || p.category === posCategory;
      const qMatch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.variants.some((v) => v.label.toLowerCase().includes(q));
      return catMatch && qMatch;
    });
  }, [effectiveProducts, posSearch, posCategory]);

  const inventoryProducts = useMemo(() => {
    const q = invSearch.trim().toLowerCase();
    if (!q) return effectiveProducts;
    return effectiveProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q) ||
        p.variants.some((v) => v.label.toLowerCase().includes(q))
    );
  }, [effectiveProducts, invSearch]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return allOrders.filter((o) => {
      const statusMatch = orderStatusFilter === 'all' || o.status === orderStatusFilter;
      const qMatch =
        !q ||
        o.orderCode.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q);
      return statusMatch && qMatch;
    });
  }, [allOrders, orderSearch, orderStatusFilter]);

  const filteredSales = useMemo(() => {
    const q = ledgerSearch.trim().toLowerCase();
    if (!q) return effectiveSales;
    return effectiveSales.filter(
      (s) =>
        s.receiptNumber.toLowerCase().includes(q) ||
        s.customerName.toLowerCase().includes(q) ||
        s.customerPhone.toLowerCase().includes(q)
    );
  }, [effectiveSales, ledgerSearch]);

  // Gate non-signed-in or non-admin users cleanly, with optional UI Preview Mode
  if (!isCloudAdmin && !previewMode) {
    return (
      <section className="mx-auto max-w-3xl px-4 sm:px-6 py-10">
        <div className="rounded-3xl bg-white border border-[#EAE1D3] p-8 text-center shadow-xs">
          <div className="mx-auto mb-4 h-14 w-14 rounded-2xl bg-[#EA580C]/10 text-[#EA580C] flex items-center justify-center">
            <Store className="h-7 w-7" />
          </div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#9333EA]">
            R. Ebuka Complete Kitchen Operations
          </p>
          <h2 className="mt-1 font-display text-2xl font-extrabold text-[#1F1915]">
            Inventory &amp; Physical Store POS
          </h2>
          <p className="mt-2 text-sm text-[#63584E] max-w-md mx-auto">
            {!user
              ? `Sign in with the store administrator account (${ADMIN_EMAIL}) via Email & Password or Google for live Firestore sync, or launch Preview Mode to test Inventory & POS immediately.`
              : user.email === ADMIN_EMAIL && !user.emailVerified
                ? `Signed in as ${user.email}, but email verification is pending. Verify your email or sign in with Google for live cloud sync, or use Preview Mode below.`
                : `Signed in as ${user.email}. Live Firestore writes require ${ADMIN_EMAIL}, or you can preview the Inventory & POS UI locally.`}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onRequireSignIn}
              className="rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold px-6 py-3 transition-colors"
            >
              {user ? 'Sign In / Switch Account' : 'Sign In as Store Admin'}
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode(true)}
              className="rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-bold px-6 py-3 transition-colors"
            >
              Preview Inventory &amp; POS
            </button>
            <button
              type="button"
              onClick={onExitPortal}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#F3ECE1] hover:bg-[#E7DDD0] text-[#1F1915] text-xs font-semibold px-5 py-3 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Storefront
            </button>
          </div>
        </div>
      </section>
    );
  }

  // Persist a product document to Firestore inventory (or local preview map)
  const saveProductToCloud = async (updatedProduct: Product) => {
    if (!isCloudAdmin) {
      setPreviewProductMap((prev) => ({
        ...prev,
        [updatedProduct.id]: updatedProduct,
      }));
      return;
    }
    const isNew = !cloudProductIds.includes(updatedProduct.id);
    const ref = doc(db, 'inventory', updatedProduct.id);
    const payload = buildProductPayload(updatedProduct, isNew);
    try {
      if (isNew) {
        await setDoc(ref, payload);
      } else {
        await updateDoc(ref, payload);
      }
    } catch (error) {
      handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, `inventory/${updatedProduct.id}`);
    }
  };

  // 1-Click Sync all un-synced catalog products into Firestore
  const handleSyncCatalogToCloud = async () => {
    if (!isCloudAdmin) {
      onRequireSignIn();
      return;
    }
    setSyncingCatalog(true);
    try {
      const missing = products.filter((p) => !cloudProductIds.includes(p.id));
      const targets = missing.length > 0 ? missing : products;
      for (const prod of targets) {
        await saveProductToCloud(prod);
      }
      await onReloadInventory();
      onNotifyToast(`Synced ${targets.length} kitchen items to live Firestore inventory!`);
    } finally {
      setSyncingCatalog(false);
    }
  };

  // POS Cart Handlers
  const handleAddToPosCart = (product: Product, variant: ProductVariant) => {
    setPosCart((prev) => {
      const existing = prev.find(
        (i) => i.productId === product.id && i.variantId === variant.id
      );
      if (existing) {
        return prev.map((i) =>
          i.productId === product.id && i.variantId === variant.id
            ? { ...i, quantity: Math.min(99, i.quantity + 1) }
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
          quantity: 1,
          availableStock: variant.stockCount,
        },
      ];
    });
  };

  const handleUpdatePosQty = (productId: string, variantId: string, delta: number) => {
    setPosCart((prev) =>
      prev
        .map((i) =>
          i.productId === productId && i.variantId === variantId
            ? { ...i, quantity: i.quantity + delta }
            : i
        )
        .filter((i) => i.quantity > 0)
    );
  };

  const posSubtotal = posCart.reduce((s, i) => s + i.unitPriceNgn * i.quantity, 0);
  const posDiscount = Math.min(posSubtotal, Math.max(0, Math.round(Number(posDiscountNgn) || 0)));
  const posTotal = Math.max(0, posSubtotal - posDiscount);
  const posTenderedNum = Math.max(0, Math.round(Number(posAmountTendered) || 0));
  const posChangeDue =
    posPaymentMethod === 'cash' && posTenderedNum >= posTotal
      ? posTenderedNum - posTotal
      : 0;

  // Complete In-Store Physical Sale, Deduct Stock in Cloud (or Preview), and Open Receipt
  const handleCompletePosSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (posCart.length === 0 || submittingSale) return;

    setSubmittingSale(true);
    const saleId = `pos_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const receiptNumber = `POS-${Math.floor(100000 + Math.random() * 900000)}`;
    const cleanCustomer = posCustomerName.trim().slice(0, 100) || 'Walk-in Customer';
    const cleanPhone = posCustomerPhone.trim().slice(0, 30);
    const cashierName = (user?.displayName || 'Store Counter Staff').slice(0, 100);

    const itemsSnapshot = posCart.slice(0, 30).map((i) => ({
      productId: i.productId,
      variantId: i.variantId,
      productName: i.productName,
      variantLabel: i.variantLabel,
      unitPriceNgn: i.unitPriceNgn,
      quantity: i.quantity,
    }));

    try {
      if (isCloudAdmin && user) {
        const salePayload: Record<string, unknown> = {
          receiptNumber,
          cashierUid: user.uid,
          cashierName,
          customerName: cleanCustomer,
          customerPhone: cleanPhone,
          paymentMethod: posPaymentMethod,
          items: itemsSnapshot,
          subtotal: posSubtotal,
          discount: posDiscount,
          total: posTotal,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        if (posPaymentMethod === 'cash' && posTenderedNum > 0) {
          salePayload.amountTendered = posTenderedNum;
          salePayload.changeDue = posChangeDue;
        }
        if (posNote.trim()) {
          salePayload.note = posNote.trim().slice(0, 240);
        }

        await setDoc(doc(db, 'posSales', saleId), salePayload);
      }

      // Deduct stock per affected product
      const affectedProductIds = Array.from(new Set(posCart.map((c) => c.productId)));
      for (const prodId of affectedProductIds) {
        const prod = effectiveProducts.find((p) => p.id === prodId);
        if (!prod) continue;
        const updatedVariants = prod.variants.map((v) => {
          const soldLine = posCart.find(
            (c) => c.productId === prodId && c.variantId === v.id
          );
          if (!soldLine) return v;
          return {
            ...v,
            stockCount: Math.max(0, v.stockCount - soldLine.quantity),
          };
        });
        await saveProductToCloud({ ...prod, variants: updatedVariants });
      }

      if (isCloudAdmin) {
        await onReloadInventory();
      }

      const completedSale: PosSaleRecord = {
        id: saleId,
        receiptNumber,
        cashierUid: user?.uid || 'preview-staff',
        cashierName,
        customerName: cleanCustomer,
        customerPhone: cleanPhone,
        paymentMethod: posPaymentMethod,
        items: itemsSnapshot,
        subtotal: posSubtotal,
        discount: posDiscount,
        total: posTotal,
        amountTendered:
          posPaymentMethod === 'cash' && posTenderedNum > 0 ? posTenderedNum : undefined,
        changeDue:
          posPaymentMethod === 'cash' && posTenderedNum > 0 ? posChangeDue : undefined,
        note: posNote.trim() || undefined,
        createdAtMs: Date.now(),
        updatedAtMs: Date.now(),
      };

      if (!isCloudAdmin) {
        setPreviewSales((prev) => [completedSale, ...prev]);
      }

      setActiveReceipt(completedSale);
      setPosCart([]);
      setPosCustomerName('Walk-in Customer');
      setPosCustomerPhone('');
      setPosDiscountNgn('0');
      setPosAmountTendered('');
      setPosNote('');
      onNotifyToast(
        isCloudAdmin
          ? `Sale ${receiptNumber} completed & stock deducted!`
          : `Preview Receipt ${receiptNumber} generated!`
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `posSales/${saleId}`);
    } finally {
      setSubmittingSale(false);
    }
  };

  // Inventory Draft Helpers
  const getVariantDraft = (productId: string, variant: ProductVariant) => {
    const key = `${productId}__${variant.id}`;
    return (
      draftEdits[key] ?? {
        priceNgn: variant.priceNgn,
        originalPriceNgn: variant.originalPriceNgn,
        stockCount: variant.stockCount,
      }
    );
  };

  const setVariantDraft = (
    productId: string,
    variant: ProductVariant,
    patch: Partial<{ priceNgn: number; originalPriceNgn: number; stockCount: number }>
  ) => {
    const key = `${productId}__${variant.id}`;
    const current = getVariantDraft(productId, variant);
    setDraftEdits((prev) => ({
      ...prev,
      [key]: { ...current, ...patch },
    }));
  };

  const handleSaveVariantEdit = async (product: Product, variant: ProductVariant) => {
    const key = `${product.id}__${variant.id}`;
    const draft = getVariantDraft(product.id, variant);
    setSavingVariantKey(key);
    try {
      const updatedVariants = product.variants.map((v) =>
        v.id === variant.id
          ? {
              ...v,
              priceNgn: Math.max(0, Math.round(draft.priceNgn)),
              originalPriceNgn: Math.max(0, Math.round(draft.originalPriceNgn)),
              stockCount: Math.max(0, Math.round(draft.stockCount)),
            }
          : v
      );
      await saveProductToCloud({ ...product, variants: updatedVariants });
      if (isCloudAdmin) {
        await onReloadInventory();
      }
      onNotifyToast(`Saved ${product.name} (${variant.label})`);
    } finally {
      setSavingVariantKey(null);
    }
  };

  const handleToggleDailyDeal = async (product: Product) => {
    await saveProductToCloud({ ...product, isDailyDeal: !product.isDailyDeal });
    if (isCloudAdmin) {
      await onReloadInventory();
    }
    onNotifyToast(
      !product.isDailyDeal
        ? `${product.name} added to Daily Deals`
        : `${product.name} removed from Daily Deals`
    );
  };

  const handleCreateNewProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProdName.trim() || creatingProduct) return;
    setCreatingProduct(true);
    try {
      const slug = newProdName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 28);
      const id = `item_${slug || 'kitchen'}_${Date.now().toString(36).slice(-4)}`;
      const catObj = CATEGORIES.find((c) => c.id === newProdCategory);
      const priceVal = Math.max(100, Math.round(Number(newProdPrice) || 45000));
      const stockVal = Math.max(0, Math.round(Number(newProdStock) || 10));

      const newProduct: Product = {
        id,
        name: newProdName.trim(),
        brand: newProdBrand.trim() || 'R. Ebuka Select',
        category: newProdCategory,
        categoryLabel: catObj?.label || 'Kitchen Gear',
        shortSpec: newProdShortSpec.trim() || 'Store Verified Quality',
        description:
          newProdDesc.trim() ||
          'Genuine kitchen appliance & gas equipment stocked by R. Ebuka Complete Kitchen.',
        visualType: newProdCategory === 'cylinders' ? 'cylinder-3kg' : 'regulator-kit',
        isDailyDeal: newProdDeal,
        isBestSeller: false,
        rating: 4.9,
        reviewCount: 1,
        variantGroupLabel: 'Size / Model',
        highlights: [
          'Inspected and warranty-backed by R. Ebuka Complete Kitchen',
          `Support & wholesale inquiries: ${STORE_PHONE_DISPLAY}`,
        ],
        variants: [
          {
            id: 'std',
            label: newProdVariantLabel.trim() || 'Standard',
            specDetail: newProdShortSpec.trim() || 'In-Store & Online Stock',
            priceNgn: priceVal,
            originalPriceNgn: newProdDeal ? Math.round(priceVal * 1.15) : priceVal,
            stockCount: stockVal,
          },
        ],
      };

      if (isCloudAdmin) {
        await setDoc(doc(db, 'inventory', id), buildProductPayload(newProduct, true));
        await onReloadInventory();
      } else {
        setPreviewProductMap((prev) => ({ ...prev, [id]: newProduct }));
      }
      setShowAddProduct(false);
      setNewProdName('');
      setNewProdShortSpec('');
      setNewProdDesc('');
      onNotifyToast(`${newProduct.name} added to ${isCloudAdmin ? 'live store & POS' : 'local preview'}!`);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'inventory/new');
    } finally {
      setCreatingProduct(false);
    }
  };

  // Admin Online Order Status Advancement
  const handleAdminAdvanceOrder = async (order: OrderRecord) => {
    const transitions: Record<OrderStatus, { next: OrderStatus; note: string } | null> = {
      confirmed: {
        next: 'preparing',
        note: 'Cylinder valve & appliance safety inspection passed at store desk.',
      },
      preparing: {
        next: 'dispatched',
        note: `Dispatched from R. Ebuka Complete Kitchen. Rider line: ${STORE_PHONE_DISPLAY}.`,
      },
      dispatched: {
        next: 'delivered',
        note: 'Delivered safely and confirmed by dispatch desk.',
      },
      delivered: null,
    };

    const step = transitions[order.status];
    if (!step) return;
    setUpdatingOrderId(order.id);
    try {
      await updateDoc(doc(db, 'orders', order.id), {
        status: step.next,
        statusNote: step.note,
        updatedAt: serverTimestamp(),
      });

      const notifId = `ntf_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      await setDoc(doc(db, 'notifications', notifId), {
        userId: order.userId,
        orderId: order.id,
        title: `Order #${order.orderCode} — ${step.next.toUpperCase()}`,
        body: step.note,
        type: 'order',
        read: false,
        createdAt: serverTimestamp(),
      });

      onNotifyToast(`Order #${order.orderCode} updated to ${step.next}`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
    } finally {
      setUpdatingOrderId(null);
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 py-6 space-y-6">
      {/* Portal Top Header */}
      <div className="rounded-3xl bg-white border border-[#EAE1D3] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-[#EA580C] to-[#9333EA] text-white flex items-center justify-center shrink-0">
            <Store className="h-6 w-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#9333EA]">
                Unified Inventory &amp; Physical Store POS
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#15803D]">
                <ShieldCheck className="h-3.5 w-3.5" />
                {isCloudAdmin ? `Admin: ${user?.email}` : 'UI Preview Mode (Local Session)'}
              </span>
            </div>
            <h1 className="font-display text-2xl font-extrabold text-[#1F1915]">
              Inventory Portal &amp; Counter Register
            </h1>
            <p className="text-xs text-[#63584E]">
              Store WhatsApp &amp; Desk Line: <span className="font-mono font-bold">{STORE_PHONE_DISPLAY}</span> ·{' '}
              {isCloudAdmin
                ? 'Live Firestore sync across online storefront and physical shop'
                : 'Local preview active — Sign in as Store Admin to sync changes to Cloud Firestore'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!isCloudAdmin ? (
            <button
              type="button"
              onClick={onRequireSignIn}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold px-4 py-2.5 transition-colors whitespace-nowrap"
            >
              Sign In for Cloud Sync
            </button>
          ) : (
            <button
              type="button"
              disabled={syncingCatalog}
              onClick={handleSyncCatalogToCloud}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] hover:bg-[#DBEAFE] border border-[#BFDBFE] text-[#1D4ED8] text-xs font-bold px-4 py-2.5 transition-colors whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncingCatalog ? 'animate-spin' : ''}`} />
              {cloudProductIds.length < products.length
                ? `Sync ${products.length - cloudProductIds.length} Items to Cloud`
                : 'Refresh Cloud Inventory'}
            </button>
          )}
          <button
            type="button"
            onClick={onExitPortal}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#F3ECE1] hover:bg-[#E7DDD0] text-[#1F1915] text-xs font-semibold px-4 py-2.5 transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Storefront
          </button>
        </div>
      </div>

      {/* Live KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-white border border-[#EAE1D3] p-4">
          <p className="text-xs font-semibold text-[#63584E]">In-Store POS Sales</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[#1F1915] tabular-nums">
            {formatPrice(metrics.posRevenue, currency)}
          </p>
          <p className="mt-0.5 text-[11px] font-semibold text-[#EA580C] tabular-nums">
            {metrics.posCount} receipts issued
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-[#EAE1D3] p-4">
          <p className="text-xs font-semibold text-[#63584E]">Online Store Revenue</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[#1F1915] tabular-nums">
            {formatPrice(metrics.onlineRevenue, currency)}
          </p>
          <p className="mt-0.5 text-[11px] font-semibold text-[#1D4ED8] tabular-nums">
            {metrics.onlineCount} online orders
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-[#EAE1D3] p-4">
          <p className="text-xs font-semibold text-[#63584E]">Pending Online Dispatch</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[#1F1915] tabular-nums">
            {metrics.pendingDispatch}
          </p>
          <p className="mt-0.5 text-[11px] text-[#63584E]">
            Awaiting delivery completion
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-[#EAE1D3] p-4">
          <p className="text-xs font-semibold text-[#63584E]">Total Store Stock</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[#1F1915] tabular-nums">
            {metrics.totalUnits.toLocaleString()} units
          </p>
          <p
            className={`mt-0.5 text-[11px] font-semibold tabular-nums ${
              metrics.lowStockVariants > 0 ? 'text-[#EA580C]' : 'text-[#15803D]'
            }`}
          >
            {metrics.lowStockVariants > 0
              ? `${metrics.lowStockVariants} variants low stock (≤10)`
              : 'All variants healthy'}
          </p>
        </div>
      </div>

      {/* TAB 1: PHYSICAL STORE POS & RECEIPT */}
      {activeTab === 'pos' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Product & Variant Picker */}
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-2xl bg-white border border-[#EAE1D3] p-4 space-y-3">
              <div className="relative">
                <Search className="h-4 w-4 text-[#8C7F72] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={posSearch}
                  onChange={(e) => setPosSearch(e.target.value)}
                  placeholder="Scan or search item (e.g. 12.5kg, 3-burner, air fryer, regulator)..."
                  className="w-full rounded-full bg-[#FAF6F0] border border-[#DFD5C7] pl-10 pr-4 py-2.5 text-sm text-[#1F1915] focus:outline-none focus:border-[#EA580C]"
                />
              </div>
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                {CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setPosCategory(c.id)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                      posCategory === c.id
                        ? 'bg-[#EA580C] text-white border-[#EA580C]'
                        : 'bg-[#FAF6F0] text-[#574D44] border-[#EAE1D3] hover:border-[#EA580C]'
                    }`}
                  >
                    {c.shortLabel}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {posProducts.map((product) => (
                <div
                  key={product.id}
                  className="rounded-2xl bg-white border border-[#EAE1D3] p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#63584E]">
                        {product.categoryLabel}
                      </span>
                      {product.isDailyDeal && (
                        <span className="text-[10px] font-bold uppercase text-[#9333EA]">
                          Daily Deal
                        </span>
                      )}
                    </div>
                    <h3 className="mt-0.5 font-display text-sm font-bold text-[#1F1915]">
                      {product.name}
                    </h3>
                  </div>

                  <div className="space-y-1.5">
                    {product.variants.map((variant) => {
                      const outOfStock = variant.stockCount <= 0;
                      return (
                        <button
                          key={variant.id}
                          type="button"
                          onClick={() => handleAddToPosCart(product, variant)}
                          className="w-full flex items-center justify-between gap-2 rounded-xl bg-[#FAF6F0] hover:bg-[#F3ECE1] border border-[#EAE1D3] px-3 py-2 text-left transition-colors"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#1F1915] truncate">
                              {variant.label}
                            </p>
                            <p
                              className={`text-[10px] font-semibold tabular-nums ${
                                outOfStock
                                  ? 'text-red-600'
                                  : variant.stockCount <= 10
                                    ? 'text-[#EA580C]'
                                    : 'text-[#15803D]'
                              }`}
                            >
                              {variant.stockCount} in stock
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-display text-xs font-extrabold text-[#1F1915] tabular-nums">
                              {formatPrice(variant.priceNgn, currency)}
                            </span>
                            <span className="h-6 w-6 rounded-full bg-[#EA580C] text-white flex items-center justify-center">
                              <Plus className="h-3.5 w-3.5" />
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Physical Counter Register & Receipt Trigger */}
          <form
            onSubmit={handleCompletePosSale}
            className="lg:col-span-5 rounded-3xl bg-white border border-[#EAE1D3] p-5 space-y-4 lg:sticky lg:top-20 shadow-xs"
          >
            <div className="flex items-center justify-between border-b border-[#F3ECE1] pb-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#1F1915]">
                  Counter Sale Register
                </h2>
                <p className="text-xs text-[#63584E]">
                  Auto-deducts store stock &amp; prints customer receipt
                </p>
              </div>
              {posCart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setPosCart([])}
                  className="text-xs font-semibold text-red-600 hover:underline"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Walk-in Customer Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#63584E] mb-1">
                  Customer Name
                </label>
                <input
                  type="text"
                  required
                  value={posCustomerName}
                  onChange={(e) => setPosCustomerName(e.target.value)}
                  placeholder="Walk-in Customer"
                  className="w-full rounded-xl bg-[#FAF6F0] border border-[#DFD5C7] px-3 py-2 text-xs text-[#1F1915] focus:outline-none focus:border-[#EA580C]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#63584E] mb-1">
                  Phone (Optional WhatsApp Receipt)
                </label>
                <input
                  type="tel"
                  value={posCustomerPhone}
                  onChange={(e) => setPosCustomerPhone(e.target.value)}
                  placeholder="080... or 090..."
                  className="w-full rounded-xl bg-[#FAF6F0] border border-[#DFD5C7] px-3 py-2 text-xs text-[#1F1915] focus:outline-none focus:border-[#EA580C]"
                />
              </div>
            </div>

            {/* POS Line Items */}
            <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
              {posCart.length === 0 ? (
                <div className="rounded-2xl bg-[#FAF6F0] border border-dashed border-[#DFD5C7] p-6 text-center text-xs text-[#63584E]">
                  Tap any item size on the left to ring it up at the counter.
                </div>
              ) : (
                posCart.map((item) => (
                  <div
                    key={`${item.productId}-${item.variantId}`}
                    className="rounded-xl bg-[#FAF6F0] border border-[#EAE1D3] p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#1F1915] truncate">
                        {item.productName}
                      </p>
                      <p className="text-[11px] text-[#63584E] tabular-nums">
                        {item.variantLabel} · {formatPrice(item.unitPriceNgn, currency)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdatePosQty(item.productId, item.variantId, -1)
                        }
                        aria-label="Decrease POS quantity"
                        className="h-7 w-7 rounded-full bg-white border border-[#DFD5C7] flex items-center justify-center hover:bg-[#F3ECE1]"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-6 text-center text-xs font-bold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdatePosQty(item.productId, item.variantId, 1)
                        }
                        aria-label="Increase POS quantity"
                        className="h-7 w-7 rounded-full bg-white border border-[#DFD5C7] flex items-center justify-center hover:bg-[#F3ECE1]"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPosCart((prev) =>
                            prev.filter(
                              (c) =>
                                !(
                                  c.productId === item.productId &&
                                  c.variantId === item.variantId
                                )
                            )
                          )
                        }
                        aria-label="Remove line"
                        className="ml-1 text-[#8C7F72] hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Discount & Payment Options */}
            <div className="space-y-3 border-t border-[#F3ECE1] pt-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#63584E] mb-1">
                    Discount (₦ NGN)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={posDiscountNgn}
                    onChange={(e) => setPosDiscountNgn(e.target.value)}
                    className="w-full rounded-xl bg-[#FAF6F0] border border-[#DFD5C7] px-3 py-2 text-xs font-mono text-[#1F1915] focus:outline-none focus:border-[#EA580C]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#63584E] mb-1">
                    Counter Note (Optional)
                  </label>
                  <input
                    type="text"
                    value={posNote}
                    onChange={(e) => setPosNote(e.target.value)}
                    maxLength={240}
                    placeholder="Valve checked / Cylinder swap"
                    className="w-full rounded-xl bg-[#FAF6F0] border border-[#DFD5C7] px-3 py-2 text-xs text-[#1F1915] focus:outline-none focus:border-[#EA580C]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#63584E] mb-1.5">
                  Payment Method
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'cash' as const, label: 'Cash', icon: Banknote },
                    { id: 'pos_card' as const, label: 'POS Card', icon: CreditCard },
                    { id: 'transfer' as const, label: 'Transfer', icon: Building2 },
                  ].map((pm) => {
                    const Icon = pm.icon;
                    const active = posPaymentMethod === pm.id;
                    return (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => setPosPaymentMethod(pm.id)}
                        className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold border transition-colors ${
                          active
                            ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                            : 'bg-[#FAF6F0] text-[#1F1915] border-[#DFD5C7]'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {pm.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {posPaymentMethod === 'cash' && (
                <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#FAF6F0] p-3 border border-[#EAE1D3]">
                  <div>
                    <label className="block text-[10px] font-semibold text-[#63584E] mb-1">
                      Cash Tendered (₦)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={posAmountTendered}
                      onChange={(e) => setPosAmountTendered(e.target.value)}
                      placeholder={String(posTotal)}
                      className="w-full rounded-lg bg-white border border-[#DFD5C7] px-2.5 py-1.5 text-xs font-mono"
                    />
                  </div>
                  <div className="flex flex-col justify-center">
                    <span className="text-[10px] font-semibold text-[#63584E]">
                      Change Due
                    </span>
                    <span className="font-display text-sm font-extrabold text-[#15803D] tabular-nums">
                      {formatPrice(posChangeDue, currency)}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Totals & Submit */}
            <div className="border-t border-[#EAE1D3] pt-3 space-y-2">
              <div className="flex justify-between text-xs text-[#63584E]">
                <span>Subtotal</span>
                <span className="tabular-nums font-semibold text-[#1F1915]">
                  {formatPrice(posSubtotal, currency)}
                </span>
              </div>
              {posDiscount > 0 && (
                <div className="flex justify-between text-xs text-[#9333EA]">
                  <span>Discount</span>
                  <span className="tabular-nums font-semibold">
                    -{formatPrice(posDiscount, currency)}
                  </span>
                </div>
              )}
              <div className="flex justify-between font-display text-lg font-extrabold text-[#1F1915]">
                <span>Total Due</span>
                <span className="tabular-nums">{formatPrice(posTotal, currency)}</span>
              </div>

              <button
                type="submit"
                disabled={posCart.length === 0 || submittingSale}
                className="w-full flex items-center justify-center gap-2 rounded-full bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-50 text-white font-bold py-3.5 px-5 text-sm transition-colors shadow-xs"
              >
                <Printer className="h-4 w-4" />
                {submittingSale
                  ? 'Recording Sale & Updating Stock...'
                  : 'Complete Sale & Print Receipt'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 2: INVENTORY CONTROL & STORE CATALOG MANAGER */}
      {activeTab === 'inventory' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white border border-[#EAE1D3] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="h-4 w-4 text-[#8C7F72] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={invSearch}
                onChange={(e) => setInvSearch(e.target.value)}
                placeholder="Search inventory by item, cylinder size, or category..."
                className="w-full rounded-full bg-[#FAF6F0] border border-[#DFD5C7] pl-10 pr-4 py-2 text-sm text-[#1F1915] focus:outline-none focus:border-[#EA580C]"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowAddProduct((s) => !s)}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-bold px-5 py-2.5 transition-colors whitespace-nowrap"
            >
              {showAddProduct ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {showAddProduct ? 'Cancel New Item' : 'Add New Kitchen Item'}
            </button>
          </div>

          {showAddProduct && (
            <form
              onSubmit={handleCreateNewProduct}
              className="rounded-3xl bg-white border border-[#EA580C]/40 p-5 sm:p-6 space-y-4 shadow-xs"
            >
              <h3 className="font-display text-lg font-bold text-[#1F1915]">
                Add New Kitchen Item to Store &amp; Physical POS
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#63584E] mb-1">
                    Product Name
                  </label>
                  <input
                    type="text"
                    required
                    value={newProdName}
                    onChange={(e) => setNewProdName(e.target.value)}
                    placeholder="e.g. Heavy-Duty 12.5kg Refill Valve Cylinder"
                    className="w-full rounded-xl bg-[#FAF6F0] border border-[#DFD5C7] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#63584E] mb-1">
                    Brand
                  </label>
                  <input
                    type="text"
                    required
                    value={newProdBrand}
                    onChange={(e) => setNewProdBrand(e.target.value)}
                    className="w-full rounded-xl bg-[#FAF6F0] border border-[#DFD5C7] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#63584E] mb-1">
                    Category
                  </label>
                  <select
                    value={newProdCategory}
                    onChange={(e) =>
                      setNewProdCategory(e.target.value as Exclude<CategoryId, 'all'>)
                    }
                    className="w-full rounded-xl bg-[#FAF6F0] border border-[#DFD5C7] px-3 py-2 text-sm"
                  >
                    <option value="cylinders">Gas Cylinders</option>
                    <option value="burners">Burners &amp; Stoves</option>
                    <option value="appliances">Kitchen Appliances</option>
                    <option value="cookware">Cookware &amp; Pots</option>
                    <option value="safety">Regulators &amp; Safety</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#63584E] mb-1">
                    Short Spec
                  </label>
                  <input
                    type="text"
                    required
                    value={newProdShortSpec}
                    onChange={(e) => setNewProdShortSpec(e.target.value)}
                    placeholder="e.g. Brass Valve · 1-Year Warranty"
                    className="w-full rounded-xl bg-[#FAF6F0] border border-[#DFD5C7] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#63584E] mb-1">
                    Size / Model Label
                  </label>
                  <input
                    type="text"
                    required
                    value={newProdVariantLabel}
                    onChange={(e) => setNewProdVariantLabel(e.target.value)}
                    className="w-full rounded-xl bg-[#FAF6F0] border border-[#DFD5C7] px-3 py-2 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#63584E] mb-1">
                      Price (₦ NGN)
                    </label>
                    <input
                      type="number"
                      min={100}
                      required
                      value={newProdPrice}
                      onChange={(e) => setNewProdPrice(e.target.value)}
                      className="w-full rounded-xl bg-[#FAF6F0] border border-[#DFD5C7] px-3 py-2 text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#63584E] mb-1">
                      Opening Stock
                    </label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={newProdStock}
                      onChange={(e) => setNewProdStock(e.target.value)}
                      className="w-full rounded-xl bg-[#FAF6F0] border border-[#DFD5C7] px-3 py-2 text-sm font-mono"
                    />
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#63584E] mb-1">
                  Product Description
                </label>
                <textarea
                  rows={2}
                  value={newProdDesc}
                  onChange={(e) => setNewProdDesc(e.target.value)}
                  placeholder="Describe safety specs, dimensions, and compatible burners or cylinders..."
                  className="w-full rounded-xl bg-[#FAF6F0] border border-[#DFD5C7] px-3 py-2 text-sm"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1F1915] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newProdDeal}
                    onChange={(e) => setNewProdDeal(e.target.checked)}
                    className="h-4 w-4 accent-[#9333EA]"
                  />
                  Feature in Daily Kitchen Deals
                </label>
                <button
                  type="submit"
                  disabled={creatingProduct}
                  className="rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold px-6 py-2.5 transition-colors"
                >
                  {creatingProduct ? 'Publishing Item...' : 'Publish to Store & POS'}
                </button>
              </div>
            </form>
          )}

          {/* Inventory List */}
          <div className="space-y-4">
            {inventoryProducts.map((product) => {
              const isSynced = cloudProductIds.includes(product.id);
              return (
                <div
                  key={product.id}
                  className="rounded-3xl bg-white border border-[#EAE1D3] p-5 space-y-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3ECE1] pb-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-[#1D4ED8]">
                          {product.categoryLabel}
                        </span>
                        <span
                          className={`text-[11px] font-semibold ${
                            isSynced ? 'text-[#15803D]' : 'text-[#8C7F72]'
                          }`}
                        >
                          · {isSynced ? 'Cloud Synced' : 'Catalog Default (Save to Sync)'}
                        </span>
                      </div>
                      <h3 className="font-display text-base font-bold text-[#1F1915]">
                        {product.name}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleDailyDeal(product)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold border transition-colors ${
                        product.isDailyDeal
                          ? 'bg-[#9333EA] text-white border-[#9333EA]'
                          : 'bg-[#FAF6F0] text-[#63584E] border-[#DFD5C7] hover:border-[#9333EA]'
                      }`}
                    >
                      <Tag className="h-3.5 w-3.5" />
                      {product.isDailyDeal ? 'On Daily Deals' : 'Add to Daily Deals'}
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {product.variants.map((variant) => {
                      const key = `${product.id}__${variant.id}`;
                      const draft = getVariantDraft(product.id, variant);
                      const isLow = draft.stockCount <= 10;
                      return (
                        <div
                          key={variant.id}
                          className="grid grid-cols-1 md:grid-cols-12 items-center gap-3 rounded-2xl bg-[#FAF6F0] border border-[#EAE1D3] p-3"
                        >
                          <div className="md:col-span-4">
                            <p className="text-xs font-bold text-[#1F1915]">
                              {variant.label}
                            </p>
                            <p className="text-[11px] text-[#63584E]">{variant.specDetail}</p>
                          </div>

                          <div className="md:col-span-3">
                            <label className="block text-[10px] font-semibold text-[#63584E] mb-0.5">
                              Selling Price (₦)
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={draft.priceNgn}
                              onChange={(e) =>
                                setVariantDraft(product.id, variant, {
                                  priceNgn: Number(e.target.value),
                                })
                              }
                              className="w-full rounded-lg bg-white border border-[#DFD5C7] px-2.5 py-1.5 text-xs font-mono font-bold text-[#1F1915]"
                            />
                          </div>

                          <div className="md:col-span-3">
                            <label className="block text-[10px] font-semibold text-[#63584E] mb-0.5">
                              Stock Count {isLow && '· Low Stock'}
                            </label>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setVariantDraft(product.id, variant, {
                                    stockCount: Math.max(0, draft.stockCount - 1),
                                  })
                                }
                                className="h-8 w-8 rounded-lg bg-white border border-[#DFD5C7] text-xs font-bold hover:bg-[#F3ECE1]"
                              >
                                -1
                              </button>
                              <input
                                type="number"
                                min={0}
                                value={draft.stockCount}
                                onChange={(e) =>
                                  setVariantDraft(product.id, variant, {
                                    stockCount: Math.max(0, Number(e.target.value)),
                                  })
                                }
                                className={`w-16 rounded-lg bg-white border px-2 py-1.5 text-center text-xs font-mono font-bold ${
                                  isLow
                                    ? 'border-[#EA580C] text-[#EA580C]'
                                    : 'border-[#DFD5C7] text-[#15803D]'
                                }`}
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setVariantDraft(product.id, variant, {
                                    stockCount: draft.stockCount + 5,
                                  })
                                }
                                className="h-8 w-8 rounded-lg bg-white border border-[#DFD5C7] text-xs font-bold hover:bg-[#F3ECE1]"
                              >
                                +5
                              </button>
                            </div>
                          </div>

                          <div className="md:col-span-2 flex justify-end">
                            <button
                              type="button"
                              disabled={savingVariantKey === key}
                              onClick={() => handleSaveVariantEdit(product, variant)}
                              className="w-full md:w-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-xs font-bold px-4 py-2 transition-colors whitespace-nowrap"
                            >
                              <Save className="h-3.5 w-3.5" />
                              {savingVariantKey === key ? 'Saving...' : 'Save'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: ONLINE ORDERS DISPATCH CONSOLE */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white border border-[#EAE1D3] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="h-4 w-4 text-[#8C7F72] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Search order code (REK-), customer name, or phone..."
                className="w-full rounded-full bg-[#FAF6F0] border border-[#DFD5C7] pl-10 pr-4 py-2 text-sm text-[#1F1915] focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {(['all', 'confirmed', 'preparing', 'dispatched', 'delivered'] as const).map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setOrderStatusFilter(st)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize whitespace-nowrap border ${
                      orderStatusFilter === st
                        ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                        : 'bg-[#FAF6F0] text-[#574D44] border-[#EAE1D3]'
                    }`}
                  >
                    {st}
                  </button>
                )
              )}
            </div>
          </div>

          {!isCloudAdmin ? (
            <div className="rounded-3xl bg-white border border-[#EAE1D3] p-10 text-center space-y-3">
              <p className="font-display text-base font-bold text-[#1F1915]">
                Customer Orders Protected in Preview Mode
              </p>
              <p className="text-xs text-[#63584E] max-w-md mx-auto">
                Sign in with the verified Store Admin account ({ADMIN_EMAIL}) to view live online orders, customer addresses, and dispatch status controls.
              </p>
              <button
                type="button"
                onClick={onRequireSignIn}
                className="rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold px-5 py-2.5 transition-colors"
              >
                Sign In as Store Admin
              </button>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="rounded-3xl bg-white border border-[#EAE1D3] p-10 text-center text-sm text-[#63584E]">
              No matching online customer orders found yet.
            </div>
          ) : (
            <div className="space-y-3.5">
              {filteredOrders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-3xl bg-white border border-[#EAE1D3] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-sm font-extrabold text-[#1F1915]">
                        #{order.orderCode}
                      </span>
                      <span
                        className={`text-xs font-bold uppercase ${
                          order.status === 'delivered'
                            ? 'text-[#15803D]'
                            : order.status === 'dispatched'
                              ? 'text-[#1D4ED8]'
                              : 'text-[#EA580C]'
                        }`}
                      >
                        {order.status}
                      </span>
                      <span className="text-xs text-[#63584E]">
                        {new Date(order.createdAtMs).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-[#1F1915]">
                      {order.customerName} ·{' '}
                      <span className="font-mono font-normal text-[#574D44]">
                        {order.customerPhone}
                      </span>
                    </p>
                    <p className="text-xs text-[#63584E]">
                      {order.deliveryAddress} ·{' '}
                      <span className="uppercase font-semibold">{order.deliverySlot}</span> ·
                      Paid via <span className="uppercase font-semibold">{order.paymentMethod}</span>
                    </p>
                    <p className="text-xs text-[#1F1915]">
                      {order.items
                        .map((i) => `${i.quantity}× ${i.productName} (${i.variantLabel})`)
                        .join(', ')}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <div className="text-right mr-2">
                      <p className="font-display text-lg font-extrabold text-[#1F1915] tabular-nums">
                        {formatPrice(order.total, currency)}
                      </p>
                      <p className="text-[11px] text-[#63584E]">
                        {order.items.reduce((s, i) => s + i.quantity, 0)} items
                      </p>
                    </div>
                    {order.status !== 'delivered' ? (
                      <button
                        type="button"
                        disabled={updatingOrderId === order.id}
                        onClick={() => handleAdminAdvanceOrder(order)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white text-xs font-bold px-5 py-2.5 transition-colors whitespace-nowrap"
                      >
                        {updatingOrderId === order.id
                          ? 'Updating...'
                          : order.status === 'confirmed'
                            ? 'Mark Preparing'
                            : order.status === 'preparing'
                              ? 'Mark Dispatched'
                              : 'Mark Delivered'}
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#15803D]">
                        <CheckCircle2 className="h-4 w-4" />
                        Delivered
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: PHYSICAL POS RECEIPTS LEDGER */}
      {activeTab === 'ledger' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white border border-[#EAE1D3] p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="h-4 w-4 text-[#8C7F72] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={ledgerSearch}
                onChange={(e) => setLedgerSearch(e.target.value)}
                placeholder="Search receipt # (POS-), customer name, or phone..."
                className="w-full rounded-full bg-[#FAF6F0] border border-[#DFD5C7] pl-10 pr-4 py-2 text-sm text-[#1F1915] focus:outline-none focus:border-[#EA580C]"
              />
            </div>
            <p className="text-xs font-semibold text-[#63584E] tabular-nums">
              {filteredSales.length} physical store receipts
            </p>
          </div>

          {filteredSales.length === 0 ? (
            <div className="rounded-3xl bg-white border border-[#EAE1D3] p-10 text-center">
              <AlertTriangle className="h-8 w-8 text-[#EA580C] mx-auto mb-2" />
              <p className="font-display text-base font-bold text-[#1F1915]">
                No in-store POS receipts recorded yet
              </p>
              <p className="mt-1 text-xs text-[#63584E]">
                Select Physical Store POS in the sidebar to ring up a walk-in sale and print your first receipt.
              </p>
            </div>
          ) : (
            <div className="rounded-3xl bg-white border border-[#EAE1D3] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF6F0] border-b border-[#EAE1D3] text-[#63584E] uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="py-3.5 px-4">Receipt #</th>
                      <th className="py-3.5 px-4">Date &amp; Time</th>
                      <th className="py-3.5 px-4">Customer</th>
                      <th className="py-3.5 px-4">Items</th>
                      <th className="py-3.5 px-4">Method</th>
                      <th className="py-3.5 px-4 text-right">Total</th>
                      <th className="py-3.5 px-4 text-right">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3ECE1]">
                    {filteredSales.map((sale) => (
                      <tr key={sale.id} className="hover:bg-[#FAF6F0]/60">
                        <td className="py-3.5 px-4 font-mono font-bold text-[#1F1915]">
                          {sale.receiptNumber}
                        </td>
                        <td className="py-3.5 px-4 text-[#63584E] tabular-nums whitespace-nowrap">
                          {new Date(sale.createdAtMs).toLocaleString()}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-[#1F1915]">{sale.customerName}</p>
                          {sale.customerPhone && (
                            <p className="text-[11px] font-mono text-[#63584E]">
                              {sale.customerPhone}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-[#574D44] max-w-xs truncate">
                          {sale.items
                            .map((i) => `${i.quantity}× ${i.productName} (${i.variantLabel})`)
                            .join(', ')}
                        </td>
                        <td className="py-3.5 px-4 uppercase font-semibold text-[#1D4ED8]">
                          {sale.paymentMethod.replace('_', ' ')}
                        </td>
                        <td className="py-3.5 px-4 text-right font-display font-bold text-[#1F1915] tabular-nums">
                          {formatPrice(sale.total, currency)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => setActiveReceipt(sale)}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1D4ED8] font-bold px-3.5 py-1.5 transition-colors whitespace-nowrap"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            Reprint
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Printable Store Receipt Modal */}
      <ReceiptModal
        sale={activeReceipt}
        currency={currency}
        onClose={() => setActiveReceipt(null)}
      />
    </section>
  );
};
