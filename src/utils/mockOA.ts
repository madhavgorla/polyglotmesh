import { ALGORITHM_PROBLEMS, AlgorithmProblem } from '../data/visualizerProblems';

export const MOCK_OA_HISTORY_KEY = 'polyglotmesh_mock_oa_history_v1';

export interface MockOAPreset {
  id: string;
  title: string;
  subtitle: string;
  durationMinutes: number;
  questionSpec: Array<'easy' | 'medium' | 'hard'>;
  fullClearBonusCoins: number;
  partialPerQuestionCoins: number;
  maxWeek?: number;
}

export const MOCK_OA_PRESETS: MockOAPreset[] = [
  {
    id: 'product-swe-intern',
    title: 'Product SWE Intern OA',
    subtitle: 'Campus placement assessment modeled on top software product rounds',
    durationMinutes: 45,
    questionSpec: ['easy', 'medium', 'medium'],
    fullClearBonusCoins: 60,
    partialPerQuestionCoins: 15,
  },
  {
    id: 'campus-sprint',
    title: 'Campus Placement Sprint',
    subtitle: 'Fast 30-minute Round-1 screening check on arrays, strings, and hashing',
    durationMinutes: 30,
    questionSpec: ['easy', 'medium'],
    fullClearBonusCoins: 35,
    partialPerQuestionCoins: 10,
  },
  {
    id: 'faang-dsa-gauntlet',
    title: 'Core DSA Gauntlet',
    subtitle: 'High-bar 60-minute round testing trees, graphs, and dynamic programming',
    durationMinutes: 60,
    questionSpec: ['medium', 'hard', 'hard'],
    fullClearBonusCoins: 100,
    partialPerQuestionCoins: 20,
  },
  {
    id: 'university-lab',
    title: 'University Lab Practical',
    subtitle: 'Timed lab evaluation focused on foundational Week 1–4 main() problems',
    durationMinutes: 25,
    questionSpec: ['easy', 'easy'],
    fullClearBonusCoins: 30,
    partialPerQuestionCoins: 10,
    maxWeek: 4,
  },
];

export interface ActiveMockOASession {
  sessionId: string;
  presetId: string;
  title: string;
  problems: AlgorithmProblem[];
  solvedProblemIds: string[];
  startedAtMs: number;
  endsAtMs: number;
  durationMinutes: number;
  fullClearBonusCoins: number;
  partialPerQuestionCoins: number;
}

export interface CompletedMockOARecord {
  sessionId: string;
  presetId: string;
  title: string;
  totalQuestions: number;
  passedQuestions: number;
  durationSecondsTaken: number;
  durationMinutesAllowed: number;
  bonusCoinsAwarded: number;
  completedAt: string;
  problemTitles: string[];
}

function pickRandom<T>(arr: T[]): T | undefined {
  if (arr.length === 0) return undefined;
  return arr[Math.floor(Math.random() * arr.length)];
}

export function buildMockOAProblems(preset: MockOAPreset): AlgorithmProblem[] {
  const usedIds = new Set<string>();
  const picked: AlgorithmProblem[] = [];

  for (const diff of preset.questionSpec) {
    const pool = ALGORITHM_PROBLEMS.filter((p) => {
      if (usedIds.has(p.id)) return false;
      if (p.difficulty !== diff) return false;
      if (preset.maxWeek && (p.week ?? 99) > preset.maxWeek) return false;
      return true;
    });

    const fallbackPool = ALGORITHM_PROBLEMS.filter(
      (p) => !usedIds.has(p.id) && p.difficulty === diff
    );
    const chosen = pickRandom(pool.length > 0 ? pool : fallbackPool) || pickRandom(ALGORITHM_PROBLEMS);
    if (chosen && !usedIds.has(chosen.id)) {
      usedIds.add(chosen.id);
      picked.push(chosen);
    }
  }

  return picked;
}

export function loadMockOAHistory(): CompletedMockOARecord[] {
  try {
    const raw = window.localStorage.getItem(MOCK_OA_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 20) : [];
  } catch {
    return [];
  }
}

export function saveMockOARecord(record: CompletedMockOARecord): CompletedMockOARecord[] {
  const existing = loadMockOAHistory().filter((r) => r.sessionId !== record.sessionId);
  const next = [record, ...existing].slice(0, 20);
  try {
    window.localStorage.setItem(MOCK_OA_HISTORY_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}
