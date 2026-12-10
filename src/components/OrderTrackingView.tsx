import React, { useState } from 'react';
import {
  PackageCheck,
  ShieldCheck,
  Truck,
  Home,
  Search,
  Clock,
  ChevronRight,
  MapPin,
} from 'lucide-react';
import { CurrencyCode, OrderRecord, OrderStatus } from '../types';
import { formatPrice } from '../data/catalog';

interface OrderTrackingViewProps {
  orders: OrderRecord[];
  currency: CurrencyCode;
  isSignedIn: boolean;
  onRequireSignIn: () => void;
  onAdvanceOrderStatus: (order: OrderRecord) => Promise<void>;
  onShopNow: () => void;
}

const STAGES: Array<{
  key: OrderStatus;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'confirmed', label: 'Confirmed', desc: 'Payment & order locked', icon: PackageCheck },
  { key: 'preparing', label: 'Safety Checked', desc: 'Valve & quality tested', icon: ShieldCheck },
  { key: 'dispatched', label: 'In Transit', desc: 'Rider en route to you', icon: Truck },
  { key: 'delivered', label: 'Delivered', desc: 'Handed over safely', icon: Home },
];

export const OrderTrackingView: React.FC<OrderTrackingViewProps> = ({
  orders,
  currency,
  isSignedIn,
  onRequireSignIn,
  onAdvanceOrderStatus,
  onShopNow,
}) => {
  const [lookupCode, setLookupCode] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const filteredOrders = lookupCode.trim()
    ? orders.filter((o) =>
        o.orderCode.toLowerCase().includes(lookupCode.trim().toLowerCase())
      )
    : orders;

  const handleAdvance = async (order: OrderRecord) => {
    setUpdatingId(order.id);
    try {
      await onAdvanceOrderStatus(order);
    } finally {
      setUpdatingId(null);
    }
  };

  if (!isSignedIn) {
    return (
      <section className="mx-auto max-w-4xl px-4 sm:px-6 py-10">
        <div className="rounded-3xl bg-white border border-[#EAE1D3] p-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#1D4ED8]">
            <Truck className="h-7 w-7" />
          </div>
          <h2 className="font-display text-2xl font-bold text-[#1F1915]">
            Real-Time Order Tracking
          </h2>
          <p className="mt-2 text-sm text-[#63584E] max-w-md mx-auto">
            Sign in with your email &amp; password or Google account to view live dispatch updates, cylinder valve safety checks, and instant push notifications for your orders.
          </p>
          <button
            type="button"
            onClick={onRequireSignIn}
            className="mt-6 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold px-6 py-3 text-sm transition-colors"
          >
            Sign In / Create Account
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-5xl px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">
            Live Firestore Sync
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1F1915]">
            Real-Time Order Tracking
          </h2>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="h-4 w-4 text-[#8C7F72] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={lookupCode}
            onChange={(e) => setLookupCode(e.target.value)}
            placeholder="Filter by Order Code (e.g. REK-)"
            className="w-full rounded-full bg-white border border-[#DFD5C7] pl-10 pr-4 py-2.5 text-sm text-[#1F1915] focus:outline-none focus:border-[#1D4ED8]"
          />
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="rounded-3xl bg-white border border-[#EAE1D3] p-10 text-center">
          <Clock className="h-10 w-10 text-[#EA580C] mx-auto mb-3" />
          <h3 className="font-display text-lg font-bold text-[#1F1915]">
            {orders.length === 0 ? 'No active orders yet' : 'No matching order code'}
          </h3>
          <p className="mt-1.5 text-sm text-[#63584E]">
            {orders.length === 0
              ? 'Place your first cylinder, burner, or kitchen appliance order to watch live tracking here.'
              : 'Try clearing the search box to see all your orders.'}
          </p>
          {orders.length === 0 && (
            <button
              type="button"
              onClick={onShopNow}
              className="mt-5 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold px-6 py-2.5 transition-colors"
            >
              Browse Kitchen Catalog
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {filteredOrders.map((order) => {
            const currentStageIdx = STAGES.findIndex((s) => s.key === order.status);
            const isDelivered = order.status === 'delivered';

            return (
              <div
                key={order.id}
                className="rounded-3xl bg-white border border-[#EAE1D3] p-5 sm:p-6 space-y-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#F3ECE1]">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-sm font-bold text-[#1F1915]">
                        #{order.orderCode}
                      </span>
                      <span className="text-xs font-semibold text-[#1D4ED8]">
                        {STAGES[currentStageIdx]?.label}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#63584E] flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[#EA580C] shrink-0" />
                      {order.deliveryAddress} · {order.deliverySlot.toUpperCase()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-lg font-bold text-[#1F1915] tabular-nums">
                      {formatPrice(order.total, currency)}
                    </p>
                    <p className="text-[11px] text-[#9333EA] font-semibold">
                      +{order.pointsEarned} Lilac pts earned
                    </p>
                  </div>
                </div>

                {/* 4-Stage Stepper */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {STAGES.map((stage, idx) => {
                    const Icon = stage.icon;
                    const completed = idx <= currentStageIdx;
                    const active = idx === currentStageIdx;
                    return (
                      <div
                        key={stage.key}
                        className={`rounded-2xl p-3 border transition-colors ${
                          active
                            ? 'bg-[#EFF6FF] border-[#1D4ED8]'
                            : completed
                              ? 'bg-[#FAF6F0] border-[#DFD5C7]'
                              : 'bg-white border-[#F3ECE1] opacity-55'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <div
                            className={`h-7 w-7 rounded-full flex items-center justify-center ${
                              completed
                                ? 'bg-[#1D4ED8] text-white'
                                : 'bg-[#F3ECE1] text-[#63584E]'
                            }`}
                          >
                            <Icon className="h-3.5 w-3.5" />
                          </div>
                          <span className="text-xs font-bold text-[#1F1915]">
                            {stage.label}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[11px] text-[#63584E]">{stage.desc}</p>
                      </div>
                    );
                  })}
                </div>

                {/* Live Status Note + Items + Demo Live Update Button */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                  <div className="text-xs text-[#574D44]">
                    <span className="font-semibold text-[#1F1915]">Live Dispatch Note:</span>{' '}
                    {order.statusNote}
                    <div className="mt-1 text-[#63584E]">
                      Items:{' '}
                      {order.items
                        .map((i) => `${i.quantity}× ${i.productName} (${i.variantLabel})`)
                        .join(', ')}
                    </div>
                  </div>
                  {!isDelivered && (
                    <button
                      type="button"
                      disabled={updatingId === order.id}
                      onClick={() => handleAdvance(order)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white text-xs font-semibold px-4 py-2.5 transition-colors whitespace-nowrap shrink-0"
                    >
                      {updatingId === order.id ? 'Updating...' : 'Simulate Next Tracking Step'}
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
