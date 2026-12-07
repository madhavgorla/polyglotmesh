import { CoinRewardsState } from './coinRewards';
import { DailyStreakState } from './dailyStreak';
import { CompletedMockOARecord } from './mockOA';

export const UNLOCKED_BADGES_STORAGE_KEY = 'polyglotmesh_unlocked_badges_v1';

export type BadgeCategory = 'solved' | 'streak' | 'mock_oa';
export type BadgeTier = 'bronze' | 'silver' | 'gold' | 'platinum';

export interface BadgeMetrics {
  totalSolved: number;
  currentStreak: number;
  bestStreak: number;
  mockOACount: number;
  mockOAFullClears: number;
  mockOAUnderTimeFullClears: number;
  bestMockOAAccuracy: number;
}

export interface BadgeDefinition {
  id: string;
  title: string;
  description: string;
  category: BadgeCategory;
  categoryLabel: string;
  tier: BadgeTier;
  target: number;
  unit: string;
  evaluateCurrent: (metrics: BadgeMetrics) => number;
}

export interface EvaluatedBadge {
  definition: BadgeDefinition;
  current: number;
  target: number;
  progressPercent: number;
  unlocked: boolean;
  unlockedAt: string | null;
  progressText: string;
}

export const BADGE_CATALOG: BadgeDefinition[] = [
  // Total Solved Problems
  {
    id: 'solved-1',
    title: 'First Accepted',
    description: 'Solve your first coding problem and get an accepted verdict.',
    category: 'solved',
    categoryLabel: 'Solved Problems',
    tier: 'bronze',
    target: 1,
    unit: 'solved',
    evaluateCurrent: (m) => m.totalSolved,
  },
  {
    id: 'solved-10',
    title: 'Problem Solver',
    description: 'Solve 10 problems across core arrays, strings, and trees.',
    category: 'solved',
    categoryLabel: 'Solved Problems',
    tier: 'silver',
    target: 10,
    unit: 'solved',
    evaluateCurrent: (m) => m.totalSolved,
  },
  {
    id: 'solved-25',
    title: 'Placement Contender',
    description: 'Solve 25 problems to build campus interview fluency.',
    category: 'solved',
    categoryLabel: 'Solved Problems',
    tier: 'gold',
    target: 25,
    unit: 'solved',
    evaluateCurrent: (m) => m.totalSolved,
  },
  {
    id: 'solved-50',
    title: 'DSA Specialist',
    description: 'Solve 50 problems across dynamic programming, graphs, and heaps.',
    category: 'solved',
    categoryLabel: 'Solved Problems',
    tier: 'platinum',
    target: 50,
    unit: 'solved',
    evaluateCurrent: (m) => m.totalSolved,
  },

  // Streak Length
  {
    id: 'streak-3',
    title: 'Three-Day Spark',
    description: 'Stay active for 3 consecutive days of practice or check-ins.',
    category: 'streak',
    categoryLabel: 'Streak Length',
    tier: 'bronze',
    target: 3,
    unit: 'days',
    evaluateCurrent: (m) => m.bestStreak,
  },
  {
    id: 'streak-7',
    title: 'Weekly Rhythm',
    description: 'Maintain a 7-day continuous coding streak.',
    category: 'streak',
    categoryLabel: 'Streak Length',
    tier: 'silver',
    target: 7,
    unit: 'days',
    evaluateCurrent: (m) => m.bestStreak,
  },
  {
    id: 'streak-14',
    title: 'Fortnight Focus',
    description: 'Complete 14 straight days without breaking momentum.',
    category: 'streak',
    categoryLabel: 'Streak Length',
    tier: 'gold',
    target: 14,
    unit: 'days',
    evaluateCurrent: (m) => m.bestStreak,
  },
  {
    id: 'streak-30',
    title: '30-Day Iron Coder',
    description: 'Achieve a full 30-day streak of consistent DSA training.',
    category: 'streak',
    categoryLabel: 'Streak Length',
    tier: 'platinum',
    target: 30,
    unit: 'days',
    evaluateCurrent: (m) => m.bestStreak,
  },

  // Mock OA Performance
  {
    id: 'oa-first',
    title: 'Arena Debut',
    description: 'Complete your first timed Campus Placement Mock OA.',
    category: 'mock_oa',
    categoryLabel: 'Mock OA',
    tier: 'bronze',
    target: 1,
    unit: 'OAs',
    evaluateCurrent: (m) => m.mockOACount,
  },
  {
    id: 'oa-clean-sweep',
    title: 'Clean Sweep',
    description: 'Pass 100% of questions inside a timed Mock OA round.',
    category: 'mock_oa',
    categoryLabel: 'Mock OA',
    tier: 'gold',
    target: 1,
    unit: 'clean sweep',
    evaluateCurrent: (m) => m.mockOAFullClears,
  },
  {
    id: 'oa-veteran',
    title: 'Assessment Veteran',
    description: 'Complete 3 timed Mock OA simulations across tracks.',
    category: 'mock_oa',
    categoryLabel: 'Mock OA',
    tier: 'silver',
    target: 3,
    unit: 'OAs',
    evaluateCurrent: (m) => m.mockOACount,
  },
  {
    id: 'oa-speed-ace',
    title: 'Speed Runner',
    description: 'Full-clear a Mock OA using under 60% of the allotted time.',
    category: 'mock_oa',
    categoryLabel: 'Mock OA',
    tier: 'platinum',
    target: 1,
    unit: 'fast clear',
    evaluateCurrent: (m) => m.mockOAUnderTimeFullClears,
  },
];

