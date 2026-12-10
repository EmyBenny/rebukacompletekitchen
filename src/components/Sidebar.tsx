import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Home,
  LayoutGrid,
  Tag,
  Truck,
  Crown,
  Package,
  Flame,
  Zap,
  UtensilsCrossed,
  ShieldCheck,
  MessageCircle,
  User as UserIcon,
  X,
  Receipt,
  Banknote,
  ExternalLink,
} from 'lucide-react';
import { CATEGORIES, STORE_NAME, STORE_PHONE_DISPLAY, WHATSAPP_NUMBER } from '../data/catalog';
import { CategoryId, CurrencyCode, MainSection, UserProfile } from '../types';
import { BRAND_LOGO_SRC } from './BrandLogo';
import type { AdminTab } from './AdminPortalView';

interface SidebarProps {
  open: boolean;
  section: MainSection;
  adminTab: AdminTab;
  pendingOrdersCount: number;
  selectedCategory: CategoryId;
  currency: CurrencyCode;
  isSignedIn: boolean;
  profile: UserProfile | null;
  onClose: () => void;
  onSelectSection: (section: MainSection) => void;
  onSelectAdminTab: (tab: AdminTab) => void;
  onSelectCategory: (category: CategoryId) => void;
  onToggleCurrency: () => void;
  onRequireSignIn: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  open,
  section,
  adminTab,
  pendingOrdersCount,
  selectedCategory,
  currency,
  isSignedIn,
  profile,
  onClose,
  onSelectSection,
  onSelectAdminTab,
  onSelectCategory,
  onToggleCurrency,
  onRequireSignIn,
}) => {
  const isPortal = section === 'admin';

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const storefrontNavItems: Array<{
    id: MainSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'catalog', label: 'All Kitchen', icon: LayoutGrid },
    { id: 'deals', label: 'Daily Deals', icon: Tag },
    { id: 'tracking', label: 'Track Order', icon: Truck },
    { id: 'rewards', label: 'Lilac Rewards', icon: Crown },
  ];

  const portalNavItems: Array<{
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'inventory', label: 'Inventory & Catalog', icon: Package },
    { id: 'pos', label: 'Physical Store POS', icon: Receipt },
    { id: 'orders', label: `Online Orders (${pendingOrdersCount})`, icon: Truck },
    { id: 'ledger', label: 'POS Receipts History', icon: Banknote },
  ];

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

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-start no-print"
          role="dialog"
          aria-modal="true"
          aria-label="Store sidebar navigation"
        >
          {/* Fading Backdrop */}
          <motion.button
            type="button"
            aria-label="Close navigation sidebar"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-[#1F1915]/50 backdrop-blur-xs"
          />

          {/* Collapsible Blue Drawer */}
          <motion.aside
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            className="relative z-10 w-72 sm:w-80 max-w-[86vw] h-full shadow-2xl border-r border-[#1E40AF] flex flex-col justify-between bg-gradient-to-b from-[#1E3A8A] via-[#1D4ED8] to-[#1E40AF] text-white"
          >
            <div className="p-4 space-y-6 overflow-y-auto no-scrollbar">
              {/* Drawer Header */}
              <div className="flex items-center justify-between border-b border-white/15 pb-3.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="h-9 w-9 rounded-full overflow-hidden ring-2 ring-white/75 bg-[#1E3A8A] shrink-0">
                    <img
                      src={BRAND_LOGO_SRC}
                      alt={STORE_NAME}
                      className="h-full w-full object-cover scale-[1.18]"
                    />
                  </div>
                  <span className="font-display text-sm font-extrabold tracking-tight text-white truncate">
                    {STORE_NAME}
                  </span>
                </div>
                <motion.button
                  type="button"
                  whileHover={{ rotate: 90 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={onClose}
                  aria-label="Close navigation menu"
                  className="h-9 w-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors shrink-0"
                >
                  <X className="h-4 w-4" />
                </motion.button>
              </div>

              {isPortal ? (
                /* Dedicated Inventory Portal Sidebar (/inventoryportal) */
                <>
                  <div>
                    <p className="px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-blue-200">
                      Inventory Portal
                    </p>
                    <nav aria-label="Inventory portal navigation" className="space-y-1.5">
                      {portalNavItems.map((tabItem, idx) => {
                        const Icon = tabItem.icon;
                        const active = adminTab === tabItem.id;
                        return (
                          <motion.button
                            key={tabItem.id}
                            type="button"
                            initial={{ opacity: 0, x: -14 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: idx * 0.035, duration: 0.2 }}
                            whileHover={{ x: 4 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => {
                              onSelectAdminTab(tabItem.id);
                              onClose();
                            }}
                            className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs transition-colors whitespace-nowrap ${
                              active
                                ? 'bg-[#EA580C] text-white font-bold shadow-xs'
                                : 'text-white/90 hover:bg-white/12 hover:text-white font-medium'
                            }`}
                          >
                            <Icon className="h-4 w-4 shrink-0" />
                            <span className="truncate">{tabItem.label}</span>
                          </motion.button>
                        );
                      })}
                    </nav>
                  </div>

                  <div className="border-t border-white/15 pt-4">
                    <p className="px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-blue-200">
                      Storefront
                    </p>
                    <motion.a
                      href="/"
                      whileHover={{ x: 4 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={(e) => {
                        e.preventDefault();
                        onSelectSection('home');
                        onClose();
                      }}
                      className="w-full flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-blue-100 hover:bg-white/12 hover:text-white transition-colors whitespace-nowrap"
                    >
                      <span className="flex items-center gap-2.5">
                        <Home className="h-4 w-4 shrink-0 text-blue-200" />
                        <span>Open Front Store</span>
                      </span>
                      <ExternalLink className="h-3.5 w-3.5 text-blue-200 shrink-0" />
                    </motion.a>
                  </div>
                </>
              ) : (
                /* Public Customer Front Store Sidebar (/) */
                <>
                  <div>
                    <p className="px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-blue-200">
                      Store Menu
                    </p>
                    <nav aria-label="Sidebar store menu" className="space-y-1">
                      {storefrontNavItems.map((item, idx) => {
                        const Icon = item.icon;
                        const active = section === item.id;
                        return (
                          <motion.button
                            key={item.id}
                            type="button"
                            initial={{ opacity: 0, x: -14 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: idx * 0.035, duration: 0.2 }}
                            whileHover={{ x: 4 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => {
                              onSelectSection(item.id);
                              onClose();
                            }}
                            className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-colors whitespace-nowrap ${
                              active
                                ? 'bg-[#FAF6F0] text-[#1D4ED8] font-bold shadow-xs'
                                : 'text-white/90 hover:bg-white/12 hover:text-white font-medium'
                            }`}
                          >
                            <Icon
                              className={`h-4 w-4 shrink-0 ${
                                active ? 'text-[#EA580C]' : 'text-blue-200'
                              }`}
                            />
                            <span className="truncate">{item.label}</span>
                          </motion.button>
                        );
                      })}
                    </nav>
                  </div>

                  <div className="border-t border-white/15 pt-4">
                    <p className="px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-blue-200">
                      Kitchen Categories
                    </p>
                    <div className="space-y-1">
                      {CATEGORIES.map((cat, idx) => {
                        const Icon = getCategoryIcon(cat.id);
                        const active =
                          selectedCategory === cat.id &&
                          (section === 'home' || section === 'catalog');
                        return (
                          <motion.button
                            key={cat.id}
                            type="button"
                            initial={{ opacity: 0, x: -14 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.14 + idx * 0.03, duration: 0.2 }}
                            whileHover={{ x: 4 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => {
                              onSelectCategory(cat.id);
                              onClose();
                            }}
                            className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2 text-xs transition-colors whitespace-nowrap ${
                              active
                                ? 'bg-[#EA580C] text-white font-bold shadow-xs'
                                : 'text-blue-100 hover:bg-white/12 hover:text-white font-medium'
                            }`}
                          >
                            <Icon className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">{cat.shortLabel}</span>
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Bottom Utility & Support Strip inside Blue Sidebar */}
            <div className="p-4 border-t border-white/15 space-y-2.5 bg-[#1E3A8A]/70">
              {isSignedIn ? (
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    onSelectSection('profile');
                    onClose();
                  }}
                  className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left transition-colors ${
                    section === 'profile'
                      ? 'bg-[#FAF6F0] text-[#1D4ED8]'
                      : 'bg-white/12 hover:bg-white/20 text-white'
                  }`}
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#9333EA] border border-white/70 text-white font-bold text-xs shrink-0">
                    {(profile?.displayName || 'U').slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold truncate">
                      {profile?.displayName || 'My Account'}
                    </p>
                    <p
                      className={`text-[11px] tabular-nums ${
                        section === 'profile' ? 'text-[#63584E]' : 'text-blue-200'
                      }`}
                    >
                      {(profile?.loyaltyPoints ?? 0).toLocaleString()} Lilac pts
                    </p>
                  </div>
                </motion.button>
              ) : (
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    onClose();
                    onRequireSignIn();
                  }}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-bold py-2.5 px-3 transition-colors"
                >
                  <UserIcon className="h-3.5 w-3.5" />
                  Sign In / Create Account
                </motion.button>
              )}

              <div className="flex items-center justify-between gap-2">
                <a
                  href={`https://wa.me/${WHATSAPP_NUMBER}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={onClose}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/12 hover:bg-white/20 py-2 px-2.5 text-[11px] font-semibold text-white transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-[#4ADE80]" />
                  {STORE_PHONE_DISPLAY}
                </a>
                <button
                  type="button"
                  onClick={() => {
                    onToggleCurrency();
                    onClose();
                  }}
                  className="rounded-xl bg-white/12 hover:bg-white/20 py-2 px-3 text-[11px] font-bold text-white transition-colors whitespace-nowrap"
                >
                  {currency === 'NGN' ? '₦ NGN' : '$ USD'}
                </button>
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
