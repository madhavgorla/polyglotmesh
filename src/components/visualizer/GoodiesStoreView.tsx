import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Coins,
  Loader2,
  Package,
  ShoppingBag,
  X,
} from 'lucide-react';
import {
  GOODIES_CATALOG,
  GOODIES_CATEGORIES,
  GoodieCategory,
  GoodieItem,
  GoodieOrderRecord,
} from '../../data/goodiesCatalog';
import { PlayerProfile } from '../../utils/leaderboardClient';

interface GoodiesStoreViewProps {
  coinBalance: number;
  totalEarned: number;
  profile: PlayerProfile;
  onRedeemSuccess: (params: {
    order: GoodieOrderRecord;
  }) => void;
  onGoToProblems: () => void;
}

const LOCAL_ORDERS_KEY = 'polyglotmesh_goodie_orders_v1';

function readLocalOrders(userId: string): GoodieOrderRecord[] {
  try {
    const raw = window.localStorage.getItem(`${LOCAL_ORDERS_KEY}:${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalOrders(userId: string, orders: GoodieOrderRecord[]): void {
  try {
    window.localStorage.setItem(`${LOCAL_ORDERS_KEY}:${userId}`, JSON.stringify(orders));
  } catch {
    // Ignore storage errors
  }
}

export const GoodiesStoreView: React.FC<GoodiesStoreViewProps> = ({
  coinBalance,
  totalEarned,
  profile,
  onRedeemSuccess,
  onGoToProblems,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<GoodieCategory>('All');
  const [affordableOnly, setAffordableOnly] = useState<boolean>(false);
  const [storeTab, setStoreTab] = useState<'catalog' | 'orders'>('catalog');
  const [orders, setOrders] = useState<GoodieOrderRecord[]>(() =>
    readLocalOrders(profile.userId)
  );
  const [ordersLoading, setOrdersLoading] = useState<boolean>(false);

  // Active Checkout Modal State
  const [activeGoodie, setActiveGoodie] = useState<GoodieItem | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<string>('');
  const [fullName, setFullName] = useState<string>(
    profile.username !== 'You' ? profile.username : ''
  );
  const [collegeName, setCollegeName] = useState<string>('');
  const [branchAndYear, setBranchAndYear] = useState<string>('B.Tech CSE · 3rd Year');
  const [email, setEmail] = useState<string>('');
  const [shippingAddress, setShippingAddress] = useState<string>('');
  const [pincode, setPincode] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<GoodieOrderRecord | null>(null);

  useEffect(() => {
    let active = true;
    const loadOrders = async () => {
      setOrdersLoading(true);
      try {
        const res = await fetch(
          `/api/goodies/orders?userId=${encodeURIComponent(profile.userId)}`
        );
        if (res.ok) {
          const data = await res.json();
          if (active && Array.isArray(data.orders)) {
            setOrders(data.orders);
            saveLocalOrders(profile.userId, data.orders);
          }
        }
      } catch {
        // Keep local cache when offline
      } finally {
        if (active) setOrdersLoading(false);
      }
    };
    loadOrders();
    return () => {
      active = false;
    };
  }, [profile.userId]);

  const filteredGoodies = useMemo(() => {
    return GOODIES_CATALOG.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (affordableOnly && coinBalance < item.priceCoins) return false;
      return true;
    });
  }, [selectedCategory, affordableOnly, coinBalance]);

  const openRedeemModal = (item: GoodieItem) => {
    setActiveGoodie(item);
    setSelectedVariant(item.variants[0] || 'Standard');
    setFormError(null);
    setConfirmedOrder(null);
  };

  const closeRedeemModal = () => {
    if (submitting) return;
    setActiveGoodie(null);
    setConfirmedOrder(null);
    setFormError(null);
  };

  const handleConfirmOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGoodie || submitting) return;

    if (coinBalance < activeGoodie.priceCoins) {
      setFormError(
        `You need ${activeGoodie.priceCoins - coinBalance} more coins to redeem this item.`
      );
      return;
    }

    if (
      fullName.trim().length < 2 ||
      collegeName.trim().length < 2 ||
      !email.includes('@') ||
      shippingAddress.trim().length < 6 ||
      pincode.trim().length < 4
    ) {
      setFormError(
        'Please fill in your full name, college name, valid email, delivery address, and postal code.'
      );
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      const res = await fetch('/api/goodies/redeem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: profile.userId,
          goodieId: activeGoodie.id,
          variant: selectedVariant,
          fullName: fullName.trim(),
          collegeName: collegeName.trim(),
          branchAndYear: branchAndYear.trim(),
          email: email.trim(),
          shippingAddress: shippingAddress.trim(),
          pincode: pincode.trim(),
          coinsAvailable: coinBalance,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.order) {
        setFormError(data?.error || 'Could not complete redemption. Please retry.');
        return;
      }

      const nextOrders = [data.order as GoodieOrderRecord, ...orders];
      setOrders(nextOrders);
      saveLocalOrders(profile.userId, nextOrders);
      setConfirmedOrder(data.order);
      onRedeemSuccess({ order: data.order });
    } catch {
      setFormError('Network error while submitting order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Storefront Summary Bar */}
      <div className="rounded-xl border border-neutral-800 bg-[#0d0d10] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
            <h2 className="text-base font-semibold tracking-tight text-white">
              B.Tech Campus Goodies Store
            </h2>
          </div>
          <p className="text-xs text-neutral-400">
            Redeem coins earned from daily check-ins and solved problems for physical campus gear. Spending coins does not lower your Leaderboard rank.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 shrink-0">
          <div className="text-right">
            <div className="text-[11px] text-neutral-500">Spendable Balance</div>
            <div className="font-mono tabular-nums text-base font-bold text-amber-300">
              {coinBalance} coins
            </div>
          </div>

          <div className="h-8 w-px bg-neutral-800 hidden sm:block" />

          <div className="text-right hidden sm:block">
            <div className="text-[11px] text-neutral-500">Lifetime Collected</div>
            <div className="font-mono tabular-nums text-sm font-semibold text-neutral-200">
              {totalEarned} coins
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Goodies Store view"
            className="inline-flex items-center rounded-lg border border-neutral-800 bg-[#0a0a0d] p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={storeTab === 'catalog'}
              onClick={() => setStoreTab('catalog')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                storeTab === 'catalog'
                  ? 'bg-neutral-800 text-white'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              Catalog ({GOODIES_CATALOG.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={storeTab === 'orders'}
              onClick={() => setStoreTab('orders')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                storeTab === 'orders'
                  ? 'bg-neutral-800 text-white'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              My Orders ({orders.length})
            </button>
          </div>
        </div>
      </div>

      {storeTab === 'orders' ? (
        <div className="rounded-xl border border-neutral-800 bg-[#0d0d10] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-neutral-800/80 flex items-center justify-between">
            <span className="text-xs font-semibold text-white">Redeemed Goodies &amp; Dispatch</span>
            <button
              type="button"
              onClick={() => setStoreTab('catalog')}
              className="text-xs text-emerald-400 hover:text-emerald-300 transition-colors"
            >
              Back to catalog
            </button>
          </div>

          {ordersLoading && orders.length === 0 ? (
            <div className="p-8 text-center text-xs text-neutral-400">
              Loading your orders...
            </div>
          ) : orders.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <Package className="w-6 h-6 text-neutral-500 mx-auto" />
              <div className="text-sm font-medium text-neutral-200">No goodies redeemed yet</div>
              <p className="text-xs text-neutral-500 max-w-md mx-auto">
                Solve algorithms or check in daily to collect coins, then redeem your first B.Tech desk pack, notebook, or hoodie.
              </p>
              <button
                type="button"
                onClick={() => setStoreTab('catalog')}
                className="px-4 py-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-neutral-950 font-semibold text-xs transition-colors"
              >
                Browse Goodies
              </button>
            </div>
          ) : (
            <div className="divide-y divide-neutral-800/70">
              {orders.map((ord) => (
                <div
                  key={ord.orderId}
                  className="p-4 sm:px-5 flex flex-wrap items-center justify-between gap-4 hover:bg-white/[0.02] transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                        {ord.orderId}
                      </span>
                      <span className="text-neutral-600">·</span>
                      <span className="font-semibold text-white">{ord.goodieTitle}</span>
                      <span className="text-neutral-600">·</span>
                      <span className="text-neutral-400">{ord.variant}</span>
                    </div>
                    <div className="text-[11px] text-neutral-400 truncate">
                      {ord.fullName} · {ord.collegeName} ({ord.branchAndYear}) · {ord.shippingAddress}, {ord.pincode}
                    </div>
                    <div className="text-[11px] text-emerald-400/90 font-medium">
                      {ord.status}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono tabular-nums font-semibold text-amber-300 text-xs">
                      -{ord.priceCoins} coins
                    </div>
                    <div className="text-[10px] font-mono text-neutral-500 tabular-nums mt-0.5">
                      {new Date(ord.createdAt).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Filter Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {GOODIES_CATEGORIES.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-[#121216] text-neutral-400 hover:text-white hover:bg-neutral-800'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setAffordableOnly((prev) => !prev)}
              aria-pressed={affordableOnly}
              className={`px-3 py-1.5 rounded-md border text-xs font-medium transition-colors whitespace-nowrap ${
                affordableOnly
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                  : 'border-neutral-800 bg-[#121216] text-neutral-400 hover:text-neutral-200'
              }`}
            >
              Unlockable now ({GOODIES_CATALOG.filter((g) => coinBalance >= g.priceCoins).length})
            </button>
          </div>

          {/* 3-Column Product Grid */}
          {filteredGoodies.length === 0 ? (
            <div className="rounded-xl border border-neutral-800 bg-[#0d0d10] p-10 text-center space-y-3">
              <p className="text-sm text-neutral-300">
                No goodies match the current filter with your {coinBalance} spendable coins.
              </p>
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('All');
                    setAffordableOnly(false);
                  }}
                  className="px-4 py-2 rounded-lg border border-neutral-800 text-xs font-medium text-neutral-200 hover:bg-neutral-800 transition-colors"
                >
                  Show all goodies
                </button>
                <button
                  type="button"
                  onClick={onGoToProblems}
                  className="px-4 py-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-neutral-950 font-semibold text-xs transition-colors"
                >
                  Solve problems for coins
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredGoodies.map((item) => {
                const canAfford = coinBalance >= item.priceCoins;
                const deficit = Math.max(0, item.priceCoins - coinBalance);
                return (
                  <article
                    key={item.id}
                    className="rounded-xl border border-neutral-800 bg-[#0d0d10] overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:border-neutral-700"
                  >
                    <div className="aspect-[4/3] w-full bg-[#131317] overflow-hidden">
                      <img
                        src={item.image}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-medium text-neutral-500">
                          {item.category} · {item.tag}
                        </div>
                        <h3 className="text-[15px] font-semibold text-white leading-snug">
                          {item.title}
                        </h3>
                        <p className="text-xs text-neutral-400 leading-relaxed">
                          {item.description}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-neutral-800/80 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-sm font-bold text-amber-300">
                            <Coins className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                            {item.priceCoins} coins
                          </span>
                          <span className="text-[11px] font-mono text-neutral-500 truncate">
                            {item.specs}
                          </span>
                        </div>

                        {canAfford ? (
                          <button
                            type="button"
                            onClick={() => openRedeemModal(item)}
                            className="w-full py-2 px-4 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-neutral-950 font-semibold text-xs transition-colors"
                          >
                            Redeem Goodie
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={onGoToProblems}
                            className="w-full py-2 px-4 rounded-lg border border-neutral-800 bg-[#121216] hover:border-neutral-700 text-neutral-300 hover:text-white text-xs font-medium flex items-center justify-between transition-colors"
                          >
                            <span className="font-mono tabular-nums">
                              Need {deficit} more coins
                            </span>
                            <span className="inline-flex items-center gap-1 text-emerald-400">
                              Earn <ArrowRight className="w-3 h-3" />
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Checkout / Redemption Modal */}
      {activeGoodie && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={`Redeem ${activeGoodie.title}`}
        >
          <div className="w-full max-w-lg rounded-xl border border-neutral-800 bg-[#0e0e12] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-5 py-3.5 border-b border-neutral-800 flex items-center justify-between gap-3">
              <div className="text-sm font-semibold text-white truncate">
                {confirmedOrder ? 'Redemption Confirmed' : `Redeem · ${activeGoodie.title}`}
              </div>
              <button
                type="button"
                onClick={closeRedeemModal}
                aria-label="Close redemption dialog"
                className="p-1.5 rounded-md text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {confirmedOrder ? (
              <div className="p-6 space-y-5 overflow-y-auto">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="text-sm font-semibold text-white">
                      {confirmedOrder.status}
                    </div>
                    <div className="text-xs font-mono text-emerald-400 tabular-nums">
                      Order {confirmedOrder.orderId}
                    </div>
                  </div>
                </div>

                <div className="border-y border-neutral-800 py-3.5 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-neutral-400">Item</span>
                    <span className="font-medium text-white">
                      {confirmedOrder.goodieTitle} ({confirmedOrder.variant})
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-neutral-400">Coins Deducted</span>
                    <span className="font-mono tabular-nums font-semibold text-amber-300">
                      -{confirmedOrder.priceCoins} coins
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-neutral-400">Recipient</span>
                    <span className="text-neutral-200">
                      {confirmedOrder.fullName} · {confirmedOrder.collegeName}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-neutral-400 shrink-0">Campus / Address</span>
                    <span className="text-neutral-300 text-right truncate">
                      {confirmedOrder.shippingAddress}, {confirmedOrder.pincode}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      closeRedeemModal();
                      setStoreTab('orders');
                    }}
                    className="px-4 py-2 rounded-lg border border-neutral-800 text-xs font-medium text-neutral-200 hover:bg-neutral-800 transition-colors"
                  >
                    View My Orders
                  </button>
                  <button
                    type="button"
                    onClick={closeRedeemModal}
                    className="px-4 py-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-neutral-950 font-semibold text-xs transition-colors"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleConfirmOrder} className="p-5 space-y-4 overflow-y-auto text-xs">
                <div className="flex items-center gap-3.5 pb-4 border-b border-neutral-800">
                  <img
                    src={activeGoodie.image}
                    alt={activeGoodie.title}
                    className="w-20 h-15 rounded-lg object-cover border border-neutral-800 shrink-0"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="text-sm font-semibold text-white truncate">
                      {activeGoodie.title}
                    </div>
                    <div className="text-[11px] text-neutral-400">{activeGoodie.specs}</div>
                    <div className="font-mono tabular-nums font-semibold text-amber-300">
                      {activeGoodie.priceCoins} coins · Remaining after order:{' '}
                      {Math.max(0, coinBalance - activeGoodie.priceCoins)}
                    </div>
                  </div>
                </div>

                {activeGoodie.variants.length > 0 && (
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-medium text-neutral-400">
                      Select Option / Size
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {activeGoodie.variants.map((variant) => (
                        <button
                          key={variant}
                          type="button"
                          onClick={() => setSelectedVariant(variant)}
                          className={`px-3 py-1.5 rounded-md border text-xs font-medium transition-colors ${
                            selectedVariant === variant
                              ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                              : 'border-neutral-800 bg-[#141418] text-neutral-300 hover:border-neutral-700'
                          }`}
                        >
                          {variant}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-[11px] text-neutral-400">Full Name</label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Aarav Sharma"
                      className="w-full bg-[#141418] border border-neutral-800 rounded-md px-3 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] text-neutral-400">Email</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="student@college.edu"
                      className="w-full bg-[#141418] border border-neutral-800 rounded-md px-3 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] text-neutral-400">
                      College / University
                    </label>
                    <input
                      type="text"
                      required
                      value={collegeName}
                      onChange={(e) => setCollegeName(e.target.value)}
                      placeholder="NIT / IIT / State Engineering College"
                      className="w-full bg-[#141418] border border-neutral-800 rounded-md px-3 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] text-neutral-400">
                      Branch &amp; Year
                    </label>
                    <input
                      type="text"
                      value={branchAndYear}
                      onChange={(e) => setBranchAndYear(e.target.value)}
                      placeholder="B.Tech CSE · 3rd Year"
                      className="w-full bg-[#141418] border border-neutral-800 rounded-md px-3 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="block text-[11px] text-neutral-400">
                      Hostel / Campus Delivery Address
                    </label>
                    <input
                      type="text"
                      required
                      value={shippingAddress}
                      onChange={(e) => setShippingAddress(e.target.value)}
                      placeholder="Hostel Block B, Room 204, Campus Road"
                      className="w-full bg-[#141418] border border-neutral-800 rounded-md px-3 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] text-neutral-400">PIN / Postal</label>
                    <input
                      type="text"
                      required
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      placeholder="500032"
                      className="w-full bg-[#141418] border border-neutral-800 rounded-md px-3 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-emerald-500 font-mono"
                    />
                  </div>
                </div>

                {formError && (
                  <div className="text-xs text-rose-400 font-medium">{formError}</div>
                )}

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={closeRedeemModal}
                    className="px-4 py-2 rounded-lg border border-neutral-800 text-xs font-medium text-neutral-300 hover:bg-neutral-800 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-neutral-950 font-semibold text-xs transition-colors disabled:opacity-50"
                  >
                    {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Confirm Order ({activeGoodie.priceCoins} coins)</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
