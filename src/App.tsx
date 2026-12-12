import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Menu, X } from 'lucide-react';
import { VisualiserWorkspaceView } from './components/VisualiserWorkspaceView';
import { ProblemsExplorerView, ExplorerTab } from './components/visualizer/ProblemsExplorerView';
import { ProblemSolverView } from './components/visualizer/ProblemSolverView';
import { RandomProblemStudioView } from './components/visualizer/RandomProblemStudioView';
import { CommandPalette } from './components/visualizer/CommandPalette';
import { ALGORITHM_PROBLEMS, AlgorithmProblem } from './data/visualizerProblems';
import { GeneratedRandomProblem } from './utils/randomProblemGenerator';
import { getDailyChallengeProblem } from './data/problemInsights';
import { BTechTrack } from './data/btechTracks';
import { SolverLanguage } from './types';
import {
  computeStreakFromDates,
  extractDatesFromTimestamps,
  readStoredDailyStreak,
  saveDailyStreak,
} from './utils/dailyStreak';
import {
  awardMockOABonusCoins,
  awardProblemSolveCoins,
  claimDailyLoginReward,
  CoinRewardsState,
  CoinTransaction,
  readStoredCoinState,
  saveCoinState,
} from './utils/coinRewards';
import {
  ActiveMockOASession,
  CompletedMockOARecord,
  loadMockOAHistory,
  MockOAPreset,
  saveMockOARecord,
} from './utils/mockOA';
import {
  BadgeDefinition,
  computeBadgeMetrics,
  evaluateAndSyncBadges,
  readUnlockedBadges,
  saveUnlockedBadges,
} from './utils/badges';
import {
  PlayerProfile,
  readPlayerProfile,
  savePlayerProfile,
  syncLeaderboardProfile,
} from './utils/leaderboardClient';
import { CoinToast } from './components/visualizer/CoinToast';
import { BadgeToast } from './components/visualizer/BadgeToast';
import {
  normalizeProblemKey,
  readStoredCompanySolvedSlugs,
  saveStoredCompanySolvedSlugs,
} from './data/companyProblems';

type AppMode = 'home' | 'problems' | 'solve' | 'random-studio';

const SOLVED_IDS_STORAGE_KEY = 'polyglotmesh_solved_ids_v1';
const SOLVE_TIMESTAMPS_STORAGE_KEY = 'polyglotmesh_solve_timestamps_v1';