function computeLongestConsecutiveDays(dateKeys: string[]): number {
  const unique = Array.from(
    new Set(dateKeys.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)))
  ).sort();
  if (unique.length === 0) return 0;

  let longest = 1;
  let run = 1;
  for (let i = 1; i < unique.length; i += 1) {
    const prev = new Date(`${unique[i - 1]}T00:00:00Z`).getTime();
    const curr = new Date(`${unique[i]}T00:00:00Z`).getTime();
    const diffDays = Math.round((curr - prev) / 86_400_000);
    if (diffDays === 1) {
      run += 1;
      if (run > longest) longest = run;
    } else if (diffDays > 1) {
      run = 1;
    }
  }
  return longest;
}

export function computeBadgeMetrics(params: {
  solvedCount: number;
  dailyStreak: DailyStreakState;
  coinState: CoinRewardsState;
  mockOAHistory: CompletedMockOARecord[];
}): BadgeMetrics {
  const { solvedCount, dailyStreak, coinState, mockOAHistory } = params;

  const historicalSolveStreak = computeLongestConsecutiveDays(dailyStreak.solvedDates);
  const historicalLoginStreak = computeLongestConsecutiveDays(coinState.dailyLoginDates);
  const currentStreak = Math.max(dailyStreak.count, coinState.loginStreak);
  const bestStreak = Math.max(
    currentStreak,
    historicalSolveStreak,
    historicalLoginStreak
  );

  let mockOAFullClears = 0;
  let mockOAUnderTimeFullClears = 0;
  let bestMockOAAccuracy = 0;

  for (const record of mockOAHistory) {
    const total = record.totalQuestions;
    const passed = record.passedQuestions;
    const accuracy = total > 0 ? Math.round((passed / total) * 100) : 0;
    if (accuracy > bestMockOAAccuracy) {
      bestMockOAAccuracy = accuracy;
    }
    if (total > 0 && passed === total) {
      mockOAFullClears += 1;
      const allowedSeconds = record.durationMinutesAllowed * 60;
      if (allowedSeconds > 0 && record.durationSecondsTaken <= allowedSeconds * 0.6) {
        mockOAUnderTimeFullClears += 1;
      }
    }
  }

  return {
    totalSolved: solvedCount,
    currentStreak,
    bestStreak,
    mockOACount: mockOAHistory.length,
    mockOAFullClears,
    mockOAUnderTimeFullClears,
    bestMockOAAccuracy,
  };
}

export function readUnlockedBadges(): Record<string, string> {
  try {
    const raw = window.localStorage.getItem(UNLOCKED_BADGES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'string') out[k] = v;
    }
    return out;
  } catch {
    return {};
  }
}

export function saveUnlockedBadges(map: Record<string, string>): void {
  try {
    window.localStorage.setItem(UNLOCKED_BADGES_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function evaluateAndSyncBadges(
  metrics: BadgeMetrics,
  prevUnlocked: Record<string, string>,
  now: Date = new Date()
): {
  statuses: EvaluatedBadge[];
  unlockedMap: Record<string, string>;
  newlyUnlocked: BadgeDefinition[];
} {
  const nextUnlocked: Record<string, string> = { ...prevUnlocked };
  const newlyUnlocked: BadgeDefinition[] = [];
  const nowIso = now.toISOString();

  const statuses: EvaluatedBadge[] = BADGE_CATALOG.map((def) => {
    const rawCurrent = Math.max(0, def.evaluateCurrent(metrics));
    const clampedCurrent = Math.min(rawCurrent, def.target);
    const metNow = rawCurrent >= def.target;
    const previouslyUnlockedAt = prevUnlocked[def.id] ?? null;

    if (metNow && !previouslyUnlockedAt) {
      nextUnlocked[def.id] = nowIso;
      newlyUnlocked.push(def);
    }

    const unlockedAt = nextUnlocked[def.id] ?? null;
    const unlocked = Boolean(unlockedAt);
    const effectiveCurrent = unlocked ? def.target : clampedCurrent;
    const progressPercent = unlocked
      ? 100
      : Math.min(100, Math.round((effectiveCurrent / def.target) * 100));

    return {
      definition: def,
      current: effectiveCurrent,
      target: def.target,
      progressPercent,
      unlocked,
      unlockedAt,
      progressText: `${effectiveCurrent} / ${def.target} ${def.unit}`,
    };
  });

  return {
    statuses,
    unlockedMap: nextUnlocked,
    newlyUnlocked,
  };
}
