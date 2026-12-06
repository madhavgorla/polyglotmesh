import React, { useState, useEffect, useMemo } from 'react';
import { VisualiserWorkspaceView } from './components/VisualiserWorkspaceView';
import { ProblemsExplorerView, ExplorerTab } from './components/visualizer/ProblemsExplorerView';
import { ProblemSolverView } from './components/visualizer/ProblemSolverView';
import { CommandPalette } from './components/visualizer/CommandPalette';
import { ALGORITHM_PROBLEMS, AlgorithmProblem } from './data/visualizerProblems';
import { getDailyChallengeProblem } from './data/problemInsights';
import { BTechTrack } from './data/btechTracks';
import { GoodieOrderRecord } from './data/goodiesCatalog';
import { SolverLanguage } from './types';
import {
  computeStreakFromDates,
  extractDatesFromTimestamps,
  readStoredDailyStreak,
  saveDailyStreak,
} from './utils/dailyStreak';
import {
  awardProblemSolveCoins,
  claimDailyLoginReward,
  CoinRewardsState,
  CoinTransaction,
  readStoredCoinState,
  saveCoinState,
  spendCoinsForGoodie,
} from './utils/coinRewards';
import {
  PlayerProfile,
  readPlayerProfile,
  savePlayerProfile,
  syncLeaderboardProfile,
} from './utils/leaderboardClient';
import { CoinToast } from './components/visualizer/CoinToast';