function readStoredSolvedIds(): string[] {
  try {
    const raw = window.localStorage.getItem(SOLVED_IDS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function readStoredTimestamps(): Record<string, string> {
  try {
    const raw = window.localStorage.getItem(SOLVE_TIMESTAMPS_STORAGE_KEY);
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

export default function App() {
  const [appMode, setAppMode] = useState<AppMode>('home');
  const [selectedProblem, setSelectedProblem] = useState<AlgorithmProblem>(ALGORITHM_PROBLEMS[0]);
  const [solverLang, setSolverLang] = useState<SolverLanguage>('python');
  const [studioExecMode, setStudioExecMode] = useState<'judge' | 'console'>('console');
  const [solverInitialTab, setSolverInitialTab] = useState<'description' | 'visualiser'>('description');
  const [solvedIds, setSolvedIds] = useState<string[]>(readStoredSolvedIds);
  const [companySolvedSlugs, setCompanySolvedSlugs] = useState<string[]>(
    readStoredCompanySolvedSlugs
  );
  const [solveTimestamps, setSolveTimestamps] = useState<Record<string, string>>(readStoredTimestamps);
  const [storedStreakDates, setStoredStreakDates] = useState<string[]>(
    () => readStoredDailyStreak().solvedDates
  );
  const [coinState, setCoinState] = useState<CoinRewardsState>(readStoredCoinState);
  const [coinToast, setCoinToast] = useState<CoinTransaction | null>(null);
  const [playerProfile, setPlayerProfile] = useState<PlayerProfile>(readPlayerProfile);
  const [explorerTab, setExplorerTab] = useState<ExplorerTab>('problems');
  const [presetTopic, setPresetTopic] = useState<string>('All');
  const [presetDifficulty, setPresetDifficulty] = useState<'all' | 'easy' | 'medium' | 'hard'>('all');
  const [presetCompany, setPresetCompany] = useState<string>('Google');
  const [commandPaletteOpen, setCommandPaletteOpen] = useState<boolean>(false);
  const [activeMockOA, setActiveMockOA] = useState<ActiveMockOASession | null>(null);
  const [mockOAHistory, setMockOAHistory] = useState<CompletedMockOARecord[]>(loadMockOAHistory);
  const [latestMockOAResult, setLatestMockOAResult] = useState<CompletedMockOARecord | null>(null);
  const [unlockedBadgeMap, setUnlockedBadgeMap] = useState<Record<string, string>>(readUnlockedBadges);
  const [badgeToast, setBadgeToast] = useState<BadgeDefinition | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const initialBadgeSyncDoneRef = useRef(false);

  const dailyProblem = useMemo(() => getDailyChallengeProblem(ALGORITHM_PROBLEMS), []);

  useEffect(() => {
    saveCoinState(coinState);
  }, [coinState]);

  useEffect(() => {
    const checkDailyLogin = () => {
      const current = readStoredCoinState();
      const { nextState, awarded } = claimDailyLoginReward(current);
      if (awarded) {
        saveCoinState(nextState);
        setCoinState(nextState);
        setCoinToast(awarded);
      }
    };
    checkDailyLogin();
    const onFocusOrVisible = () => {
      if (document.visibilityState !== 'hidden') {
        checkDailyLogin();
      }
    };
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    return () => {
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, []);

  useEffect(() => {
    if (!coinToast) return;
    const timer = window.setTimeout(() => setCoinToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [coinToast]);

  useEffect(() => {
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, []);

  const dailyStreak = useMemo(() => {
    const fromTimestamps = extractDatesFromTimestamps(solveTimestamps);
    const merged = Array.from(new Set([...storedStreakDates, ...fromTimestamps]));
    return computeStreakFromDates(merged);
  }, [solveTimestamps, storedStreakDates]);

  useEffect(() => {
    saveDailyStreak(dailyStreak);
  }, [dailyStreak]);

  const badgeMetrics = useMemo(
    () =>
      computeBadgeMetrics({
        solvedCount: solvedIds.length,
        dailyStreak,
        coinState,
        mockOAHistory,
      }),
    [solvedIds.length, dailyStreak, coinState, mockOAHistory]
  );

  const badgeEvaluation = useMemo(
    () => evaluateAndSyncBadges(badgeMetrics, unlockedBadgeMap),
    [badgeMetrics, unlockedBadgeMap]
  );

  useEffect(() => {
    if (badgeEvaluation.newlyUnlocked.length > 0) {
      saveUnlockedBadges(badgeEvaluation.unlockedMap);
      setUnlockedBadgeMap(badgeEvaluation.unlockedMap);
      if (initialBadgeSyncDoneRef.current) {
        setBadgeToast(badgeEvaluation.newlyUnlocked[0]);
      }
    }
    initialBadgeSyncDoneRef.current = true;
  }, [badgeEvaluation]);

  useEffect(() => {
    if (!badgeToast) return;
    const timer = window.setTimeout(() => setBadgeToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [badgeToast]);

  useEffect(() => {
    savePlayerProfile(playerProfile);
  }, [playerProfile]);

  useEffect(() => {
    syncLeaderboardProfile({
      userId: playerProfile.userId,
      username: playerProfile.username,
      coins: coinState.totalEarned,
      solvedCount: solvedIds.length,
      streakDays: dailyStreak.count,
    }).catch(() => {
      // Ignore transient network errors during background sync
    });
  }, [
    playerProfile.userId,
    playerProfile.username,
    coinState.totalEarned,
    solvedIds.length,
    dailyStreak.count,
  ]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SOLVED_IDS_STORAGE_KEY, JSON.stringify(solvedIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [solvedIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SOLVE_TIMESTAMPS_STORAGE_KEY, JSON.stringify(solveTimestamps));
    } catch {
      // Ignore storage quota errors
    }
  }, [solveTimestamps]);

  useEffect(() => {
    saveStoredCompanySolvedSlugs(companySolvedSlugs);
  }, [companySolvedSlugs]);

  const awardCoinsForProblem = (id: string) => {
    const targetProblem =
      ALGORITHM_PROBLEMS.find((p) => p.id === id) ||
      (selectedProblem.id === id ? selectedProblem : undefined);
    if (!targetProblem) return;
    const { nextState, awarded } = awardProblemSolveCoins(
      coinState,
      targetProblem,
      id === dailyProblem.id
    );
    if (awarded) {
      saveCoinState(nextState);
      setCoinState(nextState);
      setCoinToast(awarded);
    }
  };

  const handleClaimDailyLogin = () => {
    const { nextState, awarded } = claimDailyLoginReward(coinState);
    if (awarded) {
      saveCoinState(nextState);
      setCoinState(nextState);
      setCoinToast(awarded);
    }
  };

  const handleMarkSolved = (id: string) => {
    const normSlug = normalizeProblemKey(id);
    setSolvedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setCompanySolvedSlugs((prev) => (prev.includes(normSlug) ? prev : [...prev, normSlug]));
    setSolveTimestamps((prev) => (prev[id] ? prev : { ...prev, [id]: new Date().toISOString() }));
    awardCoinsForProblem(id);
  };

  const handleToggleSolved = (id: string) => {
    const wasSolved = solvedIds.includes(id);
    const normSlug = normalizeProblemKey(id);
    setSolvedIds((prev) => {
      const exists = prev.includes(id);
      if (exists) {
        return prev.filter((item) => item !== id);
      }
      return [...prev, id];
    });
    setCompanySolvedSlugs((prev) => {
      if (wasSolved) return prev.filter((s) => s !== normSlug);
      return prev.includes(normSlug) ? prev : [...prev, normSlug];
    });
    if (wasSolved || solveTimestamps[id]) {
      const next = { ...solveTimestamps };
      delete next[id];
      setSolveTimestamps(next);
      setStoredStreakDates(extractDatesFromTimestamps(next));
    } else {
      setSolveTimestamps((prev) => ({ ...prev, [id]: new Date().toISOString() }));
      awardCoinsForProblem(id);
    }
  };

  const handleToggleCompanySolved = (slug: string, matchedProblemId?: string) => {
    if (matchedProblemId) {
      handleToggleSolved(matchedProblemId);
      return;
    }
    const wasSolved = companySolvedSlugs.includes(slug);
    setCompanySolvedSlugs((prev) =>
      wasSolved ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  const handleResetProgress = () => {
    setSolvedIds([]);
    setCompanySolvedSlugs([]);
    setSolveTimestamps({});
    setStoredStreakDates([]);
  };

  const openProblemInSolver = (
    problem: AlgorithmProblem,
    lang: SolverLanguage = 'python',
    initialTab: 'description' | 'visualiser' = 'description'
  ) => {
    setSelectedProblem(problem);
    setSolverLang(lang);
    setSolverInitialTab(initialTab);
    setAppMode('solve');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const tryRandomProblem = () => {
    const unsolved = ALGORITHM_PROBLEMS.filter((p) => !solvedIds.includes(p.id));
    const pool = unsolved.length > 0 ? unsolved : ALGORITHM_PROBLEMS;
    const random = pool[Math.floor(Math.random() * pool.length)];
    openProblemInSolver(random, solverLang);
  };

  const openRandomStudio = (mode: 'judge' | 'console' = 'console') => {
    setStudioExecMode(mode);
    setAppMode('random-studio');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleRandomStudioSolved = (randProblem: GeneratedRandomProblem) => {
    const pseudoProblem = {
      id: randProblem.id,
      title: randProblem.title,
      difficulty: randProblem.difficulty,
    } as AlgorithmProblem;

    const { nextState, awarded } = awardProblemSolveCoins(coinState, pseudoProblem, false);
    if (awarded) {
      saveCoinState(nextState);
      setCoinState(nextState);
      setCoinToast(awarded);
    }

    const todayKey = new Date().toISOString().slice(0, 10);
    setStoredStreakDates((prev) => (prev.includes(todayKey) ? prev : [...prev, todayKey]));
  };

  const openCompaniesView = (company?: string) => {
    if (company) setPresetCompany(company);
    setExplorerTab('companies');
    setAppMode('problems');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const renderCommandPalette = () => (
    <CommandPalette
      isOpen={commandPaletteOpen}
      onClose={() => setCommandPaletteOpen(false)}
      problems={ALGORITHM_PROBLEMS}
      solvedIds={solvedIds}
      dailyProblem={dailyProblem}
      onSelectProblem={(p) => openProblemInSolver(p, solverLang)}
      onOpenProblems={() => {
        setExplorerTab('problems');
        setAppMode('problems');
        window.scrollTo({ top: 0, behavior: 'instant' });
      }}
      onOpenCompanyProblems={() => openCompaniesView()}
      onGoHome={() => {
        setAppMode('home');
        window.scrollTo({ top: 0, behavior: 'instant' });
      }}
      onOpenRandomUnsolved={tryRandomProblem}
      onOpenRandomStudio={() => openRandomStudio('console')}
    />
  );

  const openLeaderboardView = () => {
    setExplorerTab('leaderboard');
    setAppMode('problems');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const openMockOAView = () => {
    setExplorerTab('oa');
    setAppMode('problems');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const openProfileView = () => {
    setExplorerTab('profile');
    setAppMode('problems');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const startMockOASession = (preset: MockOAPreset, problems: AlgorithmProblem[]) => {
    if (problems.length === 0) return;
    const startedAtMs = Date.now();
    const endsAtMs = startedAtMs + preset.durationMinutes * 60_000;
    const session: ActiveMockOASession = {
      sessionId: `oa-${preset.id}-${startedAtMs.toString(36)}`,
      presetId: preset.id,
      title: preset.title,
      problems,
      solvedProblemIds: [],
      startedAtMs,
      endsAtMs,
      durationMinutes: preset.durationMinutes,
      fullClearBonusCoins: preset.fullClearBonusCoins,
      partialPerQuestionCoins: preset.partialPerQuestionCoins,
    };
    setLatestMockOAResult(null);
    setActiveMockOA(session);
    openProblemInSolver(problems[0], solverLang, 'description');
  };

  const handleMockOAQuestionCleared = (problemId: string) => {
    setActiveMockOA((prev) => {
      if (!prev) return prev;
      if (prev.solvedProblemIds.includes(problemId)) return prev;
      return {
        ...prev,
        solvedProblemIds: [...prev.solvedProblemIds, problemId],
      };
    });
  };

  const finishMockOASession = () => {
    const session = activeMockOA;
    if (!session) return;

    const passedQuestions = session.solvedProblemIds.length;
    const totalQuestions = session.problems.length;
    const durationSecondsTaken = Math.max(
      1,
      Math.min(
        session.durationMinutes * 60,
        Math.round((Date.now() - session.startedAtMs) / 1000)
      )
    );
    const bonusCoinsAwarded =
      totalQuestions > 0 && passedQuestions === totalQuestions
        ? session.fullClearBonusCoins
        : passedQuestions * session.partialPerQuestionCoins;

    const record: CompletedMockOARecord = {
      sessionId: session.sessionId,
      presetId: session.presetId,
      title: session.title,
      totalQuestions,
      passedQuestions,
      durationSecondsTaken,
      durationMinutesAllowed: session.durationMinutes,
      bonusCoinsAwarded,
      completedAt: new Date().toISOString(),
      problemTitles: session.problems.map((p) => p.title),
    };

    const nextHistory = saveMockOARecord(record);
    setMockOAHistory(nextHistory);
    setLatestMockOAResult(record);
    setActiveMockOA(null);

    if (bonusCoinsAwarded > 0) {
      setCoinState((prev) => {
        const { nextState, awarded } = awardMockOABonusCoins(prev, {
          sessionId: session.sessionId,
          title: session.title,
          coins: bonusCoinsAwarded,
          passedCount: passedQuestions,
          totalCount: totalQuestions,
        });
        if (awarded) {
          saveCoinState(nextState);
          setCoinToast(awarded);
        }
        return nextState;
      });
    }

    setExplorerTab('oa');
    setAppMode('problems');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleSelectBTechTrack = (track: BTechTrack) => {
    if (track.actionType === 'leaderboard') {
      openLeaderboardView();
      return;
    }
    if (track.actionType === 'solve-main') {
      openRandomStudio('console');
      return;
    }
    setPresetTopic(track.filterTopic || 'All');
    setPresetDifficulty(track.filterDifficulty || 'all');
    setExplorerTab('problems');
    setAppMode('problems');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleUpdateUsername = (username: string) => {
    const cleaned = username.trim().slice(0, 28);
    if (!cleaned) return;
    setPlayerProfile((prev) => ({ ...prev, username: cleaned }));
  };

  // Mode 2: Dedicated Problems Explorer & Leaderboard
  if (appMode === 'problems') {
    return (
      <>
        {renderCommandPalette()}
        <CoinToast transaction={coinToast} onDismiss={() => setCoinToast(null)} />
        <BadgeToast
          badge={badgeToast}
          onDismiss={() => setBadgeToast(null)}
          onOpenProfile={openProfileView}
        />
        <ProblemsExplorerView
          solvedIds={solvedIds}
          companySolvedSlugs={companySolvedSlugs}
          solveTimestamps={solveTimestamps}
          dailyStreak={dailyStreak}
          coinState={coinState}
          playerProfile={playerProfile}
          badges={badgeEvaluation.statuses}
          badgeMetrics={badgeMetrics}
          activeTab={explorerTab}
          initialTopicFilter={presetTopic}
          initialDifficultyFilter={presetDifficulty}
          initialCompanyFilter={presetCompany}
          onChangeTab={setExplorerTab}
          onUpdateUsername={handleUpdateUsername}
          onClaimDailyLogin={handleClaimDailyLogin}
          onToggleSolved={handleToggleSolved}
          onToggleCompanySolved={handleToggleCompanySolved}
          onResetProgress={handleResetProgress}
          onSelectProblem={(problem) => openProblemInSolver(problem, solverLang)}
          onOpenCommandPalette={() => setCommandPaletteOpen(true)}
          mockOAHistory={mockOAHistory}
          latestMockOAResult={latestMockOAResult}
          onStartMockOA={startMockOASession}
          onDismissMockOAResult={() => setLatestMockOAResult(null)}
          onOpenRandomStudio={() => openRandomStudio('console')}
          onGoHome={() => {
            setAppMode('home');
            window.scrollTo({ top: 0, behavior: 'instant' });
          }}
        />
      </>
    );
  }

  // Mode 4: Dedicated Random Problem Studio IDE (All 6 Languages + Visualiser + Debugger)
  if (appMode === 'random-studio') {
    return (
      <>
        {renderCommandPalette()}
        <CoinToast transaction={coinToast} onDismiss={() => setCoinToast(null)} />
        <BadgeToast
          badge={badgeToast}
          onDismiss={() => setBadgeToast(null)}
          onOpenProfile={openProfileView}
        />
        <RandomProblemStudioView
          initialLanguage={solverLang}
          initialExecMode={studioExecMode}
          dailyStreak={dailyStreak}
          coinState={coinState}
          onClaimDailyLogin={handleClaimDailyLogin}
          onOpenProblems={() => {
            setExplorerTab('problems');
            setAppMode('problems');
            window.scrollTo({ top: 0, behavior: 'instant' });
          }}
          onOpenLeaderboard={openLeaderboardView}
          onOpenProfile={openProfileView}
          onGoHome={() => {
            setAppMode('home');
            window.scrollTo({ top: 0, behavior: 'instant' });
          }}
          onOpenCommandPalette={() => setCommandPaletteOpen(true)}
          onRandomSolved={handleRandomStudioSolved}
        />
      </>
    );
  }

  // Mode 3: Dedicated Split Problem Solver IDE
  if (appMode === 'solve') {
    return (
      <>
        {renderCommandPalette()}
        <CoinToast transaction={coinToast} onDismiss={() => setCoinToast(null)} />
        <BadgeToast
          badge={badgeToast}
          onDismiss={() => setBadgeToast(null)}
          onOpenProfile={openProfileView}
        />
        <ProblemSolverView
          problem={selectedProblem}
          problems={ALGORITHM_PROBLEMS}
          solvedIds={solvedIds}
          dailyStreak={dailyStreak}
          coinState={coinState}
          onClaimDailyLogin={handleClaimDailyLogin}
          onOpenLeaderboard={openLeaderboardView}
          onOpenProfile={openProfileView}
          initialLanguage={solverLang}
          initialTab={solverInitialTab}
          isSolved={solvedIds.includes(selectedProblem.id)}
          onSelectProblem={(p) => openProblemInSolver(p, solverLang, 'description')}
          onBackToProblems={() => {
            setExplorerTab(
              activeMockOA ? 'oa' : explorerTab === 'companies' ? 'companies' : 'problems'
            );
            setAppMode('problems');
          }}
          onGoHome={() => {
            setAppMode('home');
            window.scrollTo({ top: 0, behavior: 'instant' });
          }}
          onSolved={handleMarkSolved}
          onToggleSolved={handleToggleSolved}
          onOpenCommandPalette={() => setCommandPaletteOpen(true)}
          activeMockOA={activeMockOA}
          onSelectMockOAProblem={(p) => openProblemInSolver(p, solverLang, 'description')}
          onMockOAQuestionCleared={handleMockOAQuestionCleared}
          onFinishMockOA={finishMockOASession}
        />
      </>
    );
  }

  // Mode 1: Visualiser Landing & Animated Illustrations
  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-neutral-100 flex flex-col font-sans">
      {renderCommandPalette()}
      <CoinToast transaction={coinToast} onDismiss={() => setCoinToast(null)} />
      <BadgeToast
        badge={badgeToast}
        onDismiss={() => setBadgeToast(null)}
        onOpenProfile={openProfileView}
      />
      <header className="sticky top-0 z-40 w-full bg-[#0a0a0d]/95 backdrop-blur-md border-b border-neutral-800/80">
        <div className="max-w-[1200px] w-full mx-auto px-4 sm:px-8 h-14 flex items-center justify-between gap-4 sm:gap-8">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="md:hidden -ml-2 min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-neutral-300 hover:text-white hover:bg-neutral-800/70 transition-colors"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                setMobileMenuOpen(false);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0"
            >
              PolyglotMesh
            </a>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-neutral-400">
            <button
              type="button"
              onClick={() => scrollToSection('two-sum-section')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Visualiser
            </button>
            <button
              type="button"
              onClick={() => {
                setPresetTopic('All');
                setPresetDifficulty('all');
                setExplorerTab('problems');
                setAppMode('problems');
              }}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Problems
            </button>
            <button
              type="button"
              onClick={() => openCompaniesView()}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Companies
            </button>
            <button
              type="button"
              onClick={() => openRandomStudio('console')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Playground
            </button>
            <button
              type="button"
              onClick={openMockOAView}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Mock OA
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setPresetTopic('All');
                setPresetDifficulty('all');
                setExplorerTab('problems');
                setAppMode('problems');
              }}
              className="px-3.5 sm:px-4 py-2 min-h-[38px] rounded-lg bg-emerald-400 hover:bg-emerald-300 text-neutral-950 font-semibold text-xs transition-colors whitespace-nowrap shrink-0"
            >
              Solve problems
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Navigation Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-neutral-800/80 bg-[#0c0c10] px-4 py-3 space-y-1"
          >
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                scrollToSection('two-sum-section');
              }}
              className="w-full min-h-[44px] px-3 rounded-lg text-left text-sm font-medium text-neutral-200 hover:bg-neutral-800/70 transition-colors flex items-center justify-between"
            >
              <span>Visualiser</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setPresetTopic('All');
                setPresetDifficulty('all');
                setExplorerTab('problems');
                setAppMode('problems');
              }}
              className="w-full min-h-[44px] px-3 rounded-lg text-left text-sm font-medium text-neutral-200 hover:bg-neutral-800/70 transition-colors flex items-center justify-between"
            >
              <span>Problems Explorer</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                openCompaniesView();
              }}
              className="w-full min-h-[44px] px-3 rounded-lg text-left text-sm font-medium text-neutral-200 hover:bg-neutral-800/70 transition-colors flex items-center justify-between"
            >
              <span>Company-Wise Problems</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                openRandomStudio('console');
              }}
              className="w-full min-h-[44px] px-3 rounded-lg text-left text-sm font-medium text-emerald-300 hover:bg-neutral-800/70 transition-colors flex items-center justify-between"
            >
              <span>Playground &amp; Random Studio</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                openMockOAView();
              }}
              className="w-full min-h-[44px] px-3 rounded-lg text-left text-sm font-medium text-neutral-200 hover:bg-neutral-800/70 transition-colors flex items-center justify-between"
            >
              <span>Mock OA</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                openLeaderboardView();
              }}
              className="w-full min-h-[44px] px-3 rounded-lg text-left text-sm font-medium text-neutral-200 hover:bg-neutral-800/70 transition-colors flex items-center justify-between"
            >
              <span>Leaderboard</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                openProfileView();
              }}
              className="w-full min-h-[44px] px-3 rounded-lg text-left text-sm font-medium text-neutral-200 hover:bg-neutral-800/70 transition-colors flex items-center justify-between"
            >
              <span>Profile &amp; Badges</span>
            </button>
          </nav>
        )}
      </header>

      <main className="flex-1 min-w-0">
        <VisualiserWorkspaceView
          onTryRandomProblem={tryRandomProblem}
          onOpenRandomStudio={() => openRandomStudio('console')}
          onExploreProblems={() => {
            setPresetTopic('All');
            setPresetDifficulty('all');
            setExplorerTab('problems');
            setAppMode('problems');
            window.scrollTo({ top: 0, behavior: 'instant' });
          }}
          onOpenCompanies={() => openCompaniesView()}
          onOpenLeaderboard={openLeaderboardView}
          onSelectTrack={handleSelectBTechTrack}
          onOpenProblem={(prob, lang, tab) => openProblemInSolver(prob, lang || 'python', tab || 'description')}
        />
      </main>

      <footer className="border-t border-neutral-900 px-4 sm:px-6 py-6 text-xs text-neutral-500">
        <div className="max-w-[1200px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <span>PolyglotMesh · Built for B.Tech Engineers · 6-Language IDE, Playground &amp; Leaderboard</span>
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-5">
            <button
              type="button"
              onClick={() => openCompaniesView()}
              className="min-h-[36px] text-neutral-400 hover:text-white transition-colors"
            >
              Company Wise
            </button>
            <button
              type="button"
              onClick={openProfileView}
              className="min-h-[36px] text-neutral-400 hover:text-white transition-colors"
            >
              Profile &amp; Badges
            </button>
            <button
              type="button"
              onClick={openLeaderboardView}
              className="min-h-[36px] text-neutral-400 hover:text-white transition-colors"
            >
              Leaderboard
            </button>
            <button
              type="button"
              onClick={() => {
                setExplorerTab('problems');
                setAppMode('problems');
              }}
              className="min-h-[36px] text-neutral-400 hover:text-white transition-colors"
            >
              Browse All Problems
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
