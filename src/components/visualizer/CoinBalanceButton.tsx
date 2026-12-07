import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Coins, ShoppingBag, Trophy, User } from 'lucide-react';
import {
  CoinRewardsState,
  DAILY_CHALLENGE_BONUS_COINS,
  getDailyLoginRewardAmount,
  PROBLEM_COIN_REWARDS,
} from '../../utils/coinRewards';
import { toLocalDateKey } from '../../utils/dailyStreak';

interface CoinBalanceButtonProps {
  coinState: CoinRewardsState;
  onClaimDaily?: () => void;
  onOpenLeaderboard?: () => void;
  onOpenGoodies?: () => void;
  onOpenProfile?: () => void;
  align?: 'left' | 'right';
}

function formatShortTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export const CoinBalanceButton: React.FC<CoinBalanceButtonProps> = ({
  coinState,
  onClaimDaily,
  onOpenLeaderboard,
  onOpenGoodies,
  onOpenProfile,
  align = 'right',
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const todayKey = toLocalDateKey();
  const claimedToday = coinState.lastDailyClaimDate === todayKey;
  const nextDailyAmount = getDailyLoginRewardAmount(
    claimedToday ? coinState.loginStreak + 1 : Math.max(1, coinState.loginStreak)
  );
  const completedCycleDays =
    coinState.loginStreak === 0 ? 0 : ((coinState.loginStreak - 1) % 7) + 1;

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={`Coins balance: ${coinState.balance} coins`}
        title={`${coinState.balance} coins · Earn coins from daily login and solving problems`}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-neutral-800 bg-[#131317] hover:border-amber-500/40 text-xs font-medium text-neutral-200 transition-colors whitespace-nowrap shrink-0"
      >
        <Coins className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
        <span className="font-mono tabular-nums text-amber-300 font-semibold">
          {coinState.balance}
        </span>
        <span className="hidden sm:inline text-neutral-400 font-normal">coins</span>
      </button>

      {open && (
        <div
          className={`absolute ${
            align === 'left' ? 'left-0' : 'right-0'
          } mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-lg border border-neutral-800 bg-[#111115] shadow-xl z-50 text-xs overflow-hidden`}
        >
          {/* Balance & Daily Check-in Header */}
          <div className="p-3.5 border-b border-neutral-800/80 flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] text-neutral-400">Coin Balance</div>
              <div className="mt-0.5 flex items-baseline gap-1.5">
                <span className="text-lg font-bold font-mono tabular-nums text-amber-300">
                  {coinState.balance}
                </span>
                <span className="text-[11px] text-neutral-500 font-mono tabular-nums">
                  {Object.keys(coinState.rewardedProblems).length} solved
                </span>
              </div>
            </div>

            {claimedToday ? (
              <div className="text-right">
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                  <Check className="w-3 h-3" />
                  Checked in today
                </span>
                <div className="text-[11px] text-neutral-500 font-mono tabular-nums mt-0.5">
                  Day {coinState.loginStreak} · Tomorrow +{nextDailyAmount}
                </div>
              </div>
            ) : (
              onClaimDaily && (
                <button
                  type="button"
                  onClick={onClaimDaily}
                  className="px-3 py-1.5 rounded-md bg-amber-400 hover:bg-amber-300 text-neutral-950 font-semibold text-xs transition-colors whitespace-nowrap shrink-0"
                >
                  Claim +{nextDailyAmount}
                </button>
              )
            )}
          </div>

          {/* 7-Day Daily Login Streak Ladder */}
          <div className="px-3.5 py-3 border-b border-neutral-800/80 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-neutral-400 font-medium">Daily Login Bonus</span>
              <span className="font-mono tabular-nums text-neutral-500">
                Streak {coinState.loginStreak}d
              </span>
            </div>
            <div className="grid grid-cols-7 gap-1">
              {[1, 2, 3, 4, 5, 6, 7].map((dayOffset) => {
                const cycleStartStreak =
                  coinState.loginStreak > 0
                    ? coinState.loginStreak - completedCycleDays + dayOffset
                    : dayOffset;
                const amount = getDailyLoginRewardAmount(cycleStartStreak);
                const done = dayOffset <= completedCycleDays;
                return (
                  <div
                    key={dayOffset}
                    className={`py-1.5 rounded border text-center transition-colors ${
                      done
                        ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                        : 'border-neutral-800 bg-[#0c0c0f] text-neutral-500'
                    }`}
                  >
                    <div className="text-[10px] font-mono tabular-nums leading-none">
                      D{dayOffset}
                    </div>
                    <div className="mt-1 text-[11px] font-mono font-semibold tabular-nums leading-none">
                      +{amount}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Reward Rates */}
          <div className="px-3.5 py-2.5 border-b border-neutral-800/80 flex items-center justify-between text-[11px] text-neutral-400">
            <span>Problem solve</span>
            <span className="font-mono tabular-nums text-neutral-300">
              +{PROBLEM_COIN_REWARDS.easy} / +{PROBLEM_COIN_REWARDS.medium} / +
              {PROBLEM_COIN_REWARDS.hard} · Daily +{DAILY_CHALLENGE_BONUS_COINS}
            </span>
          </div>

          {/* Recent Activity */}
          <div className="max-h-44 overflow-y-auto divide-y divide-neutral-800/70">
            {coinState.transactions.length === 0 ? (
              <div className="px-3.5 py-4 text-center text-neutral-500 text-[11px]">
                Log in daily and solve problems to earn coins.
              </div>
            ) : (
              coinState.transactions.slice(0, 6).map((tx) => (
                <div
                  key={tx.id}
                  className="px-3.5 py-2 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-neutral-200 truncate">{tx.label}</div>
                    <div className="text-[10px] font-mono text-neutral-500 tabular-nums">
                      {formatShortTime(tx.createdAt)}
                    </div>
                  </div>
                  <span
                    className={`font-mono tabular-nums font-semibold shrink-0 ${
                      tx.amount < 0 ? 'text-neutral-300' : 'text-amber-300'
                    }`}
                  >
                    {tx.amount < 0 ? tx.amount : `+${tx.amount}`}
                  </span>
                </div>
              ))
            )}
          </div>

          {(onOpenGoodies || onOpenLeaderboard || onOpenProfile) && (
            <div className="p-2.5 border-t border-neutral-800/80 bg-[#0d0d10] space-y-1.5">
              {onOpenProfile && (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onOpenProfile();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-md border border-neutral-800 bg-[#141418] hover:border-emerald-500/40 hover:text-white text-neutral-200 font-medium transition-colors"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Student Profile &amp; Badges</span>
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-neutral-500" />
                </button>
              )}
              {onOpenGoodies && (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onOpenGoodies();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/15 text-emerald-300 font-medium transition-colors"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Redeem B.Tech Goodies</span>
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
              {onOpenLeaderboard && (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onOpenLeaderboard();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-md border border-neutral-800 bg-[#141418] hover:border-amber-500/40 hover:text-white text-neutral-200 font-medium transition-colors"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Trophy className="w-3.5 h-3.5 text-amber-400" />
                    <span>Top 10 Leaderboard</span>
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-neutral-500" />
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
