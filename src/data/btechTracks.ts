export interface BTechTrack {
  id: string;
  number: string;
  title: string;
  semesterTag: string;
  summary: string;
  outcome: string;
  filterTopic?: string;
  filterDifficulty?: 'all' | 'easy' | 'medium' | 'hard';
  actionType: 'problems' | 'leaderboard' | 'goodies' | 'solve-main';
  ctaLabel: string;
}

export const BTECH_STUDENT_TRACKS: BTechTrack[] = [
  {
    id: 'oa-foundation',
    number: '01.',
    title: 'Campus OA Foundations',
    semesterTag: 'Sem 3–5 · Arrays & Hashing',
    summary:
      'Master arrays, two-pointers, sliding window, and hash maps asked in first-round campus online assessments.',
    outcome: 'Solve Week 1–3 core problems in C, C++, Java, or Python',
    filterTopic: 'Arrays & Hashing',
    filterDifficulty: 'easy',
    actionType: 'problems',
    ctaLabel: 'Start OA Track',
  },
  {
    id: 'core-dsa',
    number: '02.',
    title: 'Product Interview Core',
    semesterTag: 'Sem 5–7 · Trees, Graphs & DP',
    summary:
      'Step-debug recursion stacks, pointer links, and dynamic programming states line-by-line before placement season.',
    outcome: 'Live memory visualiser + hidden edge-case judging',
    filterDifficulty: 'medium',
    actionType: 'problems',
    ctaLabel: 'Open Core Track',
  },
  {
    id: 'lab-polyglot',
    number: '03.',
    title: 'University Lab & Main Mode',
    semesterTag: '6 Languages · Full main() Support',
    summary:
      'Write full main() programs or interview classes across C, C++, Java, Python, JavaScript, and TypeScript.',
    outcome: 'Real compiler diagnostics + ms/MB telemetry',
    actionType: 'solve-main',
    ctaLabel: 'Launch Sandbox IDE',
  },
  {
    id: 'coins-goodies',
    number: '04.',
    title: 'Streaks, Rank & Campus Goodies',
    semesterTag: 'Daily Login + Problem Rewards',
    summary:
      'Collect coins for daily logins and solved problems, climb the Top 10 Leaderboard, and redeem real B.Tech gear.',
    outcome: '60–450 coin goodies without losing leaderboard rank',
    actionType: 'goodies',
    ctaLabel: 'Browse Goodies Store',
  },
];
