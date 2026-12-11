import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Pencil, X } from 'lucide-react';
import {
  BadgeCategory,
  BadgeMetrics,
  EvaluatedBadge,
} from '../../utils/badges';
import { PlayerProfile } from '../../utils/leaderboardClient';
import { BadgeEmblem } from './BadgeEmblem';

interface ProfileViewProps {
  profile: PlayerProfile;
  badges: EvaluatedBadge[];
  metrics: BadgeMetrics;
  totalProblems: number;
  totalCoinsEarned: number;
  coinBalance: number;
  onUpdateUsername: (username: string) => void;
  onGoToProblems: () => void;
  onGoToMockOA: () => void;
}

type CategoryFilter = 'all' | BadgeCategory;
type StatusFilter = 'all' | 'unlocked' | 'locked';

const CATEGORY_TABS: Array<{ id: CategoryFilter; label: string }> = [
  { id: 'all', label: 'All Badges' },
  { id: 'solved', label: 'Solved Problems' },
  { id: 'streak', label: 'Streak Length' },
  { id: 'mock_oa', label: 'Mock OA' },
];

const PROGRESS_BAR_CLASS: Record<BadgeCategory, string> = {
  solved: 'bg-emerald-400',
  streak: 'bg-amber-400',
  mock_oa: 'bg-sky-400',
};

