import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X, Minus, Plus, Trash2, ArrowRight, Gift, ShoppingBag } from 'lucide-react';
import { CartItem, CurrencyCode } from '../types';
import { formatPrice } from '../data/catalog';
import { ProductVisual } from './ProductVisual';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  currency: CurrencyCode;
  loyaltyPoints: number;
  redeemPoints: boolean;
  onToggleRedeemPoints: () => void;
  onClose: () => void;
  onUpdateQty: (productId: string, variantId: string, delta: number) => void;
  onRemoveItem: (productId: string, variantId: string) => void;
  onProceedCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  items,
  currency,
  loyaltyPoints,
  redeemPoints,
  onToggleRedeemPoints,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onProceedCheckout,
}) => {
  const subtotal = items.reduce((sum, item) => sum + item.unitPriceNgn * item.quantity, 0);
  const maxRedeemableNgn = Math.min(Math.floor(subtotal * 0.25), loyaltyPoints * 10);
  const pointsDiscount = redeemPoints ? maxRedeemableNgn : 0;
  const deliveryFee = subtotal >= 150000 || subtotal === 0 ? 0 : 4500;
  const total = Math.max(0, subtotal - pointsDiscount + deliveryFee);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.button
            type="button"
            aria-label="Close cart backdrop"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-[#1F1915]/45 backdrop-blur-xs"
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            className="relative z-10 w-full max-w-md bg-[#FAF6F0] h-full flex flex-col shadow-2xl border-l border-[#E8DFD1]"
            role="dialog"
            aria-modal="true"
            aria-label="Shopping Cart"
          >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-white border-b border-[#EAE1D3]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EA580C]/10 text-[#EA580C]">
              <ShoppingBag className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-[#1F1915]">
                Your Kitchen Cart
              </h2>
              <p className="text-xs text-[#63584E]">
                {items.reduce((s, i) => s + i.quantity, 0)} items ready for dispatch
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F3ECE1] text-[#1F1915] hover:bg-[#E7DDD0] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3.5">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="h-16 w-16 rounded-3xl bg-[#F3ECE1] flex items-center justify-center text-[#EA580C] mb-4">
                <ShoppingBag className="h-7 w-7" />
              </div>
              <p className="font-display text-lg font-bold text-[#1F1915]">Your cart is empty</p>
              <p className="mt-1.5 text-sm text-[#63584E] max-w-xs">
                Explore LPG cylinders, heavy-duty burners, cookware sets, and daily kitchen deals.
              </p>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={`${item.productId}-${item.variantId}`}
                className="flex gap-3.5 rounded-2xl bg-white p-3.5 border border-[#EAE1D3]"
              >
                <div className="h-20 w-20 rounded-xl overflow-hidden bg-[#F5EFE6] shrink-0">
                  <ProductVisual
                    image={item.image}
                    visualType={item.visualType}
                    alt={item.productName}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-sm text-[#1F1915] leading-snug line-clamp-2">
                      {item.productName}
                    </h3>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.productId, item.variantId)}
                      aria-label={`Remove ${item.productName}`}
                      className="text-[#8C7F72] hover:text-red-600 transition-colors p-1"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="text-xs text-[#63584E] mt-0.5">{item.variantLabel}</p>
                  <div className="mt-2.5 flex items-center justify-between">
                    <span className="font-display font-bold text-sm text-[#1F1915] tabular-nums">
                      {formatPrice(item.unitPriceNgn * item.quantity, currency)}
                    </span>
                    <div className="flex items-center rounded-full bg-[#FAF6F0] border border-[#E5DAC9] px-1 py-0.5">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.productId, item.variantId, -1)}
                        aria-label="Decrease quantity"
                        className="h-7 w-7 flex items-center justify-center rounded-full hover:bg-white text-[#1F1915]"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-7 text-center text-xs font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.productId, item.variantId, 1)}
                        aria-label="Increase quantity"
                        className="h-7 w-7 flex items-center justify-center rounded-full hover:bg-white text-[#1F1915]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Summary & Checkout Action */}
        {items.length > 0 && (
          <div className="bg-white border-t border-[#EAE1D3] p-5 space-y-4">
            {/* Lilac Loyalty Redemption */}
            {loyaltyPoints > 0 && (
              <button
                type="button"
                onClick={onToggleRedeemPoints}
                className={`w-full flex items-center justify-between rounded-2xl px-4 py-3 text-left border transition-colors ${
                  redeemPoints
                    ? 'bg-[#F3E8FF] border-[#9333EA] text-[#581C87]'
                    : 'bg-[#FAF6F0] border-[#E8DFD1] text-[#1F1915]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Gift className="h-4 w-4 text-[#9333EA] shrink-0" />
                  <div>
                    <p className="text-xs font-bold">
                      Use Lilac Loyalty Points ({loyaltyPoints.toLocaleString()} pts)
                    </p>
                    <p className="text-[11px] opacity-80">
                      Save {formatPrice(maxRedeemableNgn, currency)} on this order
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold">
                  {redeemPoints ? 'Applied' : 'Apply'}
                </span>
              </button>
            )}

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#63584E]">
                <span>Subtotal</span>
                <span className="tabular-nums font-medium text-[#1F1915]">
                  {formatPrice(subtotal, currency)}
                </span>
              </div>
              {pointsDiscount > 0 && (
                <div className="flex justify-between text-[#9333EA]">
                  <span>Lilac Rewards Discount</span>
                  <span className="tabular-nums font-semibold">
                    -{formatPrice(pointsDiscount, currency)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-[#63584E]">
                <span>Delivery</span>
                <span className="tabular-nums font-medium text-[#15803D]">
                  {deliveryFee === 0 ? 'FREE' : formatPrice(deliveryFee, currency)}
                </span>
              </div>
              <div className="pt-2 border-t border-[#EAE1D3] flex justify-between font-display text-base font-bold text-[#1F1915]">
                <span>Total</span>
                <span className="tabular-nums">{formatPrice(total, currency)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onProceedCheckout}
              className="w-full flex items-center justify-center gap-2 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-white font-semibold py-3.5 px-6 text-sm transition-colors shadow-sm"
            >
              Fast Checkout
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
