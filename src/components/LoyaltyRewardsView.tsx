import React, { useState } from 'react';
import { Crown, Gift, Flame, CheckCircle2, Sparkles, ArrowRight } from 'lucide-react';
import { CurrencyCode, UserProfile } from '../types';
import { formatPrice } from '../data/catalog';

interface LoyaltyRewardsViewProps {
  profile: UserProfile | null;
  currency: CurrencyCode;
  isSignedIn: boolean;
  onRequireSignIn: () => void;
  onClaimBonusPoints: () => Promise<void>;
  onShopNow: () => void;
}

export const LoyaltyRewardsView: React.FC<LoyaltyRewardsViewProps> = ({
  profile,
  currency,
  isSignedIn,
  onRequireSignIn,
  onClaimBonusPoints,
  onShopNow,
}) => {
  const [claiming, setClaiming] = useState(false);
  const [claimedToday, setClaimedToday] = useState(false);

  const points = profile?.loyaltyPoints ?? 0;
  const tier =
    points >= 2500
      ? 'Lilac VIP Chef'
      : points >= 1000
        ? 'Gold Kitchen'
        : points >= 300
          ? 'Blue Flame Silver'
          : 'Bronze Starter';

  const handleClaim = async () => {
    if (!isSignedIn) {
      onRequireSignIn();
      return;
    }
    setClaiming(true);
    try {
      await onClaimBonusPoints();
      setClaimedToday(true);
    } finally {
      setClaiming(false);
    }
  };

  return (
    <section className="mx-auto max-w-5xl px-4 sm:px-6 py-8 space-y-6">
      {/* Lilac Hero Banner */}
      <div className="rounded-[28px] bg-[#2E1065] text-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#E9D5FF]">
            <Crown className="h-4 w-4 text-[#C084FC]" />
            R. Ebuke Lilac Rewards Program · {tier}
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-balance">
            Cook Smarter, Earn Points on Every Cylinder & Appliance
          </h2>
          <p className="text-sm text-[#DDD6FE]">
            Earn 1 Lilac Point for every {formatPrice(500, currency)} spent. Redeem points instantly in your cart for up to 25% off refills, burners, and cookware.
          </p>
        </div>

        <div className="rounded-2xl bg-white/10 border border-white/15 p-5 min-w-[220px]">
          <p className="text-xs font-medium text-[#E9D5FF]">Available Balance</p>
          <p className="mt-1 font-display text-3xl font-extrabold tabular-nums">
            {points.toLocaleString()} <span className="text-base font-semibold">pts</span>
          </p>
          <p className="mt-1 text-xs text-[#DDD6FE] tabular-nums">
            Worth {formatPrice(points * 10, currency)} at checkout
          </p>
          {isSignedIn ? (
            <button
              type="button"
              disabled={claiming || claimedToday}
              onClick={handleClaim}
              className="mt-4 w-full rounded-full bg-[#A855F7] hover:bg-[#9333EA] disabled:opacity-60 text-white text-xs font-semibold py-2.5 px-4 transition-colors"
            >
              {claimedToday
                ? 'Daily +50 pts Claimed'
                : claiming
                  ? 'Adding Points...'
                  : 'Claim +50 Check-In Points'}
            </button>
          ) : (
            <button
              type="button"
              onClick={onRequireSignIn}
              className="mt-4 w-full rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-semibold py-2.5 px-4 transition-colors"
            >
              Sign In to Unlock Points
            </button>
          )}
        </div>
      </div>

      {/* Reward Perks Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            title: '300 Points · Brass Safety Perk',
            value: formatPrice(3000, currency) + ' Instant Credit',
            desc: 'Redeem in your cart for regulator kits, steel braided hoses, or cylinder seals.',
            icon: Flame,
            color: 'text-[#EA580C] bg-[#EA580C]/10',
          },
          {
            title: '1,000 Points · Blue Flame Tier',
            value: 'Free Express Dispatch',
            desc: 'Unlock priority same-day cylinder & stove delivery plus 1,000-pt cart savings.',
            icon: Sparkles,
            color: 'text-[#1D4ED8] bg-[#1D4ED8]/10',
          },
          {
            title: '2,500 Points · Lilac VIP Chef',
            value: formatPrice(25000, currency) + ' Bundle Voucher',
            desc: 'Major savings on 4-burner standing cookers, air fryers, and 12-piece pot sets.',
            icon: Gift,
            color: 'text-[#9333EA] bg-[#9333EA]/10',
          },
        ].map((perk) => {
          const Icon = perk.icon;
          return (
            <div
              key={perk.title}
              className="rounded-3xl bg-white border border-[#EAE1D3] p-5 flex flex-col justify-between"
            >
              <div>
                <div className={`h-10 w-10 rounded-2xl flex items-center justify-center ${perk.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <p className="mt-4 text-xs font-semibold text-[#9333EA]">{perk.title}</p>
                <h3 className="mt-1 font-display text-lg font-bold text-[#1F1915]">
                  {perk.value}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#63584E]">{perk.desc}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-[#F3ECE1] flex items-center justify-between text-xs font-semibold text-[#1F1915]">
                <span className="flex items-center gap-1 text-[#15803D]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Auto-applied in Cart
                </span>
                <button
                  type="button"
                  onClick={onShopNow}
                  className="inline-flex items-center gap-1 text-[#EA580C] hover:underline"
                >
                  Shop <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
