import { AlgorithmProblem } from '../data/visualizerProblems';
import { toLocalDateKey } from './dailyStreak';

export const COIN_REWARDS_STORAGE_KEY = 'polyglotmesh_coin_rewards_v1';

export type CoinTransactionType =
  | 'daily_login'
  | 'problem_solve'
  | 'daily_challenge'
  | 'goodie_redemption'
  | 'mock_oa_bonus';

export interface CoinTransaction {
  id: string;
  type: CoinTransactionType;
  amount: number;
  label: string;
  createdAt: string;
}

export interface RewardedProblemRecord {
  difficulty: AlgorithmProblem['difficulty'];
  coins: number;
  isDailyChallenge: boolean;
  awardedAt: string;
}

export interface CoinRewardsState {
  balance: number;
  totalEarned: number;
  loginStreak: number;
  lastDailyClaimDate: string | null;
  dailyLoginDates: string[];
  rewardedProblems: Record<string, RewardedProblemRecord>;
  transactions: CoinTransaction[];
}

export const PROBLEM_COIN_REWARDS: Record<AlgorithmProblem['difficulty'], number> = {
  easy: 20,
  medium: 40,
  hard: 75,
};

export const DAILY_CHALLENGE_BONUS_COINS = 25;
export const BASE_DAILY_LOGIN_COINS = 15;
export const DAILY_LOGIN_STREAK_STEP = 5;
export const MAX_DAILY_LOGIN_COINS = 35;

const MAX_TRANSACTION_HISTORY = 30;

function shiftDateKey(date: Date, deltaDays: number): string {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate() + deltaDays);
  return toLocalDateKey(copy);
}

export function getDailyLoginRewardAmount(streakDay: number): number {
  const normalized = Math.max(1, streakDay);
  return Math.min(
    MAX_DAILY_LOGIN_COINS,
    BASE_DAILY_LOGIN_COINS + (normalized - 1) * DAILY_LOGIN_STREAK_STEP
  );
}

export function createEmptyCoinState(): CoinRewardsState {
  return {
    balance: 0,
    totalEarned: 0,
    loginStreak: 0,
    lastDailyClaimDate: null,
    dailyLoginDates: [],
    rewardedProblems: {},
    transactions: [],
  };
}

export function readStoredCoinState(): CoinRewardsState {
  try {
    const raw = window.localStorage.getItem(COIN_REWARDS_STORAGE_KEY);
    if (!raw) return createEmptyCoinState();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return createEmptyCoinState();

    const balance = typeof parsed.balance === 'number' && parsed.balance >= 0 ? parsed.balance : 0;
    const totalEarned =
      typeof parsed.totalEarned === 'number' && parsed.totalEarned >= balance
        ? parsed.totalEarned
        : balance;
    const loginStreak =
      typeof parsed.loginStreak === 'number' && parsed.loginStreak >= 0 ? parsed.loginStreak : 0;
    const lastDailyClaimDate =
      typeof parsed.lastDailyClaimDate === 'string' ? parsed.lastDailyClaimDate : null;
    const dailyLoginDates = Array.isArray(parsed.dailyLoginDates)
      ? parsed.dailyLoginDates.filter((d: unknown): d is string => typeof d === 'string')
      : [];

    const rewardedProblems: Record<string, RewardedProblemRecord> = {};
    if (parsed.rewardedProblems && typeof parsed.rewardedProblems === 'object') {
      for (const [id, rec] of Object.entries(parsed.rewardedProblems)) {
        if (rec && typeof rec === 'object') {
          const r = rec as Partial<RewardedProblemRecord>;
          if (
            (r.difficulty === 'easy' || r.difficulty === 'medium' || r.difficulty === 'hard') &&
            typeof r.coins === 'number'
          ) {
            rewardedProblems[id] = {
              difficulty: r.difficulty,
              coins: r.coins,
              isDailyChallenge: Boolean(r.isDailyChallenge),
              awardedAt: typeof r.awardedAt === 'string' ? r.awardedAt : new Date().toISOString(),
            };
          }
        }
      }
    }

    const transactions: CoinTransaction[] = Array.isArray(parsed.transactions)
      ? parsed.transactions
          .filter(
            (t: unknown): t is CoinTransaction =>
              Boolean(t) &&
              typeof t === 'object' &&
              typeof (t as CoinTransaction).id === 'string' &&
              typeof (t as CoinTransaction).amount === 'number' &&
              typeof (t as CoinTransaction).label === 'string'
          )
          .slice(0, MAX_TRANSACTION_HISTORY)
      : [];

    return {
      balance,
      totalEarned,
      loginStreak,
      lastDailyClaimDate,
      dailyLoginDates,
      rewardedProblems,
      transactions,
    };
  } catch {
    return createEmptyCoinState();
  }
}

