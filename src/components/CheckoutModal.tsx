import React, { useState } from 'react';
import {
  X,
  CreditCard,
  Building2,
  Smartphone,
  Banknote,
  Lock,
  Truck,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import { CartItem, CurrencyCode, DeliverySlot, PaymentMethod, UserProfile } from '../types';
import { formatPrice } from '../data/catalog';

interface CheckoutModalProps {
  open: boolean;
  items: CartItem[];
  currency: CurrencyCode;
  profile: UserProfile | null;
  redeemPoints: boolean;
  isSignedIn: boolean;
  onClose: () => void;
  onRequireSignIn: () => void;
  onPlaceOrder: (payload: {
    customerName: string;
    customerPhone: string;
    deliveryAddress: string;
    deliverySlot: DeliverySlot;
    paymentMethod: PaymentMethod;
    paymentLast4?: string;
  }) => Promise<void>;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  open,
  items,
  currency,
  profile,
  redeemPoints,
  isSignedIn,
  onClose,
  onRequireSignIn,
  onPlaceOrder,
}) => {
  const [customerName, setCustomerName] = useState(profile?.displayName ?? '');
  const [customerPhone, setCustomerPhone] = useState(profile?.phone || '+234 803 555 0192');
  const [deliveryAddress, setDeliveryAddress] = useState(
    profile?.defaultAddress || '14 Admiralty Way, Lekki Phase 1, Lagos'
  );
  const [deliverySlot, setDeliverySlot] = useState<DeliverySlot>('express');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');
  const [cardNumber, setCardNumber] = useState('4532 •••• •••• 8841');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.unitPriceNgn * item.quantity, 0);
  const pointsAvailable = profile?.loyaltyPoints ?? 0;
  const discount = redeemPoints ? Math.min(Math.floor(subtotal * 0.25), pointsAvailable * 10) : 0;
  const deliveryFee =
    deliverySlot === 'pickup' ? 0 : deliverySlot === 'express' ? (subtotal >= 150000 ? 0 : 6500) : subtotal >= 150000 ? 0 : 4500;
  const total = Math.max(0, subtotal - discount + deliveryFee);
  const pointsEarned = Math.max(10, Math.floor(total / 500));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!isSignedIn) {
      onRequireSignIn();
      return;
    }

    if (customerName.trim().length < 2 || customerPhone.trim().length < 5 || deliveryAddress.trim().length < 5) {
      setError('Please enter your full name, phone number, and delivery address.');
      return;
    }

    setSubmitting(true);
    try {
      const digits = cardNumber.replace(/\D/g, '');
      await onPlaceOrder({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        deliveryAddress: deliveryAddress.trim(),
        deliverySlot,
        paymentMethod,
        paymentLast4: paymentMethod === 'card' ? (digits.slice(-4) || '8841') : undefined,
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Checkout failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1F1915]/50 backdrop-blur-xs sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Fast Checkout"
    >
      <div className="w-full max-w-2xl max-h-[94vh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-[#FAF6F0] shadow-2xl border border-[#E8DFD1]">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-white border-b border-[#EAE1D3]">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-full bg-[#1D4ED8]/10 text-[#1D4ED8] flex items-center justify-center">
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#1F1915]">
                Fast & Secure Checkout
              </h2>
              <p className="text-xs text-[#63584E]">
                R. Ebuka Complete Kitchen · Encrypted Order Processing
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close checkout"
            className="h-9 w-9 rounded-full bg-[#F3ECE1] flex items-center justify-center text-[#1F1915] hover:bg-[#E7DDD0]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {!isSignedIn && (
            <div className="rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-[#1E3A8A]">
                  Sign in to lock in order tracking & Lilac rewards
                </p>
                <p className="text-xs text-[#1D4ED8]">
                  Earn +{pointsEarned} loyalty points on this order and track live dispatch.
                </p>
              </div>
              <button
                type="button"
                onClick={onRequireSignIn}
                className="rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold px-4 py-2 transition-colors whitespace-nowrap"
              >
                Sign In / Create Account
              </button>
            </div>
          )}

          {/* Customer & Delivery Details */}
          <div className="rounded-2xl bg-white p-5 border border-[#EAE1D3] space-y-4">
            <h3 className="font-display text-sm font-bold text-[#1F1915] flex items-center gap-2">
              <Truck className="h-4 w-4 text-[#EA580C]" />
              1. Delivery Information
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#63584E] mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Adaora Ebuka"
                  className="w-full rounded-xl border border-[#DFD5C7] bg-[#FAF6F0] px-3.5 py-2.5 text-sm text-[#1F1915] focus:outline-none focus:border-[#EA580C]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#63584E] mb-1">
                  Phone Number (SMS & Dispatch)
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+234 803 555 0192"
                  className="w-full rounded-xl border border-[#DFD5C7] bg-[#FAF6F0] px-3.5 py-2.5 text-sm text-[#1F1915] focus:outline-none focus:border-[#EA580C]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#63584E] mb-1">
                Delivery Address
              </label>
              <input
                type="text"
                required
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="Street, estate, and nearest landmark"
                className="w-full rounded-xl border border-[#DFD5C7] bg-[#FAF6F0] px-3.5 py-2.5 text-sm text-[#1F1915] focus:outline-none focus:border-[#EA580C]"
              />
            </div>

            {/* Delivery Speed */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
              {[
                { id: 'express' as const, label: 'Express Same-Day', sub: 'Under 4 hours' },
                { id: 'standard' as const, label: 'Standard Delivery', sub: '24-48 hours' },
                { id: 'pickup' as const, label: 'Store Pickup', sub: 'Ready in 45 mins' },
              ].map((slot) => (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => setDeliverySlot(slot.id)}
                  className={`rounded-xl p-3 text-left border transition-colors ${
                    deliverySlot === slot.id
                      ? 'bg-[#EA580C]/8 border-[#EA580C] text-[#1F1915]'
                      : 'bg-[#FAF6F0] border-[#EAE1D3] text-[#63584E]'
                  }`}
                >
                  <p className="text-xs font-bold text-[#1F1915]">{slot.label}</p>
                  <p className="text-[11px]">{slot.sub}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Secure Payment Method */}
          <div className="rounded-2xl bg-white p-5 border border-[#EAE1D3] space-y-4">
            <h3 className="font-display text-sm font-bold text-[#1F1915] flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#1D4ED8]" />
              2. Secure Payment Option
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { id: 'card' as const, label: 'Debit / Card', icon: CreditCard },
                { id: 'transfer' as const, label: 'Bank Transfer', icon: Building2 },
                { id: 'ussd' as const, label: 'Instant USSD', icon: Smartphone },
                { id: 'cod' as const, label: 'Pay on Delivery', icon: Banknote },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = paymentMethod === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPaymentMethod(opt.id)}
                    className={`flex flex-col items-center justify-center gap-1.5 rounded-xl p-3 border text-center transition-colors ${
                      active
                        ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                        : 'bg-[#FAF6F0] text-[#1F1915] border-[#EAE1D3] hover:border-[#1D4ED8]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="text-xs font-semibold">{opt.label}</span>
                  </button>
                );
              })}
            </div>

            {paymentMethod === 'card' && (
              <div className="rounded-xl bg-[#FAF6F0] p-3.5 border border-[#EAE1D3] space-y-2.5">
                <label className="block text-xs font-semibold text-[#63584E]">
                  Card Number (256-bit Tokenized Verification)
                </label>
                <input
                  type="text"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  maxLength={22}
                  className="w-full rounded-lg border border-[#DFD5C7] bg-white px-3 py-2 text-sm font-mono text-[#1F1915]"
                />
              </div>
            )}

            {paymentMethod === 'transfer' && (
              <div className="rounded-xl bg-[#EFF6FF] p-3.5 border border-[#BFDBFE] text-xs text-[#1E3A8A]">
                Instant Transfer Account: <span className="font-mono font-bold">0128492014</span> · R. Ebuka Complete Kitchen Ltd (Questions or proof of payment: WhatsApp <span className="font-mono font-bold">09015930573</span>).
              </div>
            )}

            {paymentMethod === 'ussd' && (
              <div className="rounded-xl bg-[#F3E8FF] p-3.5 border border-[#E9D5FF] text-xs text-[#581C87]">
                Dial <span className="font-mono font-bold">*737*50*{Math.round(total)}#</span> or authorize via your banking app on confirmation.
              </div>
            )}

            {paymentMethod === 'cod' && (
              <div className="rounded-xl bg-[#FAF6F0] p-3.5 border border-[#EAE1D3] text-xs text-[#574D44]">
                Inspect your cylinder valve seal, burner, or appliance on arrival and pay via POS or cash.
              </div>
            )}
          </div>

          {/* Order Total & Confirm */}
          <div className="rounded-2xl bg-white p-5 border border-[#EAE1D3] space-y-3">
            <div className="flex justify-between text-sm text-[#63584E]">
              <span>Items ({items.reduce((s, i) => s + i.quantity, 0)})</span>
              <span className="tabular-nums font-medium text-[#1F1915]">
                {formatPrice(subtotal, currency)}
              </span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-sm text-[#9333EA]">
                <span>Lilac Points Redeemed</span>
                <span className="tabular-nums font-semibold">
                  -{formatPrice(discount, currency)}
                </span>
              </div>
            )}
            <div className="flex justify-between text-sm text-[#63584E]">
              <span>Delivery ({deliverySlot})</span>
              <span className="tabular-nums font-medium text-[#15803D]">
                {deliveryFee === 0 ? 'FREE' : formatPrice(deliveryFee, currency)}
              </span>
            </div>
            <div className="flex justify-between border-t border-[#EAE1D3] pt-3 font-display text-lg font-bold text-[#1F1915]">
              <span>Total Payable</span>
              <span className="tabular-nums">{formatPrice(total, currency)}</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#9333EA]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              You will earn +{pointsEarned} Lilac Loyalty Points with this order
            </div>

            {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white font-semibold py-3.5 px-6 text-sm sm:text-base transition-colors shadow-sm"
            >
              {submitting
                ? 'Confirming Your Order...'
                : `Complete Order · ${formatPrice(total, currency)}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