function formatUnlockDate(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getInitials(username: string): string {
  const parts = username.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  badges,
  metrics,
  totalProblems,
  totalCoinsEarned,
  coinBalance,
  onUpdateUsername,
  onGoToProblems,
  onGoToMockOA,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [editingName, setEditingName] = useState<boolean>(false);
  const [draftName, setDraftName] = useState<string>(profile.username);

  const unlockedCount = useMemo(
    () => badges.filter((b) => b.unlocked).length,
    [badges]
  );

  const filteredBadges = useMemo(() => {
    return badges.filter((badge) => {
      if (categoryFilter !== 'all' && badge.definition.category !== categoryFilter) {
        return false;
      }
      if (statusFilter === 'unlocked' && !badge.unlocked) {
        return false;
      }
      if (statusFilter === 'locked' && badge.unlocked) {
        return false;
      }
      return true;
    });
  }, [badges, categoryFilter, statusFilter]);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftName.trim().slice(0, 28);
    if (!cleaned) return;
    onUpdateUsername(cleaned);
    setEditingName(false);
  };

  return (
    <div className="space-y-6">
      {/* Student Profile Header & Summary Strip */}
      <section
        aria-label="Student Profile Summary"
        className="rounded-xl border border-neutral-800 bg-[#0d0d10] overflow-hidden"
      >
        <div className="p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div
              aria-hidden="true"
              className="w-12 h-12 rounded-lg border border-neutral-800 bg-[#131318] flex items-center justify-center font-mono text-sm font-bold text-emerald-400 shrink-0"
            >
              {getInitials(profile.username)}
            </div>

            <div className="min-w-0 space-y-1">
              {editingName ? (
                <form onSubmit={handleSaveName} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    maxLength={28}
                    placeholder="Display name..."
                    aria-label="Student display name"
                    autoFocus
                    className="w-44 bg-[#131318] border border-neutral-700 rounded-md px-2.5 py-1 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="submit"
                    aria-label="Save profile name"
                    className="p-1.5 rounded-md bg-emerald-400 hover:bg-emerald-300 text-neutral-950 transition-colors"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftName(profile.username);
                      setEditingName(false);
                    }}
                    aria-label="Cancel profile name edit"
                    className="p-1.5 rounded-md text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </form>
              ) : (
                <div className="flex items-center gap-2 min-w-0">
                  <h2 className="text-lg font-bold tracking-tight text-white truncate">
                    {profile.username}
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftName(profile.username);
                      setEditingName(true);
                    }}
                    aria-label="Edit display name"
                    title="Edit display name"
                    className="p-1 rounded-md text-neutral-500 hover:text-white hover:bg-neutral-800/80 transition-colors shrink-0"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-400">
                <span>B.Tech Placement Profile</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-neutral-300">
                  {unlockedCount} / {badges.length} badges earned
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-amber-300">
                  {coinBalance} coins available
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onGoToProblems}
              className="px-3.5 py-2 rounded-lg border border-neutral-800 bg-[#121216] hover:border-neutral-700 text-xs font-medium text-neutral-200 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Solve Problems
            </button>
            <button
              type="button"
              onClick={onGoToMockOA}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-neutral-950 font-semibold text-xs transition-colors whitespace-nowrap shrink-0"
            >
              <span>Take Mock OA</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 4-Column Metric Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 border-t border-neutral-800/80 divide-x divide-y md:divide-y-0 divide-neutral-800/80">
          <div className="px-4 sm:px-5 py-3.5">
            <div className="text-[11px] text-neutral-500">Problems Solved</div>
            <div className="mt-0.5 text-lg font-bold font-mono tabular-nums text-white">
              {metrics.totalSolved}
              <span className="text-xs font-normal text-neutral-500"> / {totalProblems}</span>
            </div>
          </div>

          <div className="px-5 py-3.5">
            <div className="text-[11px] text-neutral-500">Best Active Streak</div>
            <div className="mt-0.5 text-lg font-bold font-mono tabular-nums text-amber-300">
              {metrics.bestStreak}d
              <span className="ml-2 text-xs font-normal text-neutral-500">
                now {metrics.currentStreak}d
              </span>
            </div>
          </div>

          <div className="px-5 py-3.5">
            <div className="text-[11px] text-neutral-500">Mock OA Performance</div>
            <div className="mt-0.5 text-lg font-bold font-mono tabular-nums text-emerald-400">
              {metrics.mockOACount > 0 ? `${metrics.bestMockOAAccuracy}%` : '—'}
              <span className="ml-2 text-xs font-normal text-neutral-500">
                {metrics.mockOACount} {metrics.mockOACount === 1 ? 'run' : 'runs'} ·{' '}
                {metrics.mockOAFullClears} clean
              </span>
            </div>
          </div>

          <div className="px-5 py-3.5">
            <div className="text-[11px] text-neutral-500">Lifetime Coins</div>
            <div className="mt-0.5 text-lg font-bold font-mono tabular-nums text-neutral-100">
              {totalCoinsEarned}
              <span className="ml-1.5 text-xs font-normal text-neutral-500">earned</span>
            </div>
          </div>
        </div>
      </section>

      {/* Achievement Badges Section */}
      <section aria-label="Achievement Badges" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h3 className="text-base font-semibold tracking-tight text-white">
              Achievement Badges
            </h3>
            <p className="text-xs text-neutral-400">
              Unlock badges by solving problems, keeping daily streaks, and clearing Mock OA rounds.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Category Filter Tabs */}
            <div
              role="tablist"
              aria-label="Filter badges by category"
              className="inline-flex items-center rounded-lg border border-neutral-800 bg-[#111113] p-0.5 overflow-x-auto max-w-full"
            >
              {CATEGORY_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={categoryFilter === tab.id}
                  onClick={() => setCategoryFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    categoryFilter === tab.id
                      ? 'bg-neutral-800 text-white'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Status Filter */}
            <div
              role="tablist"
              aria-label="Filter badges by status"
              className="inline-flex items-center rounded-lg border border-neutral-800 bg-[#111113] p-0.5"
            >
              {(['all', 'unlocked', 'locked'] as StatusFilter[]).map((status) => (
                <button
                  key={status}
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === status}
                  onClick={() => setStatusFilter(status)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                    statusFilter === status
                      ? 'bg-neutral-800 text-white'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  {status === 'unlocked' ? 'Earned' : status}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredBadges.length === 0 ? (
          <div className="rounded-xl border border-neutral-800 bg-[#0d0d10] p-8 text-center space-y-3">
            <p className="text-xs text-neutral-400">
              No badges match the current filter selection.
            </p>
            <button
              type="button"
              onClick={() => {
                setCategoryFilter('all');
                setStatusFilter('all');
              }}
              className="px-4 py-2 rounded-lg border border-neutral-800 bg-[#121216] hover:bg-neutral-800 text-xs font-medium text-neutral-200 transition-colors"
            >
              Show all badges
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredBadges.map((item) => {
              const { definition, progressPercent, unlocked, unlockedAt, progressText } = item;
              const unlockDateText = formatUnlockDate(unlockedAt);
              const barColor = PROGRESS_BAR_CLASS[definition.category];

              return (
                <article
                  key={definition.id}
                  className={`rounded-xl border p-4 flex flex-col justify-between gap-4 transition-colors ${
                    unlocked
                      ? 'border-neutral-700/90 bg-[#101014]'
                      : 'border-neutral-800/80 bg-[#0c0c0f]'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <BadgeEmblem
                      category={definition.category}
                      tier={definition.tier}
                      unlocked={unlocked}
                    />

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 text-[11px] text-neutral-500">
                        <span>{definition.categoryLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{definition.tier}</span>
                      </div>

                      <h4
                        className={`text-sm font-semibold tracking-tight truncate ${
                          unlocked ? 'text-white' : 'text-neutral-300'
                        }`}
                      >
                        {definition.title}
                      </h4>

                      <p className="text-xs text-neutral-400 leading-relaxed">
                        {definition.description}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <div className="h-1.5 w-full rounded-full bg-neutral-800/90 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          unlocked ? barColor : 'bg-neutral-600'
                        }`}
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                      <span className={unlocked ? 'text-emerald-400' : 'text-neutral-500'}>
                        {unlocked
                          ? unlockDateText
                            ? `Earned ${unlockDateText}`
                            : 'Earned'
                          : 'Locked'}
                      </span>
                      <span className={unlocked ? 'text-neutral-200' : 'text-neutral-400'}>
                        {progressText}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