type AppMode = 'home' | 'problems' | 'solve';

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
  const [solverInitialTab, setSolverInitialTab] = useState<'description' | 'visualiser'>('description');
  const [solvedIds, setSolvedIds] = useState<string[]>(readStoredSolvedIds);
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
  const [commandPaletteOpen, setCommandPaletteOpen] = useState<boolean>(false);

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

  const awardCoinsForProblem = (id: string) => {
    const targetProblem = ALGORITHM_PROBLEMS.find((p) => p.id === id);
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
    setSolvedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setSolveTimestamps((prev) => (prev[id] ? prev : { ...prev, [id]: new Date().toISOString() }));
    awardCoinsForProblem(id);
  };

  const handleToggleSolved = (id: string) => {
    const wasSolved = solvedIds.includes(id);
    setSolvedIds((prev) => {
      const exists = prev.includes(id);
      if (exists) {
        return prev.filter((item) => item !== id);
      }
      return [...prev, id];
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

  const handleResetProgress = () => {
    setSolvedIds([]);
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

  const renderCommandPalette = () => (
    <CommandPalette
      isOpen={commandPaletteOpen}
      onClose={() => setCommandPaletteOpen(false)}
      problems={ALGORITHM_PROBLEMS}
      solvedIds={solvedIds}
      dailyProblem={dailyProblem}
      onSelectProblem={(p) => openProblemInSolver(p, solverLang)}
      onOpenProblems={() => {
        setAppMode('problems');
        window.scrollTo({ top: 0, behavior: 'instant' });
      }}
      onGoHome={() => {
        setAppMode('home');
        window.scrollTo({ top: 0, behavior: 'instant' });
      }}
      onOpenRandomUnsolved={tryRandomProblem}
    />
  );

  const openLeaderboardView = () => {
    setExplorerTab('leaderboard');
    setAppMode('problems');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const openGoodiesView = () => {
    setExplorerTab('goodies');
    setAppMode('problems');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleSelectBTechTrack = (track: BTechTrack) => {
    if (track.actionType === 'goodies') {
      openGoodiesView();
      return;
    }
    if (track.actionType === 'leaderboard') {
      openLeaderboardView();
      return;
    }
    if (track.actionType === 'solve-main') {
      openProblemInSolver(ALGORITHM_PROBLEMS[0], 'cpp', 'description');
      return;
    }
    setPresetTopic(track.filterTopic || 'All');
    setPresetDifficulty(track.filterDifficulty || 'all');
    setExplorerTab('problems');
    setAppMode('problems');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleGoodieRedeemed = ({ order }: { order: GoodieOrderRecord }) => {
    const result = spendCoinsForGoodie(coinState, {
      goodieTitle: order.goodieTitle,
      priceCoins: order.priceCoins,
      variant: order.variant,
      orderId: order.orderId,
    });
    if (result) {
      saveCoinState(result.nextState);
      setCoinState(result.nextState);
    }
  };

  const handleUpdateUsername = (username: string) => {
    const cleaned = username.trim().slice(0, 28);
    if (!cleaned) return;
    setPlayerProfile((prev) => ({ ...prev, username: cleaned }));
  };

  // Mode 2: Dedicated Problems Explorer, Leaderboard & Goodies Store
  if (appMode === 'problems') {
    return (
      <>
        {renderCommandPalette()}
        <CoinToast transaction={coinToast} onDismiss={() => setCoinToast(null)} />
        <ProblemsExplorerView
          solvedIds={solvedIds}
          solveTimestamps={solveTimestamps}
          dailyStreak={dailyStreak}
          coinState={coinState}
          playerProfile={playerProfile}
          activeTab={explorerTab}
          initialTopicFilter={presetTopic}
          initialDifficultyFilter={presetDifficulty}
          onChangeTab={setExplorerTab}
          onUpdateUsername={handleUpdateUsername}
          onRedeemGoodie={handleGoodieRedeemed}
          onClaimDailyLogin={handleClaimDailyLogin}
          onToggleSolved={handleToggleSolved}
          onResetProgress={handleResetProgress}
          onSelectProblem={(problem) => openProblemInSolver(problem, solverLang)}
          onOpenCommandPalette={() => setCommandPaletteOpen(true)}
          onGoHome={() => {
            setAppMode('home');
            window.scrollTo({ top: 0, behavior: 'instant' });
          }}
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
        <ProblemSolverView
          problem={selectedProblem}
          problems={ALGORITHM_PROBLEMS}
          solvedIds={solvedIds}
          dailyStreak={dailyStreak}
          coinState={coinState}
          onClaimDailyLogin={handleClaimDailyLogin}
          onOpenLeaderboard={openLeaderboardView}
          onOpenGoodies={openGoodiesView}
          initialLanguage={solverLang}
          initialTab={solverInitialTab}
          isSolved={solvedIds.includes(selectedProblem.id)}
          onSelectProblem={(p) => openProblemInSolver(p, solverLang, 'description')}
          onBackToProblems={() => {
            setExplorerTab('problems');
            setAppMode('problems');
          }}
          onGoHome={() => {
            setAppMode('home');
            window.scrollTo({ top: 0, behavior: 'instant' });
          }}
          onSolved={handleMarkSolved}
          onToggleSolved={handleToggleSolved}
          onOpenCommandPalette={() => setCommandPaletteOpen(true)}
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
      <header className="sticky top-0 z-40 w-full bg-[#0a0a0d]/90 backdrop-blur-md border-b border-neutral-800/80 px-4 sm:px-8 h-14 flex items-center">
        <div className="max-w-[1200px] w-full mx-auto flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            PolyglotMesh
          </a>

          <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-neutral-400">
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
              onClick={openLeaderboardView}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Leaderboard
            </button>
            <button
              type="button"
              onClick={openGoodiesView}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Goodies
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => {
                setPresetTopic('All');
                setPresetDifficulty('all');
                setExplorerTab('problems');
                setAppMode('problems');
              }}
              className="px-4 py-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-neutral-950 font-semibold text-xs transition-colors whitespace-nowrap shrink-0"
            >
              Solve problems
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <VisualiserWorkspaceView
          onTryRandomProblem={tryRandomProblem}
          onExploreProblems={() => {
            setPresetTopic('All');
            setPresetDifficulty('all');
            setExplorerTab('problems');
            setAppMode('problems');
            window.scrollTo({ top: 0, behavior: 'instant' });
          }}
          onOpenGoodies={openGoodiesView}
          onOpenLeaderboard={openLeaderboardView}
          onSelectTrack={handleSelectBTechTrack}
          onOpenProblem={(prob, lang, tab) => openProblemInSolver(prob, lang || 'python', tab || 'description')}
        />
      </main>

      <footer className="border-t border-neutral-900 px-6 py-6 text-xs text-neutral-500">
        <div className="max-w-[1200px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>PolyglotMesh · Built for B.Tech Engineers · 6-Language IDE, Leaderboard &amp; Campus Goodies</span>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={openGoodiesView}
              className="text-neutral-400 hover:text-white transition-colors"
            >
              Goodies Store
            </button>
            <button
              type="button"
              onClick={() => {
                setExplorerTab('problems');
                setAppMode('problems');
              }}
              className="text-neutral-400 hover:text-white transition-colors"
            >
              Browse All Problems
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