export function saveCoinState(state: CoinRewardsState): void {
  try {
    window.localStorage.setItem(COIN_REWARDS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function claimDailyLoginReward(
  prev: CoinRewardsState,
  now: Date = new Date()
): { nextState: CoinRewardsState; awarded: CoinTransaction | null } {
  const todayKey = toLocalDateKey(now);
  if (prev.lastDailyClaimDate === todayKey) {
    return { nextState: prev, awarded: null };
  }

  const yesterdayKey = shiftDateKey(now, -1);
  const nextStreak = prev.lastDailyClaimDate === yesterdayKey ? prev.loginStreak + 1 : 1;
  const amount = getDailyLoginRewardAmount(nextStreak);

  const tx: CoinTransaction = {
    id: `coin-login-${todayKey}-${Date.now().toString(36)}`,
    type: 'daily_login',
    amount,
    label: `Daily login · Day ${nextStreak}`,
    createdAt: now.toISOString(),
  };

  const nextDates = Array.from(new Set([...prev.dailyLoginDates, todayKey])).sort();

  const nextState: CoinRewardsState = {
    ...prev,
    balance: prev.balance + amount,
    totalEarned: prev.totalEarned + amount,
    loginStreak: nextStreak,
    lastDailyClaimDate: todayKey,
    dailyLoginDates: nextDates,
    transactions: [tx, ...prev.transactions].slice(0, MAX_TRANSACTION_HISTORY),
  };

  return { nextState, awarded: tx };
}

export function awardProblemSolveCoins(
  prev: CoinRewardsState,
  problem: AlgorithmProblem,
  isDailyChallenge: boolean,
  now: Date = new Date()
): { nextState: CoinRewardsState; awarded: CoinTransaction | null } {
  if (prev.rewardedProblems[problem.id]) {
    return { nextState: prev, awarded: null };
  }

  const baseCoins = PROBLEM_COIN_REWARDS[problem.difficulty] ?? 20;
  const bonusCoins = isDailyChallenge ? DAILY_CHALLENGE_BONUS_COINS : 0;
  const totalAward = baseCoins + bonusCoins;

  const tx: CoinTransaction = {
    id: `coin-solve-${problem.id}-${Date.now().toString(36)}`,
    type: isDailyChallenge ? 'daily_challenge' : 'problem_solve',
    amount: totalAward,
    label: isDailyChallenge
      ? `Daily challenge · ${problem.title}`
      : `Solved ${problem.title}`,
    createdAt: now.toISOString(),
  };

  const nextState: CoinRewardsState = {
    ...prev,
    balance: prev.balance + totalAward,
    totalEarned: prev.totalEarned + totalAward,
    rewardedProblems: {
      ...prev.rewardedProblems,
      [problem.id]: {
        difficulty: problem.difficulty,
        coins: totalAward,
        isDailyChallenge,
        awardedAt: now.toISOString(),
      },
    },
    transactions: [tx, ...prev.transactions].slice(0, MAX_TRANSACTION_HISTORY),
  };

  return { nextState, awarded: tx };
}

export function spendCoinsForGoodie(
  prev: CoinRewardsState,
  params: {
    goodieTitle: string;
    priceCoins: number;
    variant: string;
    orderId: string;
  },
  now: Date = new Date()
): { nextState: CoinRewardsState; transaction: CoinTransaction } | null {
  const cost = Math.max(1, Math.floor(params.priceCoins));
  if (prev.balance < cost) {
    return null;
  }

  const tx: CoinTransaction = {
    id: `coin-redeem-${params.orderId}`,
    type: 'goodie_redemption',
    amount: -cost,
    label: `Redeemed · ${params.goodieTitle} (${params.variant})`,
    createdAt: now.toISOString(),
  };

  const nextState: CoinRewardsState = {
    ...prev,
    balance: prev.balance - cost,
    totalEarned: Math.max(prev.totalEarned, prev.balance),
    transactions: [tx, ...prev.transactions].slice(0, MAX_TRANSACTION_HISTORY),
  };

  return { nextState, transaction: tx };
}

export function awardMockOABonusCoins(
  prev: CoinRewardsState,
  params: {
    sessionId: string;
    title: string;
    coins: number;
    passedCount: number;
    totalCount: number;
  },
  now: Date = new Date()
): { nextState: CoinRewardsState; awarded: CoinTransaction | null } {
  const amount = Math.max(0, Math.floor(params.coins));
  if (amount <= 0) {
    return { nextState: prev, awarded: null };
  }

  const txId = `coin-oa-${params.sessionId}`;
  if (prev.transactions.some((t) => t.id === txId)) {
    return { nextState: prev, awarded: null };
  }

  const tx: CoinTransaction = {
    id: txId,
    type: 'mock_oa_bonus',
    amount,
    label: `Mock OA (${params.passedCount}/${params.totalCount}) · ${params.title}`,
    createdAt: now.toISOString(),
  };

  const nextState: CoinRewardsState = {
    ...prev,
    balance: prev.balance + amount,
    totalEarned: prev.totalEarned + amount,
    transactions: [tx, ...prev.transactions].slice(0, MAX_TRANSACTION_HISTORY),
  };

  return { nextState, awarded: tx };
}
